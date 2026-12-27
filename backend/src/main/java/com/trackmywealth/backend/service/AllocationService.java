package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.AllocationResponse;
import com.trackmywealth.backend.dto.AllocationShareResponse;
import com.trackmywealth.backend.dto.LargestRemainder;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.Region;
import com.trackmywealth.backend.dto.SecurityPositionResponse;
import com.trackmywealth.backend.dto.SecurityPositionsResponse;
import com.trackmywealth.backend.dto.ValueStatus;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Security;
import com.trackmywealth.backend.entity.SecurityAssetClassWeight;
import com.trackmywealth.backend.repository.SecurityAssetClassWeightRepository;
import com.trackmywealth.backend.repository.SecurityRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * US-15-13 (#696): the allocation of the positions {@link SecurityPositionService} lists, by asset
 * class, currency and region. Product owner, 2026-12-26: securities only, without the accounts'
 * cash; a security counts under its denomination currency; a fund's region is unknown until its
 * contents are (#780), because its country is only its domicile.
 */
@Service
public class AllocationService {

  private static final String UNKNOWN = "UNKNOWN";
  private static final Set<String> FUND_TYPES = Set.of("ETF", "FUND");
  private static final Set<PortfolioSection> PENSION_SECTIONS =
      EnumSet.of(PortfolioSection.PILLAR_3A, PortfolioSection.PENSION);

  private final SecurityPositionService securityPositionService;
  private final AccountService accountService;
  private final SecurityRepository securityRepository;
  private final SecurityAssetClassWeightRepository weightRepository;

  public AllocationService(
      SecurityPositionService securityPositionService,
      AccountService accountService,
      SecurityRepository securityRepository,
      SecurityAssetClassWeightRepository weightRepository) {
    this.securityPositionService = securityPositionService;
    this.accountService = accountService;
    this.securityRepository = securityRepository;
    this.weightRepository = weightRepository;
  }

  @Transactional(readOnly = true)
  public AllocationResponse getAllocation(
      @Nullable UUID accountId,
      @Nullable String requestedCurrency,
      AuthenticatedUserPrincipal actor) {
    List<Account> accounts = securityPositionService.accountsInScope(accountId, actor);
    SecurityPositionsResponse held =
        securityPositionService.positionsOf(
            accounts, securityPositionService.displayCurrency(requestedCurrency, actor));

    // Only what counts in the shares also decides their date, status and pensions.
    List<SecurityPositionResponse> counted = new ArrayList<>();
    Map<UUID, BigDecimal> values = new HashMap<>();
    for (SecurityPositionResponse position : held.positions()) {
      BigDecimal value = position.value();
      if (value != null && value.signum() > 0) {
        counted.add(position);
        values.put(position.securityId(), value);
      }
    }
    Map<UUID, Security> securities =
        securityRepository.findAllById(values.keySet()).stream()
            .collect(Collectors.toMap(Security::getId, Function.identity()));

    // #779: an imported security's currency can be only the one its statement quoted it in.
    Set<UUID> derivedCurrency =
        values.isEmpty()
            ? Set.of()
            : securityRepository.findIdsWithDerivedCurrency(values.keySet());

    return new AllocationResponse(
        held.currency(),
        counted.stream()
            .map(SecurityPositionResponse::asOf)
            .min(Comparator.naturalOrder())
            .orElse(null),
        held.totalValue(),
        held.complete(),
        ValueStatus.worstOf(counted.stream().map(SecurityPositionResponse::valueStatus).toList()),
        pensionIncluded(accounts, counted),
        byAssetClass(values),
        by(values, securities, Security::getDenominationCurrency, derivedCurrency),
        by(values, securities, security -> regionOf(security).name(), Set.of()));
  }

  // FR-ALL-009: whether a pension account's positions are part of the figures.
  private boolean pensionIncluded(List<Account> accounts, List<SecurityPositionResponse> counted) {
    Set<UUID> holding =
        counted.stream()
            .flatMap(position -> position.accountIds().stream())
            .collect(Collectors.toSet());
    return accountService.portfolioPlacementsOf(accounts).entrySet().stream()
        .filter(placement -> holding.contains(placement.getKey()))
        .anyMatch(placement -> PENSION_SECTIONS.contains(placement.getValue().section()));
  }

  // US-17-02: a security counts towards each of its asset classes by weight. What the weights lack
  // to 1 is UNKNOWN, never spread over the known ones; weights above 1 (rounding) are scaled down.
  private List<AllocationShareResponse> byAssetClass(Map<UUID, BigDecimal> values) {
    Map<UUID, List<SecurityAssetClassWeight>> weights =
        values.isEmpty()
            ? Map.of()
            : weightRepository.findInForce(values.keySet()).stream()
                .collect(Collectors.groupingBy(SecurityAssetClassWeight::getSecurityId));
    Map<String, BigDecimal> groups = new HashMap<>();
    values.forEach(
        (securityId, value) -> {
          List<SecurityAssetClassWeight> own = weights.getOrDefault(securityId, List.of());
          BigDecimal known =
              own.stream()
                  .map(SecurityAssetClassWeight::getWeight)
                  .reduce(BigDecimal.ZERO, BigDecimal::add);
          BigDecimal whole = known.max(BigDecimal.ONE);
          for (SecurityAssetClassWeight weight : own) {
            groups.merge(
                weight.getAssetClass(),
                value.multiply(weight.getWeight()).divide(whole, MathContext.DECIMAL128),
                BigDecimal::add);
          }
          if (known.compareTo(whole) < 0) {
            groups.merge(UNKNOWN, value.multiply(whole.subtract(known)), BigDecimal::add);
          }
        });
    Set<String> estimated =
        weights.values().stream()
            .flatMap(List::stream)
            .filter(SecurityAssetClassWeight::isEstimated)
            .map(SecurityAssetClassWeight::getAssetClass)
            .collect(Collectors.toSet());
    return sharesOf(groups, estimated);
  }

  private static List<AllocationShareResponse> by(
      Map<UUID, BigDecimal> values,
      Map<UUID, Security> securities,
      Function<Security, String> group,
      Set<UUID> estimatedSecurities) {
    Map<String, BigDecimal> groups = new HashMap<>();
    Set<String> estimated = new HashSet<>();
    values.forEach(
        (securityId, value) -> {
          String key = group.apply(Objects.requireNonNull(securities.get(securityId), "security"));
          groups.merge(key, value, BigDecimal::add);
          if (estimatedSecurities.contains(securityId)) {
            estimated.add(key);
          }
        });
    return sharesOf(groups, estimated);
  }

  // Without an instrument type the security could be a fund, so its region is unknown as well.
  private static Region regionOf(Security security) {
    String type = security.getInstrumentType();
    return type == null || FUND_TYPES.contains(type)
        ? Region.UNKNOWN
        : Region.of(security.getSecurityCountry());
  }

  private static List<AllocationShareResponse> sharesOf(
      Map<String, BigDecimal> groups, Set<String> estimated) {
    List<Map.Entry<String, BigDecimal>> ordered =
        groups.entrySet().stream()
            .sorted(
                Comparator.comparing(
                        (Map.Entry<String, BigDecimal> group) -> UNKNOWN.equals(group.getKey()))
                    .thenComparing(Map.Entry.comparingByValue(Comparator.reverseOrder()))
                    .thenComparing(Map.Entry.comparingByKey()))
            .toList();
    List<BigDecimal> shares =
        LargestRemainder.sharesOf(ordered.stream().map(Map.Entry::getValue).toList());
    List<AllocationShareResponse> result = new ArrayList<>();
    for (int i = 0; i < ordered.size(); i++) {
      Map.Entry<String, BigDecimal> group = ordered.get(i);
      result.add(
          new AllocationShareResponse(
              group.getKey(),
              group.getValue().setScale(FxRateService.MONEY_SCALE, RoundingMode.HALF_UP),
              shares.get(i),
              estimated.contains(group.getKey())));
    }
    return result;
  }
}
