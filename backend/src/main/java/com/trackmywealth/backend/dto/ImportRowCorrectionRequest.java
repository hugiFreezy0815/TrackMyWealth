package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * The member's values for one preview row (US-07-43): all four, as the row shall be imported, so
 * the same request twice gives the same row. What a file states beyond them (value date,
 * counterparty, bank reference, original amount) stays as the file gave it. {@code description} is
 * trimmed; blank or missing means none, and the row is then described by its counterparty, as an
 * imported row without a description is.
 */
public record ImportRowCorrectionRequest(
    @NotBlank String transactionType,
    @NotNull LocalDate bookingDate,
    @Schema(
            description =
                "Signed like the row's canonical amount (negative leaves the account), in the row's"
                    + " currency; never zero. For a row the file left unreadable, in the account's"
                    + " currency.")
        @NotNull
        @Digits(integer = 16, fraction = 4)
        BigDecimal amount,
    @Schema(
            description =
                "At most 500 characters, unless it is the file's own description unchanged, which"
                    + " may be longer.")
        String description) {

  /**
   * As long as the longest description a CAMT statement's row keeps. Checked by the service, which
   * knows the file's own.
   */
  public static final int DESCRIPTION_MAX_LENGTH = 500;

  public ImportRowCorrectionRequest {
    description = RequestStrings.blankToNull(description);
    if (description != null) {
      description = description.strip();
    }
  }
}
