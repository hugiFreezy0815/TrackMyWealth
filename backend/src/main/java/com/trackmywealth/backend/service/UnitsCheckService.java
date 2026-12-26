package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.DataCheckKind;
import com.trackmywealth.backend.dto.StatementUnits;
import com.trackmywealth.backend.dto.UnitMovement;
import com.trackmywealth.backend.dto.UnitsFinding;
import com.trackmywealth.backend.repository.SnapshotHoldingRepository;
import com.trackmywealth.backend.repository.TransactionRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Optional;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/**
 * US-07-45: sales of more units than an account is known to have held (product owner, 2026-12-25).
 *
 * <ul>
 *   <li>The units known come from the buys and sells in effect and from the holdings statements in
 *       effect. A statement that lists the security sets its units; one that does not list it says
 *       nothing, so a statement a member entered in part raises no false alarm.
 *   <li>The day counts as a whole: its buys before its sales, whose order is often unknown, then
 *       its statement, which shows the end of the day.
 *   <li>A sale beyond the units known leaves none, so each sale is reported for its own excess.
 *   <li>One finding per account and security, of the kind of its first such sale: {@code
 *       SELL_WITHOUT_BUY} when nothing was known of the security before it, else {@code
 *       NEGATIVE_UNITS}.
 * </ul>
 *
 * <p>A split is not recorded in the ledger, so sales after one are reported until a holdings
 * statement dated after the split is there.
 */
@Service
public class UnitsCheckService {

  private final TransactionRepository transactionRepository;
  private final SnapshotHoldingRepository holdingRepository;

  public UnitsCheckService(
      TransactionRepository transactionRepository, SnapshotHoldingRepository holdingRepository) {
    this.transactionRepository = transactionRepository;
    this.holdingRepository = holdingRepository;
  }

  /** The findings of {@code accountIds}, which the caller is authorized to read. Two queries. */
  public List<UnitsFinding> findingsFor(Collection<UUID> accountIds) {
    if (accountIds.isEmpty()) {
      return List.of();
    }
    List<UnitMovement> movements = transactionRepository.findMovementsOfSoldSecurities(accountIds);
    if (movements.isEmpty()) {
      return List.of();
    }
    Map<UUID, Map<UUID, List<StatementUnits>>> statements =
        holdingRepository
            .findStatementUnits(
                accountIds,
                movements.stream().map(UnitMovement::securityId).collect(Collectors.toSet()))
            .stream()
            .collect(
                Collectors.groupingBy(
                    StatementUnits::accountId, Collectors.groupingBy(StatementUnits::securityId)));
    List<UnitsFinding> findings = new ArrayList<>();
    movements.stream()
        .collect(
            Collectors.groupingBy(
                UnitMovement::accountId, Collectors.groupingBy(UnitMovement::securityId)))
        .forEach(
            (accountId, bySecurity) ->
                bySecurity.forEach(
                    (securityId, trades) ->
                        check(
                                trades,
                                statements
                                    .getOrDefault(accountId, Map.of())
                                    .getOrDefault(securityId, List.of()))
                            .ifPresent(findings::add)));
    return findings;
  }

  /**
   * Checks one security of one account.
   *
   * @param trades its buys and sells, at least one, in any order
   * @param statements its units by statement, by date and, within one, as recorded
   */
  static Optional<UnitsFinding> check(List<UnitMovement> trades, List<StatementUnits> statements) {
    Map<LocalDate, List<UnitMovement>> tradesByDay =
        trades.stream()
            .sorted(Comparator.comparing(UnitMovement::transactionId))
            .collect(
                Collectors.groupingBy(UnitMovement::tradeDate, TreeMap::new, Collectors.toList()));
    NavigableMap<LocalDate, BigDecimal> reported = new TreeMap<>();
    // The last statement recorded for a day counts, as for the account's value.
    statements.forEach(statement -> reported.put(statement.date(), statement.quantity()));

    BigDecimal held = BigDecimal.ZERO;
    boolean known = false;
    LocalDate previousDay = LocalDate.MIN;
    DataCheckKind kind = null;
    BigDecimal missing = BigDecimal.ZERO;
    LocalDate newest = null;
    List<UUID> sales = new ArrayList<>();
    for (Map.Entry<LocalDate, List<UnitMovement>> day : tradesByDay.entrySet()) {
      // The newest statement since the previous trading day, that day's own included.
      Map.@Nullable Entry<LocalDate, BigDecimal> statement = reported.lowerEntry(day.getKey());
      if (statement != null && !statement.getKey().isBefore(previousDay)) {
        held = statement.getValue();
        known = true;
      }
      previousDay = day.getKey();
      for (UnitMovement buy : ofSign(day.getValue(), 1)) {
        held = held.add(buy.quantity());
        known = true;
      }
      for (UnitMovement sale : ofSign(day.getValue(), -1)) {
        BigDecimal left = held.add(sale.quantity());
        held = left.max(BigDecimal.ZERO);
        if (left.signum() < 0) {
          if (kind == null) {
            kind = known ? DataCheckKind.NEGATIVE_UNITS : DataCheckKind.SELL_WITHOUT_BUY;
          }
          missing = missing.subtract(left);
          newest = day.getKey();
          sales.add(sale.transactionId());
        }
      }
    }
    if (kind == null || newest == null) {
      return Optional.empty();
    }
    Collections.reverse(sales);
    UnitMovement any = trades.get(0);
    return Optional.of(
        new UnitsFinding(kind, any.accountId(), any.securityId(), missing, newest, sales));
  }

  private static List<UnitMovement> ofSign(List<UnitMovement> trades, int sign) {
    return trades.stream().filter(trade -> trade.quantity().signum() == sign).toList();
  }
}
