package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.AccountHistoryState;
import com.trackmywealth.backend.dto.AccountValuation;
import com.trackmywealth.backend.dto.CashFlowContribution;
import com.trackmywealth.backend.dto.HistoryScope;
import com.trackmywealth.backend.dto.HistoryWarning;
import com.trackmywealth.backend.dto.MultiCurrencyValuations;
import com.trackmywealth.backend.dto.PeriodReturn;
import com.trackmywealth.backend.dto.PeriodReturns;
import com.trackmywealth.backend.dto.PortfolioCapitalFlows;
import com.trackmywealth.backend.dto.PortfolioPeriodChange;
import com.trackmywealth.backend.dto.PortfolioPlacement;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.SignedAmounts;
import com.trackmywealth.backend.dto.ValueBasisValues;
import com.trackmywealth.backend.dto.ValueHistoryPeriod;
import com.trackmywealth.backend.dto.ValueHistoryResponse;
import com.trackmywealth.backend.dto.ValueHistoryResponse.Change;
import com.trackmywealth.backend.dto.ValueHistoryResponse.Point;
import com.trackmywealth.backend.dto.ValueHistoryResponse.SectionChange;
import com.trackmywealth.backend.dto.ValueHistorySnapshot;
import com.trackmywealth.backend.dto.ValueHistoryWarningValues;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Portfolio;
import com.trackmywealth.backend.entity.Workspace;
import com.trackmywealth.backend.repository.AccountHistoryStateRepository;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.ValueHistoryStartRepository;
import com.trackmywealth.backend.repository.WorkspaceRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.validation.CurrencyCodes;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.function.BiPredicate;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * US-11-06: historical valuation calculated entirely by the server. Uses the same dated account
 * valuation as the current balance, net worth and Portfolio View, including native-currency
 * conversion on each point's date. Missing values mark the entire history incomplete, never
 * disappear without an account-specific warning.
 */
@Service
public class ValueHistoryService {

  private static final String ACTIVE_STATUS = "ACTIVE";

  private final AccessControlService accessControlService;
  private final PortfolioLookupService portfolioLookupService;
  private final AccountLookupService accountLookupService;
  private final AccountCurrencyService accountCurrencyService;
  private final WorkspaceRepository workspaceRepository;
  private final AccountRepository accountRepository;
  private final AccountHistoryStateRepository accountHistoryStateRepository;
  private final AccountValuationService accountValuationService;
  private final AccountService accountService;
  private final BusinessDateService businessDateService;
  private final CashFlowService cashFlowService;
  private final ValueHistoryStartRepository historyStartRepository;
  private final PeriodReturnService periodReturnService;

  public ValueHistoryService(
      AccessControlService accessControlService,
      PortfolioLookupService portfolioLookupService,
      AccountLookupService accountLookupService,
      AccountCurrencyService accountCurrencyService,
      WorkspaceRepository workspaceRepository,
      AccountRepository accountRepository,
      AccountHistoryStateRepository accountHistoryStateRepository,
      AccountValuationService accountValuationService,
      AccountService accountService,
      BusinessDateService businessDateService,
      CashFlowService cashFlowService,
      ValueHistoryStartRepository historyStartRepository,
      PeriodReturnService periodReturnService) {
    this.accessControlService = accessControlService;
    this.portfolioLookupService = portfolioLookupService;
    this.accountLookupService = accountLookupService;
    this.accountCurrencyService = accountCurrencyService;
    this.workspaceRepository = workspaceRepository;
    this.accountRepository = accountRepository;
    this.accountHistoryStateRepository = accountHistoryStateRepository;
    this.accountValuationService = accountValuationService;
    this.accountService = accountService;
    this.businessDateService = businessDateService;
    this.cashFlowService = cashFlowService;
    this.historyStartRepository = historyStartRepository;
    this.periodReturnService = periodReturnService;
  }

  @Transactional(readOnly = true)
  public ValueHistoryResponse netWorthHistory(
      String periodParam, String requestedCurrency, AuthenticatedUserPrincipal actor) {
    UUID memberId = accessControlService.requireActingMember(actor);
    Workspace workspace =
        workspaceRepository
            .findById(actor.workspaceId())
            .orElseThrow(
                () -> accessControlService.denyAsNotFound(actor, "Workspace", actor.workspaceId()));
    String currency = CurrencyCodes.requestedOrDefault(requestedCurrency, workspace.getCurrency());
    List<Account> accounts =
        accessControlService.accountsWithAccess(
            memberId, accountRepository.findByWorkspaceId(actor.workspaceId()));
    return history(periodParam, currency, accounts, actor, HistoryScope.WORKSPACE, null);
  }

