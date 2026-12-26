package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * US-15-13 (#696): the positions of one or all accounts, one entry per security. A report, not a
 * paged list: its shares and total cover every position, and each account adds at most {@value
 * AccountPositionsResponse#MAX_POSITIONS}.
 */
public record SecurityPositionsResponse(
    @Schema(description = "Currency of totalValue and every position's value.") String currency,
    @Schema(
            description =
                "Date of the oldest holdings statement included; null without any position.")
        @Nullable LocalDate asOf,
    @Schema(
            description =
                "Sum of the known position values. Excludes cash held in the accounts, so it can"
                    + " differ from their market value.")
        BigDecimal totalValue,
    @Schema(
            description =
                "False when at least one position's value is unknown and not in the total.")
        boolean complete,
    @Schema(description = "The worst status of the positions.") ValueStatus valueStatus,
    @Schema(description = "By value descending (unknown values last), then securityId.")
        List<SecurityPositionResponse> positions) {

  public SecurityPositionsResponse {
    positions = List.copyOf(positions);
  }
}
