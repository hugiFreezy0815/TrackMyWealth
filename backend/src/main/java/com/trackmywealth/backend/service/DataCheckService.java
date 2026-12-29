package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.AccountValuation;
import com.trackmywealth.backend.dto.DataCheckKind;
import com.trackmywealth.backend.dto.DataCheckResponse;
import com.trackmywealth.backend.dto.DataChecksResponse;
import com.trackmywealth.backend.dto.KeyedCount;
import com.trackmywealth.backend.dto.MultiCurrencyValuations;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.ReportedAccountHoldings;
import com.trackmywealth.backend.dto.ResolvedDataCheckResponse;
import com.trackmywealth.backend.dto.StatementGap;
import com.trackmywealth.backend.dto.SuspectedDuplicate;
import com.trackmywealth.backend.dto.UnitsFinding;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.ImportBatch;
import com.trackmywealth.backend.entity.Security;
import com.trackmywealth.backend.entity.Workspace;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.ImportBatchRepository;
import com.trackmywealth.backend.repository.ReconciliationResultRepository;
import com.trackmywealth.backend.repository.SecurityRepository;
import com.trackmywealth.backend.repository.TransactionRepository;
import com.trackmywealth.backend.repository.WorkspaceRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * US-07-45 (S15): one list of everything that makes the workspace's figures uncertain.
 *
 * <p>It decides nothing twice: each check reads the figure or rule the rest of the API shows - the
 * accounts' valuations, the open reconciliation differences, the holdings import's unresolved
 * count, a security's completeness. Only the checks with no source of their own are worked out for
 * it, in {@link UnitsCheckService}, {@link StatementGapService} and {@link
 * TransactionRepository#findSuspectedDuplicates}. Nothing is stored: a check is gone once its cause
 * is.
 *
 * <p>The active accounts of the caller's workspace take part (US-03-06), read in batches, so the
 * number of queries does not grow with the accounts; only an open holdings import costs its own.
 */
@Service
public class DataCheckService {

  /** How long a settled balance difference stays in the resolved list. */
  static final int RESOLVED_DAYS = 30;

  private static final String ACTIVE = "ACTIVE";
  private static final String LIABILITY = "LIABILITY";

  private final AccessControlService accessControlService;
  private final WorkspaceRepository workspaceRepository;
  private final AccountRepository accountRepository;
  private final AccountService accountService;
  private final AccountValuationService accountValuationService;
  private final BusinessDateService businessDateService;
  private final ReconciliationResultRepository reconciliationResultRepository;
  private final ImportBatchRepository importBatchRepository;
  private final ImportHoldingsService importHoldingsService;
  private final SecurityRepository securityRepository;
  private final SecurityService securityService;
  private final CategorizationService categorizationService;
  private final TransactionRepository transactionRepository;
  private final UnitsCheckService unitsCheckService;
  private final StatementGapService statementGapService;
  private final Clock clock;

  public DataCheckService(
      AccessControlService accessControlService,
      WorkspaceRepository workspaceRepository,
      AccountRepository accountRepository,
      AccountService accountService,
      AccountValuationService accountValuationService,
      BusinessDateService businessDateService,
      ReconciliationResultRepository reconciliationResultRepository,
      ImportBatchRepository importBatchRepository,
      ImportHoldingsService importHoldingsService,
      SecurityRepository securityRepository,
      SecurityService securityService,
      CategorizationService categorizationService,
      TransactionRepository transactionRepository,
      UnitsCheckService unitsCheckService,
      StatementGapService statementGapService,
      Clock clock) {
    this.accessControlService = accessControlService;
    this.workspaceRepository = workspaceRepository;
    this.accountRepository = accountRepository;
    this.accountService = accountService;
    this.accountValuationService = accountValuationService;
    this.businessDateService = businessDateService;
    this.reconciliationResultRepository = reconciliationResultRepository;
    this.importBatchRepository = importBatchRepository;
    this.importHoldingsService = importHoldingsService;
    this.securityRepository = securityRepository;
    this.securityService = securityService;
    this.categorizationService = categorizationService;
    this.transactionRepository = transactionRepository;
    this.unitsCheckService = unitsCheckService;
    this.statementGapService = statementGapService;
    this.clock = clock;
  }

  @Transactional(readOnly = true)
  public DataChecksResponse getDataChecks(AuthenticatedUserPrincipal actor) {
    // 404 for a caller with no workspace membership, as every other workspace-scoped read.
    UUID memberId = accessControlService.requireActingMember(actor);
    Workspace workspace =
        workspaceRepository
            .findById(actor.workspaceId())
            .orElseThrow(
                () -> accessControlService.denyAsNotFound(actor, "Workspace", actor.workspaceId()));
    List<Account> visible =
        accessControlService.accountsWithAccess(
            memberId,
            accountRepository.findByWorkspaceIdAndStatusOrderByCreatedAtAsc(
                workspace.getId(), ACTIVE));
    if (visible.isEmpty()) {
      return new DataChecksResponse(List.of(), List.of());
    }
    Map<UUID, Account> accounts = new LinkedHashMap<>();
    visible.forEach(account -> accounts.put(account.getId(), account));

    Map<UUID, PortfolioSection> sections = new HashMap<>();
    accountService
        .portfolioPlacementsOf(visible)
        .forEach((accountId, placement) -> sections.put(accountId, placement.section()));

    List<DataCheckResponse> open = new ArrayList<>();
    open.addAll(balanceDifferences(accounts, sections));
    open.addAll(valueAndHoldings(accounts, sections, workspace.getCurrency()));
    open.addAll(unresolvedSecurities(accounts, workspace.getId()));
    open.addAll(uncategorised(accounts));
    open.addAll(units(accounts));
    open.addAll(statementGaps(accounts));
    open.addAll(suspectedDuplicates(accounts));
    // Stable: within a kind each source's order stays.
    open.sort(
        Comparator.comparing(DataCheckResponse::severity).thenComparing(DataCheckResponse::kind));
    return new DataChecksResponse(open, resolved(accounts));
  }

  private List<DataCheckResponse> balanceDifferences(
      Map<UUID, Account> accounts, Map<UUID, PortfolioSection> sections) {
    return reconciliationResultRepository.findOpenBalanceDifferences(accounts.keySet()).stream()
        .map(
            result -> {
              UUID accountId = result.getAccount().getId();
              return check(DataCheckKind.BALANCE_DIFFERS, accounts.get(accountId))
                  .affecting(sections.get(accountId))
                  .dated(result.getSnapshot().getSnapshotDate())
                  .difference(result.getDifferenceAmount(), result.getSnapshot().getCurrency())
                  .reconciliation(result.getId(), result.getProbableCause())
                  .build();
            })
        .toList();
  }

  // Everything the accounts' valuations and newest holdings statements tell, from one read.
  private List<DataCheckResponse> valueAndHoldings(
      Map<UUID, Account> accounts, Map<UUID, PortfolioSection> sections, String currency) {
    LocalDate today = businessDateService.today();
    MultiCurrencyValuations valuations =
        accountValuationService.valueAllIn(accounts.values(), List.of(currency), today);
    List<DataCheckResponse> checks = new ArrayList<>();
    for (AccountValuation valuation : valuations.in(currency)) {
      UUID accountId = valuation.accountId();
      if (!valuation.valueKnown()) {
        checks.add(
            check(DataCheckKind.VALUE_UNKNOWN, accounts.get(accountId))
                .affecting(sections.get(accountId))
                .build());
      } else if (accountValuationService.isSourceOutdated(valuation, today)) {
        // Not ValueStatus.STALE: an old exchange rate alone also makes a value STALE, but no member
        // can fix that, and an open balance difference hides an old statement behind UNRECONCILED.
        checks.add(
            check(DataCheckKind.VALUE_STALE, accounts.get(accountId))
                .dated(valuation.valueSourceDate())
                .build());
      }
    }
    Map<UUID, ReportedAccountHoldings> reported = valuations.reportedHoldings();
    Set<UUID> held = new HashSet<>();
    for (Account account : accounts.values()) {
      ReportedAccountHoldings holdings = reported.get(account.getId());
      if (holdings == null) {
        continue;
      }
      held.addAll(holdings.securityIds());
      addCostBasis(
          checks,
          DataCheckKind.COST_BASIS_MISSING,
          account,
          holdings.snapshotDate(),
          holdings.missingCostBasisSecurityIds());
      addCostBasis(
          checks,
          DataCheckKind.COST_BASIS_FOREIGN,
          account,
          holdings.snapshotDate(),
          holdings.foreignCostBasisSecurityIds());
    }
    checks.addAll(incompleteSecurities(held));
    return checks;
  }

  private static void addCostBasis(
      List<DataCheckResponse> checks,
      DataCheckKind kind,
      Account account,
      LocalDate statementDate,
      List<UUID> securityIds) {
    if (!securityIds.isEmpty()) {
      checks.add(
          check(kind, account)
              .dated(statementDate)
              .counting(securityIds.size())
              .securities(securityIds)
              .build());
    }
  }

  // One check per security, however many accounts hold it: its master data is filled in once.
  private List<DataCheckResponse> incompleteSecurities(Set<UUID> held) {
    List<Security> securities = securityRepository.findAllById(held);
    Map<UUID, List<String>> missing = securityService.missingFieldsOf(securities);
    return securities.stream()
        .filter(security -> missing.containsKey(security.getId()))
        .sorted(Comparator.comparing(Security::getDisplayName).thenComparing(Security::getId))
        .map(
            security ->
                DataCheckResponse.of(DataCheckKind.SECURITY_INCOMPLETE)
                    .security(security.getId(), security.getDisplayName())
                    .lackingFields(missing.get(security.getId()))
                    .build())
        .toList();
  }

  private List<DataCheckResponse> unresolvedSecurities(
      Map<UUID, Account> accounts, UUID workspaceId) {
    List<ImportBatch> batches = importBatchRepository.findOpenHoldingsImports(accounts.keySet());
    Map<UUID, Integer> unresolved =
        importHoldingsService.unresolvedCounts(
            workspaceId, batches.stream().map(ImportBatch::getId).toList());
    return batches.stream()
        .filter(batch -> unresolved.containsKey(batch.getId()))
        .map(
            batch ->
                check(DataCheckKind.SECURITY_UNRESOLVED, accounts.get(batch.getAccountId()))
                    .dated(batch.getHoldingsSnapshotDate())
                    .counting(unresolved.get(batch.getId()))
                    .importBatches(List.of(batch.getId()))
                    .build())
        .toList();
  }

  private List<DataCheckResponse> uncategorised(Map<UUID, Account> accounts) {
    Map<UUID, Long> counts =
        transactionRepository
            .countLiveByAccountInCategory(
                accounts.keySet(), categorizationService.uncategorizedCategoryId())
            .stream()
            .collect(Collectors.toMap(KeyedCount::key, KeyedCount::count));
    return accounts.values().stream()
        .filter(account -> counts.containsKey(account.getId()))
        .map(
            account ->
                check(DataCheckKind.UNCATEGORISED, account)
                    .counting(Math.toIntExact(counts.get(account.getId())))
                    .build())
        .toList();
  }

  private List<DataCheckResponse> units(Map<UUID, Account> accounts) {
    List<UnitsFinding> findings =
        unitsCheckService.findingsFor(
            accounts.values().stream()
                .filter(Account::isHoldsPositions)
                .map(Account::getId)
                .toList());
    Map<UUID, Security> securities =
        securityRepository
            .findAllById(findings.stream().map(UnitsFinding::securityId).distinct().toList())
            .stream()
            .collect(Collectors.toMap(Security::getId, Function.identity()));
    return findings.stream()
        .sorted(
            Comparator.comparing(UnitsFinding::newest, Comparator.reverseOrder())
                .thenComparing(UnitsFinding::accountId)
                .thenComparing(UnitsFinding::securityId))
        .map(
            finding ->
                check(finding.kind(), accounts.get(finding.accountId()))
                    .security(
                        finding.securityId(), securities.get(finding.securityId()).getDisplayName())
                    .dated(finding.newest())
                    .counting(finding.sales().size())
                    .lackingUnits(finding.missingUnits())
                    .transactions(finding.sales())
                    .build())
        .toList();
  }

  private List<DataCheckResponse> statementGaps(Map<UUID, Account> accounts) {
    Set<UUID> liabilities =
        accounts.values().stream()
            .filter(account -> LIABILITY.equals(account.getNature()))
            .map(Account::getId)
            .collect(Collectors.toSet());
    return statementGapService.gapsFor(accounts.keySet(), liabilities).stream()
        .sorted(
            Comparator.comparing(
                    (StatementGap gap) -> gap.later().closingDate(), Comparator.reverseOrder())
                .thenComparing(gap -> gap.later().importBatchId()))
        .map(
            gap ->
                check(DataCheckKind.STATEMENT_GAP, accounts.get(gap.later().accountId()))
                    .since(gap.earlier().closingDate())
                    .dated(gap.later().openingDate())
                    .difference(gap.unexplained(), gap.later().currency())
                    .importBatches(
                        List.of(gap.earlier().importBatchId(), gap.later().importBatchId()))
                    .build())
        .toList();
  }

  // One check per account; the query lists the newest booking first.
  private List<DataCheckResponse> suspectedDuplicates(Map<UUID, Account> accounts) {
    Map<UUID, List<SuspectedDuplicate>> byAccount =
        transactionRepository.findSuspectedDuplicates(accounts.keySet()).stream()
            .collect(Collectors.groupingBy(SuspectedDuplicate::getAccountId));
    return accounts.values().stream()
        .filter(account -> byAccount.containsKey(account.getId()))
        .map(
            account -> {
              List<SuspectedDuplicate> bookings = byAccount.get(account.getId());
              return check(DataCheckKind.DUPLICATE_SUSPECTED, account)
                  .dated(bookings.get(0).getBookingDate())
                  .counting(bookings.size())
                  .transactions(
                      bookings.stream()
                          .flatMap(booking -> Arrays.stream(booking.getTransactionIds().split(",")))
                          .map(UUID::fromString)
                          .toList())
                  .build();
            })
        .toList();
  }

  private List<ResolvedDataCheckResponse> resolved(Map<UUID, Account> accounts) {
    return reconciliationResultRepository
        .findBalanceDifferencesSettledSince(
            accounts.keySet(), OffsetDateTime.now(clock).minusDays(RESOLVED_DAYS))
        .stream()
        .map(
            result -> {
              Account account = accounts.get(result.getAccount().getId());
              return new ResolvedDataCheckResponse(
                  DataCheckKind.BALANCE_DIFFERS,
                  account.getId(),
                  account.getName(),
                  account.getPortfolio().getId(),
                  account.getPortfolio().getName(),
                  result.getSnapshot().getSnapshotDate(),
                  result.getDifferenceAmount(),
                  result.getSnapshot().getCurrency(),
                  result.getId(),
                  result.getStatus(),
                  result.getResolvedAt());
            })
        .toList();
  }

  private static DataCheckResponse.Builder check(DataCheckKind kind, Account account) {
    return DataCheckResponse.of(kind)
        .account(
            account.getId(),
            account.getName(),
            account.getPortfolio().getId(),
            account.getPortfolio().getName())
        .keepingTransactions(account.isHasTransactions());
  }
}
