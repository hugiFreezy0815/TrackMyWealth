package com.trackmywealth.backend.dto;

import java.math.BigDecimal;

/**
 * US-07-45: what bookings moved in the account's currency, and how many of them were converted.
 * Internal, not part of any API response.
 */
public record LedgerMovement(BigDecimal amount, long converted) {

  public static final LedgerMovement NONE = new LedgerMovement(BigDecimal.ZERO, 0);

  public LedgerMovement plus(BigDecimal more, long moreConverted) {
    return new LedgerMovement(amount.add(more), converted + moreConverted);
  }

  public LedgerMovement plus(LedgerMovement other) {
    return plus(other.amount, other.converted);
  }
}
