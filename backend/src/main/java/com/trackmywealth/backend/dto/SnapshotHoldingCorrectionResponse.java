package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import org.jspecify.annotations.Nullable;

/**
 * What the statement said about a position a member corrected (#689): the holding itself has the
 * figures in effect, this the original ones.
 */
public record SnapshotHoldingCorrectionResponse(
    @Schema(description = "When the position was last corrected.") OffsetDateTime correctedAt,
    @Schema(description = "Whether a member entered the holding's reportedCostBasis.")
        boolean costBasisEntered,
    @Schema(description = "The units the statement lists.") BigDecimal statementQuantity,
    @Schema(description = "The value the statement prints, in reportedCurrency.")
        @Nullable BigDecimal statementValue,
    @Schema(description = "The cost basis the statement prints; null when it prints none.")
        @Nullable BigDecimal statementCostBasis,
    @Nullable String statementCostBasisCurrency) {}
