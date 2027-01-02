package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One reported position of a snapshot, with enough of the security to display it. {@code
 * reportedPrice}, {@code reportedValue} and {@code reportedCurrency} come from the imported
 * statement or the manual snapshot request. Each field is {@code null} when no figure or currency
 * was supplied for it.
 */
public record SnapshotHoldingResponse(
    UUID id,
    UUID securityId,
    @Nullable String isin,
    String securityDisplayName,
    BigDecimal quantity,
    @Nullable BigDecimal reportedCostBasis,
    @Schema(description = "Currency of reportedCostBasis; null when unknown (#527).")
        @Nullable String reportedCostBasisCurrency,
    @Schema(
            description =
                "For a cost basis in another currency: its cost in the account currency at the"
                    + " purchase-date rate(s), as reported. Never derived at today's rate; null for"
                    + " a cost basis in the account currency or when not reported (#527).")
        @Nullable BigDecimal costBasisInAccountCurrency,
    boolean costBasisIsEstimated,
    @Nullable BigDecimal reportedPrice,
    @Nullable BigDecimal reportedValue,
    @Nullable String reportedCurrency,
    @Schema(
            description =
                "What the statement said about a position a member corrected; null for one that"
                    + " stands as recorded.")
        @Nullable SnapshotHoldingCorrectionResponse correction) {}
