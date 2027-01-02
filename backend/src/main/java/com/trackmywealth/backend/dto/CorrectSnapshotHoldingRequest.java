package com.trackmywealth.backend.dto;

import com.trackmywealth.backend.validation.ValidCurrencyCode;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

/**
 * A member's correction of one imported position (#689): the whole correction, so a figure left out
 * is the statement's again. {@code quantity}, {@code costBasis} or both.
 */
@Schema(
    description =
        "The whole correction of the position: a figure left out is the statement's again. Send"
            + " quantity, costBasis or both, and costBasis with costBasisCurrency; other"
            + " combinations return HTTP 422.")
public record CorrectSnapshotHoldingRequest(
    @Schema(
            description =
                "The units the broker shows. The value becomes the statement's in proportion to"
                    + " the units. A cost basis the statement prints is for its own units, so it"
                    + " does not count with other units; send costBasis to give one.")
        @Positive
        @Digits(integer = 18, fraction = 10)
        BigDecimal quantity,
    @Schema(description = "The total cost of the units, in costBasisCurrency.")
        @PositiveOrZero
        @Digits(integer = 16, fraction = 4)
        BigDecimal costBasis,
    @ValidCurrencyCode String costBasisCurrency,
    @Schema(
            description =
                "For a cost basis in another currency: its cost in the account currency at the"
                    + " purchase-date rate(s). Omit for a cost basis in the account currency.")
        @PositiveOrZero
        @Digits(integer = 16, fraction = 4)
        BigDecimal costBasisInAccountCurrency,
    @Schema(
            description =
                "Whether the member worked the cost basis out. Defaults to false; true needs costBasis.")
        Boolean costBasisIsEstimated) {}