  @Transactional(readOnly = true)
  public ValueHistoryResponse accountHistory(
      UUID accountId,
      String periodParam,
      String requestedCurrency,
      AuthenticatedUserPrincipal actor) {
    Account account = accountLookupService.findAccountOrThrow(accountId, actor);
    accessControlService.requireAccountAccess(actor, account);
    String currency =
        CurrencyCodes.requestedOrDefault(
            requestedCurrency, accountCurrencyService.ownCurrency(account));
    return history(periodParam, currency, List.of(account), actor, HistoryScope.ACCOUNT, null);
  }

  @Transactional(readOnly = true)
  public ValueHistoryResponse sectionHistory(
      PortfolioSection section,
      String periodParam,
      String requestedCurrency,
      AuthenticatedUserPrincipal actor) {
    UUID memberId = accessControlService.requireActingMember(actor);
    Workspace workspace =
        workspaceRepository
            .findById(actor.workspaceId())
            .orElseThrow(
                () -> accessControlService.denyAsNotFound(actor, "Workspace", actor.workspaceId()));
    String currency = CurrencyCodes.requestedOrDefault(requestedCurrency, workspace.getCurrency());
    List<Account> visible =
        accessControlService.accountsWithAccess(
            memberId, accountRepository.findByWorkspaceId(actor.workspaceId()));
    Map<UUID, PortfolioPlacement> placements = accountService.portfolioPlacementsOf(visible);
    List<Account> accounts =
        visible.stream()
            .filter(account -> placements.get(account.getId()).section() == section)
            .toList();
    return history(periodParam, currency, accounts, actor, HistoryScope.ACCOUNTS, null);
  }

  @Transactional(readOnly = true)
  public ValueHistoryResponse portfolioHistory(
      UUID portfolioId, String periodParam, AuthenticatedUserPrincipal actor) {
    Portfolio portfolio = portfolioLookupService.findPortfolioOrThrow(portfolioId, actor);
    accessControlService.requirePortfolioAccess(actor, portfolio);
    // Historical membership is not the current portfolio assignment.
    List<Account> accounts =
        accessControlService.accountsWithAccess(
            accessControlService.requireActingMember(actor),
            accountRepository.findByWorkspaceId(actor.workspaceId()));
    return history(
        periodParam,
        portfolio.getPortfolioCurrency(),
        accounts,
        actor,
        HistoryScope.PORTFOLIO,
        portfolioId);
  }

