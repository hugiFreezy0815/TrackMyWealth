package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * US-15-13 (#696): everything held of one security, across the accounts asked for. A total is never
 * a partial sum: with one part unknown it is null (FR-PERF-018).
 */
public record SecurityPositionResponse(
    UUID securityId,
    String displayName,
    @Nullable String isin,
    @Schema(description = "The accounts holding the security, oldest account first.")
        List<UUID> accountIds,
    @Schema(description = "Date of the oldest holdings statement among those accounts.")
        LocalDate asOf,
    @Schema(description = "Units held, all accounts together.") BigDecimal quantity,
    @Schema(
            description =
                "Value in the response's currency at today's exchange rates. Null when an account's"
                    + " value is unknown.")
        @Nullable BigDecimal value,
    @Schema(
            description =
                "Percent of the response's totalValue, two decimals. The shares of all positions"
                    + " with a value add up to 100.00. Null when value is.")
        @Nullable BigDecimal share,
    @Schema(
            description =
                "Total cost in costBasisCurrency. Null when an account's cost basis is missing, or"
                    + " when the cost bases are not all known in one currency. Never converted at"
                    + " today's rate.")
        @Nullable BigDecimal costBasis,
    @Schema(
            description =
                "Currency of costBasis and unrealisedGain, which can differ from the response's"
                    + " currency. Null when costBasis is.")
        @Nullable String costBasisCurrency,
    @Schema(description = "Whether any part of costBasis is estimated.") boolean costBasisEstimated,
    @Schema(
            description =
                "Whether any part of costBasis is calculated from the account's buys and sells"
                    + " (US-15-15).")
        boolean costBasisFromOrders,
    @Schema(description = "How many of the accounts have no cost basis for the security.")
        int missingCostBasisCount,
    @Schema(description = "Value minus cost basis, both in costBasisCurrency.")
        @Nullable BigDecimal unrealisedGain,
    @Schema(
            description =
                "unrealisedGain in percent of costBasis, two decimals. Null when unrealisedGain is,"
                    + " and for a cost basis of zero.")
        @Nullable BigDecimal unrealisedGainPercent,
    @Schema(description = "Why unrealisedGain is null; null when it is known.")
        @Nullable MissingGainReason missingGainReason,
    @Schema(
            description =
                "The worst status of the accounts' positions. STALE when the value or the gain uses"
                    + " an outdated exchange rate, or when the oldest statement (asOf) is outdated,"
                    + " as for the account's own value.")
        ValueStatus valueStatus) {

  public SecurityPositionResponse {
    accountIds = List.copyOf(accountIds);
  }

  /** This position with its share, which is known only once all positions are. */
  public SecurityPositionResponse withShare(BigDecimal shareOfTotal) {
    return new SecurityPositionResponse(
        securityId,
        displayName,
        isin,
        accountIds,
        asOf,
        quantity,
        value,
        shareOfTotal,
        costBasis,
        costBasisCurrency,
        costBasisEstimated,
        costBasisFromOrders,
        missingCostBasisCount,
        unrealisedGain,
        unrealisedGainPercent,
        missingGainReason,
        valueStatus);
  }
}
