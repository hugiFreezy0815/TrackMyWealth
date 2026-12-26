package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;

/** US-15-13 (#696): one group of an allocation. */
public record AllocationShareResponse(
    @Schema(
            description =
                "The group's code: an asset class, an ISO 4217 currency or a region, depending on"
                    + " the list. UNKNOWN collects what has no classification.")
        String key,
    @Schema(description = "Value of the group in the response's currency.") BigDecimal value,
    @Schema(description = "Percent of totalValue, two decimals.") BigDecimal share,
    @Schema(
            description =
                "Whether part of the group rests on a declared classification instead of the"
                    + " security's actual contents.")
        boolean estimated) {}
