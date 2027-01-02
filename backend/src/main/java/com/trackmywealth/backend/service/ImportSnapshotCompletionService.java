package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.ImportSnapshotHolding;
import com.trackmywealth.backend.dto.ImportSnapshotPlan;
import com.trackmywealth.backend.dto.ImportSnapshotValues;
import com.trackmywealth.backend.dto.ReconciliationResultValues;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.AccountSnapshot;
import com.trackmywealth.backend.entity.ImportBatch;
import com.trackmywealth.backend.entity.ReconciliationResult;
import com.trackmywealth.backend.entity.Security;
import com.trackmywealth.backend.entity.SnapshotForeignCash;
import com.trackmywealth.backend.entity.SnapshotHolding;
import com.trackmywealth.backend.error.ApiException;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.repository.AccountSnapshotRepository;
import com.trackmywealth.backend.repository.ImportBatchRepository;
import com.trackmywealth.backend.repository.ReconciliationResultRepository;
import com.trackmywealth.backend.repository.SecurityRepository;
import com.trackmywealth.backend.repository.SnapshotForeignCashRepository;
import com.trackmywealth.backend.repository.SnapshotHoldingRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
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

/**
 * US-07-31 (#366): an imported ({@code DOCUMENT}) snapshot is completed part by part. It has two
 * parts, its cash balances and its holdings; a statement of the same account and date meets it part
 * by part. Cash is compared currency by currency:
 *
 * <ul>
 *   <li>a part the snapshot lacks and the statement holds is <b>added</b>;
 *   <li>a part both hold and agree on is kept - a balance of the same amount, holdings of the same
 *       securities in the same quantities (reported prices and values may differ in rounding
 *       between a PDF and a spreadsheet of one date: the snapshot's stay);
 *   <li>a part both hold and disagree on is a <b>conflict</b>, never overwritten.
 * </ul>
 *
 * <p>A position's cost basis (US-15-08) is part of the holdings: a statement that agrees on them
 * and has the cost basis of a held position that lacks one adds the part {@code COST_BASIS} - the
 * cost basis of those positions only, never over one the snapshot holds. So an earlier statement
 * imported again, once its template reads the cost basis, fills the gap; the holding records the
 * batch that filled it ({@code cost_basis_import_batch_id}, V126) for a rollback to clear. A
 * reconciliation decision does not stand in the way of a completion that only fills cost bases:
 * results compare balances and quantities, which it leaves as they are.
 *
 * <p>The cost basis is stored as printed, in the position's currency. A statement prints no
 * account-currency cost (the cost at the purchase-date rate, #527), so a foreign position's {@code
 * cost_in_account_currency} stays empty, as for one entered without it: the position shows its gain
 * in its own currency and the depot total counts it apart, until the member adds that cost.
 *
 * <p>So a statement is {@code NEW} (no imported snapshot of the date), {@code COMPLETES} (adds a
 * part, conflicts in none), {@code ALREADY_RECORDED} (adds nothing, conflicts in nothing - a
 * duplicate) or {@code CONFLICTING}; {@code OUT_OF_RANGE} when the account's dates do not admit its
 * date, as for a snapshot recorded by hand. A {@code MANUAL} snapshot of the date is never met: the
 * sources stay apart (US-07-12).
 *
 * <p>Each part records the batch that contributed it ({@code balance_import_batch_id}, {@code
 * snapshot_holding.import_batch_id}, V105), so a rollback removes only its own parts ({@link
 * ImportStatementBalanceService#rollBack}). A snapshot on which a member's reconciliation decision
 * stands - on the account's newest balance, where it can still be reopened - is not completed (409
 * {@code IMPORT_SNAPSHOT_RECONCILIATION_DECIDED}); the preview names that result beforehand. A
 * final decision on an older balance ({@link ReconciliationHistoryService#isFinalized}) can never
 * be reopened, so it does not block: results compare a balance only, so the snapshot has its
 * balance already and the completion adds holdings, which no decision or adjusting entry covers.
 *
 * <p>Runs inside the caller's transaction, after the account's import lock and the batch's lock.
 */
@Service
public class ImportSnapshotCompletionService {

  private static final String SOURCE_DOCUMENT = "DOCUMENT";
  private static final int QUANTITY_SCALE = 10;
  private static final Set<String> DECIDED =
      Set.of(ReconciliationResultValues.ACCEPTED, ReconciliationResultValues.DISMISSED);

