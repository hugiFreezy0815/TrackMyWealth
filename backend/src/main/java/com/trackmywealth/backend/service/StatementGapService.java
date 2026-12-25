package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.AccountDayAmount;
import com.trackmywealth.backend.dto.ImportedStatement;
import com.trackmywealth.backend.dto.StatementGap;
import com.trackmywealth.backend.repository.ImportBatchRepository;
import com.trackmywealth.backend.repository.TransactionRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * US-07-45: imported statements that do not follow on from each other, so one between them may be
 * missing (product owner, 2026-12-25).
 *
 * <ul>
 *   <li>Compared are an account's committed statements in the order of their closing dates, each
 *       with the one before it. A statement whose file states no opening balance is not compared
 *       with the one before it, but the next one is compared with it.
 *   <li>Several statements may close on one day, even with different balances: a file exported
 *       before the day's last booking, and the bank's own statement. They count together, so there
 *       is a gap only if none of them follows on from any of the day before.
 *   <li>Only a statement that opens after the earlier one closed can leave a gap: overlapping ones,
 *       or two of the same day, have no days between them.
 *   <li>A change of balance that the ledger's transactions between the two explain is no gap: they
 *       were entered by hand, or imported from a file that states no balance. Without this the
 *       check could not be settled that way. An opening balance may be stated before or after the
 *       bookings of its own day, so either reading may explain it.
 * </ul>
 */
@Service
public class StatementGapService {

  // Of one day's pairs the closest is reported, the same one on every read.
  private static final Comparator<StatementGap> SMALLEST_FIRST =
      Comparator.comparing((StatementGap gap) -> gap.unexplained().abs())
          .thenComparing(gap -> gap.earlier().importBatchId())
          .thenComparing(gap -> gap.later().importBatchId());

  private final ImportBatchRepository batchRepository;
  private final TransactionRepository transactionRepository;

  public StatementGapService(
      ImportBatchRepository batchRepository, TransactionRepository transactionRepository) {
    this.batchRepository = batchRepository;
    this.transactionRepository = transactionRepository;
  }

  /**
   * The gaps of {@code accountIds}, which the caller is authorized to read. At most two queries.
   *
   * @param liabilities those of them whose balance is an amount owed
   */
  public List<StatementGap> gapsFor(Collection<UUID> accountIds, Set<UUID> liabilities) {
    if (accountIds.isEmpty()) {
      return List.of();
    }
    List<List<StatementGap>> unconnected =
        batchRepository.findImportedStatements(accountIds).stream()
            .collect(Collectors.groupingBy(ImportedStatement::accountId))
            .values()
            .stream()
            .flatMap(statements -> unconnected(statements).stream())
            .toList();
    List<StatementGap> candidates = unconnected.stream().flatMap(List::stream).toList();
    if (candidates.isEmpty()) {
      return List.of();
    }
    Map<UUID, List<AccountDayAmount>> ledger =
        transactionRepository
            .sumByAccountAndDay(
                candidates.stream().map(gap -> gap.later().accountId()).distinct().toList(),
                candidates.stream()
                    .map(gap -> gap.earlier().closingDate())
                    .min(Comparator.naturalOrder())
                    .orElseThrow(),
                candidates.stream()
                    .map(gap -> openingDate(gap.later()))
                    .max(Comparator.naturalOrder())
                    .orElseThrow())
            .stream()
            .collect(Collectors.groupingBy(AccountDayAmount::accountId));
    return unconnected.stream()
        .map(
            pairs ->
                pairs.stream()
                    .map(
                        gap ->
                            explainedBy(
                                ledger.getOrDefault(gap.later().accountId(), List.of()),
                                gap,
                                liabilities.contains(gap.later().accountId())))
                    .min(SMALLEST_FIRST)
                    .orElseThrow())
        .filter(gap -> gap.unexplained().signum() != 0)
        .toList();
  }

  /**
   * One account's closing days that do not follow on from the one before: for each, every pair of
   * their statements, all with days between them and different balances.
   */
  static List<List<StatementGap>> unconnected(List<ImportedStatement> statements) {
    NavigableMap<LocalDate, List<ImportedStatement>> byClosingDate =
        statements.stream()
            .collect(
                Collectors.groupingBy(
                    ImportedStatement::closingDate, TreeMap::new, Collectors.toList()));
    List<List<StatementGap>> gaps = new ArrayList<>();
    List<ImportedStatement> before = List.of();
    for (List<ImportedStatement> day : byClosingDate.values()) {
      List<StatementGap> pairs = new ArrayList<>();
      boolean connected = false;
      for (ImportedStatement later : day) {
        LocalDate opens = later.openingDate();
        BigDecimal opening = later.openingBalance();
        if (opens == null || opening == null) {
          continue;
        }
        for (ImportedStatement earlier : before) {
          BigDecimal change = opening.subtract(earlier.closingBalance());
          connected |= !opens.isAfter(earlier.closingDate()) || change.signum() == 0;
          pairs.add(new StatementGap(earlier, later, change));
        }
      }
      if (!connected && !pairs.isEmpty()) {
        gaps.add(pairs);
      }
      before = day;
    }
    return gaps;
  }

  /** The gap less what the account's {@code ledger} moved in it; zero when that explains it all. */
  static StatementGap explainedBy(
      List<AccountDayAmount> ledger, StatementGap gap, boolean liability) {
    LocalDate opens = openingDate(gap.later());
    BigDecimal before = BigDecimal.ZERO;
    BigDecimal onOpeningDay = BigDecimal.ZERO;
    for (AccountDayAmount day : ledger) {
      if (day.date().equals(opens)) {
        onOpeningDay = onOpeningDay.add(day.amount());
      } else if (day.date().isAfter(gap.earlier().closingDate()) && day.date().isBefore(opens)) {
        before = before.add(day.amount());
      }
    }
    // Money leaving a liability increases what is owed.
    BigDecimal left = gap.unexplained().subtract(liability ? before.negate() : before);
    BigDecimal leftAfterDay = left.subtract(liability ? onOpeningDay.negate() : onOpeningDay);
    return new StatementGap(
        gap.earlier(),
        gap.later(),
        atMoneyScale(leftAfterDay).signum() == 0 ? BigDecimal.ZERO : atMoneyScale(left));
  }

  private static BigDecimal atMoneyScale(BigDecimal amount) {
    return amount.setScale(FxRateService.MONEY_SCALE, RoundingMode.HALF_UP);
  }

  private static LocalDate openingDate(ImportedStatement statement) {
    LocalDate date = statement.openingDate();
    if (date == null) {
      throw new IllegalArgumentException("A gap's later statement states its opening balance.");
    }
    return date;
  }
}
