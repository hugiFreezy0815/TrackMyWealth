package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CurrencyConversionResult;
import com.trackmywealth.backend.dto.HoldingWithOrderCost;
import com.trackmywealth.backend.dto.LargestRemainder;
import com.trackmywealth.backend.dto.MissingGainReason;
import com.trackmywealth.backend.dto.ReportedHoldingValue;
import com.trackmywealth.backend.dto.SecurityPositionResponse;
import com.trackmywealth.backend.dto.SecurityPositionsResponse;
import com.trackmywealth.backend.dto.ValueStatus;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Security;
import com.trackmywealth.backend.entity.Workspace;
import com.trackmywealth.backend.error.ApiException;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.SecurityRepository;
import com.trackmywealth.backend.repository.WorkspaceRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.validation.CurrencyCodes;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.BiFunction;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * US-15-13 (#696): what is held of each security across accounts, from the same newest holdings
 * statements as the account's own positions ({@link AccountPositionsService}). Every active account
 * that holds positions counts, a Pillar 3a like a depot (US-17-03).
 *
 * <p>Product owner, 2026-12-26: cost and gain are totalled only in a currency every account's cost
 * is known in. A cost is never converted at today's rate (#527), so without such a currency there
 * is no total gain, only the reason for it.
 */
@Service
public class SecurityPositionService {

  private static final String ACTIVE = "ACTIVE";

  private final AccessControlService accessControlService;
  private final AccountLookupService accountLookupService;
  private final AccountRepository accountRepository;
  private final WorkspaceRepository workspaceRepository;
  private final SecurityRepository securityRepository;
  private final AccountCurrencyService accountCurrencyService;
  private final AccountPositionsService accountPositionsService;
  private final FxRateService fxRateService;
  private final BusinessDateService businessDateService;
  private final String fxSource;

  public SecurityPositionService(
      AccessControlService accessControlService,
      AccountLookupService accountLookupService,
      AccountRepository accountRepository,
      WorkspaceRepository workspaceRepository,
      SecurityRepository securityRepository,
      AccountCurrencyService accountCurrencyService,
      AccountPositionsService accountPositionsService,
      FxRateService fxRateService,
      BusinessDateService businessDateService,
      @Value("${app.fx.default-source}") String fxSource) {
    this.accessControlService = accessControlService;
    this.accountLookupService = accountLookupService;
    this.accountRepository = accountRepository;
    this.workspaceRepository = workspaceRepository;
    this.securityRepository = securityRepository;
    this.accountCurrencyService = accountCurrencyService;
    this.accountPositionsService = accountPositionsService;
    this.fxRateService = fxRateService;
    this.businessDateService = businessDateService;
    this.fxSource = fxSource;
  }

  @Transactional(readOnly = true)
  public SecurityPositionsResponse getPositions(
      @Nullable UUID accountId,
      @Nullable String requestedCurrency,
      AuthenticatedUserPrincipal actor) {
    List<Account> accounts = accountsInScope(accountId, actor);
    return positionsOf(accounts, displayCurrency(requestedCurrency, actor));
  }

  /** The one account asked for, or every active account of the workspace that holds positions. */
  List<Account> accountsInScope(@Nullable UUID accountId, AuthenticatedUserPrincipal actor) {
    if (accountId != null) {
      Account account = accountLookupService.findAccountOrThrow(accountId, actor);
      accessControlService.requireAccountAccess(actor, account);
      if (!account.isHoldsPositions()) {
        throw new ApiException(
            ProblemCode.POSITIONS_NOT_APPLICABLE, "This account does not hold positions.");
      }
      return List.of(account);
    }
    UUID memberId = accessControlService.requireActingMember(actor);
    return accessControlService
        .accountsWithAccess(
            memberId,
            accountRepository.findByWorkspaceIdAndStatusOrderByCreatedAtAsc(
                actor.workspaceId(), ACTIVE))
        .stream()
        .filter(Account::isHoldsPositions)
        .toList();
  }

  /** The currency asked for, else the workspace's. Only after the caller's access is checked. */
  String displayCurrency(@Nullable String requested, AuthenticatedUserPrincipal actor) {
    Workspace workspace =
        workspaceRepository
            .findById(actor.workspaceId())
            .orElseThrow(() -> new IllegalStateException("The caller's workspace is missing."));
    return CurrencyCodes.requestedOrDefault(requested, workspace.getCurrency());
  }

  /**
   * The positions of {@code accounts}, which the caller may see, with values in {@code currency}.
   */
  SecurityPositionsResponse positionsOf(List<Account> accounts, String currency) {
    LocalDate today = businessDateService.today();
    Map<UUID, List<ReportedHoldingValue>> bySecurity = holdingsBySecurity(accounts, today);
    Map<UUID, Security> securities =
        securityRepository.findAllById(bySecurity.keySet()).stream()
            .collect(Collectors.toMap(Security::getId, Function.identity()));
    Map<UUID, String> accountCurrencies = accountCurrencyService.ownCurrencies(accounts);
    BiFunction<String, String, Optional<CurrencyConversionResult>> rates = ratesOn(today);

    List<SecurityPositionResponse> merged = new ArrayList<>();
    bySecurity.forEach(
        (securityId, holdings) ->
            merged.add(
                merge(
                    Objects.requireNonNull(securities.get(securityId), "holding's security"),
                    holdings,
                    currency,
                    accountCurrencies,
                    rates,
                    today)));
    merged.sort(
        Comparator.comparing(
                SecurityPositionResponse::value, Comparator.nullsLast(Comparator.reverseOrder()))
            .thenComparing(SecurityPositionResponse::securityId));

    List<SecurityPositionResponse> positions = withShares(merged);
    return new SecurityPositionsResponse(
        currency,
        positions.stream()
            .map(SecurityPositionResponse::asOf)
            .min(Comparator.naturalOrder())
            .orElse(null),
        positions.stream()
            .map(SecurityPositionResponse::value)
            .filter(Objects::nonNull)
            .reduce(BigDecimal.ZERO, BigDecimal::add),
        positions.stream().allMatch(position -> position.value() != null),
        ValueStatus.worstOf(positions.stream().map(SecurityPositionResponse::valueStatus).toList()),
        positions);
  }

  // Per security, the accounts' positions in the order of the accounts; statement cash is left out.
  private Map<UUID, List<ReportedHoldingValue>> holdingsBySecurity(
      List<Account> accounts, LocalDate asOf) {
    if (accounts.isEmpty()) {
      return Map.of();
    }
    List<UUID> accountIds = accounts.stream().map(Account::getId).toList();
    Map<UUID, List<ReportedHoldingValue>> byAccount =
        accountPositionsService.reportedHoldingsFor(accountIds, asOf, true);
    Map<UUID, List<ReportedHoldingValue>> bySecurity = new LinkedHashMap<>();
    for (UUID accountId : accountIds) {
      for (ReportedHoldingValue component : byAccount.getOrDefault(accountId, List.of())) {
        if (component.isHolding()) {
          bySecurity
              .computeIfAbsent(component.getSecurityId(), key -> new ArrayList<>())
              .add(component);
        }
      }
    }
    return bySecurity;
  }

  // Each currency pair is resolved once per request.
  private BiFunction<String, String, Optional<CurrencyConversionResult>> ratesOn(LocalDate date) {
    Map<String, Optional<CurrencyConversionResult>> resolved = new HashMap<>();
    return (from, to) ->
        resolved.computeIfAbsent(
            from + to, key -> fxRateService.tryGetConversionRate(from, to, date, fxSource));
  }

  private SecurityPositionResponse merge(
      Security security,
      List<ReportedHoldingValue> holdings,
      String currency,
      Map<UUID, String> accountCurrencies,
      BiFunction<String, String, Optional<CurrencyConversionResult>> rates,
      LocalDate today) {
    LocalDate oldestStatement =
        holdings.stream()
            .map(ReportedHoldingValue::getSnapshotDate)
            .min(Comparator.naturalOrder())
            .orElseThrow();
    List<ValueStatus> statuses = new ArrayList<>();
    // #872: one outdated statement makes the merged position STALE, so the oldest one decides.
    statuses.add(accountPositionsService.statementAgeStatus(oldestStatement, today));
    BigDecimal value = totalValue(holdings, currency, rates, statuses);
    int missingCosts =
        (int) holdings.stream().filter(holding -> holding.getReportedCostBasis() == null).count();

    List<String> costCurrencies =
        missingCosts > 0 ? List.of() : commonCostCurrencies(holdings, currency, accountCurrencies);
    // One without an exchange rate for the value must not hide the gain another one gives.
    String costCurrency =
        costCurrencies.stream()
            .filter(candidate -> totalValue(holdings, candidate, rates, new ArrayList<>()) != null)
            .findFirst()
            .orElse(costCurrencies.isEmpty() ? null : costCurrencies.get(0));
    BigDecimal cost = null;
    BigDecimal gain = null;
    boolean comparable =
        costCurrency != null && valueStatedIn(costCurrency, holdings, accountCurrencies);
    if (costCurrency != null) {
      cost =
          holdings.stream()
              .map(holding -> costsOf(holding, accountCurrencies).get(costCurrency))
              .reduce(BigDecimal.ZERO, BigDecimal::add);
      if (comparable) {
        List<ValueStatus> gainStatuses = new ArrayList<>();
        gain =
            AccountPositionsService.difference(
                totalValue(holdings, costCurrency, rates, gainStatuses), cost);
        if (gain != null) {
          // A gain at a stale rate marks the position, even where its value needs no such rate.
          statuses.addAll(gainStatuses);
        }
      }
    }
    return new SecurityPositionResponse(
        security.getId(),
        security.getDisplayName(),
        security.getIsin(),
        holdings.stream().map(ReportedHoldingValue::getAccountId).toList(),
        oldestStatement,
        holdings.stream()
            .map(ReportedHoldingValue::getQuantity)
            .reduce(BigDecimal.ZERO, BigDecimal::add),
        value,
        null,
        cost,
        costCurrency,
        cost != null && holdings.stream().anyMatch(ReportedHoldingValue::isCostBasisEstimated),
        cost != null && holdings.stream().anyMatch(HoldingWithOrderCost.class::isInstance),
        missingCosts,
        gain,
        gain == null ? null : AccountPositionsService.gainPercent(gain, cost),
        gain == null ? missingGainReason(missingCosts, comparable) : null,
        ValueStatus.worstOf(statuses));
  }

  private static MissingGainReason missingGainReason(int missingCosts, boolean comparable) {
    if (missingCosts > 0) {
      return MissingGainReason.COST_BASIS_MISSING;
    }
    return comparable ? MissingGainReason.VALUE_UNKNOWN : MissingGainReason.COST_CURRENCY;
  }

  // The holdings' value in currency, null when one is unknown; adds each one's status to statuses.
  private @Nullable BigDecimal totalValue(
      List<ReportedHoldingValue> holdings,
      String currency,
      BiFunction<String, String, Optional<CurrencyConversionResult>> rates,
      Collection<ValueStatus> statuses) {
    BigDecimal total = BigDecimal.ZERO;
    boolean known = true;
    for (ReportedHoldingValue holding : holdings) {
      BigDecimal reported = holding.getReportedValue();
      String from = holding.getReportedCurrency();
      CurrencyConversionResult rate =
          AccountPositionsService.rate(
              reported, from, currency, source -> rates.apply(source, currency));
      BigDecimal converted =
          accountPositionsService.inAccountCurrency(reported, from, currency, rate);
      statuses.add(AccountPositionsService.status(converted, rate, holding.isCostBasisEstimated()));
      if (converted == null) {
        known = false;
      } else {
        total = total.add(converted);
      }
    }
    return known ? total : null;
  }

  /**
   * The currencies the costs can be totalled in, best first; empty when none has them all. The
   * display currency comes first, then the first account's own, then that of its cost basis. Only
   * those the values are stated in, or without any such one a single one that gives no gain.
   */
  private static List<String> commonCostCurrencies(
      List<ReportedHoldingValue> holdings,
      String displayCurrency,
      Map<UUID, String> accountCurrencies) {
    Set<String> common = new LinkedHashSet<>(costsOf(holdings.get(0), accountCurrencies).keySet());
    holdings.forEach(holding -> common.retainAll(costsOf(holding, accountCurrencies).keySet()));
    List<String> candidates = new ArrayList<>(common);
    if (candidates.remove(displayCurrency)) {
      candidates.add(0, displayCurrency);
    }
    List<String> stated =
        candidates.stream()
            .filter(candidate -> valueStatedIn(candidate, holdings, accountCurrencies))
            .toList();
    return stated.isEmpty() ? candidates.stream().limit(1).toList() : stated;
  }

  // A position's cost per currency it is known in: the account's currency first, then its own.
  private static Map<String, BigDecimal> costsOf(
      ReportedHoldingValue holding, Map<UUID, String> accountCurrencies) {
    String accountCurrency = accountCurrencies.get(holding.getAccountId());
    BigDecimal cost = holding.getReportedCostBasis();
    String costCurrency = holding.getReportedCostBasisCurrency();
    BigDecimal accountCost =
        AccountPositionsService.accountCost(
            cost, costCurrency, holding.getCostBasisInAccountCurrency(), accountCurrency);
    Map<String, BigDecimal> costs = new LinkedHashMap<>();
    if (accountCost != null) {
      costs.put(accountCurrency, accountCost);
    }
    if (cost != null && costCurrency != null) {
      costs.putIfAbsent(costCurrency, cost);
    }
    return costs;
  }

  // As for one account's position (#527): a gain is stated in the account's or the quoted currency.
  private static boolean valueStatedIn(
      String currency, List<ReportedHoldingValue> holdings, Map<UUID, String> accountCurrencies) {
    return holdings.stream()
        .allMatch(
            holding ->
                currency.equals(accountCurrencies.get(holding.getAccountId()))
                    || currency.equals(holding.getReportedCurrency()));
  }

  private static List<SecurityPositionResponse> withShares(
      List<SecurityPositionResponse> positions) {
    List<BigDecimal> shares =
        LargestRemainder.sharesOf(
            positions.stream()
                .map(position -> Objects.requireNonNullElse(position.value(), BigDecimal.ZERO))
                .toList());
    List<SecurityPositionResponse> result = new ArrayList<>();
    for (int i = 0; i < positions.size(); i++) {
      SecurityPositionResponse position = positions.get(i);
      result.add(position.value() == null ? position : position.withShare(shares.get(i)));
    }
    return result;
  }
}