  private ValueHistoryResponse history(
      String periodParam,
      String currency,
      List<Account> accounts,
      AuthenticatedUserPrincipal actor,
      HistoryScope scope,
      @Nullable UUID portfolioId) {
    boolean withSections = scope == HistoryScope.WORKSPACE;
    ValueHistoryPeriod period = ValueHistoryPeriod.parse(periodParam);
    LocalDate today = businessDateService.today();
    List<UUID> allIds = accounts.stream().map(Account::getId).toList();
    Map<UUID, LocalDate> firstEvidence = historyStartRepository.firstEvidence(allIds);
    Map<UUID, List<AccountHistoryState>> historyStates =
        scope == HistoryScope.ACCOUNT
            ? wholeLife(accounts)
            : accountHistoryStateRepository.historyFor(allIds);
    ZoneId zone = businessDateService.zone();
    // Scoped MAX windows follow the eligible accounts and their dated membership.
    LocalDate firstActivity =
        withSections
            ? historyStartRepository.firstActivity(actor.workspaceId(), null, today)
            : firstScopedActivity(accounts, portfolioId, firstEvidence, historyStates, zone, today);
    LocalDate from = period.start(today, firstActivity);
    Map<UUID, PortfolioPlacement> placements =
        withSections ? accountService.portfolioPlacementsOf(accounts) : Map.of();
    PeriodReturns returns =
        periodReturns(
            accounts, from, today, currency, portfolioId, firstEvidence, historyStates, placements);
    // #746: the 5Y chart starts at the first tracked day; the change keeps the whole period.
    LocalDate chartFrom =
        period.chartStart(
            from, today, Objects.requireNonNullElse(returns.total().from(), firstActivity));
    List<LocalDate> dates = period.dates(chartFrom, today);
    List<LocalDate> valuationDates = new ArrayList<>(dates);
    if (chartFrom.isAfter(from)) {
      valuationDates.add(0, from);
    }
    Map<LocalDate, Map<UUID, AccountValuation>> openingHistory =
        accountValuationService.historyFromOpeningBalances(accounts, currency, valuationDates);
    List<Point> points = new ArrayList<>(dates.size());
    Set<HistoryWarning> warnings = new TreeSet<>(HistoryWarning.ORDER);
    ValueHistorySnapshot first = null;
    ValueHistorySnapshot last = null;
    boolean complete = true;
    if (chartFrom.isAfter(from)) {
      // The change is measured from the period start even when the chart starts later.
      first =
          snapshot(
              onDate(
                  accounts,
                  from,
                  businessDateService.zone(),
                  firstEvidence,
                  historyStates,
                  portfolioId,
                  warnings),
              currency,
              from,
              placements,
              warnings,
              openingHistory.getOrDefault(from, Map.of()));
      complete = first.complete();
    }
    // Without a declared opening date, activity is evidence of existence but not proof
    // that values before the first observation were zero. Preserve the chart's missing-data
    // signal when the selected period extends into that uncertain interval.
    for (Account account : accounts) {
      if (account.getOpenedAt() == null) {
        LocalDate evidence = firstEvidence.get(account.getId());
        if (evidence != null
            && from.isBefore(evidence)
            && (portfolioId == null
                || affectsPortfolioBeforeEvidence(
                    account, portfolioId, from, evidence, historyStates, zone))) {
          warnings.add(
              new HistoryWarning(
                  ValueHistoryWarningValues.INCEPTION_UNCERTAIN,
                  account.getName() + ": inception before first activity is uncertain"));
          complete = false;
        }
      }
    }
    for (LocalDate date : dates) {
      List<Account> eligible =
          onDate(
              accounts,
              date,
              businessDateService.zone(),
              firstEvidence,
              historyStates,
              portfolioId,
              warnings);
      ValueHistorySnapshot snapshot =
          snapshot(
              eligible,
              currency,
              date,
              placements,
              warnings,
              openingHistory.getOrDefault(date, Map.of()));
      points.add(new Point(date, snapshot.value(), snapshot.estimated()));
      complete &= snapshot.complete();
      if (first == null) {
        first = snapshot;
      }
      last = snapshot;
    }
    if (warnings.stream()
        .anyMatch(w -> ValueHistoryWarningValues.LIFECYCLE_UNVERIFIED.equals(w.code()))) {
      complete = false;
    }
    ValueHistorySnapshot start = Objects.requireNonNull(first);
    ValueHistorySnapshot end = Objects.requireNonNull(last);
    List<UUID> accountIds = accounts.stream().map(Account::getId).toList();
    CashFlowContribution membership =
        membershipMovements(
            accounts, from, today, currency, portfolioId, firstEvidence, historyStates);
    complete &= membership.complete();
    warnings.addAll(membership.warnings());
    Change change;
    if (withSections) {
      CashFlowContribution contributions =
          cashFlowService.netContributions(accountIds, from.plusDays(1), today, currency);
      complete &= contributions.complete();
      warnings.addAll(contributions.warnings());
      change =
          change(
              start.value(),
              end.value(),
              contributions.complete() ? contributions.amount() : null,
              membership.complete() ? membership.amount() : null);
    } else {
      Map<UUID, Account> accountsById = new HashMap<>();
      for (Account account : accounts) {
        accountsById.put(account.getId(), account);
      }
      PortfolioCapitalFlows flows =
          cashFlowService.portfolioCapitalFlows(
              accountIds,
              from.plusDays(1),
              today,
              currency,
              (accountId, date) -> {
                Account account = accountsById.get(accountId);
                return account != null
                    && inScopeBefore(
                        account, date, zone, firstEvidence, historyStates, portfolioId);
              },
              (accountId, date) -> {
                Account account = accountsById.get(accountId);
                return account != null
                    && (inScopeBefore(
                            account, date, zone, firstEvidence, historyStates, portfolioId)
                        || includedOn(account, date, zone, historyStates, portfolioId));
              });
      complete &= flows.complete();
      warnings.addAll(flows.warnings());
      BigDecimal memberAmount = membership.amount();
      BigDecimal internalAmount = flows.capitalMovements();
      BigDecimal capitalMovements =
          flows.complete()
                  && membership.complete()
                  && memberAmount != null
                  && internalAmount != null
              ? internalAmount.add(memberAmount)
              : null;
      if (capitalMovements == null) {
        complete = false;
        warnings.add(
            new HistoryWarning(
                ValueHistoryWarningValues.CAPITAL_MOVEMENTS_UNAVAILABLE,
                scope == HistoryScope.PORTFOLIO
                    ? "Portfolio capital movement attribution unavailable."
                    : "Capital movement attribution unavailable."));
      }
      change =
          change(
              start.value(),
              end.value(),
              flows.complete() ? flows.contributions() : null,
              capitalMovements);
    }
    change = change.withReturn(returns.total());
    List<SectionChange> sections = new ArrayList<>();
    if (withSections) {
      for (PortfolioSection section : PortfolioSection.values()) {
        if (start.sections().containsKey(section) || end.sections().containsKey(section)) {
          sections.add(
              new SectionChange(
                  section,
                  change(
                          start.sections().getOrDefault(section, BigDecimal.ZERO),
                          end.sections().getOrDefault(section, BigDecimal.ZERO),
                          null)
                      .withReturn(returns.section(section))));
        }
      }
    }
    return new ValueHistoryResponse(
        currency,
        period.wireValue(),
        from,
        today,
        points,
        change,
        sections,
        complete,
        warnings.stream().map(HistoryWarning::message).distinct().sorted().toList(),
        warnings.stream().map(HistoryWarning::code).distinct().sorted().toList());
  }

