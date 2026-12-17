package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.AccountValuation;
import com.trackmywealth.backend.dto.AssetComposition;
import com.trackmywealth.backend.dto.NetWorthResponse;
import com.trackmywealth.backend.dto.NetWorthSectionResponse;
import com.trackmywealth.backend.dto.PortfolioPlacement;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.PortfolioTotals;
import com.trackmywealth.backend.dto.ValueBasisValues;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Workspace;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.WorkspaceRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import com.trackmywealth.backend.validation.CurrencyCodes;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * US-09-01/FR-CC-003: the thin, partial workspace net worth that makes "a card's outstanding
 * balance is subtracted, never added" observable. It is the {@code assets - liabilities} rule over
 * whatever {@link AccountValuationService} can value today - US-11-01 owns the full consolidated
 * figure (owner/asset-class scopes, historical series, data-quality banner) and supersedes this.
 *
 * <p>US-06-05: the total is in the workspace's currency ({@code workspace.currency}), the same for
 * every member, unless the caller asks for an ad hoc one. Point-in-time valuations convert at the
 * valuation date, not at transaction dates.
 *
 * <p>Signs come from each account's {@code nature} (the DB {@code GENERATED ALWAYS AS} column,
 * DB-12), never from application-side type logic: an {@code ASSET}'s value adds, a {@code
 * LIABILITY}'s value subtracts. A liability with a credit balance contributes its magnitude to
 * assets; this preserves its signed net-worth contribution. Every active account of the caller's
 * workspace takes part (US-03-06).
 */
@Service
public class NetWorthService {

  private static final String ACTIVE = "ACTIVE";
  private static final String ASSET = "ASSET";
  private static final String LIABILITY = "LIABILITY";

  private final AccessControlService accessControlService;
  private final WorkspaceRepository workspaceRepository;
  private final AccountRepository accountRepository;
  private final AccountValuationService accountValuationService;
  private final AccountService accountService;
  private final BusinessDateService businessDateService;

  public NetWorthService(
      AccessControlService accessControlService,
      WorkspaceRepository workspaceRepository,
      AccountRepository accountRepository,
      AccountValuationService accountValuationService,
      AccountService accountService,
      BusinessDateService businessDateService) {
    this.accessControlService = accessControlService;
    this.workspaceRepository = workspaceRepository;
    this.accountRepository = accountRepository;
    this.accountValuationService = accountValuationService;
    this.accountService = accountService;
    this.businessDateService = businessDateService;
  }

