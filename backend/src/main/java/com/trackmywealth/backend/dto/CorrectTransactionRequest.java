package com.trackmywealth.backend.dto;

import com.trackmywealth.backend.validation.ValidCurrencyCode;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * Desired state for correcting a transaction (US-07-06 / FR-LIF-004).
 *
 * <p>This request is separate from {@link CreateTransactionRequest}: callers cannot change source
 * provenance or supply a new source idempotency key. The body supplies the desired financial state.
 * Merchant description, counterparty name and notes may be edited in place; financial changes
 * create a replacement.
 *
 * <p>Target account is optional and defaults to the current account. Reason is required only when
 * the original is imported (T2), because that correction voids the original. The body is the
 * desired state: an omitted FX rate, fee or counterparty means "none" (or "derive it", for the FX
 * rate), not "unchanged". The exceptions are {@code mcc}: omitted keeps the original's MCC, which
 * is source data; a different MCC is corrected like a financial field (a replacement carries it).
 * And {@code counterpartyName} (US-07-35): omitted keeps the original's, so a client that predates
 * the field does not erase an imported counterparty; an empty or blank one removes it.
 *
 * <p>{@code executedAt} (#717): omitted keeps the original's execution time while the trade's
 * timing stays as it was - the same type, security and day (its {@code tradeDate}, else its {@code
 * bookingDate}) - so a client that predates the field, or corrects only a price, does not drop it.
 * A trade moved to another day loses it unless the request sends one again. {@code clearExecutedAt}
 * removes it on the same day (a wrong time from the source): JSON null cannot say that, as it reads
 * like an omitted field. Sending both is a 422.
 *
 * <p>An FX rate equal to the server's estimate counts as omitted: a client sending back the row it
 * read echoes that estimate, which is no disclosed rate. So a correction cannot confirm an estimate
 * at the same value; a different rate, or a {@code billedAmount}, does replace it.
 *
 * <p>The category is not part of a correction: it is set and reset on {@code PUT/DELETE
 * .../category} (US-08-02), and a member's override carries over to a replacement whose type is
 * categorized, while its category is still assignable.
 */
public record CorrectTransactionRequest(
    UUID targetAccountId,
    @NotBlank String transactionType,
    @NotNull LocalDate bookingDate,
    @NotNull @Digits(integer = 16, fraction = 4) BigDecimal amount,
    @NotBlank @ValidCurrencyCode String currency,
    @Size(max = 255) String merchantDescription,
    @Pattern(regexp = "\\d{4}", message = "{tmw.validation.mcc}") String mcc,
    @Size(max = 2000) String notes,
    @Digits(integer = 10, fraction = 10) BigDecimal fxRateToAccountCurrency,
    @Digits(integer = 16, fraction = 4) BigDecimal billedAmount,
    @Digits(integer = 16, fraction = 4) BigDecimal feeAmount,
    UUID securityId,
    @Digits(integer = 18, fraction = 10) BigDecimal quantity,
    @Digits(integer = 10, fraction = 10) BigDecimal unitPrice,
    LocalDate tradeDate,
    LocalDate settlementDate,
    @Digits(integer = 16, fraction = 4) BigDecimal grossAmount,
    @Digits(integer = 16, fraction = 4) BigDecimal taxWithheldAmount,
    UUID counterpartyAccountId,
    @Digits(integer = 16, fraction = 4) BigDecimal counterpartyAmount,
    @Size(max = 500) String reason,
    @Size(max = CreateTransactionRequest.COUNTERPARTY_NAME_MAX_LENGTH) String counterpartyName,
    @Schema(
            description =
                "The trade's execution time. Omitted keeps the original's only while the type,"
                    + " security and day (tradeDate, else bookingDate) stay the same: a correction"
                    + " that changes any of them drops it unless it sends one for the new day. See"
                    + " clearExecutedAt to remove it on the same day.")
        OffsetDateTime executedAt,
    @Schema(
            description =
                "true removes the original's execution time (a wrong one from the source). Not"
                    + " together with executedAt (422).")
        boolean clearExecutedAt) {

  public CorrectTransactionRequest {
    transactionType = RequestStrings.blankToNull(transactionType);
    currency = RequestStrings.blankToNull(currency);
    merchantDescription = RequestStrings.blankToNull(merchantDescription);
    mcc = RequestStrings.blankToNull(mcc);
    notes = RequestStrings.blankToNull(notes);
    reason = RequestStrings.blankToNull(reason);
    // Not blankToNull: null is "keep the original's", blank is "remove it" (see the class doc).
    counterpartyName =
        counterpartyName == null || !counterpartyName.isBlank() ? counterpartyName : "";
    // TIMESTAMPTZ keeps microseconds: cut finer digits here, so a retry or an unchanged
    // correction compares equal to the stored instant (#743 review).
    if (executedAt != null) {
      executedAt = executedAt.truncatedTo(ChronoUnit.MICROS);
    }
  }

  /**
   * This request with {@code counterpartyName} resolved against the original's {@code current} one:
   * omitted keeps it, blank removes it (null). Only a resolved request may be applied.
   */
  public CorrectTransactionRequest withCounterpartyNameResolved(String current) {
    if (counterpartyName == null) {
      return withCounterpartyName(current);
    }
    return counterpartyName.isEmpty() ? withCounterpartyName(null) : this;
  }

  /**
   * This request with {@code executedAt} resolved against the original's {@code current} one (see
   * the class doc): omitted keeps it while the trade's type and day are unchanged, unless {@code
   * clearExecutedAt} removes it. The other arguments are the original's.
   */
  public CorrectTransactionRequest withExecutedAtResolved(
      OffsetDateTime current,
      String originalType,
      @Nullable UUID originalSecurityId,
      LocalDate originalTradeDate,
      LocalDate originalBookingDate) {
    // The day the trade counts on: its trade date, else its booking date. Adding a trade date
    // equal to the booking date keeps the day, so it keeps the time.
    LocalDate originalDay = originalTradeDate != null ? originalTradeDate : originalBookingDate;
    LocalDate day = tradeDate != null ? tradeDate : bookingDate;
    // A time the source stated for one security never carries over to another.
    boolean timingUnchanged =
        originalType.equals(transactionType)
            && Objects.equals(originalSecurityId, securityId)
            && originalDay.equals(day);
    if (executedAt != null || clearExecutedAt || current == null || !timingUnchanged) {
      return this;
    }
    return new CorrectTransactionRequest(
        targetAccountId,
        transactionType,
        bookingDate,
        amount,
        currency,
        merchantDescription,
        mcc,
        notes,
        fxRateToAccountCurrency,
        billedAmount,
        feeAmount,
        securityId,
        quantity,
        unitPrice,
        tradeDate,
        settlementDate,
        grossAmount,
        taxWithheldAmount,
        counterpartyAccountId,
        counterpartyAmount,
        reason,
        counterpartyName,
        current,
        false);
  }

  /** The replacement goes through exactly the same request validation as a new transaction. */
  public CreateTransactionRequest replacementRequest() {
    return new CreateTransactionRequest(
        transactionType,
        bookingDate,
        amount,
        currency,
        merchantDescription,
        mcc,
        notes,
        null,
        fxRateToAccountCurrency,
        billedAmount,
        feeAmount,
        securityId,
        quantity,
        unitPrice,
        tradeDate,
        settlementDate,
        grossAmount,
        taxWithheldAmount,
        counterpartyAccountId,
        counterpartyAmount,
        counterpartyName,
        executedAt);
  }

  private CorrectTransactionRequest withCounterpartyName(String name) {
    return new CorrectTransactionRequest(
        targetAccountId,
        transactionType,
        bookingDate,
        amount,
        currency,
        merchantDescription,
        mcc,
        notes,
        fxRateToAccountCurrency,
        billedAmount,
        feeAmount,
        securityId,
        quantity,
        unitPrice,
        tradeDate,
        settlementDate,
        grossAmount,
        taxWithheldAmount,
        counterpartyAccountId,
        counterpartyAmount,
        reason,
        name,
        executedAt,
        clearExecutedAt);
  }

  /** The same desired state with no FX rate: "let the server derive it". */
  public CorrectTransactionRequest withoutFxRate() {
    return new CorrectTransactionRequest(
        targetAccountId,
        transactionType,
        bookingDate,
        amount,
        currency,
        merchantDescription,
        mcc,
        notes,
        null,
        billedAmount,
        feeAmount,
        securityId,
        quantity,
        unitPrice,
        tradeDate,
        settlementDate,
        grossAmount,
        taxWithheldAmount,
        counterpartyAccountId,
        counterpartyAmount,
        reason,
        counterpartyName,
        executedAt,
        clearExecutedAt);
  }
}