  /**
   * #607: the period return of the history's scope and, with {@code placements}, of each section.
   * An account is in the scope on a day by its effective lifecycle and portfolio state then, as for
   * the chart; its inception is the one the chart uses. The chart also leaves an account out before
   * its inception; the return needs no such check, because every tracking start source is also
   * inception evidence ({@code firstEvidence}), so it reads no day before an account's inception.
   */
  private PeriodReturns periodReturns(
      List<Account> accounts,
      LocalDate from,
      LocalDate today,
      String currency,
      @Nullable UUID portfolioId,
      Map<UUID, LocalDate> firstEvidence,
      Map<UUID, List<AccountHistoryState>> historyStates,
      Map<UUID, PortfolioPlacement> placements) {
    ZoneId zone = businessDateService.zone();
    Map<UUID, Account> byId = byId(accounts);
    Map<UUID, PortfolioSection> sectionOf = new HashMap<>();
    placements.forEach((id, placement) -> sectionOf.put(id, placement.section()));
    return periodReturnService.returns(
        accounts,
        from,
        today,
        currency,
        inceptions(accounts, zone, firstEvidence),
        changeDays(accounts, zone, historyStates),
        (id, date) -> includedOn(byId.get(id), date, zone, historyStates, portfolioId),
        sectionOf);
  }

  private static Map<UUID, Account> byId(List<Account> accounts) {
    Map<UUID, Account> byId = new HashMap<>();
    accounts.forEach(account -> byId.put(account.getId(), account));
    return byId;
  }

  private static Map<UUID, LocalDate> inceptions(
      List<Account> accounts, ZoneId zone, Map<UUID, LocalDate> firstEvidence) {
    Map<UUID, LocalDate> inceptions = new HashMap<>();
    for (Account account : accounts) {
      LocalDate inception = inceptionDate(account, zone, firstEvidence.get(account.getId()));
      if (inception != null) {
        inceptions.put(account.getId(), inception);
      }
    }
    return inceptions;
  }

  // The business days each account's lifecycle or portfolio state changed.
  private static Map<UUID, List<LocalDate>> changeDays(
      List<Account> accounts, ZoneId zone, Map<UUID, List<AccountHistoryState>> historyStates) {
    Map<UUID, List<LocalDate>> changeDays = new HashMap<>();
    for (Account account : accounts) {
      changeDays.put(
          account.getId(),
          historyStates.getOrDefault(account.getId(), List.of()).stream()
              .map(state -> state.effectiveAt().atZoneSameInstant(zone).toLocalDate())
              .distinct()
              .toList());
    }
    return changeDays;
  }

  /**
   * A single account's own history covers its whole life: one active state, in its current
   * portfolio, replaces its dated lifecycle, so archiving never drops its value to zero there.
   */
  private static Map<UUID, List<AccountHistoryState>> wholeLife(List<Account> accounts) {
    Map<UUID, List<AccountHistoryState>> states = new HashMap<>();
    for (Account account : accounts) {
      states.put(
          account.getId(),
          List.of(
              new AccountHistoryState(
                  account.getId(),
                  account.getPortfolio().getId(),
                  ACTIVE_STATUS,
                  OffsetDateTime.ofInstant(Instant.EPOCH, ZoneOffset.UTC),
                  true)));
    }
    return states;
  }

  /**
   * An account's booking on {@code date} moves capital in or out of a portfolio or account scope
   * when the account was in it at the end of the day before. The value at an entry or exit is read
   * at the end of that day (see {@link #membershipMovements}), so it already holds that day's
   * bookings: a booking on the exit day counts as a flow, one on the entry or inception day does
   * not.
   */
  private static boolean inScopeBefore(
      Account account,
      LocalDate date,
      ZoneId zone,
      Map<UUID, LocalDate> firstEvidence,
      Map<UUID, List<AccountHistoryState>> historyStates,
      @Nullable UUID portfolioId) {
    LocalDate dayBefore = date.minusDays(1);
    LocalDate inception = inceptionDate(account, zone, firstEvidence.get(account.getId()));
    return inception != null
        && !dayBefore.isBefore(inception)
        && includedOn(account, dayBefore, zone, historyStates, portfolioId);
  }

