package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * Response for {@code GET /api/v1/portfolios/{institutionId}/summary} (US-04-03).
 *
 * @param portfolioCurrency the institution's own container currency, whatever the summary is shown
 *     in
 * @param currency the currency every figure below is in: {@code portfolioCurrency} by default, or
 *     the caller's ad hoc {@code currency} (US-06-05)
 * @param netValue {@code totalAssets - totalLiabilities} - may be negative (FR-INS-SUM-001), never
 *     suppressed or clamped to zero. A liability in credit counts in {@code totalAssets}, so {@code
 *     totalLiabilities} is never negative (PO 2026-12-17, #747, {@link SignedAmounts#assetPart})
 * @param complete {@code false} when at least one {@link #accounts} entry has {@code valueKnown =
 *     false} - {@code totalAssets}/{@code totalLiabilities}/{@code netValue} only ever sum the
 *     accounts that do, so an incomplete summary is visible on inspection (PR-011) rather than
 *     silently understated
 * @param warnings every data-quality warning one of {@link #accounts} carries, each once and sorted
 *     - shown at the container's headline, not only on the account (PR-011, FR-CON-007)
 * @param accounts every currently-active account under the institution, drillable (FR-INS-SUM-002)
 *     - present even when {@code valueKnown} is {@code false}, so a caller can see which accounts
 *     are excluded from the totals, not just that the totals might be incomplete
 */
public record PortfolioSummaryResponse(
    UUID institutionId,
    String portfolioCurrency,
    String currency,
    @Schema(
            description =
                "Sum of known asset values, including the magnitude of credit balances on liability accounts.")
        BigDecimal totalAssets,
    @Schema(
            description =
                "Sum of positive amounts owed on liability accounts, excluding credit balances.")
        BigDecimal totalLiabilities,
    BigDecimal netValue,
    boolean complete,
    List<String> warnings,
    List<AccountContribution> accounts) {

  public PortfolioSummaryResponse {
    // Defensive/immutable copy - PortfolioService builds this from its own freshly-created
    // ArrayList, but a record must never expose a caller-mutable reference to its own field
    // regardless of who happens to hold the only other reference today (SpotBugs EI_EXPOSE_REP).
    warnings = List.copyOf(warnings);
    accounts = List.copyOf(accounts);
  }

  /**
   * @param value the account's value in the summary's {@code currency} - {@code null} when {@code
   *     valueKnown} is {@code false}
   * @param conversionRate the rate applied to convert {@code nativeCurrency} to the summary's
   *     {@code currency} (FR-INS-SUM-004) - {@code null} when no conversion was needed ({@code
   *     nativeCurrency} already equals it) or when {@code valueKnown} is {@code false}
   * @param conversionRateDate the date the conversion was requested for (today - FR-CUR-011's
   *     valuation-date convention, see {@code docs/architecture/calculation-methodology.md}), not
   *     necessarily the date the underlying stored rate is itself dated to - see {@code
   *     conversionRateCarriedForward} for that. {@code null} under the same conditions as {@code
   *     conversionRate}
   * @param conversionRateCarriedForward {@code true} when the rate used was carried forward from an
   *     earlier date rather than resolved exactly for {@code conversionRateDate} (FR-CUR-012/PR-011
   *     - {@code FxRateService.CurrencyConversionResult#carriedForward()}) - always {@code false}
   *     when {@code conversionRate} is {@code null}
   * @param conversionRateStale {@code true} when that earlier rate is older than {@code
   *     app.fx.stale-after} - more than a weekend or holiday explains, e.g. the rate provider has
   *     been unavailable (NFR-CON-003/PR-011, #223); the figure must be marked as such. Always
   *     {@code false} when {@code conversionRateCarriedForward} is {@code false}
   * @param valueKnown {@code false} when this account's type has no value source yet in this
   *     codebase (every type except {@code CUSTOM_ASSET}, {@code MORTGAGE} and {@code LOAN}, or a
   *     {@code CUSTOM_ASSET} account with no valuation recorded at all) - excluded from the
   *     institution's totals, not counted as zero
   * @param valueSourceDate the date of the snapshot, manual valuation or loan statement {@code
   *     value} rests on, so a client can show how old it is; {@code null} for a value derived from
   *     the ledger alone or the loan terms, and when {@code valueKnown} is {@code false} (#380)
   * @param valueSourceStale {@code true} when the value is out of date ({@link
   *     AccountValuation#valueSourceStale}), as the account list and the Portfolio View mark it
   *     {@code STALE} (#380, #445). Always {@code false} when {@code valueSourceDate} is {@code
   *     null}
   * @param warnings the account's data-quality warnings ({@code DataQualityWarningValues}), empty
   *     when there are none
   */
  public record AccountContribution(
      UUID accountId,
      String name,
      String nature,
      String nativeCurrency,
      @Nullable BigDecimal value,
      @Nullable BigDecimal conversionRate,
      @Nullable LocalDate conversionRateDate,
      boolean conversionRateCarriedForward,
      boolean conversionRateStale,
      boolean valueKnown,
      @Nullable LocalDate valueSourceDate,
      boolean valueSourceStale,
      List<String> warnings) {

    public AccountContribution {
      // Defensive/immutable copy (SpotBugs EI_EXPOSE_REP).
      warnings = List.copyOf(warnings);
    }
  }
}
