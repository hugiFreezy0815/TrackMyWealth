package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Response for {@code GET /api/v1/net-worth} (US-09-01) - a deliberately <b>partial</b> net worth:
 * it covers only the accounts that have a value source today (see {@code AccountValuationService}),
 * which is why {@link #complete} exists. US-11-01 supersedes it with the full consolidated figure.
 *
 * @param currency the effective display currency for this read: the workspace currency by default,
 *     or the caller's ad-hoc {@code currency} override
 * @param netWorth {@code totalAssets - totalLiabilities} - may be negative, never suppressed or
 *     clamped to zero. Liabilities are subtracted, never added (FR-CC-003, DM-12)
 * @param complete {@code false} when at least one {@link #accounts} entry has {@code valueKnown =
 *     false} - the totals only ever sum the accounts that do, so an incomplete figure is visible on
 *     inspection (PR-011) rather than silently understated
 * @param approximate {@code true} when at least one included account's value is an approximation or
 *     an assumption rather than a measured figure - a loan or mortgage counted at its original
 *     principal, a card with nothing recorded yet counted as owing zero (see {@link
 *     ValueBasisValues#isApproximate}). Independent of {@link #complete}: an approximate figure is
 *     still a known one, but must not be presented as exact
 * @param warnings every data-quality warning ({@link DataQualityWarningValues}) carried by at least
 *     one of {@link #accounts}, each once and sorted - the headline must show them, not only the
 *     account they come from (PR-011, FR-CON-007)
 * @param sections only occupied {@link PortfolioSection} values in Portfolio View order,
 *     aggregating the same valuations as {@code netWorth} (US-11-05)
 * @param composition gross asset mix with liabilities reported separately (US-11-14)
 * @param accounts every active account of the caller's workspace, present even when its value is
 *     unknown so a caller can see which accounts are excluded from the totals
 */
public record NetWorthResponse(
    String currency,
    LocalDate asOf,
    @Schema(
            description =
                "Sum of known asset values, including the magnitude of credit balances on liability accounts.")
        BigDecimal totalAssets,
    @Schema(
            description =
                "Sum of positive amounts owed on liability accounts, excluding credit balances.")
        BigDecimal totalLiabilities,
    BigDecimal netWorth,
    boolean complete,
    boolean approximate,
    List<String> warnings,
    List<NetWorthSectionResponse> sections,
    AssetCompositionResponse composition,
    List<AccountValuation> accounts) {

  public NetWorthResponse {
    // Defensive/immutable copy (SpotBugs EI_EXPOSE_REP), same as PortfolioSummaryResponse.
    warnings = List.copyOf(warnings);
    sections = List.copyOf(sections);
    accounts = List.copyOf(accounts);
  }
}
