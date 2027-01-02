package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.AccountSnapshotResponse;
import com.trackmywealth.backend.dto.CorrectSnapshotHoldingRequest;
import com.trackmywealth.backend.dto.PagingValues;
import com.trackmywealth.backend.dto.RecordAccountSnapshotRequest;
import com.trackmywealth.backend.dto.ReplaceAccountSnapshotRequest;
import com.trackmywealth.backend.dto.SnapshotCashBalance;
import com.trackmywealth.backend.dto.SnapshotHoldingCorrectionResponse;
import com.trackmywealth.backend.dto.SnapshotHoldingRequest;
import com.trackmywealth.backend.dto.SnapshotHoldingResponse;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.AccountSnapshot;
import com.trackmywealth.backend.entity.Security;
import com.trackmywealth.backend.entity.SnapshotForeignCash;
import com.trackmywealth.backend.entity.SnapshotHolding;
import com.trackmywealth.backend.error.ApiException;
import com.trackmywealth.backend.error.ExistingResourceConflictException;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.repository.AccountSnapshotRepository;
import com.trackmywealth.backend.repository.SecurityRepository;
import com.trackmywealth.backend.repository.SnapshotForeignCashRepository;
import com.trackmywealth.backend.repository.SnapshotHoldingRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.validation.CurrencyCodes;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * US-25-01/FR-REC-006: manual snapshot entry - the balance, and for a position-holding account the
 * per-security quantities, typed in from a paper or PDF statement. A snapshot is an observation,
 * kept apart from the ledger (RULE-025); the reconciliation engine (US-25-02) compares the two.
 *
 * <p>Rules, all answered with 422 unless noted:
 *
 * <ul>
 *   <li>The date is not in the future ({@link BusinessDateService}) and lies within the account's
 *       {@code opened_at}/{@code closed_at}, where those are known.
 *   <li>Holdings only on an account that {@code holdsPositions}; the check uses the capability
 *       flag, never {@code account_type} ({@code ArchitectureTest}). A balance is required unless
 *       holdings are given - a depot statement may list positions only.
 *   <li>Each holding names an existing security-master record, at most once per snapshot.
 *   <li>A second {@code MANUAL} snapshot for the same account and date is a 409 carrying {@code
 *       existingSnapshotId}, so the client can offer "update today's snapshot" ({@link #replace})
 *       instead of failing silently.
 * </ul>
 *
 * <p>{@link #replace} fully replaces a {@code MANUAL} snapshot's balance and holdings and records
 * who changed it and when. A provider-reported snapshot (any other source) is never replaced: it is
 * the institution's statement, not the user's transcription of it (409). A member may correct
 * single positions of an imported one ({@link #correctHolding}, #689), which keeps the statement's
 * figures.
 *
 * <p>Reads and writes need access to the account (US-03-06). {@code is_opening_balance} is always
 * {@code false} for a snapshot recorded here. The account's opening balance (US-25-04) is a
 * snapshot too and is listed here, but only {@code OpeningBalanceService} writes it: replacing it
 * here is a 409, so its own rules (the earlier-transactions guard) cannot be bypassed.
 *
 * <p>The currency is the account's own ({@link AccountCurrencyService}) - for a credit card its
 * billing currency, which its ledger is summed in (V58).
 */
@Service
public class AccountSnapshotService {

  private static final String MANUAL = "MANUAL";
  private static final String DOCUMENT = "DOCUMENT";
  private static final String ACTIVE = "ACTIVE";
  private static final String WITHDRAWN = "This snapshot was withdrawn with its import.";
  private static final int MONEY_INTEGER_DIGITS = 16;
  // The column scales (V11): a write answers with the same 150.0000 a later read returns, not the
  // 150.00 the caller happened to send. Money uses FxRateService.MONEY_SCALE.
  private static final int QUANTITY_SCALE = 10;

  private final AccountLookupService accountLookupService;
  private final AccessControlService accessControlService;
  private final BusinessDateService businessDateService;
  private final AccountSnapshotRepository snapshotRepository;
  private final SnapshotHoldingRepository holdingRepository;
  private final SnapshotForeignCashRepository cashRepository;
  private final SecurityRepository securityRepository;
  private final VersionPreconditionService versionPreconditionService;
  private final AccountCurrencyService accountCurrencyService;
  private final ReconciliationService reconciliationService;
  private final Clock clock;

  public AccountSnapshotService(
      AccountLookupService accountLookupService,
      AccessControlService accessControlService,
      BusinessDateService businessDateService,
      AccountSnapshotRepository snapshotRepository,
      SnapshotHoldingRepository holdingRepository,
      SnapshotForeignCashRepository cashRepository,
      SecurityRepository securityRepository,
      VersionPreconditionService versionPreconditionService,
      AccountCurrencyService accountCurrencyService,
      ReconciliationService reconciliationService,
      Clock clock) {
    this.accountLookupService = accountLookupService;
    this.accessControlService = accessControlService;
    this.businessDateService = businessDateService;
    this.snapshotRepository = snapshotRepository;
    this.holdingRepository = holdingRepository;
    this.cashRepository = cashRepository;
    this.securityRepository = securityRepository;
    this.versionPreconditionService = versionPreconditionService;
    this.accountCurrencyService = accountCurrencyService;
    this.reconciliationService = reconciliationService;
    this.clock = clock;
  }

  @Transactional
  public AccountSnapshotResponse record(
      UUID accountId, RecordAccountSnapshotRequest request, AuthenticatedUserPrincipal actor) {
    Account account = accountLookupService.findAccountOrThrow(accountId, actor);
    accessControlService.requireAccountAccess(actor, account);
    String currency = accountCurrencyService.ownCurrency(account);
    Map<UUID, Security> securities =
        validate(
            account,
            request.snapshotDate(),
            request.balance(),
            request.holdings(),
            request.foreignCashBalances(),
            currency);
    List<String> costBasisCurrencies =
        costBasisCurrencies(request.holdings(), securities, currency, Map.of());

    snapshotRepository
        .findByAccountIdAndSnapshotDateAndSourceAndWithdrawnAtIsNull(
            accountId, request.snapshotDate(), MANUAL)
        .ifPresent(
            existing -> {
              throw new ExistingResourceConflictException(
                  existing.isOpeningBalance()
                      ? "The account's opening balance is dated this day. Choose another date, or"
                          + " update the opening balance instead."
                      : "A manual snapshot for this account and date already exists. Update it"
                          + " instead.",
                  "existingSnapshotId",
                  existing.getId());
            });

    AccountSnapshot snapshot = new AccountSnapshot();
    snapshot.setWorkspace(account.getWorkspace());
    snapshot.setAccount(account);
    snapshot.setSnapshotDate(request.snapshotDate());
    snapshot.setBalance(atScale(request.balance(), FxRateService.MONEY_SCALE));
    // Not client-supplied: always the account's own currency (V58 guards it as well).
    snapshot.setCurrency(currency);
    snapshot.setSource(MANUAL);
    snapshot.setCreatedBy(actor.userId());
    // flush, not a plain save: a concurrent duplicate's UNIQUE violation surfaces here, as a 409
    // from GlobalExceptionHandler, rather than at commit.
    snapshot = snapshotRepository.saveAndFlush(snapshot);

    List<SnapshotHolding> holdings =
        saveHoldings(snapshot.getId(), request.holdings(), costBasisCurrencies);
    List<SnapshotForeignCash> cash = saveCash(snapshot, request.foreignCashBalances());
    reconciliationService.reconcileLatest(account, actor.userId());
    return toResponse(snapshot, holdings, securities, cash);
  }

  @Transactional
  public AccountSnapshotResponse replace(
      UUID accountId,
      UUID snapshotId,
      ReplaceAccountSnapshotRequest request,
      Integer expectedVersion,
      AuthenticatedUserPrincipal actor) {
    AccountSnapshot snapshot = lockCurrent(accountId, snapshotId, expectedVersion, actor);
    Account account = snapshot.getAccount();
    if (!MANUAL.equals(snapshot.getSource())) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          "Only a manually entered snapshot can be updated; a provider-reported one is kept as"
              + " reported.");
    }
    if (snapshot.isOpeningBalance()) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          "This snapshot is the account's opening balance. Update it through"
              + " /api/v1/accounts/{accountId}/opening-balance.");
    }
    boolean replaceCash = request.foreignCashBalances() != null;
    List<SnapshotForeignCash> existingCash =
        replaceCash ? List.of() : cashRepository.findBySnapshotIdOrderByCurrency(snapshotId);
    List<SnapshotCashBalance> cashBalances =
        replaceCash ? request.foreignCashBalances() : cashBalances(existingCash);
    Map<UUID, Security> securities =
        validate(
            account,
            snapshot.getSnapshotDate(),
            request.balance(),
            request.holdings(),
            cashBalances,
            snapshot.getCurrency());
    List<String> costBasisCurrencies =
        costBasisCurrencies(
            request.holdings(),
            securities,
            snapshot.getCurrency(),
            unknownCurrencyCostBases(snapshotId));

    snapshot.setBalance(atScale(request.balance(), FxRateService.MONEY_SCALE));
    // TIMESTAMPTZ keeps microseconds; a Linux clock has nanoseconds. Truncate so this response
    // shows the same instant a later read returns.
    snapshot.setUpdatedAt(OffsetDateTime.now(clock).truncatedTo(ChronoUnit.MICROS));
    snapshot.setUpdatedBy(actor.userId());
    if (snapshot.getUnitsConfirmedAt() != null
        && !sameUnits(holdingRepository.findBySnapshotId(snapshotId), request.holdings())) {
      snapshot.withdrawUnitsConfirmation();
    }
    snapshot = snapshotRepository.saveAndFlush(snapshot);

    holdingRepository.deleteBySnapshotId(snapshotId);
    List<SnapshotHolding> holdings =
        saveHoldings(snapshotId, request.holdings(), costBasisCurrencies);
    List<SnapshotForeignCash> cash = existingCash;
    if (replaceCash) {
      cashRepository.deleteBySnapshotId(snapshotId);
      cash = saveCash(snapshot, cashBalances);
    }
    reconciliationService.reconcileLatest(account, actor.userId());
    return toResponse(snapshot, holdings, securities, cash);
  }

  /**
   * US-07-45: a member confirms that the units of a holdings snapshot match the broker, whoever
   * reported it. Confirming twice keeps the first confirmation. It covers the units only, so it
   * survives a replacement that leaves them as they are, e.g. one that adds a cost basis.
   *
   * @throws ResponseStatusException 422 for a snapshot without holdings, 409 for a withdrawn one
   */
  @Transactional
  public AccountSnapshotResponse confirmUnits(
      UUID accountId, UUID snapshotId, Integer expectedVersion, AuthenticatedUserPrincipal actor) {
    AccountSnapshot snapshot = lockCurrent(accountId, snapshotId, expectedVersion, actor);
    if (snapshot.getWithdrawnAt() != null) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, WITHDRAWN);
    }
    if (holdingRepository.findBySnapshotId(snapshotId).isEmpty()) {
      throw unprocessable("This snapshot has no holdings, so there are no units to confirm.");
    }
    if (snapshot.getUnitsConfirmedAt() == null) {
      snapshot.confirmUnits(
          OffsetDateTime.now(clock).truncatedTo(ChronoUnit.MICROS), actor.userId());
      snapshot = snapshotRepository.saveAndFlush(snapshot);
    }
    return toResponse(snapshot);
  }

  /** US-07-45: takes a confirmation back; without one, nothing changes. */
  @Transactional
  public AccountSnapshotResponse withdrawUnitsConfirmation(
      UUID accountId, UUID snapshotId, Integer expectedVersion, AuthenticatedUserPrincipal actor) {
    AccountSnapshot snapshot = lockCurrent(accountId, snapshotId, expectedVersion, actor);
    if (snapshot.getUnitsConfirmedAt() != null) {
      snapshot.withdrawUnitsConfirmation();
      snapshot = snapshotRepository.saveAndFlush(snapshot);
    }
    return toResponse(snapshot);
  }

  /**
   * #689: a member corrects the units or the cost basis of one imported position. The figures the
   * statement gave are kept: the position shows them, {@link #removeHoldingCorrection} brings them
   * back, and imports and rollbacks go on comparing them. A snapshot entered by hand is replaced
   * instead. The reconciliation compares a balance only, so it is not affected.
   *
   * @throws ResponseStatusException 409 for a snapshot that was not imported or is withdrawn, 404
   *     for a security it does not list, 422 for an incomplete or impossible correction
   * @throws ApiException 409 {@code ACCOUNT_ARCHIVED} on an archived account
   */
  @Transactional
  public AccountSnapshotResponse correctHolding(
      UUID accountId,
      UUID snapshotId,
      UUID securityId,
      CorrectSnapshotHoldingRequest request,
      Integer expectedVersion,
      AuthenticatedUserPrincipal actor) {
    AccountSnapshot snapshot = lockImported(accountId, snapshotId, expectedVersion, actor);
    SnapshotHolding holding = holdingOf(snapshot, securityId, actor);
    requireComplete(request, snapshot.getCurrency());
    BigDecimal before = holding.getQuantity();
    BigDecimal units =
        request.quantity() == null
            ? holding.getStatementQuantity()
            : atScale(request.quantity(), QUANTITY_SCALE);
    if (request.costBasis() == null && units.compareTo(holding.getStatementQuantity()) == 0) {
      // What the statement says is no correction.
      if (!holding.isCorrected()) {
        return toResponse(snapshot);
      }
      holding.removeCorrection();
    } else {
      holding.correct(
          units,
          valueOf(units, holding),
          OffsetDateTime.now(clock).truncatedTo(ChronoUnit.MICROS),
          actor.userId());
      if (request.costBasis() != null) {
        holding.enterCostBasis(
            atScale(request.costBasis(), FxRateService.MONEY_SCALE),
            request.costBasisCurrency(),
            atScale(request.costBasisInAccountCurrency(), FxRateService.MONEY_SCALE),
            Boolean.TRUE.equals(request.costBasisIsEstimated()));
      }
    }
    return saveCorrected(snapshot, holding, before, actor);
  }

  /** #689: back to what the statement says; without a correction, nothing changes. */
  @Transactional
  public AccountSnapshotResponse removeHoldingCorrection(
      UUID accountId,
      UUID snapshotId,
      UUID securityId,
      Integer expectedVersion,
      AuthenticatedUserPrincipal actor) {
    AccountSnapshot snapshot = lockImported(accountId, snapshotId, expectedVersion, actor);
    SnapshotHolding holding = holdingOf(snapshot, securityId, actor);
    if (!holding.isCorrected()) {
      return toResponse(snapshot);
    }
    BigDecimal before = holding.getQuantity();
    holding.removeCorrection();
    return saveCorrected(snapshot, holding, before, actor);
  }

  private AccountSnapshot lockImported(
      UUID accountId, UUID snapshotId, Integer expectedVersion, AuthenticatedUserPrincipal actor) {
    AccountSnapshot snapshot = lockCurrent(accountId, snapshotId, expectedVersion, actor);
    if (!ACTIVE.equals(snapshot.getAccount().getStatus())) {
      throw new ApiException(
          ProblemCode.ACCOUNT_ARCHIVED, "Cannot correct a position of an archived account.");
    }
    if (!DOCUMENT.equals(snapshot.getSource())) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT,
          "Only a position of an imported statement can be corrected; replace a snapshot entered by"
              + " hand instead.");
    }
    if (snapshot.getWithdrawnAt() != null) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, WITHDRAWN);
    }
    return snapshot;
  }

  private SnapshotHolding holdingOf(
      AccountSnapshot snapshot, UUID securityId, AuthenticatedUserPrincipal actor) {
    return holdingRepository
        .findBySnapshotIdAndSecurityId(snapshot.getId(), securityId)
        .orElseThrow(
            () -> accessControlService.denyAsNotFound(actor, "SnapshotHolding", securityId));
  }

  private static void requireComplete(CorrectSnapshotHoldingRequest request, String currency) {
    if (request.quantity() == null && request.costBasis() == null) {
      throw unprocessable("Send quantity, costBasis or both.");
    }
    if ((request.costBasis() == null) != (request.costBasisCurrency() == null)) {
      throw unprocessable("Send costBasis and costBasisCurrency together.");
    }
    if (Boolean.TRUE.equals(request.costBasisIsEstimated()) && request.costBasis() == null) {
      throw unprocessable("costBasisIsEstimated is only for a costBasis.");
    }
    if (request.costBasisInAccountCurrency() != null
        && (request.costBasis() == null || currency.equals(request.costBasisCurrency()))) {
      throw unprocessable(
          "costBasisInAccountCurrency is only for a cost basis in another currency than the"
              + " account's.");
    }
  }

  // The statement's value in proportion to the units. A price is not always per unit (a bond's is
  // in percent) and may be missing or rounded, so it is not multiplied.
  private static BigDecimal valueOf(BigDecimal units, SnapshotHolding holding) {
    BigDecimal value = holding.getStatementValue();
    BigDecimal listed = holding.getStatementQuantity();
    if (value == null || units.compareTo(listed) == 0) {
      return value;
    }
    if (listed.signum() <= 0) {
      throw unprocessable("The statement lists no units, so the value of others is unknown.");
    }
    BigDecimal corrected =
        value.multiply(units).divide(listed, FxRateService.MONEY_SCALE, RoundingMode.HALF_UP);
    if (corrected.precision() - corrected.scale() > MONEY_INTEGER_DIGITS) {
      throw unprocessable("The value of these units would be too large.");
    }
    return corrected;
  }

  private AccountSnapshotResponse saveCorrected(
      AccountSnapshot snapshot,
      SnapshotHolding holding,
      BigDecimal unitsBefore,
      AuthenticatedUserPrincipal actor) {
    holdingRepository.saveAndFlush(holding);
    snapshot.setUpdatedAt(OffsetDateTime.now(clock).truncatedTo(ChronoUnit.MICROS));
    snapshot.setUpdatedBy(actor.userId());
    if (unitsBefore.compareTo(holding.getQuantity()) != 0) {
      snapshot.withdrawUnitsConfirmation();
    }
    return toResponse(snapshotRepository.saveAndFlush(snapshot));
  }

  private static SnapshotHoldingCorrectionResponse correctionOf(SnapshotHolding holding) {
    return holding.isCorrected()
        ? new SnapshotHoldingCorrectionResponse(
            holding.getCorrectedAt(),
            holding.isCostBasisEntered(),
            holding.getStatementQuantity(),
            holding.getStatementValue(),
            holding.getStatementCostBasis(),
            holding.getStatementCostBasisCurrency())
        : null;
  }

  // The snapshot, locked, once access and then its version are checked (ADR 0004's order).
  private AccountSnapshot lockCurrent(
      UUID accountId, UUID snapshotId, Integer expectedVersion, AuthenticatedUserPrincipal actor) {
    Account account = accountLookupService.findAccountOrThrow(accountId, actor);
    accessControlService.requireAccountAccess(actor, account);
    AccountSnapshot snapshot =
        snapshotRepository
            .findForUpdate(snapshotId, accountId)
            .orElseThrow(
                () -> accessControlService.denyAsNotFound(actor, "AccountSnapshot", snapshotId));
    versionPreconditionService.requireCurrent(
        expectedVersion, snapshot.getVersion(), "account snapshot");
    return snapshot;
  }

  // Both list a security once (validated, and uq_snapshot_holding_security).
  private static boolean sameUnits(
      List<SnapshotHolding> stored, List<SnapshotHoldingRequest> requested) {
    Map<UUID, BigDecimal> units =
        stored.stream()
            .collect(
                Collectors.toMap(SnapshotHolding::getSecurityId, SnapshotHolding::getQuantity));
    return units.size() == requested.size()
        && requested.stream()
            .allMatch(
                holding -> {
                  BigDecimal held = units.get(holding.securityId());
                  return held != null && held.compareTo(holding.quantity()) == 0;
                });
  }

  /**
   * One page of the account's snapshots in the order {@code pageable} carries (by default newest
   * first). Snapshots on the same date are ordered by {@code id}, the tie-breaker every page ends
   * with (#473); their source no longer takes part in the order.
   */
  @Transactional(readOnly = true)
  public Page<AccountSnapshotResponse> list(
      UUID accountId, Pageable pageable, AuthenticatedUserPrincipal actor) {
    Account account = accountLookupService.findAccountOrThrow(accountId, actor);
    accessControlService.requireAccountAccess(actor, account);
    Page<AccountSnapshot> snapshots =
        snapshotRepository.findByAccountIdAndWithdrawnAtIsNull(
            accountId, PagingValues.requireBounded(pageable, "id"));
    if (snapshots.isEmpty()) {
      return snapshots.map(snapshot -> toResponse(snapshot, List.of(), Map.of(), List.of()));
    }
    // Batch child reads for the entire page.
    Map<UUID, List<SnapshotForeignCash>> cashBySnapshot =
        cashRepository
            .findBySnapshotIdInOrderByCurrency(
                snapshots.stream().map(AccountSnapshot::getId).toList())
            .stream()
            .collect(Collectors.groupingBy(SnapshotForeignCash::getSnapshotId));
    Map<UUID, List<SnapshotHolding>> holdingsBySnapshot =
        holdingRepository
            .findBySnapshotIdIn(snapshots.stream().map(AccountSnapshot::getId).toList())
            .stream()
            .collect(Collectors.groupingBy(SnapshotHolding::getSnapshotId));
    Map<UUID, Security> securities =
        securitiesById(
            holdingsBySnapshot.values().stream()
                .flatMap(List::stream)
                .map(SnapshotHolding::getSecurityId)
                .collect(Collectors.toSet()));
    return snapshots.map(
        snapshot ->
            toResponse(
                snapshot,
                holdingsBySnapshot.getOrDefault(snapshot.getId(), List.of()),
                securities,
                cashBySnapshot.getOrDefault(snapshot.getId(), List.of())));
  }

  @Transactional(readOnly = true)
  public AccountSnapshotResponse get(
      UUID accountId, UUID snapshotId, AuthenticatedUserPrincipal actor) {
    Account account = accountLookupService.findAccountOrThrow(accountId, actor);
    accessControlService.requireAccountAccess(actor, account);
    AccountSnapshot snapshot =
        snapshotRepository
            .findByIdAndAccountId(snapshotId, accountId)
            .orElseThrow(
                () -> accessControlService.denyAsNotFound(actor, "AccountSnapshot", snapshotId));
    return toResponse(snapshot);
  }

  private AccountSnapshotResponse toResponse(AccountSnapshot snapshot) {
    List<SnapshotHolding> holdings = holdingRepository.findBySnapshotId(snapshot.getId());
    return toResponse(
        snapshot,
        holdings,
        securitiesById(
            holdings.stream().map(SnapshotHolding::getSecurityId).collect(Collectors.toSet())),
        cashRepository.findBySnapshotIdOrderByCurrency(snapshot.getId()));
  }

  // Returns the referenced securities by id, for the response.
  private Map<UUID, Security> validate(
      Account account,
      LocalDate snapshotDate,
      BigDecimal balance,
      List<SnapshotHoldingRequest> holdings,
      List<SnapshotCashBalance> cash,
      String currency) {
    if (snapshotDate.isAfter(businessDateService.today())) {
      throw unprocessable("snapshotDate cannot be in the future.");
    }
    if (account.getOpenedAt() != null && snapshotDate.isBefore(account.getOpenedAt())) {
      throw unprocessable("snapshotDate cannot be before the account was opened.");
    }
    if (account.getClosedAt() != null && snapshotDate.isAfter(account.getClosedAt())) {
      throw unprocessable("snapshotDate cannot be after the account was closed.");
    }
    if (!holdings.isEmpty() && !account.isHoldsPositions()) {
      throw unprocessable("This account does not hold securities, so a snapshot has no holdings.");
    }
    if (!cash.isEmpty() && !account.isHoldsPositions()) {
      throw unprocessable(
          "Foreign cash balances are only supported for accounts that hold positions.");
    }
    if (balance == null && holdings.isEmpty() && cash.isEmpty()) {
      throw unprocessable("A snapshot needs a balance, foreign cash, or holdings.");
    }
    Set<String> cashCurrencies = new HashSet<>();
    for (SnapshotCashBalance line : cash) {
      if (!CurrencyCodes.isValid(line.currency())) {
        throw unprocessable("A foreign cash currency must be a valid ISO 4217 currency code.");
      }
      BigDecimal amount = line.amount();
      if (amount.scale() > FxRateService.MONEY_SCALE
          || (long) amount.precision() - amount.scale() > 16) {
        throw unprocessable(
            "A foreign cash amount needs up to 16 integer and 4 fractional digits.");
      }
      if (currency.equals(line.currency()) || !cashCurrencies.add(line.currency())) {
        throw unprocessable(
            "List each foreign cash currency once; use balance for the account currency.");
      }
    }

    Set<UUID> securityIds = new HashSet<>();
    for (SnapshotHoldingRequest holding : holdings) {
      if ((holding.reportedValue() == null) != (holding.reportedCurrency() == null)
          || (holding.reportedPrice() != null && holding.reportedValue() == null)) {
        throw unprocessable(
            "Report value and currency together, and only include price with a reported value.");
      }
      if (!securityIds.add(holding.securityId())) {
        throw unprocessable(
            "Security " + holding.securityId() + " is listed more than once; combine the lines.");
      }
    }
    Map<UUID, Security> securities = securitiesById(securityIds);
    if (securities.size() != securityIds.size()) {
      UUID unknown =
          securityIds.stream().filter(id -> !securities.containsKey(id)).findFirst().orElseThrow();
      throw unprocessable(
          "Security " + unknown + " does not exist. Create it first with POST /api/v1/securities.");
    }
    return securities;
  }

  /**
   * #527: the stored cost basis of each position of a snapshot whose cost basis currency is unknown
   * (a row from before V125), by security.
   */
  private Map<UUID, BigDecimal> unknownCurrencyCostBases(UUID snapshotId) {
    return holdingRepository.findBySnapshotId(snapshotId).stream()
        .filter(
            holding ->
                holding.getReportedCostBasis() != null
                    && holding.getReportedCostBasisCurrency() == null)
        .collect(
            Collectors.toMap(
                SnapshotHolding::getSecurityId,
                SnapshotHolding::getReportedCostBasis,
                (first, second) -> first));
  }

  /**
   * #527: the currency of each position's cost basis, in request order; null for a position without
   * one. A cost basis without a currency is in the account currency when the security or the
   * statement value is in it (PO 2026-11-14; the same rule V125 backfilled). A security's currency
   * that was only taken from a statement does not count (#779). A replace may send back unchanged a
   * cost basis whose currency is unknown ({@code unknownCurrencyCostBases}, by security): it stays
   * unknown. Otherwise nothing is guessed.
   *
   * @throws ApiException 400 {@code VALIDATION_FAILED} naming {@code
   *     holdings[i].reportedCostBasisCurrency} when the currency is missing and cannot default
   * @throws ResponseStatusException 422 for a cost basis currency or account-currency cost without
   *     a cost basis, or an account-currency cost beside a cost basis already in that currency
   */
  private List<String> costBasisCurrencies(
      List<SnapshotHoldingRequest> holdings,
      Map<UUID, Security> securities,
      String currency,
      Map<UUID, BigDecimal> unknownCurrencyCostBases) {
    Set<UUID> derivedCurrency =
        securities.isEmpty()
            ? Set.of()
            : securityRepository.findIdsWithDerivedCurrency(securities.keySet());
    List<String> currencies = new ArrayList<>(holdings.size());
    List<Map<String, String>> missing = new ArrayList<>();
    for (int index = 0; index < holdings.size(); index++) {
      SnapshotHoldingRequest holding = holdings.get(index);
      String given = holding.reportedCostBasisCurrency();
      if (holding.reportedCostBasis() == null) {
        if (given != null || holding.costBasisInAccountCurrency() != null) {
          throw unprocessable(
              "Report reportedCostBasisCurrency and costBasisInAccountCurrency only with"
                  + " reportedCostBasis.");
        }
        currencies.add(null);
        continue;
      }
      String resolved = given;
      if (resolved == null
          && (currency.equals(holding.reportedCurrency())
              || !derivedCurrency.contains(holding.securityId())
                  && currency.equals(
                      securities.get(holding.securityId()).getDenominationCurrency()))) {
        resolved = currency;
      }
      if (resolved == null && keepsUnknownCurrency(holding, unknownCurrencyCostBases)) {
        currencies.add(null);
        continue;
      }
      if (resolved == null) {
        missing.add(
            Map.of(
                "field",
                "holdings[" + index + "].reportedCostBasisCurrency",
                "message",
                "Give the currency of the cost basis: neither the security nor the value is in"
                    + " the account currency."));
      } else if (currency.equals(resolved) && holding.costBasisInAccountCurrency() != null) {
        throw unprocessable(
            "costBasisInAccountCurrency is only for a cost basis in another currency than the"
                + " account's.");
      }
      currencies.add(resolved);
    }
    if (!missing.isEmpty()) {
      ApiException exception =
          new ApiException(
              ProblemCode.VALIDATION_FAILED,
              "A cost basis needs its currency unless the security or its value is in the account"
                  + " currency.");
      exception.getBody().setProperty("errors", missing);
      throw exception;
    }
    return currencies;
  }

  /** An unchanged cost basis of unknown currency, sent back without one and without its cost. */
  private static boolean keepsUnknownCurrency(
      SnapshotHoldingRequest holding, Map<UUID, BigDecimal> unknownCurrencyCostBases) {
    BigDecimal stored = unknownCurrencyCostBases.get(holding.securityId());
    return stored != null
        && holding.costBasisInAccountCurrency() == null
        && stored.compareTo(holding.reportedCostBasis()) == 0;
  }

  private List<SnapshotHolding> saveHoldings(
      UUID snapshotId, List<SnapshotHoldingRequest> requests, List<String> costBasisCurrencies) {
    List<SnapshotHolding> holdings =
        IntStream.range(0, requests.size())
            .mapToObj(
                index -> {
                  SnapshotHoldingRequest request = requests.get(index);
                  SnapshotHolding holding = new SnapshotHolding();
                  holding.setSnapshotId(snapshotId);
                  holding.setSecurityId(request.securityId());
                  holding.setQuantity(atScale(request.quantity(), QUANTITY_SCALE));
                  holding.setReportedCostBasis(
                      atScale(request.reportedCostBasis(), FxRateService.MONEY_SCALE));
                  holding.setReportedCostBasisCurrency(costBasisCurrencies.get(index));
                  holding.setCostBasisInAccountCurrency(
                      atScale(request.costBasisInAccountCurrency(), FxRateService.MONEY_SCALE));
                  holding.setCostBasisEstimated(
                      Boolean.TRUE.equals(request.costBasisIsEstimated()));
                  holding.setReported(
                      request.reportedPrice(), request.reportedValue(), request.reportedCurrency());
                  return holding;
                })
            .toList();
    return holdingRepository.saveAllAndFlush(holdings);
  }

  private List<SnapshotForeignCash> saveCash(
      AccountSnapshot snapshot, List<SnapshotCashBalance> balances) {
    return cashRepository.saveAllAndFlush(
        balances.stream()
            .map(
                line ->
                    new SnapshotForeignCash(
                        snapshot,
                        line.currency(),
                        atScale(line.amount(), FxRateService.MONEY_SCALE),
                        null))
            .toList());
  }

  private Map<UUID, Security> securitiesById(Set<UUID> ids) {
    if (ids.isEmpty()) {
      return Map.of();
    }
    return securityRepository.findAllById(ids).stream()
        .collect(Collectors.toMap(Security::getId, Function.identity()));
  }

  private AccountSnapshotResponse toResponse(
      AccountSnapshot snapshot,
      List<SnapshotHolding> holdings,
      Map<UUID, Security> securities,
      List<SnapshotForeignCash> cash) {
    List<SnapshotHoldingResponse> holdingResponses =
        holdings.stream()
            .map(
                holding -> {
                  Security security = securities.get(holding.getSecurityId());
                  return new SnapshotHoldingResponse(
                      holding.getId(),
                      holding.getSecurityId(),
                      security.getIsin(),
                      security.getDisplayName(),
                      holding.getQuantity(),
                      holding.getReportedCostBasis(),
                      holding.getReportedCostBasisCurrency(),
                      holding.getCostBasisInAccountCurrency(),
                      holding.isCostBasisEstimated(),
                      holding.getReportedPrice(),
                      holding.getReportedValue(),
                      holding.getReportedCurrency(),
                      correctionOf(holding));
                })
            .sorted(
                Comparator.comparing(
                        SnapshotHoldingResponse::securityDisplayName,
                        Comparator.nullsLast(Comparator.naturalOrder()))
                    .thenComparing(SnapshotHoldingResponse::securityId))
            .toList();
    return new AccountSnapshotResponse(
        snapshot.getId(),
        snapshot.getAccount().getId(),
        snapshot.getSnapshotDate(),
        snapshot.getBalance(),
        snapshot.getCurrency(),
        snapshot.getSource(),
        snapshot.isOpeningBalance(),
        snapshot.getCreatedAt(),
        snapshot.getUpdatedAt(),
        snapshot.getUnitsConfirmedAt(),
        VersionPreconditionService.persistedVersion(snapshot.getVersion(), "account snapshot"),
        holdingResponses,
        cashBalances(cash));
  }

  private static List<SnapshotCashBalance> cashBalances(List<SnapshotForeignCash> cash) {
    return cash.stream()
        .map(line -> new SnapshotCashBalance(line.getCurrency(), line.getAmount()))
        .sorted(Comparator.comparing(SnapshotCashBalance::currency))
        .toList();
  }

  // The request's @Digits already caps the fraction at the column scale, so this never rounds.
  private static BigDecimal atScale(BigDecimal value, int scale) {
    return value == null ? null : value.setScale(scale);
  }

  private static ResponseStatusException unprocessable(String detail) {
    return new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, detail);
  }
}