  // In the scope on a day by its effective state then; the current state for pre-tracking data.
  private static boolean includedOn(
      Account account,
      LocalDate date,
      ZoneId zone,
      Map<UUID, List<AccountHistoryState>> historyStates,
      @Nullable UUID portfolioId) {
    AccountHistoryState state = stateOn(account, date, zone, historyStates);
    return state == null
        ? ACTIVE_STATUS.equals(account.getStatus())
            && (portfolioId == null || portfolioId.equals(account.getPortfolio().getId()))
        : ACTIVE_STATUS.equals(state.status())
            && (portfolioId == null || portfolioId.equals(state.portfolioId()));
  }

  /**
   * A portfolio row needs only its two period endpoints, never a 30-point chart. Calculate all
   * portfolios' endpoints in two batch valuation passes rather than 2 * portfolio count passes.
   */
  @Transactional(readOnly = true)
  public Map<UUID, PortfolioPeriodChange> monthlyChanges(
      Collection<Portfolio> portfolios, List<Account> accounts, LocalDate today) {
    if (portfolios.isEmpty()) {
      return Map.of();
    }
    LocalDate from = today.minusMonths(1);
    Set<String> currencies = new TreeSet<>();
    Set<UUID> portfolioIds = new HashSet<>();
    for (Portfolio portfolio : portfolios) {
      currencies.add(portfolio.getPortfolioCurrency());
      portfolioIds.add(portfolio.getId());
    }
    ZoneId zone = businessDateService.zone();
    List<UUID> ids = accounts.stream().map(Account::getId).toList();
    Map<UUID, LocalDate> firstEvidence = historyStartRepository.firstEvidence(ids);
    Map<UUID, List<AccountHistoryState>> historyStates =
        accountHistoryStateRepository.historyFor(ids);
    Map<UUID, List<Account>> atStartByPortfolio =
        accountsInPortfolios(
            onDate(accounts, from, zone, firstEvidence, historyStates, null, null),
            portfolioIds,
            from,
            zone,
            historyStates);
    Map<UUID, List<Account>> atEndByPortfolio =
        accountsInPortfolios(
            onDate(accounts, today, zone, firstEvidence, historyStates, null, null),
            portfolioIds,
            today,
            zone,
            historyStates);
    var start =
        accountValuationService.valueAllInCurrencies(
            atStartByPortfolio.values().stream().flatMap(List::stream).toList(), currencies, from);
    var end =
        accountValuationService.valueAllInCurrencies(
            atEndByPortfolio.values().stream().flatMap(List::stream).toList(), currencies, today);
    Map<UUID, PeriodReturn> returns =
        portfolioReturns(portfolios, accounts, from, today, zone, firstEvidence, historyStates);
    Map<UUID, PortfolioPeriodChange> result = new HashMap<>();
    for (Portfolio portfolio : portfolios) {
      UUID portfolioId = portfolio.getId();
      String currency = portfolio.getPortfolioCurrency();
      PeriodReturn periodReturn = returns.getOrDefault(portfolioId, PeriodReturn.NONE);
      List<AccountValuation> atStart =
          MultiCurrencyValuations.select(
              atStartByPortfolio.getOrDefault(portfolioId, List.of()).stream()
                  .map(Account::getId)
                  .toList(),
              start.byAccountIn(currency));
      List<AccountValuation> atEnd =
          MultiCurrencyValuations.select(
              atEndByPortfolio.getOrDefault(portfolioId, List.of()).stream()
                  .map(Account::getId)
                  .toList(),
              end.byAccountIn(currency));
      if (atStart.stream().anyMatch(v -> !v.valueKnown())
          || atEnd.stream().anyMatch(v -> !v.valueKnown())) {
        result.put(
            portfolioId,
            new PortfolioPeriodChange(
                "1M", from, null, null, periodReturn.percent(), periodReturn.from()));
        continue;
      }
      Change change = change(sum(atStart), sum(atEnd), null);
      result.put(
          portfolioId,
          new PortfolioPeriodChange(
              "1M",
              from,
              change.amount(),
              change.percent(),
              periodReturn.percent(),
              periodReturn.from()));
    }
    return Map.copyOf(result);
  }