  private final AccountSnapshotRepository snapshotRepository;
  private final SnapshotHoldingRepository holdingRepository;
  private final SnapshotForeignCashRepository cashRepository;
  private final ReconciliationResultRepository resultRepository;
  private final SecurityRepository securityRepository;
  private final ImportBatchRepository batchRepository;
  private final ReconciliationService reconciliationService;
  private final BusinessDateService businessDates;
  private final Clock clock;

  public ImportSnapshotCompletionService(
      AccountSnapshotRepository snapshotRepository,
      SnapshotHoldingRepository holdingRepository,
      SnapshotForeignCashRepository cashRepository,
      ReconciliationResultRepository resultRepository,
      SecurityRepository securityRepository,
      ImportBatchRepository batchRepository,
      ReconciliationService reconciliationService,
      BusinessDateService businessDates,
      Clock clock) {
    this.snapshotRepository = snapshotRepository;
    this.holdingRepository = holdingRepository;
    this.cashRepository = cashRepository;
    this.resultRepository = resultRepository;
    this.securityRepository = securityRepository;
    this.batchRepository = batchRepository;
    this.reconciliationService = reconciliationService;
    this.businessDates = businessDates;
    this.clock = clock;
  }

  /**
   * What committing a statement of {@code date} would do now (see the class comment).
   *
   * @param balance the statement's balance in the account's currency, {@code null} for none
   * @param foreignCash the statement's other cash balances, totalled by reported currency
   * @param holdings the statement's resolved positions by security, empty for none
   * @param holdingsKnown whether every position resolved: unless they all did, the holdings are not
   *     compared (a position resolving later may be the one the snapshot holds)
   */
  public ImportSnapshotPlan plan(
      Account account,
      LocalDate date,
      BigDecimal balance,
      Map<String, BigDecimal> foreignCash,
      Map<UUID, BigDecimal> holdings,
      boolean holdingsKnown) {
    return plan(account, date, balance, foreignCash, holdings, Map.of(), holdingsKnown);
  }

  /**
   * As {@link #plan(Account, LocalDate, BigDecimal, Map, Map, boolean)}, for a statement that also
   * prints the cost basis of positions (US-15-08).
   *
   * @param costBases the statement's cost basis by security, for the positions that print one
   */
  public ImportSnapshotPlan plan(
      Account account,
      LocalDate date,
      BigDecimal balance,
      Map<String, BigDecimal> foreignCash,
      Map<UUID, BigDecimal> holdings,
      Map<UUID, BigDecimal> costBases,
      boolean holdingsKnown) {
    if (!withinAccountDates(account, date)) {
      return new ImportSnapshotPlan(ImportSnapshotValues.OUT_OF_RANGE, null, List.of(), List.of());
    }
    List<String> parts = new ArrayList<>();
    if (balance != null || !foreignCash.isEmpty()) {
      parts.add(ImportSnapshotValues.PART_BALANCE);
    }
    if (!holdings.isEmpty()) {
      parts.add(ImportSnapshotValues.PART_HOLDINGS);
    }
    Optional<AccountSnapshot> found = existing(account, date);
    if (found.isEmpty()) {
      return new ImportSnapshotPlan(ImportSnapshotValues.NEW, null, parts, List.of());
    }
    AccountSnapshot snapshot = found.get();
    List<SnapshotHolding> held = holdingRepository.findBySnapshotId(snapshot.getId());
    List<String> adds = new ArrayList<>();
    List<ImportSnapshotPlan.Conflict> conflicts = new ArrayList<>();
    if (balance != null) {
      if (snapshot.getBalance() == null) {
        adds.add(ImportSnapshotValues.PART_BALANCE);
      } else if (snapshot.getBalance().compareTo(balance) != 0) {
        conflicts.add(
            new ImportSnapshotPlan.Conflict(
                ImportSnapshotValues.PART_BALANCE,
                null,
                null,
                null,
                snapshot.getBalance(),
                balance));
      }
    }
    if (!foreignCash.isEmpty()) {
      Map<String, BigDecimal> existingCash = existingCash(snapshot);
      boolean addsCash = false;
      for (Map.Entry<String, BigDecimal> line : foreignCash.entrySet()) {
        BigDecimal prior = existingCash.get(line.getKey());
        if (prior == null) {
          addsCash = true;
        } else if (prior.compareTo(line.getValue()) != 0) {
          conflicts.add(
              new ImportSnapshotPlan.Conflict(
                  ImportSnapshotValues.PART_BALANCE,
                  null,
                  null,
                  null,
                  prior,
                  line.getValue(),
                  line.getKey()));
        }
      }
      if (addsCash && !adds.contains(ImportSnapshotValues.PART_BALANCE)) {
        adds.add(ImportSnapshotValues.PART_BALANCE);
      }
    }
    if (!holdings.isEmpty()) {
      if (held.isEmpty()) {
        adds.add(ImportSnapshotValues.PART_HOLDINGS);
      } else if (holdingsKnown) {
        List<ImportSnapshotPlan.Conflict> differing = holdingConflicts(held, holdings);
        conflicts.addAll(differing);
        if (differing.isEmpty() && !fillableCostBases(held, costBases).isEmpty()) {
          adds.add(ImportSnapshotValues.PART_COST_BASIS);
        }
      }
    }
    String outcome;
    if (!conflicts.isEmpty()) {
      outcome = ImportSnapshotValues.CONFLICTING;
    } else if (!adds.isEmpty()) {
      outcome = ImportSnapshotValues.COMPLETES;
    } else {
      outcome = ImportSnapshotValues.ALREADY_RECORDED;
    }
    return new ImportSnapshotPlan(
        outcome,
        new ImportSnapshotPlan.Existing(
            snapshot.getId(),
            snapshot.getImportBatchId(),
            // A DOCUMENT snapshot from before V74 names no batch.
            Optional.ofNullable(snapshot.getImportBatchId())
                .flatMap(batchRepository::findById)
                .map(ImportBatch::getSourceFileName)
                .orElse(null),
            snapshot.getBalance(),
            held.size(),
            // A completion that only fills cost bases changes nothing a decision covers.
            ImportSnapshotValues.COMPLETES.equals(outcome) && fillsCostBasisOnly(adds)
                ? null
                : standingDecision(account, snapshot)
                    .map(ReconciliationResult::getId)
                    .orElse(null)),
        adds,
        conflicts);
  }

