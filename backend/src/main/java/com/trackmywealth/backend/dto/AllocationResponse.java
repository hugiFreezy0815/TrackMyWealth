package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * US-15-13 (#696): how the positions of one or all accounts are split by asset class, currency and
 * region. In each list the shares add up to exactly 100.00 ({@link LargestRemainder}), or the list
 * is empty when nothing has a value.
 */
public record AllocationResponse(
    String currency,
    @Schema(
            description =
                "Date of the oldest holdings statement in the shares; null when they are empty.")
        @Nullable LocalDate asOf,
    @Schema(description = "Sum of the known position values, without cash held in the accounts.")
        BigDecimal totalValue,
    @Schema(description = "False when at least one position's value is unknown and left out.")
        boolean complete,
    @Schema(
            description =
                "The worst status of the positions in the shares; a position left out for its"
                    + " unknown value shows only in complete.")
        ValueStatus valueStatus,
    @Schema(
            description =
                "Whether the shares include positions of a pension account, such as a Pillar 3a.")
        boolean pensionIncluded,
    @Schema(
            description =
                "By the weighted asset classes of each security; a weight missing to 100 % counts"
                    + " as UNKNOWN. By value descending, UNKNOWN last.")
        List<AllocationShareResponse> byAssetClass,
    @Schema(
            description =
                "By each security's denomination currency, not the currencies a fund invests in. By"
                    + " value descending.")
        List<AllocationShareResponse> byCurrency,
    @Schema(
            description =
                "By the region of each security's country: EUROPE, NORTH_AMERICA, LATIN_AMERICA,"
                    + " ASIA_PACIFIC, MIDDLE_EAST_AFRICA. UNKNOWN collects securities without a"
                    + " country or instrument type, and every fund and ETF: a fund's country is its"
                    + " domicile, not where it invests. By value descending, UNKNOWN last.")
        List<AllocationShareResponse> byRegion) {

  public AllocationResponse {
    byAssetClass = List.copyOf(byAssetClass);
    byCurrency = List.copyOf(byCurrency);
    byRegion = List.copyOf(byRegion);
  }
}
