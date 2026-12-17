package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CashFlowContribution;
import com.trackmywealth.backend.dto.CashFlowResponse;
import com.trackmywealth.backend.dto.CashFlowResponse.CurrencyAmount;
import com.trackmywealth.backend.dto.CurrencyConversionResult;
import com.trackmywealth.backend.dto.DatedCashFlows;
import com.trackmywealth.backend.dto.HistoryWarning;
import com.trackmywealth.backend.dto.PortfolioCapitalFlows;
import com.trackmywealth.backend.dto.ValueHistoryWarningValues;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.SavingsRateMethodology;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.SavingsRateMethodologyRepository;
import com.trackmywealth.backend.repository.TransactionRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.validation.CurrencyCodes;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.function.BiPredicate;
import java.util.stream.Stream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * US-10-01 (replacing US-09-02's spending-only view): one month's cash flow, by booking date -
 * never a card's settlement date (FR-CC-009) - in four figures that never overlap
 * (FR-CF-001/002/003):
 *
 * <ul>
 *   <li><b>income</b> - {@code INCOME}, {@code INTEREST} and {@code DIVIDEND};
 *   <li><b>spending</b> - card purchases, withdrawals, expenses, fees and tax (consumption);
 *   <li><b>saving</b> - money moved from an account that does not count as saving into one that
 *       does ({@code counts_as_saving}, V41), less money moved back out; a transfer between two
 *       alike accounts is in no figure at all, and neither is a trade. The flag is read as it is
 *       now, not as it was when the money moved: changing an account's flag restates every month,
 *       like re-classifying the account. An endpoint that changes the flag must keep it so, or
 *       record the flag per transfer instead. US-10-02: a loan's repaid principal is saving when
 *       the workspace's methodology includes mortgage principal ({@code
 *       include_mortgage_principal}, the default) - the loan then counts as a saving account,
 *       whatever its own flag, so a payment from a current account adds the principal and one from
 *       a savings account moves money between two saving accounts; without it, the loan counts as
 *       no saving account, and a payment from savings takes the principal out of saving. The
 *       interest is an {@code EXPENSE}, so it is spending. US-07-21: an imported loan statement
 *       books the whole instalment onto the loan and charges interest and fees onto it; the saving
 *       is then the net debt reduction - the instalment less those charges;
 *   <li><b>pendingReview</b> - what awaits a member's decision before it can count anywhere: an
 *       unresolved card settlement, a proposed transfer pair, an unlinked transfer leg, a loan
 *       payment whose interest/principal split is unknown (US-10-02).
 * </ul>
 *
 * <p>Left out entirely: any row flagged an internal transfer (a card settlement or own-account
 * transfer, DM-05) except as saving; a voided row with its reversal (US-07-02); a soft-deleted row.
 * {@code complete} is {@code false} while anything is pending review, or while a converted figure
 * is unknown. The savings rate itself is US-10-05.
 *
 * <p>US-06-05: without a {@code currency}, each figure is given per original transaction currency.
 * With one, each figure is a single amount in that currency, every booking date converted at its
 * own rate (FR-CUR-011's realised-flow rule) - the database groups rows by booking date and source
 * currency first, so there is one rate lookup per date and currency, not per ledger row. Stored
 * amounts and currencies are never rewritten. A converted figure combines up to a month of daily
 * rates, so it carries the carried-forward and stale marks (any day) but no single rate or date
 * (decision on #224).
 *
 * <p>Every account of the caller's workspace contributes (US-03-06).
 */
@Service
public class CashFlowService {

  // Money out of an ordinary account (WITHDRAWAL, EXPENSE, TAX) or off a card
  // (CREDIT_CARD_PURCHASE), plus FEE (US-09-04): a disclosed foreign-transaction fee is a real cost
  // the member incurred, not folded into the purchase amount - the story's own purpose ("see the
  // true cost including any FX fee") is exactly this: it must show up in spending on its own. A
  // card payment typed EXPENSE or WITHDRAWAL is kept out again by settlement matching
  // (SettlementDetectionService), never here. REFUND offsets spending (US-07-18), not income.
  // US-10-01: what the workspace earns. A refund is not income (it undoes spending); a DEPOSIT is
  // money moved in, which is either a transfer or of unknown origin.
  private static final Set<String> INCOME_TYPES = Set.of("INCOME", "INTEREST", "DIVIDEND");

  private static final Set<String> SPENDING_TYPES =
      Set.of("CREDIT_CARD_PURCHASE", "WITHDRAWAL", "FEE", "EXPENSE", "TAX", "REFUND");

  // #607 (PO 2026-11-20): the period return's external flows. Interest, dividends and fees are
  // what the money earned or cost, so they are return, not flows; a DEPOSIT of unknown origin is
  // money entering, as a WITHDRAWAL is money leaving. TAX is a flow (a tax bill), except on an
  // account holding positions, where it is withholding tax or stamp duty on the investment.
  private static final Set<String> RETURN_INCOME_FLOW_TYPES = Set.of("INCOME", "DEPOSIT");

  private static final Set<String> RETURN_SPENDING_FLOW_TYPES =
      Set.of("CREDIT_CARD_PURCHASE", "WITHDRAWAL", "EXPENSE", "REFUND");

  private static final Set<String> TAX_TYPES = Set.of("TAX");

  private final AccessControlService accessControlService;
  private final AccountRepository accountRepository;
  private final TransactionRepository transactionRepository;
  private final FxRateService fxRateService;
  private final SavingsRateMethodologyRepository savingsRateMethodologyRepository;
  private final String fxDefaultSource;

  public CashFlowService(
      AccessControlService accessControlService,
      AccountRepository accountRepository,
      TransactionRepository transactionRepository,
      FxRateService fxRateService,
      SavingsRateMethodologyRepository savingsRateMethodologyRepository,
      @Value("${app.fx.default-source}") String fxDefaultSource) {
    this.accessControlService = accessControlService;
    this.accountRepository = accountRepository;
    this.transactionRepository = transactionRepository;
    this.fxRateService = fxRateService;
    this.savingsRateMethodologyRepository = savingsRateMethodologyRepository;
    this.fxDefaultSource = fxDefaultSource;
  }

  @Transactional(readOnly = true)
  public CashFlowResponse getCashFlow(
      YearMonth month, AuthenticatedUserPrincipal actor, String requestedCurrency) {
    // Who is asking before what they ask for, as in every other read taking a currency.
    UUID memberId = accessControlService.requireActingMember(actor);
    // null keeps every figure in its original transaction currencies.
    String targetCurrency = CurrencyCodes.requestedOrDefault(requestedCurrency, null);
    List<UUID> accountIds =
        accessControlService
            .accountsWithAccess(memberId, accountRepository.findByWorkspaceId(actor.workspaceId()))
            .stream()
            .map(Account::getId)
            .toList();
    if (accountIds.isEmpty()) {
      return new CashFlowResponse(
          month.toString(), List.of(), List.of(), List.of(), List.of(), true);
    }

    LocalDate from = month.atDay(1);
    LocalDate to = month.atEndOfMonth();
    // One query per figure, grouped by booking date and source currency. All of them sum signed,
    // cash-direction amounts (money out is negative), so a spend is the negated sum, saving is
    // money in less money back out, and a void's reversing row nets against its original. The
    // original-currency view sums these rows per currency, the converted view converts each day
    // at its own rate; both read the same queries, so their rules (settlements, proposed matches,
    // transfers) cannot drift apart.
    List<Object[]> income =
        transactionRepository.sumIncomeByDateAndCurrency(accountIds, INCOME_TYPES, from, to);
    List<Object[]> spending =
        negated(
            transactionRepository.sumSpendingByDateAndCurrency(
                accountIds, SPENDING_TYPES, from, to));
    List<Object[]> saving =
        Stream.of(
                transactionRepository.sumSavingMovementsByDateAndCurrency(
                    accountIds, true, from, to),
                negated(
                    transactionRepository.sumSavingMovementsByDateAndCurrency(
                        accountIds, false, from, to)),
                repaidPrincipalSaving(actor.workspaceId(), accountIds, from, to))
            .flatMap(List::stream)
            .toList();
    List<Object[]> pending =
        transactionRepository.sumPendingReviewByDateAndCurrency(accountIds, from, to);

    if (targetCurrency == null) {
      return new CashFlowResponse(
          month.toString(),
          perCurrency(income),
          perCurrency(spending),
          perCurrency(saving),
          perCurrency(pending),
          pending.isEmpty());
    }
    // Each booking date and source currency is converted once, at that day's rate.
    Map<LocalDate, Map<String, Optional<CurrencyConversionResult>>> rates = new HashMap<>();
    List<CurrencyAmount> convertedIncome = converted(income, targetCurrency, rates);
    List<CurrencyAmount> convertedSpending = converted(spending, targetCurrency, rates);
    List<CurrencyAmount> convertedSaving = converted(saving, targetCurrency, rates);
    List<CurrencyAmount> convertedPending = converted(pending, targetCurrency, rates);
    // PR-011: an unknown figure makes the month incomplete, as an unknown account value does for
    // net worth and the institution summary.
    boolean allKnown =
        Stream.of(convertedIncome, convertedSpending, convertedSaving, convertedPending)
            .flatMap(List::stream)
            .allMatch(CurrencyAmount::valueKnown);
    return new CashFlowResponse(
        month.toString(),
        convertedIncome,
        convertedSpending,
        convertedSaving,
        convertedPending,
        pending.isEmpty() && allKnown);
  }

  /**
   * US-11-06: net external contribution over an arbitrary inclusive range, using exactly the
   * income/spending rules of the monthly cash-flow endpoint. Internal transfers, card settlements,
   * voided/deleted entries and pending review are excluded by the shared repository queries.
   * Returns an unknown amount (not a misleading zero) if a historical FX rate is unavailable, and
   * marks results incomplete if the cash-flow pending-review rules find unresolved transactions.
   *
   * <p>The caller has already authorized the supplied account IDs. Only the contribution interval
   * is read, not each chart point; FX is resolved on every transaction booking date.
   */
  @Transactional(readOnly = true)
  public CashFlowContribution netContributions(
      List<UUID> accountIds, LocalDate from, LocalDate to, String currency) {
    if (accountIds.isEmpty() || from.isAfter(to)) {
      return new CashFlowContribution(BigDecimal.ZERO, true, List.of());
    }
    List<Object[]> income =
        transactionRepository.sumIncomeByDateAndCurrency(accountIds, INCOME_TYPES, from, to);
    List<Object[]> spending =
        transactionRepository.sumSpendingByDateAndCurrency(accountIds, SPENDING_TYPES, from, to);
    List<Object[]> pending =
        transactionRepository.sumPendingReviewByDateAndCurrency(accountIds, from, to);
    List<HistoryWarning> warnings = new ArrayList<>();
    if (!pending.isEmpty()) {
      warnings.add(
          new HistoryWarning(
              ValueHistoryWarningValues.ATTRIBUTION_PENDING_REVIEW,
              "Transactions are pending review; contribution attribution is incomplete."));
    }
    List<Object[]> all = Stream.concat(income.stream(), spending.stream()).toList();
    if (all.isEmpty()) {
      return new CashFlowContribution(BigDecimal.ZERO, pending.isEmpty(), warnings);
    }
    List<CurrencyAmount> converted = converted(all, currency, new HashMap<>());
    CurrencyAmount contribution = converted.get(0);
    if (!contribution.valueKnown()) {
      warnings.add(
          new HistoryWarning(
              ValueHistoryWarningValues.ATTRIBUTION_FX_UNAVAILABLE,
              "Currency conversion unavailable for contributions."));
    }
    return new CashFlowContribution(
        contribution.amount(), pending.isEmpty() && contribution.valueKnown(), warnings);
  }

  /**
   * Portfolio external contributions and internal capital movements. Aggregated per account and
   * booking date; {@code countsOnDate} selects the account days whose bookings count, by dated
   * membership, so moving an account today never moves its historical cash flows. The value history
   * counts a booking when the account was in the scope at the end of the day before, because entry
   * and exit values already hold that day's bookings. {@code pendingAffects} selects the account
   * days whose rows pending review make the attribution incomplete: also the entry day, whose
   * bookings are inside the entry value.
   */
  @Transactional(readOnly = true)
  public PortfolioCapitalFlows portfolioCapitalFlows(
      List<UUID> accountIds,
      LocalDate from,
      LocalDate to,
      String currency,
      BiPredicate<UUID, LocalDate> countsOnDate,
      BiPredicate<UUID, LocalDate> pendingAffects) {
    if (accountIds.isEmpty() || from.isAfter(to)) {
      return new PortfolioCapitalFlows(BigDecimal.ZERO, BigDecimal.ZERO, true, List.of());
    }
    List<Object[]> income =
        transactionRepository.sumHistoryIncomeByAccountDateCurrency(
            accountIds, INCOME_TYPES, from, to);
    List<Object[]> spending =
        transactionRepository.sumHistorySpendingByAccountDateCurrency(
            accountIds, SPENDING_TYPES, from, to);
    List<Object[]> internal =
        transactionRepository.sumHistoryInternalByAccountDateCurrency(accountIds, from, to);
    List<Object[]> pending =
        transactionRepository.sumHistoryPendingByAccountDateCurrency(accountIds, from, to);
    List<Object[]> externalRows =
        Stream.concat(income.stream(), spending.stream())
            .filter(row -> countsOnDate.test((UUID) row[0], (LocalDate) row[1]))
            .map(CashFlowService::withoutAccountId)
            .toList();
    List<Object[]> internalRows =
        internal.stream()
            .filter(row -> countsOnDate.test((UUID) row[0], (LocalDate) row[1]))
            .map(CashFlowService::withoutAccountId)
            .toList();
    boolean hasPending =
        pending.stream().anyMatch(row -> pendingAffects.test((UUID) row[0], (LocalDate) row[1]));
    Map<LocalDate, Map<String, Optional<CurrencyConversionResult>>> rates = new HashMap<>();
    List<CurrencyAmount> externalConverted = converted(externalRows, currency, rates);
    List<CurrencyAmount> internalConverted = converted(internalRows, currency, rates);
    BigDecimal contributions =
        externalConverted.isEmpty() ? BigDecimal.ZERO : externalConverted.get(0).amount();
    BigDecimal movements =
        internalConverted.isEmpty() ? BigDecimal.ZERO : internalConverted.get(0).amount();
    List<HistoryWarning> warnings = new ArrayList<>();
    if (hasPending) {
      warnings.add(
          new HistoryWarning(
              ValueHistoryWarningValues.ATTRIBUTION_PENDING_REVIEW,
              "Transactions are pending review; portfolio attribution is incomplete."));
    }
    boolean known =
        (externalConverted.isEmpty() || externalConverted.get(0).valueKnown())
            && (internalConverted.isEmpty() || internalConverted.get(0).valueKnown());
    if (!known) {
      warnings.add(
          new HistoryWarning(
              ValueHistoryWarningValues.ATTRIBUTION_FX_UNAVAILABLE,
              "Currency conversion unavailable for portfolio capital flows."));
    }
    return new PortfolioCapitalFlows(contributions, movements, !hasPending && known, warnings);
  }

  /**
   * #607: the period return's flows (see {@link DatedCashFlows}): external income and spending
   * without what the return counts as gain or loss (interest, dividends, fees, and tax on {@code
   * accountIds} not in {@code taxFlowAccountIds}), a deposit of unknown origin, internal-transfer
   * legs, and the rows pending review - otherwise with the same rules as {@link
   * #portfolioCapitalFlows}. Each account, date and currency is converted once, at that day's rate.
   * The caller has already authorized the accounts and decides which account days count.
   */
  @Transactional(readOnly = true)
  public DatedCashFlows datedFlows(
      List<UUID> accountIds,
      Collection<UUID> taxFlowAccountIds,
      LocalDate from,
      LocalDate to,
      String currency) {
    if (accountIds.isEmpty() || from.isAfter(to)) {
      return new DatedCashFlows(List.of(), List.of());
    }
    List<Object[]> taxFlows =
        taxFlowAccountIds.isEmpty()
            ? List.of()
            : transactionRepository.sumHistorySpendingByAccountDateCurrency(
                taxFlowAccountIds, TAX_TYPES, from, to);
    List<Object[]> rows =
        Stream.of(
                transactionRepository.sumHistoryIncomeByAccountDateCurrency(
                    accountIds, RETURN_INCOME_FLOW_TYPES, from, to),
                transactionRepository.sumHistorySpendingByAccountDateCurrency(
                    accountIds, RETURN_SPENDING_FLOW_TYPES, from, to),
                taxFlows,
                transactionRepository.sumHistoryInternalByAccountDateCurrency(accountIds, from, to))
            .flatMap(List::stream)
            .toList();
    Map<LocalDate, Map<String, Optional<CurrencyConversionResult>>> rates = new HashMap<>();
    List<DatedCashFlows.Flow> flows = new ArrayList<>(rows.size());
    for (Object[] row : rows) {
      LocalDate bookingDate = (LocalDate) row[1];
      Optional<CurrencyConversionResult> conversion =
          rates
              .computeIfAbsent(bookingDate, date -> new HashMap<>())
              .computeIfAbsent(
                  (String) row[2],
                  source ->
                      fxRateService.tryGetConversionRate(
                          source, currency, bookingDate, fxDefaultSource));
      flows.add(
          new DatedCashFlows.Flow(
              (UUID) row[0],
              bookingDate,
              conversion
                  .map(rate -> fxRateService.applyRate((BigDecimal) row[3], rate))
                  .orElse(null)));
    }
    List<DatedCashFlows.Flow> pending =
        transactionRepository.sumHistoryPendingByAccountDateCurrency(accountIds, from, to).stream()
            .map(row -> new DatedCashFlows.Flow((UUID) row[0], (LocalDate) row[1], null))
            .toList();
    return new DatedCashFlows(flows, pending);
  }

  private static Object[] withoutAccountId(Object... row) {
    return new Object[] {row[1], row[2], row[3]};
  }

  // US-10-02: with mortgage principal included, the loan is a saving account, so principal paid
  // from a non-saving account is saving; without it, principal paid out of a saving account is
  // money taken out of saving. Either way a payment between two alike accounts moves nothing; the
  // charges a loan statement books onto a loan come off a saving loan (US-07-21).
  private List<Object[]> repaidPrincipalSaving(
      UUID workspaceId, List<UUID> accountIds, LocalDate from, LocalDate to) {
    boolean includePrincipal =
        savingsRateMethodologyRepository
            .findById(workspaceId)
            .map(SavingsRateMethodology::isIncludeMortgagePrincipal)
            .orElse(SavingsRateMethodology.DEFAULT_INCLUDE_MORTGAGE_PRINCIPAL);
    List<Object[]> principal =
        transactionRepository.sumRepaidPrincipalByDateAndCurrency(
            accountIds, !includePrincipal, from, to);
    if (!includePrincipal) {
      return negated(principal);
    }
    // US-07-21: a loan statement charges interest and fees onto the loan; the saving is the net
    // debt reduction, so they come off (they are negative, so they are simply added).
    return Stream.concat(
            principal.stream(),
            transactionRepository.sumLoanChargesByDateAndCurrency(accountIds, from, to).stream())
        .toList();
  }

  // (booking date, currency, amount) rows summed per currency, in currency order; a currency that
  // nets to exactly zero is still shown, since money did move.
  private static List<CurrencyAmount> perCurrency(List<Object[]> rows) {
    Map<String, BigDecimal> byCurrency = new TreeMap<>();
    rows.forEach(row -> byCurrency.merge((String) row[1], (BigDecimal) row[2], BigDecimal::add));
    return byCurrency.entrySet().stream()
        .map(entry -> new CurrencyAmount(entry.getKey(), entry.getValue()))
        .toList();
  }

  // One figure in targetCurrency: unknown (never zero) when any contributing day has no rate, and
  // carried-forward or stale when any contributing day's rate is (PR-011).
  private List<CurrencyAmount> converted(
      List<Object[]> rows,
      String targetCurrency,
      Map<LocalDate, Map<String, Optional<CurrencyConversionResult>>> rates) {
    if (rows.isEmpty()) {
      return List.of();
    }
    BigDecimal amount = BigDecimal.ZERO;
    boolean valueKnown = true;
    boolean carriedForward = false;
    boolean stale = false;
    for (Object[] row : rows) {
      LocalDate bookingDate = (LocalDate) row[0];
      Optional<CurrencyConversionResult> conversion =
          rates
              .computeIfAbsent(bookingDate, date -> new HashMap<>())
              .computeIfAbsent(
                  (String) row[1],
                  source ->
                      fxRateService.tryGetConversionRate(
                          source, targetCurrency, bookingDate, fxDefaultSource));
      if (conversion.isEmpty()) {
        valueKnown = false;
        continue;
      }
      CurrencyConversionResult rate = conversion.get();
      amount = amount.add(fxRateService.applyRate((BigDecimal) row[2], rate));
      carriedForward |= rate.carriedForward();
      stale |= rate.stale();
    }
    return List.of(
        new CurrencyAmount(
            targetCurrency, valueKnown ? amount : null, valueKnown, carriedForward, stale));
  }

  private static List<Object[]> negated(List<Object[]> rows) {
    return rows.stream()
        .map(row -> new Object[] {row[0], row[1], ((BigDecimal) row[2]).negate()})
        .toList();
  }
}