  // US-15-08: the completion adds the cost basis of held positions and nothing else.
  private static boolean fillsCostBasisOnly(List<String> adds) {
    return adds.equals(List.of(ImportSnapshotValues.PART_COST_BASIS));
  }

  /**
   * Records what {@code plan} - {@code NEW} or {@code COMPLETES}, planned in this transaction -
   * says: a new snapshot of the batch, or the parts it adds to the existing one. Reconciles the
   * account against its newest snapshot afterwards, unless only cost bases were filled.
   *
   * @return {@code RECORDED} or {@code COMPLETED}, for the batch's record
   * @throws ApiException 409 {@code IMPORT_SNAPSHOT_RECONCILIATION_DECIDED} when a decision stands
   *     on the snapshot to complete
   */
  public String commit(
      ImportBatch batch,
      Account account,
      LocalDate date,
      String currency,
      ImportSnapshotPlan plan,
      BigDecimal balance,
      Map<String, BigDecimal> foreignCash,
      List<ImportSnapshotHolding> holdings,
      UUID committedBy) {
    if (!plan.committable()) {
      throw new IllegalStateException(
          "Only a NEW or COMPLETES plan is committed: " + plan.outcome());
    }
    AccountSnapshot snapshot;
    String outcome;
    if (ImportSnapshotValues.NEW.equals(plan.outcome())) {
      snapshot = new AccountSnapshot();
      snapshot.setWorkspace(account.getWorkspace());
      snapshot.setAccount(account);
      snapshot.setSnapshotDate(date);
      snapshot.setCurrency(currency);
      snapshot.setSource(SOURCE_DOCUMENT);
      snapshot.setImportBatchId(batch.getId());
      snapshot.setCreatedBy(committedBy);
      if (balance != null) {
        snapshot.setImportedBalance(balance.setScale(FxRateService.MONEY_SCALE), batch.getId());
      }
      outcome = ImportSnapshotValues.RECORDED;
    } else {
      // The lock a reconciliation and a member's decision take first (US-25-03).
      snapshot =
          snapshotRepository
              .findForUpdate(plan.existing().id(), account.getId())
              .orElseThrow(() -> new IllegalStateException("The planned snapshot is gone."));
      if (!fillsCostBasisOnly(plan.adds())) {
        requireNoDecision(account, snapshot);
      }
      if (balance != null && snapshot.getBalance() == null) {
        snapshot.setImportedBalance(balance.setScale(FxRateService.MONEY_SCALE), batch.getId());
      }
      // Also when only holdings or foreign cash change: a member's view of it is outdated now.
      snapshot.markChanged(OffsetDateTime.now(clock).truncatedTo(ChronoUnit.MICROS), committedBy);
      outcome = ImportSnapshotValues.COMPLETED;
    }
    // Flushed: a concurrent snapshot of the date surfaces here as the unique index's 409.
    snapshot = snapshotRepository.saveAndFlush(snapshot);
    if (!foreignCash.isEmpty()) {
      storeNewCash(snapshot, batch.getId(), foreignCash);
    }
    boolean addsHoldings =
        ImportSnapshotValues.NEW.equals(plan.outcome())
            || plan.adds().contains(ImportSnapshotValues.PART_HOLDINGS);
    if (addsHoldings && !holdings.isEmpty()) {
      List<SnapshotHolding> rows = new ArrayList<>(holdings.size());
      for (ImportSnapshotHolding position : holdings) {
        SnapshotHolding holding = new SnapshotHolding();
        holding.setSnapshotId(snapshot.getId());
        holding.setSecurityId(position.securityId());
        holding.setQuantity(position.quantity().setScale(QUANTITY_SCALE));
        holding.setReported(
            position.price(),
            position.value().setScale(FxRateService.MONEY_SCALE),
            position.currency());
        // US-15-08: the cost basis as printed, in the position's currency; never estimated, and
        // no account-currency cost for a foreign one (see the class comment).
        BigDecimal costBasis = position.costBasis();
        if (costBasis != null) {
          holding.setReportedCostBasis(costBasis.setScale(FxRateService.MONEY_SCALE));
          holding.setReportedCostBasisCurrency(position.currency());
        }
        holding.setImportBatchId(batch.getId());
        rows.add(holding);
      }
      holdingRepository.saveAllAndFlush(rows);
    }
    if (plan.adds().contains(ImportSnapshotValues.PART_COST_BASIS)) {
      fillCostBases(snapshot, batch, holdings);
    }
    // A completion that only fills cost bases leaves the reconciliation as it is, as its rollback
    // does (ImportStatementBalanceService#rollBack).
    if (!fillsCostBasisOnly(plan.adds())) {
      reconciliationService.reconcileLatest(account, committedBy);
    }
    return outcome;
  }

