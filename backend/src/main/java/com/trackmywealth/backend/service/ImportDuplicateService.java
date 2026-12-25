package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CanonicalImportRow;
import com.trackmywealth.backend.dto.ImportBatchValues;
import com.trackmywealth.backend.dto.ImportCorrectedBooking;
import com.trackmywealth.backend.dto.ImportDuplicateCandidate;
import com.trackmywealth.backend.dto.ImportDuplicateOfResponse;
import com.trackmywealth.backend.dto.ParsedImportRow;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.LoanPayment;
import com.trackmywealth.backend.entity.Transaction;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.LoanPaymentRepository;
import com.trackmywealth.backend.repository.TransactionRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.Currency;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Which import rows the ledger already holds (US-07-04), for the preview and again under the
 * commit's lock. Stateless; reads the ledger in three queries per batch, whatever its size.
 *
 * <ol>
 *   <li><b>Reference:</b> a row with an external id duplicates the account's row of the batch's
 *       source with that id.
 *   <li><b>Fallback</b>, for every row rule 1 did not match: the same booking date, amount and
 *       currency as a live ledger row of any source - a manual entry, or the same booking imported
 *       from another format or a bank sync. The description is not compared (US-07-17): two export
 *       formats of one account word the same booking differently. A row with an external id is not
 *       matched to a row of its own source that has another id: one reference is one booking. No
 *       date tolerance. References of different schemes do not tell two bookings apart: a CAMT
 *       statement's ({@link ImportBatchValues#CAMT_REFERENCE_PREFIX}) and a PDF template's share
 *       the source {@code DOCUMENT}, never a reference (#350).
 *       <p>A booking whose import row a member had corrected (US-07-43) is matched by the file's
 *       values as well as by its own: the next file says again what the first one said, another
 *       format may say what the member did. It is still the duplicate of one row at most.
 *   <li><b>Across currencies</b> (#341), for every row rules 1 and 2 did not match: a foreign card
 *       purchase, booked in its original currency ({@link
 *       ImportLedgerRowService#isOriginalCurrencyPurchase}), is the same booking as a ledger row of
 *       its billed amount in the account's currency, and a row in the account's currency the same
 *       booking as a ledger row in another currency whose rate was stated or derived from a billed
 *       amount (not estimated), when that row's amount at its rate, rounded half up to the
 *       currency's minor unit, is the row's amount. So a purchase a template version or a manual
 *       entry booked in euros and another one in its original currency is not booked twice. Only
 *       such cross-currency pairs: two foreign purchases are compared by rule 2 alone.
 *   <li><b>A loan payment recorded by hand</b> (#337), for every row rules 1 to 3 did not match, on
 *       an account with amortisation (a loan or mortgage, the only accounts that take one): an
 *       imported instalment ({@code DEBT_REPAYMENT}) is the payment of the same total recorded via
 *       {@code LoanRepaymentService} (US-10-02) and booked within {@value
 *       TransferDetectionService#WINDOW_DAYS} days, and an imported interest row ({@code EXPENSE})
 *       within that window that payment's interest. The bank books the whole instalment onto the
 *       loan, the manual entry its principal only, so rule 2 cannot see them. The instalment
 *       duplicates the payment's incoming principal leg (its interest row when it was all
 *       interest), the interest row its interest row on the paying account. Each payment takes one
 *       instalment and one interest row, nearest booking first, only payments still in effect. A
 *       payment whose instalment the file holds takes the interest row next to it whatever its
 *       amount, one of the same amount first: a split that was an estimate is a duplicate all the
 *       same (PO, #337), and replacing the estimate with the statement's figures is a separate
 *       decision. A payment whose split was unknown recorded no interest, so the statement's
 *       interest row is new: booked onto the loan, it is the interest the payment left out.
 *   <li><b>Multiplicity:</b> each ledger row is the duplicate of one import row at most, so of
 *       <i>n</i> rows in the file with <i>m</i> matches in the ledger, min(n, m) are duplicates
 *       (two equal coffees on one day are two bookings). One exception: a loan payment that was all
 *       interest recorded one row for the statement's two, so its instalment and its interest row
 *       both duplicate its interest row. Where several ledger rows match, a row is paired with one
 *       of the same normalized description ({@link ImportLedgerRowService#normalizedDescription})
 *       first, so the preview shows the closest booking; the pairing never costs a duplicate: as
 *       many rows are paired as the rule allows.
 * </ol>
 */
@Service
public class ImportDuplicateService {

  private static final char KEY_SEPARATOR = '\u001f';

  private static final String EXPENSE = "EXPENSE";

  private final TransactionRepository transactionRepository;
  private final LoanPaymentRepository loanPaymentRepository;
  private final AccountRepository accountRepository;
  private final ImportRowJsonService rowJson;

  public ImportDuplicateService(
      TransactionRepository transactionRepository,
      LoanPaymentRepository loanPaymentRepository,
      AccountRepository accountRepository,
      ImportRowJsonService rowJson) {
    this.transactionRepository = transactionRepository;
    this.loanPaymentRepository = loanPaymentRepository;
    this.accountRepository = accountRepository;
    this.rowJson = rowJson;
  }

  /**
   * The ledger row each of {@code rows} duplicates, by row number; a row that is new is absent.
   *
   * @param source the {@code transaction.source} the batch writes ({@code CSV}, {@code DOCUMENT},
   *     {@code API})
   * @param rows rows with canonical values, each external id at most once
   */
  @Transactional(readOnly = true)
  public Map<Integer, UUID> findDuplicates(
      UUID accountId, String source, List<ParsedImportRow> rows) {
    return findDuplicates(accountId, source, rows, Set.of());
  }

  /**
   * As {@link #findDuplicates(UUID, String, List)}, but no row may match a ledger row of {@code
   * reserved}: other rows of the batch are its duplicates already (the commit's re-check, #287).
   */
  @Transactional(readOnly = true)
  public Map<Integer, UUID> findDuplicates(
      UUID accountId, String source, List<ParsedImportRow> rows, Set<UUID> reserved) {
    Map<Integer, UUID> duplicates = new HashMap<>();
    if (rows.isEmpty()) {
      return duplicates;
    }
    Set<UUID> taken = new HashSet<>(reserved);
    matchByReference(accountId, source, rows, duplicates, taken);

    List<ParsedImportRow> open =
        rows.stream()
            .filter(row -> !duplicates.containsKey(row.rowNumber()))
            .sorted(Comparator.comparingInt(ParsedImportRow::rowNumber))
            .toList();
    if (open.isEmpty()) {
      return duplicates;
    }
    LocalDate from =
        open.stream()
            .map(row -> row.canonical().bookingDate())
            .min(LocalDate::compareTo)
            .orElseThrow();
    LocalDate to =
        open.stream()
            .map(row -> row.canonical().bookingDate())
            .max(LocalDate::compareTo)
            .orElseThrow();
    Map<String, List<ImportDuplicateCandidate>> ledgerByKey = new LinkedHashMap<>();
    for (ImportDuplicateCandidate candidate :
        transactionRepository.findLiveForDuplicateCheck(accountId, from, to)) {
      if (!taken.contains(candidate.getId())) {
        ledgerByKey.computeIfAbsent(key(candidate), k -> new ArrayList<>()).add(candidate);
      }
    }
    Map<String, List<ParsedImportRow>> openByKey = new LinkedHashMap<>();
    for (ParsedImportRow row : open) {
      openByKey.computeIfAbsent(key(row.canonical()), k -> new ArrayList<>()).add(row);
    }
    matchCorrectedBookings(
        transactionRepository.findLiveCorrectedImports(accountId, from, to).stream()
            .filter(booking -> !taken.contains(booking.getId()))
            .toList(),
        openByKey,
        ledgerByKey,
        source,
        duplicates);
    openByKey.forEach(
        (key, keyRows) -> {
          List<ImportDuplicateCandidate> candidates = ledgerByKey.get(key);
          if (candidates != null) {
            matchByFallback(keyRows, candidates, source, duplicates);
          }
        });
    Set<UUID> paired = new HashSet<>(duplicates.values());
    matchAcrossCurrencies(
        open.stream().filter(row -> !duplicates.containsKey(row.rowNumber())).toList(),
        ledgerByKey.values().stream()
            .flatMap(List::stream)
            .filter(candidate -> !paired.contains(candidate.getId()))
            .toList(),
        source,
        duplicates);
    taken.addAll(duplicates.values());
    matchManualLoanPayments(
        accountId,
        open.stream().filter(row -> !duplicates.containsKey(row.rowNumber())).toList(),
        duplicates,
        taken);
    return duplicates;
  }

  // Rule 2 for bookings with two keys (US-07-43): their own values and the file's. The rows and
  // ledger rows of all those keys are paired together, and taken out of openByKey: a row must not
  // spend a corrected booking another row needs when it has a ledger row of its own. The file's
  // values go first, so the same file again finds the row that was corrected.
  private void matchCorrectedBookings(
      List<ImportCorrectedBooking> corrected,
      Map<String, List<ParsedImportRow>> openByKey,
      Map<String, List<ImportDuplicateCandidate>> ledgerByKey,
      String source,
      Map<Integer, UUID> duplicates) {
    if (corrected.isEmpty()) {
      return;
    }
    Map<UUID, String> fileKeys = new HashMap<>();
    Map<UUID, ImportDuplicateCandidate> candidatesById = new LinkedHashMap<>();
    Set<String> keys = new LinkedHashSet<>();
    for (ImportCorrectedBooking booking : corrected) {
      String fileKey = key(rowJson.canonical(booking.getFileCanonicalData()));
      fileKeys.put(booking.getId(), fileKey);
      candidatesById.put(booking.getId(), booking);
      keys.add(fileKey);
      keys.add(key(booking));
    }
    List<ParsedImportRow> rows = new ArrayList<>();
    for (String key : keys) {
      List<ParsedImportRow> keyRows = openByKey.remove(key);
      if (keyRows != null) {
        rows.addAll(keyRows);
      }
      ledgerByKey
          .getOrDefault(key, List.of())
          .forEach(candidate -> candidatesById.putIfAbsent(candidate.getId(), candidate));
    }
    rows.sort(Comparator.comparingInt(ParsedImportRow::rowNumber));
    List<ImportDuplicateCandidate> candidates = List.copyOf(candidatesById.values());
    List<String> ledgerKeys = candidates.stream().map(ImportDuplicateService::key).toList();
    boolean[][] asInTheFile = new boolean[rows.size()][candidates.size()];
    boolean[][] applies = new boolean[rows.size()][candidates.size()];
    for (int r = 0; r < rows.size(); r++) {
      CanonicalImportRow row = rows.get(r).canonical();
      String rowKey = key(row);
      for (int c = 0; c < candidates.size(); c++) {
        ImportDuplicateCandidate candidate = candidates.get(c);
        boolean mayMatch = fallbackApplies(row, source, candidate);
        asInTheFile[r][c] = mayMatch && rowKey.equals(fileKeys.get(candidate.getId()));
        applies[r][c] = asInTheFile[r][c] || mayMatch && rowKey.equals(ledgerKeys.get(c));
      }
    }
    pair(
        rows,
        candidates,
        List.of(asInTheFile, ofSameDescription(applies, rows, candidates), applies),
        duplicates);
  }

  // Rule 4 (#337): an imported instalment or interest row against the loan payments recorded on
  // this account by hand. One query for the payments, one for each kind of row they name; none on
  // an account without amortisation, which takes no payment (the account is already loaded).
  private void matchManualLoanPayments(
      UUID accountId, List<ParsedImportRow> rows, Map<Integer, UUID> duplicates, Set<UUID> taken) {
    List<ParsedImportRow> loanRows =
        rows.stream().filter(row -> isInstalment(row) || isInterest(row)).toList();
    if (loanRows.isEmpty()
        || !accountRepository.findById(accountId).map(Account::isHasAmortisation).orElse(false)) {
      return;
    }
    LocalDate from =
        loanRows.stream()
            .map(row -> row.canonical().bookingDate())
            .min(LocalDate::compareTo)
            .orElseThrow()
            .minusDays(TransferDetectionService.WINDOW_DAYS);
    LocalDate to =
        loanRows.stream()
            .map(row -> row.canonical().bookingDate())
            .max(LocalDate::compareTo)
            .orElseThrow()
            .plusDays(TransferDetectionService.WINDOW_DAYS);
    List<LoanPayment> payments =
        loanPaymentRepository.findInEffectByLoanAccountIdBookedBetween(accountId, from, to);
    if (payments.isEmpty()) {
      return;
    }
    Map<UUID, UUID> incomingLegByOutgoing = incomingLegs(accountId, payments);
    Set<UUID> liveInterest = liveInterestRows(payments);
    // Instalments first: a payment whose instalment the file holds takes the interest next to it.
    Set<LoanPayment> paidIn = new HashSet<>();
    for (ParsedImportRow row :
        loanRows.stream().filter(ImportDuplicateService::isInstalment).toList()) {
      BigDecimal total = row.canonical().amount();
      nearestFirst(payments, row).stream()
          .filter(payment -> !paidIn.contains(payment))
          .filter(payment -> payment.getTotalAmount().compareTo(total) == 0)
          .filter(
              payment ->
                  instalmentTarget(payment, incomingLegByOutgoing, liveInterest)
                      .filter(target -> !taken.contains(target))
                      .isPresent())
          .findFirst()
          .ifPresent(
              payment -> {
                duplicates.put(
                    row.rowNumber(),
                    instalmentTarget(payment, incomingLegByOutgoing, liveInterest).orElseThrow());
                paidIn.add(payment);
              });
    }
    // Interest of the payment's amount first, across the file; then, for a payment whose instalment
    // matched, the interest row next to it of another amount (an estimated split). The interest row
    // an all-interest payment's instalment points at is its interest row too, so rule 4's own
    // matches are not checked against each other, only payment by payment.
    Set<LoanPayment> charged = new HashSet<>();
    List<ParsedImportRow> interestRows =
        loanRows.stream().filter(ImportDuplicateService::isInterest).toList();
    for (boolean sameAmount : new boolean[] {true, false}) {
      for (ParsedImportRow row : interestRows) {
        if (duplicates.containsKey(row.rowNumber())) {
          continue;
        }
        BigDecimal interest = row.canonical().amount().negate();
        nearestFirst(payments, row).stream()
            .filter(payment -> !charged.contains(payment))
            .filter(payment -> liveInterest.contains(payment.getInterestTransactionId()))
            .filter(payment -> !taken.contains(payment.getInterestTransactionId()))
            .filter(
                payment -> sameAmount ? sameInterest(payment, interest) : paidIn.contains(payment))
            .findFirst()
            .ifPresent(
                payment -> {
                  duplicates.put(row.rowNumber(), payment.getInterestTransactionId());
                  charged.add(payment);
                });
      }
    }
  }

  // The payments in row's currency booked within the transfer window of it, nearest first.
  private static List<LoanPayment> nearestFirst(List<LoanPayment> payments, ParsedImportRow row) {
    CanonicalImportRow canonical = row.canonical();
    return payments.stream()
        .filter(payment -> payment.getCurrency().equals(canonical.currency()))
        .filter(payment -> withinWindow(payment.getBookingDate(), canonical.bookingDate()))
        .sorted(
            Comparator.comparingLong(
                (LoanPayment payment) ->
                    Math.abs(
                        payment.getBookingDate().toEpochDay()
                            - canonical.bookingDate().toEpochDay())))
        .toList();
  }

  // The ledger row of payment an imported instalment books a second time: its live incoming
  // principal leg, or its live interest row when it was all interest.
  private static Optional<UUID> instalmentTarget(
      LoanPayment payment, Map<UUID, UUID> incomingLegByOutgoing, Set<UUID> liveInterest) {
    UUID principal = incomingLegByOutgoing.get(payment.getPrincipalTransactionId());
    if (principal != null) {
      return Optional.of(principal);
    }
    return Optional.ofNullable(payment.getInterestTransactionId()).filter(liveInterest::contains);
  }

  private static boolean sameInterest(LoanPayment payment, BigDecimal interest) {
    return payment.getInterestAmount() != null
        && payment.getInterestAmount().compareTo(interest) == 0;
  }

  // The live incoming principal leg on the loan of each payment, by its outgoing leg's id.
  private Map<UUID, UUID> incomingLegs(UUID loanAccountId, List<LoanPayment> payments) {
    List<UUID> outgoing =
        payments.stream()
            .map(LoanPayment::getPrincipalTransactionId)
            .filter(Objects::nonNull)
            .toList();
    Map<UUID, UUID> incoming = new HashMap<>();
    if (outgoing.isEmpty()) {
      return incoming;
    }
    for (Transaction leg : transactionRepository.findByRelatedTransactionIdIn(outgoing)) {
      if (leg.getAccount().getId().equals(loanAccountId)
          && TransactionService.DEBT_REPAYMENT.equals(leg.getTransactionType())
          && leg.getVoidedAt() == null
          && !leg.isReversal()) {
        incoming.put(leg.getRelatedTransactionId(), leg.getId());
      }
    }
    return incoming;
  }

  private Set<UUID> liveInterestRows(List<LoanPayment> payments) {
    List<UUID> interest =
        payments.stream()
            .map(LoanPayment::getInterestTransactionId)
            .filter(Objects::nonNull)
            .toList();
    return interest.isEmpty()
        ? Set.of()
        : new HashSet<>(transactionRepository.findLiveIdsAmong(interest));
  }

  // On a loan, a statement's instalment (paid in) and its interest (charged onto the loan).
  private static boolean isInstalment(ParsedImportRow row) {
    return TransactionService.DEBT_REPAYMENT.equals(row.canonical().transactionType())
        && row.canonical().amount().signum() > 0;
  }

  private static boolean isInterest(ParsedImportRow row) {
    return EXPENSE.equals(row.canonical().transactionType())
        && row.canonical().amount().signum() < 0;
  }

  private static boolean withinWindow(LocalDate recorded, LocalDate imported) {
    return Math.abs(recorded.toEpochDay() - imported.toEpochDay())
        <= TransferDetectionService.WINDOW_DAYS;
  }

  // Rule 3 (#341): foreign purchases against ledger rows in the account's currency, then rows in
  // the account's currency against converted ledger rows. The two passes pair disjoint rows and
  // ledger rows, by the amount both stand for in the account's currency.
  private static void matchAcrossCurrencies(
      List<ParsedImportRow> rows,
      List<ImportDuplicateCandidate> candidates,
      String source,
      Map<Integer, UUID> duplicates) {
    if (rows.isEmpty() || candidates.isEmpty()) {
      return;
    }
    Map<Boolean, List<ParsedImportRow>> byForeign =
        rows.stream()
            .collect(
                Collectors.partitioningBy(
                    row -> ImportLedgerRowService.isOriginalCurrencyPurchase(row.canonical())));
    matchByCrossCurrencyKey(
        byForeign.get(true),
        candidates,
        ImportDuplicateService::accountCurrencyKey,
        source,
        duplicates);
    matchByCrossCurrencyKey(
        byForeign.get(false), candidates, ImportDuplicateService::convertedKey, source, duplicates);
  }

  // Pairs rows, by their billed amount and currency, with the ledger rows {@code ledgerKey} gives a
  // key in the account's currency; a ledger row it gives none is not compared.
  private static void matchByCrossCurrencyKey(
      List<ParsedImportRow> rows,
      List<ImportDuplicateCandidate> candidates,
      Function<ImportDuplicateCandidate, String> ledgerKey,
      String source,
      Map<Integer, UUID> duplicates) {
    if (rows.isEmpty()) {
      return;
    }
    Map<String, List<ImportDuplicateCandidate>> ledgerByKey = new LinkedHashMap<>();
    for (ImportDuplicateCandidate candidate : candidates) {
      String key = ledgerKey.apply(candidate);
      if (key != null) {
        ledgerByKey.computeIfAbsent(key, k -> new ArrayList<>()).add(candidate);
      }
    }
    Map<String, List<ParsedImportRow>> rowsByKey = new LinkedHashMap<>();
    for (ParsedImportRow row : rows) {
      CanonicalImportRow canonical = row.canonical();
      rowsByKey
          .computeIfAbsent(
              key(canonical.bookingDate(), canonical.amount(), canonical.currency()),
              k -> new ArrayList<>())
          .add(row);
    }
    rowsByKey.forEach(
        (key, keyRows) -> {
          List<ImportDuplicateCandidate> keyCandidates = ledgerByKey.get(key);
          if (keyCandidates != null) {
            matchByFallback(keyRows, keyCandidates, source, duplicates);
          }
        });
  }

  // A ledger row booked in the account's own currency, by its key; null for any other.
  private static String accountCurrencyKey(ImportDuplicateCandidate candidate) {
    return candidate.getCurrency().equals(candidate.getAccountCurrency()) ? key(candidate) : null;
  }

  // A ledger row in another currency, by the amount it stands for in the account's currency; null
  // for one in the account's currency, or whose rate is missing or estimated - an estimated daily
  // rate does not give back what the card issuer billed.
  private static String convertedKey(ImportDuplicateCandidate candidate) {
    BigDecimal rate = candidate.getFxRateToAccountCurrency();
    if (candidate.getCurrency().equals(candidate.getAccountCurrency())
        || rate == null
        || !Boolean.FALSE.equals(candidate.getFxRateEstimated())) {
      return null;
    }
    int minorUnits =
        Currency.getInstance(candidate.getAccountCurrency()).getDefaultFractionDigits();
    if (minorUnits < 0) {
      return null;
    }
    return key(
        candidate.getBookingDate(),
        candidate.getAmount().multiply(rate).setScale(minorUnits, RoundingMode.HALF_UP),
        candidate.getAccountCurrency());
  }

  /**
   * Which of {@code externalIds} the account's rows of {@code source} already carry: a row with one
   * of them cannot be inserted under it again ({@code uq_transaction_external_id}).
   */
  @Transactional(readOnly = true)
  public Set<String> takenReferences(UUID accountId, String source, List<String> externalIds) {
    if (externalIds.isEmpty()) {
      return Set.of();
    }
    Set<String> taken = new HashSet<>();
    for (ImportDuplicateCandidate candidate :
        transactionRepository.findByExternalIds(accountId, source, externalIds)) {
      taken.add(candidate.getExternalId());
    }
    return taken;
  }

  /**
   * The ledger rows {@code ids} of the account as the preview shows them next to the import rows
   * that duplicate them (US-07-17), by id; an id the account does not hold is absent. One query.
   */
  @Transactional(readOnly = true)
  public Map<UUID, ImportDuplicateOfResponse> duplicateTargets(UUID accountId, Set<UUID> ids) {
    Map<UUID, ImportDuplicateOfResponse> targets = new HashMap<>();
    if (ids.isEmpty()) {
      return targets;
    }
    for (ImportDuplicateCandidate candidate :
        transactionRepository.findDuplicateTargets(accountId, ids)) {
      targets.put(
          candidate.getId(),
          new ImportDuplicateOfResponse(
              candidate.getBookingDate(),
              candidate.getAmount(),
              candidate.getCurrency(),
              candidate.getMerchantDescription()));
    }
    return targets;
  }

  private void matchByReference(
      UUID accountId,
      String source,
      List<ParsedImportRow> rows,
      Map<Integer, UUID> duplicates,
      Set<UUID> taken) {
    List<String> externalIds =
        rows.stream().map(row -> row.canonical().externalId()).filter(Objects::nonNull).toList();
    if (externalIds.isEmpty()) {
      return;
    }
    Map<String, UUID> byReference = new HashMap<>();
    for (ImportDuplicateCandidate candidate :
        transactionRepository.findByExternalIds(accountId, source, externalIds)) {
      byReference.put(candidate.getExternalId(), candidate.getId());
    }
    for (ParsedImportRow row : rows) {
      UUID match = byReference.get(row.canonical().externalId());
      if (match != null && !taken.contains(match)) {
        duplicates.put(row.rowNumber(), match);
        taken.add(match);
      }
    }
  }

  /**
   * Pairs rows and ledger rows of one booking date, amount and currency, as many as {@link
   * #fallbackApplies} allows: rows and ledger rows of the same normalized description first, the
   * rest in file order, then each row left over takes a ledger row another row could do without (an
   * augmenting path). Greedy pairing alone can spend the only ledger row a referenced row may match
   * on a row that had another one, and import the referenced row twice.
   */
  private static void matchByFallback(
      List<ParsedImportRow> rows,
      List<ImportDuplicateCandidate> candidates,
      String source,
      Map<Integer, UUID> duplicates) {
    boolean[][] applies = new boolean[rows.size()][candidates.size()];
    for (int r = 0; r < rows.size(); r++) {
      for (int c = 0; c < candidates.size(); c++) {
        applies[r][c] = fallbackApplies(rows.get(r).canonical(), source, candidates.get(c));
      }
    }
    pair(
        rows,
        candidates,
        List.of(ofSameDescription(applies, rows, candidates), applies),
        duplicates);
  }

  // Those pairs of {@code applies} whose normalized descriptions are equal, each normalized once.
  private static boolean[][] ofSameDescription(
      boolean[][] applies, List<ParsedImportRow> rows, List<ImportDuplicateCandidate> candidates) {
    List<String> candidateDescriptions =
        candidates.stream()
            .map(c -> ImportLedgerRowService.normalizedDescription(c.getMerchantDescription()))
            .toList();
    boolean[][] same = new boolean[rows.size()][candidates.size()];
    for (int r = 0; r < rows.size(); r++) {
      String description =
          ImportLedgerRowService.normalizedDescription(
              ImportLedgerRowService.merchantDescription(rows.get(r).canonical()));
      for (int c = 0; c < candidates.size(); c++) {
        same[r][c] = applies[r][c] && description.equals(candidateDescriptions.get(c));
      }
    }
    return same;
  }

  // Pairs as many rows and ledger rows as the last of {@code preferences} allows (it includes the
  // others), those an earlier one allows first.
  private static void pair(
      List<ParsedImportRow> rows,
      List<ImportDuplicateCandidate> candidates,
      List<boolean[][]> preferences,
      Map<Integer, UUID> duplicates) {
    int[] rowOfCandidate = new int[candidates.size()];
    int[] candidateOfRow = new int[rows.size()];
    Arrays.fill(rowOfCandidate, -1);
    Arrays.fill(candidateOfRow, -1);
    for (boolean[][] allowed : preferences) {
      for (int r = 0; r < rows.size(); r++) {
        for (int c = 0; c < candidates.size() && candidateOfRow[r] < 0; c++) {
          if (allowed[r][c] && rowOfCandidate[c] < 0) {
            rowOfCandidate[c] = r;
            candidateOfRow[r] = c;
          }
        }
      }
    }
    boolean[][] applies = preferences.get(preferences.size() - 1);
    for (int r = 0; r < rows.size(); r++) {
      if (candidateOfRow[r] < 0) {
        augment(applies, rowOfCandidate, candidateOfRow, new boolean[candidates.size()], r);
      }
    }
    for (int r = 0; r < rows.size(); r++) {
      if (candidateOfRow[r] >= 0) {
        duplicates.put(rows.get(r).rowNumber(), candidates.get(candidateOfRow[r]).getId());
      }
    }
  }

  // Kuhn's augmenting path: the row takes a ledger row that is free, or whose row can move on to
  // another one. Each row already paired stays paired.
  private static boolean augment(
      boolean[][] applies, int[] rowOfCandidate, int[] candidateOfRow, boolean[] visited, int row) {
    for (int c = 0; c < rowOfCandidate.length; c++) {
      if (applies[row][c] && !visited[c]) {
        visited[c] = true;
        if (rowOfCandidate[c] < 0
            || augment(applies, rowOfCandidate, candidateOfRow, visited, rowOfCandidate[c])) {
          rowOfCandidate[c] = row;
          candidateOfRow[row] = c;
          return true;
        }
      }
    }
    return false;
  }

  // A row with a reference is the same booking as a row of another source, or one of its own
  // source that has no reference; a row of its own source with another reference is another one,
  // unless the two references are of different schemes: a CAMT statement's and a PDF template's
  // of one account (both DOCUMENT) never name a booking alike (#350).
  private static boolean fallbackApplies(
      CanonicalImportRow row, String source, ImportDuplicateCandidate candidate) {
    String externalId = row.externalId();
    return externalId == null
        || !source.equals(candidate.getSource())
        || candidate.getExternalId() == null
        || isCamtReference(externalId) != isCamtReference(candidate.getExternalId());
  }

  private static boolean isCamtReference(String externalId) {
    return externalId.startsWith(ImportBatchValues.CAMT_REFERENCE_PREFIX);
  }

  private static String key(CanonicalImportRow row) {
    // A foreign card purchase is booked in its original amount and currency (US-07-18).
    return key(
        row.bookingDate(),
        ImportLedgerRowService.ledgerAmount(row),
        ImportLedgerRowService.ledgerCurrency(row));
  }

  private static String key(ImportDuplicateCandidate candidate) {
    return key(candidate.getBookingDate(), candidate.getAmount(), candidate.getCurrency());
  }

  private static String key(LocalDate date, BigDecimal amount, String currency) {
    return String.join(
        String.valueOf(KEY_SEPARATOR),
        date.toString(),
        amount.stripTrailingZeros().toPlainString(),
        currency);
  }
}