  // Access is resolved in bulk (one membership lookup, not one per account) and each distinct
  // foreign currency's FX rate once. What remains per account is its value-source query - fine at
  // this project's single-workspace scale (self-hosted, tens of accounts); revisit if a workspace
  // ever holds enough accounts for it to show in a profile.
  @Transactional(readOnly = true)
  public NetWorthResponse getNetWorth(AuthenticatedUserPrincipal actor, String requestedCurrency) {
    // 404 for a caller with no workspace membership (a SYSTEM_ADMINISTRATOR with no linked
    // member), same as every other workspace-scoped read.
    UUID memberId = accessControlService.requireActingMember(actor);
    Workspace workspace =
        workspaceRepository
            .findById(actor.workspaceId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found."));
    String currency = CurrencyCodes.requestedOrDefault(requestedCurrency, workspace.getCurrency());
    LocalDate asOf = businessDateService.today();

    List<Account> visible =
        accessControlService.accountsWithAccess(
            memberId,
            accountRepository.findByWorkspaceIdAndStatusOrderByCreatedAtAsc(
                actor.workspaceId(), ACTIVE));
    List<AccountValuation> valuations = accountValuationService.valueAll(visible, currency, asOf);

    BigDecimal totalAssets = BigDecimal.ZERO;
    BigDecimal totalLiabilities = BigDecimal.ZERO;
    boolean complete = true;
    boolean approximate = false;
    // PR-011/FR-CON-007: an account's warning is shown at the headline too, known value or not.
    Set<String> warnings = new TreeSet<>();

    for (AccountValuation valuation : valuations) {
      warnings.addAll(valuation.warnings());
      if (!valuation.valueKnown()) {
        complete = false;
        continue;
      }
      // valueKnown: the value is there.
      BigDecimal value = Objects.requireNonNull(valuation.value(), "value");
      approximate |= ValueBasisValues.isApproximate(valuation.valueBasis());
      totalAssets = totalAssets.add(assetContribution(valuation.nature(), value));
      if (LIABILITY.equals(valuation.nature())) {
        totalLiabilities = totalLiabilities.add(value.max(BigDecimal.ZERO));
      }
    }

    Map<PortfolioSection, List<AccountValuation>> bySection = groupBySection(visible, valuations);
    return new NetWorthResponse(
        currency,
        asOf,
        totalAssets,
        totalLiabilities,
        totalAssets.subtract(totalLiabilities),
        complete,
        approximate,
        List.copyOf(warnings),
        sectionsOf(bySection),
        AssetComposition.of(grossAssetsBySection(bySection), totalLiabilities, complete),
        valuations);
  }

  private static BigDecimal assetContribution(String nature, BigDecimal value) {
    return switch (nature) {
      case ASSET -> value;
      case LIABILITY -> value.min(BigDecimal.ZERO).negate();
      default -> throw new IllegalStateException("Unexpected account nature '" + nature + "'");
    };
  }

  private static Map<PortfolioSection, BigDecimal> grossAssetsBySection(
      Map<PortfolioSection, List<AccountValuation>> bySection) {
    Map<PortfolioSection, BigDecimal> grossAssets = new EnumMap<>(PortfolioSection.class);
    bySection.forEach(
        (section, valuations) ->
            grossAssets.put(
                section,
                valuations.stream()
                    .filter(AccountValuation::valueKnown)
                    .map(
                        valuation ->
                            assetContribution(
                                valuation.nature(),
                                Objects.requireNonNull(valuation.value(), "value")))
                    .reduce(BigDecimal.ZERO, BigDecimal::add)));
    return grossAssets;
  }

  // US-11-05: the Portfolio View's placement (AccountService#portfolioPlacementsOf, the only place
  // allowed to read account_type) and its signed subtotal (PortfolioTotals), over the valuations
  // getNetWorth already has - no account is valued again or queried per section. The EnumMap
  // keeps PortfolioSection's order; a section without accounts is never added.
  private Map<PortfolioSection, List<AccountValuation>> groupBySection(
      List<Account> visible, List<AccountValuation> valuations) {
    Map<UUID, PortfolioPlacement> placements = accountService.portfolioPlacementsOf(visible);
    Map<UUID, AccountValuation> valuationsById =
        valuations.stream()
            .collect(Collectors.toMap(AccountValuation::accountId, Function.identity()));
    Map<PortfolioSection, List<AccountValuation>> bySection = new EnumMap<>(PortfolioSection.class);
    for (Account account : visible) {
      UUID id = account.getId();
      PortfolioSection section =
          Objects.requireNonNull(placements.get(id), "account placement").section();
      bySection
          .computeIfAbsent(section, ignored -> new ArrayList<>())
          .add(Objects.requireNonNull(valuationsById.get(id), "account valuation"));
    }
    return bySection;
  }

  private static List<NetWorthSectionResponse> sectionsOf(
      Map<PortfolioSection, List<AccountValuation>> bySection) {
    List<NetWorthSectionResponse> sections = new ArrayList<>(bySection.size());
    bySection.forEach(
        (section, sectionValuations) -> {
          // The one-currency variant: every valuation is already in the net worth's currency,
          // which is all that overload needs (its Javadoc's "workspace currency" is the common
          // case, not a requirement), so total() is the subtotal in that currency.
          PortfolioTotals totals = PortfolioTotals.of(sectionValuations);
          sections.add(
              new NetWorthSectionResponse(
                  section,
                  totals.total(),
                  totals.complete(),
                  totals.valueStatus(),
                  sectionValuations.size()));
        });
    return sections;
  }
}