  // #645: each portfolio's return, as its own 1M history response computes it, for all portfolios
  // in one batch per portfolio currency.
  private Map<UUID, PeriodReturn> portfolioReturns(
      Collection<Portfolio> portfolios,
      List<Account> accounts,
      LocalDate from,
      LocalDate today,
      ZoneId zone,
      Map<UUID, LocalDate> firstEvidence,
      Map<UUID, List<AccountHistoryState>> historyStates) {
    Map<UUID, Account> byId = byId(accounts);
    Map<UUID, String> currencies = new HashMap<>();
    Map<UUID, BiPredicate<UUID, LocalDate>> included = new HashMap<>();
    for (Portfolio portfolio : portfolios) {
      UUID portfolioId = portfolio.getId();
      currencies.put(portfolioId, portfolio.getPortfolioCurrency());
      included.put(
          portfolioId,
          (id, date) -> includedOn(byId.get(id), date, zone, historyStates, portfolioId));
    }
    return periodReturnService.scopeReturns(
        accounts,
        from,
        today,
        currencies,
        inceptions(accounts, zone, firstEvidence),
        changeDays(accounts, zone, historyStates),
        included);
  }

  private static Map<UUID, List<Account>> accountsInPortfolios(
      List<Account> eligible,
      Set<UUID> portfolioIds,
      LocalDate date,
      ZoneId zone,
      Map<UUID, List<AccountHistoryState>> historyStates) {
    Map<UUID, List<Account>> grouped = new HashMap<>();
    for (Account account : eligible) {
      UUID portfolioId = portfolioOfOnDate(account, date, zone, historyStates);
      if (portfolioIds.contains(portfolioId)) {
        grouped.computeIfAbsent(portfolioId, unused -> new ArrayList<>()).add(account);
      }
    }
    return grouped;
  }

  private ValueHistorySnapshot snapshot(
      List<Account> accounts,
      String currency,
      LocalDate asOf,
      Map<UUID, PortfolioPlacement> placements,
      Set<HistoryWarning> warnings,
      Map<UUID, AccountValuation> openingValues) {
    List<AccountValuation> valuations = new ArrayList<>();
    List<Account> otherAccounts = new ArrayList<>();
    for (Account account : accounts) {
      AccountValuation openingValue = openingValues.get(account.getId());
      if (openingValue == null) {
        otherAccounts.add(account);
      } else {
        valuations.add(openingValue);
      }
    }
    if (!otherAccounts.isEmpty()) {
      valuations.addAll(accountValuationService.valueAll(otherAccounts, currency, asOf));
    }
    boolean complete = true;
    boolean estimated = false;
    Map<PortfolioSection, BigDecimal> sections = new EnumMap<>(PortfolioSection.class);
    for (AccountValuation valuation : valuations) {
      valuation.warnings().forEach(code -> warnings.add(HistoryWarning.dataQuality(code)));
      if (!valuation.valueKnown()) {
        complete = false;
        warnings.add(
            new HistoryWarning(
                ValueHistoryWarningValues.VALUE_UNKNOWN, valuation.name() + ": value unknown"));
        continue;
      }
      String basis = valuation.valueBasis();
      LocalDate sourceDate = valuation.valueSourceDate();
      estimated |=
          sourceDate != null
              && sourceDate.isBefore(asOf)
              && (ValueBasisValues.LATEST_SNAPSHOT.equals(basis)
                  || ValueBasisValues.MANUAL_VALUATION.equals(basis)
                  || ValueBasisValues.LEDGER_FROM_STATEMENT_BALANCE.equals(basis));
      PortfolioPlacement placement = placements.get(valuation.accountId());
      if (placement != null) {
        sections.merge(placement.section(), SignedAmounts.of(valuation), BigDecimal::add);
      }
    }
    return new ValueHistorySnapshot(sum(valuations), complete, estimated, Map.copyOf(sections));
  }

