package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.util.List;

/** US-11-14: gross asset mix in the effective net-worth currency. */
public record AssetCompositionResponse(
    @Schema(
            description =
                "Known asset values and liability-account credits grouped by section, excluding section totals of zero"
                    + " or less. Ordered by gross value descending, then in Portfolio View order.")
        List<AssetShare> assets,
    @Schema(
            description =
                "Same nonnegative amount as totalLiabilities, in the effective net-worth currency.")
        BigDecimal liabilities,
    @Schema(description = "False when at least one account's value is unknown and excluded.")
        boolean complete) {

  public AssetCompositionResponse {
    assets = List.copyOf(assets);
  }

  /** A positive asset section with its share in percentage points. */
  public record AssetShare(
      PortfolioSection section,
      @Schema(
              description =
                  "Asset values and liability-account credits in this section, in the effective net-worth currency.")
          BigDecimal grossValue,
      @Schema(
              description =
                  "Percent of the sum of included gross values. Shares are rounded down"
                      + " to two decimals, then the leftover hundredths go to the largest remainders, breaking"
                      + " ties in legend order. An occupied composition sums to 100.00.")
          BigDecimal share) {}
}