  // US-15-08: the held positions whose statement gave no cost basis yet and now prints one.
  private static List<SnapshotHolding> fillableCostBases(
      List<SnapshotHolding> held, Map<UUID, BigDecimal> costBases) {
    return held.stream()
        .filter(ImportSnapshotCompletionService::takesCostBasis)
        .filter(holding -> costBases.containsKey(holding.getSecurityId()))
        .toList();
  }

  // #689: on a position a member corrected, the statement's own cost basis counts, not the
  // member's.
  private static boolean takesCostBasis(SnapshotHolding holding) {
    return holding.getStatementCostBasis() == null;
  }

  // US-15-08: sets the cost basis of each held position that has none, as the statement prints it,
  // in the position's currency; one the snapshot holds (imported or entered) is never overwritten.
  // A corrected position keeps the member's figures and gets it among the statement's (#689).
  private void fillCostBases(
      AccountSnapshot snapshot, ImportBatch batch, List<ImportSnapshotHolding> holdings) {
    Map<UUID, ImportSnapshotHolding> printed = new LinkedHashMap<>();
    for (ImportSnapshotHolding position : holdings) {
      if (position.costBasis() != null) {
        printed.putIfAbsent(position.securityId(), position);
      }
    }
    List<SnapshotHolding> filled = new ArrayList<>();
    for (SnapshotHolding holding : holdingRepository.findBySnapshotId(snapshot.getId())) {
      ImportSnapshotHolding position = printed.get(holding.getSecurityId());
      if (takesCostBasis(holding) && position != null) {
        // Only positions that print a cost basis are in printed.
        BigDecimal costBasis = Objects.requireNonNull(position.costBasis(), "costBasis");
        holding.fillStatementCostBasis(
            costBasis.setScale(FxRateService.MONEY_SCALE), position.currency(), batch.getId());
        filled.add(holding);
      }
    }
    holdingRepository.saveAllAndFlush(filled);
  }

  private Map<String, BigDecimal> existingCash(AccountSnapshot snapshot) {
    return cashRepository.findBySnapshotIdOrderByCurrency(snapshot.getId()).stream()
        .collect(
            Collectors.toMap(SnapshotForeignCash::getCurrency, SnapshotForeignCash::getAmount));
  }

  private void storeNewCash(AccountSnapshot snapshot, UUID batchId, Map<String, BigDecimal> cash) {
    Set<String> recordedCurrencies = existingCash(snapshot).keySet();
    List<SnapshotForeignCash> rows =
        cash.entrySet().stream()
            .filter(line -> !recordedCurrencies.contains(line.getKey()))
            .map(line -> new SnapshotForeignCash(snapshot, line.getKey(), line.getValue(), batchId))
            .toList();
    cashRepository.saveAllAndFlush(rows);
  }