  /**
   * An account changing portfolio or entering/leaving the tracked balance is a capital movement,
   * not a market gain/loss. Read its value at the effective transition date, rather than treating
   * the abrupt change in the chart as performance.
   */
  private CashFlowContribution membershipMovements(
      List<Account> accounts,
      LocalDate from,
      LocalDate to,
      String currency,
      @Nullable UUID portfolioId,
      Map<UUID, LocalDate> firstEvidence,
      Map<UUID, List<AccountHistoryState>> historyStates) {
    BigDecimal total = BigDecimal.ZERO;
    Set<HistoryWarning> warnings = new TreeSet<>(HistoryWarning.ORDER);
    boolean complete = true;
    ZoneId zone = businessDateService.zone();
    for (Account account : accounts) {
      List<AccountHistoryState> states = historyStates.getOrDefault(account.getId(), List.of());
      LocalDate inception = inceptionDate(account, zone, firstEvidence.get(account.getId()));
      if (inception != null && inception.isAfter(from) && !inception.isAfter(to)) {
        AccountHistoryState atInception = stateOn(account, inception, zone, historyStates);
        boolean included =
            atInception == null
                ? ACTIVE_STATUS.equals(account.getStatus())
                    && (portfolioId == null || portfolioId.equals(account.getPortfolio().getId()))
                : ACTIVE_STATUS.equals(atInception.status())
                    && (portfolioId == null || portfolioId.equals(atInception.portfolioId()));
        if (included) {
          AccountValuation initial = accountValuationService.valueIn(account, currency, inception);
          initial.warnings().forEach(code -> warnings.add(HistoryWarning.dataQuality(code)));
          if (initial.valueKnown()) {
            total = total.add(SignedAmounts.of(initial));
          } else {
            complete = false;
            warnings.add(
                new HistoryWarning(
                    ValueHistoryWarningValues.VALUE_UNKNOWN,
                    account.getName() + ": opening value unavailable"));
          }
        }
      }
      for (int i = 1; i < states.size(); i++) {
        AccountHistoryState before = states.get(i - 1);
        AccountHistoryState after = states.get(i);
        LocalDate day = after.effectiveAt().atZoneSameInstant(zone).toLocalDate();
        if (!day.isAfter(from) || day.isAfter(to)) {
          continue;
        }
        boolean beforeIncluded =
            ACTIVE_STATUS.equals(before.status())
                && (portfolioId == null || portfolioId.equals(before.portfolioId()));
        boolean afterIncluded =
            ACTIVE_STATUS.equals(after.status())
                && (portfolioId == null || portfolioId.equals(after.portfolioId()));
        if (beforeIncluded == afterIncluded) {
          continue;
        }
        AccountValuation value = accountValuationService.valueIn(account, currency, day);
        value.warnings().forEach(code -> warnings.add(HistoryWarning.dataQuality(code)));
        if (!value.valueKnown()) {
          complete = false;
          warnings.add(
              new HistoryWarning(
                  ValueHistoryWarningValues.VALUE_UNKNOWN,
                  account.getName() + ": value unknown at portfolio/lifecycle change"));
          continue;
        }
        BigDecimal signed = SignedAmounts.of(value);
        total = total.add(afterIncluded ? signed : signed.negate());
      }
    }
    return new CashFlowContribution(complete ? total : null, complete, List.copyOf(warnings));
  }

  /**
   * Financial inception may predate the account row when snapshots, transactions, or manual
   * valuations were entered with their historical dates.
   */
  private static @Nullable LocalDate inceptionDate(
      Account account, ZoneId zone, @Nullable LocalDate evidence) {
    LocalDate created =
        account.getCreatedAt() == null
            ? null
            : account.getCreatedAt().atZoneSameInstant(zone).toLocalDate();
    LocalDate inception = account.getOpenedAt() != null ? account.getOpenedAt() : created;
    return evidence != null && (inception == null || evidence.isBefore(inception))
        ? evidence
        : inception;
  }

  /**
   * The first date an account could have been included in the scope. With a portfolio filter,
   * activity before reassignment must not pull that portfolio's MAX window backward. For migrated
   * pre-tracking intervals, the baseline is our best available attribution and the normal history
   * warning exposes any uncertainty.
   */
  private static LocalDate firstScopedActivity(
      Collection<Account> accounts,
      @Nullable UUID portfolioId,
      Map<UUID, LocalDate> firstEvidence,
      Map<UUID, List<AccountHistoryState>> historyStates,
      ZoneId zone,
      LocalDate today) {
    LocalDate earliest = today;
    for (Account account : accounts) {
      LocalDate inception = inceptionDate(account, zone, firstEvidence.get(account.getId()));
      if (inception == null || inception.isAfter(today)) {
        continue;
      }
      if (inception.isBefore(earliest)
          && includedOn(account, inception, zone, historyStates, portfolioId)) {
        earliest = inception;
      }
      for (AccountHistoryState event : historyStates.getOrDefault(account.getId(), List.of())) {
        LocalDate date = event.effectiveAt().atZoneSameInstant(zone).toLocalDate();
        if (!date.isBefore(inception)
            && date.isBefore(earliest)
            && ACTIVE_STATUS.equals(event.status())
            && (portfolioId == null || portfolioId.equals(event.portfolioId()))) {
          earliest = date;
        }
      }
    }
    return earliest;
  }

