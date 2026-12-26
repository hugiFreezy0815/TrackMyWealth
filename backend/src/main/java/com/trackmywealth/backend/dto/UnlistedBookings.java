package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * US-07-45: the bookings of a statement's closing day that its file does not list. A query
 * projection of {@code TransactionRepository}; internal, not part of any API response.
 */
public interface UnlistedBookings {
  UUID getImportBatchId();

  /** Their sum in the account's currency. */
  BigDecimal getAmount();

  /** How many of them were converted into the account's currency. */
  long getConverted();
}