  /**
   * 409 {@code IMPORT_SNAPSHOT_ALREADY_RECORDED} or {@code IMPORT_SNAPSHOT_CONFLICT} for a plan
   * that cannot be committed, carrying the snapshot and the differences, so a client needs no
   * second request to explain it.
   */
  public static ApiException refusal(ImportSnapshotPlan plan, String explanation) {
    boolean duplicate = ImportSnapshotValues.ALREADY_RECORDED.equals(plan.outcome());
    ApiException refused =
        new ApiException(
            duplicate
                ? ProblemCode.IMPORT_SNAPSHOT_ALREADY_RECORDED
                : ProblemCode.IMPORT_SNAPSHOT_CONFLICT,
            explanation);
    refused.getBody().setProperty("existingSnapshotId", plan.existing().id());
    if (!duplicate) {
      refused.getBody().setProperty("conflicts", plan.conflicts());
    }
    return refused;
  }

  /**
   * 409 {@code IMPORT_SNAPSHOT_RECONCILIATION_DECIDED} while a member's decision stands on the
   * snapshot (see the class comment).
   */
  void requireNoDecision(Account account, AccountSnapshot snapshot) {
    Optional<ReconciliationResult> decided = standingDecision(account, snapshot);
    if (decided.isEmpty()) {
      return;
    }
    ApiException exception =
        new ApiException(
            ProblemCode.IMPORT_SNAPSHOT_RECONCILIATION_DECIDED,
            "A reconciliation decision covers the snapshot of this date as it is; reopen it before"
                + " the snapshot changes.");
    exception.getBody().setProperty("reconciliationResultId", decided.get().getId());
    throw exception;
  }

  // A decision on the snapshot while it is the account's newest balance: one a newer balance has
  // overtaken is final (ReconciliationHistoryService#isFinalized) and can never be reopened.
  private Optional<ReconciliationResult> standingDecision(
      Account account, AccountSnapshot snapshot) {
    Optional<ReconciliationResult> decided =
        resultRepository.findBySnapshotId(snapshot.getId()).stream()
            .filter(result -> DECIDED.contains(result.getStatus()))
            .findFirst();
    if (decided.isEmpty()) {
      return decided;
    }
    return snapshotRepository
        .findLatestObserved(account.getId())
        .filter(newest -> newest.getId().equals(snapshot.getId()))
        .flatMap(newest -> decided);
  }

  private Optional<AccountSnapshot> existing(Account account, LocalDate date) {
    return snapshotRepository.findByAccountIdAndSnapshotDateAndSourceAndWithdrawnAtIsNull(
        account.getId(), date, SOURCE_DOCUMENT);
  }

  // Per security, in the snapshot's order then the statement's: a quantity only one side has, or
  // two that differ. Quantities compare by value (25 is 25.0000000000), and with what the
  // snapshot's own statement lists, not with a member's correction (#689).
  private List<ImportSnapshotPlan.Conflict> holdingConflicts(
      List<SnapshotHolding> held, Map<UUID, BigDecimal> statement) {
    Map<UUID, BigDecimal> snapshot = new LinkedHashMap<>();
    held.forEach(holding -> snapshot.put(holding.getSecurityId(), holding.getStatementQuantity()));
    Set<UUID> securities = new LinkedHashSet<>(snapshot.keySet());
    securities.addAll(statement.keySet());
    List<UUID> differing =
        securities.stream()
            .filter(
                id -> {
                  BigDecimal before = snapshot.get(id);
                  BigDecimal after = statement.get(id);
                  return before == null || after == null || before.compareTo(after) != 0;
                })
            .toList();
    if (differing.isEmpty()) {
      return List.of();
    }
    Map<UUID, Security> named =
        securityRepository.findAllById(differing).stream()
            .collect(Collectors.toMap(Security::getId, Function.identity()));
    return differing.stream()
        .map(
            id -> {
              Security security = named.get(id);
              return new ImportSnapshotPlan.Conflict(
                  ImportSnapshotValues.CONFLICT_HOLDING,
                  id,
                  security == null ? null : security.getIsin(),
                  security == null ? null : security.getDisplayName(),
                  snapshot.get(id),
                  statement.get(id));
            })
        .toList();
  }

  // As for a snapshot recorded by hand (AccountSnapshotService).
  private boolean withinAccountDates(Account account, LocalDate date) {
    return !date.isAfter(businessDates.today())
        && (account.getOpenedAt() == null || !date.isBefore(account.getOpenedAt()))
        && (account.getClosedAt() == null || !date.isAfter(account.getClosedAt()));
  }
}