  /**
   * An account from another portfolio cannot make a portfolio's entire history incomplete. Consider
   * only membership while the possibly-unobserved inception interval overlaps the requested window,
   * including an entry into the portfolio during that interval.
   */
  private static boolean affectsPortfolioBeforeEvidence(
      Account account,
      UUID portfolioId,
      LocalDate from,
      LocalDate evidence,
      Map<UUID, List<AccountHistoryState>> historyStates,
      ZoneId zone) {
    AccountHistoryState atStart = stateOn(account, from, zone, historyStates);
    if (atStart == null
        ? ACTIVE_STATUS.equals(account.getStatus())
            && portfolioId.equals(account.getPortfolio().getId())
        : ACTIVE_STATUS.equals(atStart.status()) && portfolioId.equals(atStart.portfolioId())) {
      return true;
    }
    for (AccountHistoryState state : historyStates.getOrDefault(account.getId(), List.of())) {
      LocalDate date = state.effectiveAt().atZoneSameInstant(zone).toLocalDate();
      if (!date.isBefore(from)
          && date.isBefore(evidence)
          && ACTIVE_STATUS.equals(state.status())
          && portfolioId.equals(state.portfolioId())) {
        return true;
      }
    }
    return false;
  }

  private static List<Account> onDate(
      Collection<Account> accounts,
      LocalDate date,
      ZoneId businessZone,
      Map<UUID, LocalDate> firstEvidence,
      Map<UUID, List<AccountHistoryState>> historyStates,
      @Nullable UUID portfolioId,
      @Nullable Set<HistoryWarning> warnings) {
    return accounts.stream()
        .filter(
            account -> {
              LocalDate inception =
                  inceptionDate(account, businessZone, firstEvidence.get(account.getId()));
              if (inception == null || date.isBefore(inception)) {
                return false;
              }
              AccountHistoryState state = stateOn(account, date, businessZone, historyStates);
              if (state == null) {
                // For pre-migration data without an event, preserve the current state but
                // do not pretend this reconstructed history is complete.
                if (warnings != null) {
                  warnings.add(
                      new HistoryWarning(
                          ValueHistoryWarningValues.LIFECYCLE_UNVERIFIED,
                          account.getName() + ": historical lifecycle state unavailable"));
                }
                return ACTIVE_STATUS.equals(account.getStatus())
                    && (portfolioId == null || portfolioId.equals(account.getPortfolio().getId()));
              }
              // A migration baseline is authoritative from its effective date onward;
              // only its pre-baseline reconstruction is unverified.
              if (!state.verified()
                  && date.isBefore(
                      state.effectiveAt().atZoneSameInstant(businessZone).toLocalDate())
                  && warnings != null) {
                warnings.add(
                    new HistoryWarning(
                        ValueHistoryWarningValues.LIFECYCLE_UNVERIFIED,
                        account.getName()
                            + ": portfolio and archive history before tracking"
                            + " may have been restated"));
              }
              return ACTIVE_STATUS.equals(state.status())
                  && (portfolioId == null || portfolioId.equals(state.portfolioId()));
            })
        .toList();
  }

  private static @Nullable UUID portfolioOfOnDate(
      Account account,
      LocalDate date,
      ZoneId zone,
      Map<UUID, List<AccountHistoryState>> historyStates) {
    AccountHistoryState state = stateOn(account, date, zone, historyStates);
    return state == null ? account.getPortfolio().getId() : state.portfolioId();
  }

  private static @Nullable AccountHistoryState stateOn(
      Account account,
      LocalDate date,
      ZoneId zone,
      Map<UUID, List<AccountHistoryState>> historyStates) {
    List<AccountHistoryState> events = historyStates.getOrDefault(account.getId(), List.of());
    if (events.isEmpty()) {
      return null;
    }
    AccountHistoryState asOf = events.get(0);
    for (AccountHistoryState event : events) {
      if (event.effectiveAt().atZoneSameInstant(zone).toLocalDate().isAfter(date)) {
        break;
      }
      asOf = event;
    }
    return asOf;
  }

  private static BigDecimal sum(Collection<AccountValuation> valuations) {
    BigDecimal sum = BigDecimal.ZERO;
    for (AccountValuation valuation : valuations) {
      if (valuation.valueKnown()) {
        sum = sum.add(SignedAmounts.of(valuation));
      }
    }
    return sum;
  }

  static Change change(BigDecimal from, BigDecimal to, BigDecimal contributions) {
    return change(from, to, contributions, BigDecimal.ZERO);
  }

  static Change change(
      BigDecimal from,
      BigDecimal to,
      @Nullable BigDecimal contributions,
      @Nullable BigDecimal capitalMovements) {
    BigDecimal amount = to.subtract(from);
    BigDecimal percent =
        from.signum() == 0
            ? null
            : amount.multiply(BigDecimal.valueOf(100)).divide(from.abs(), 2, RoundingMode.HALF_UP);
    return new Change(
        amount,
        percent,
        contributions,
        contributions == null || capitalMovements == null
            ? null
            : amount.subtract(contributions).subtract(capitalMovements),
        capitalMovements);
  }
}
