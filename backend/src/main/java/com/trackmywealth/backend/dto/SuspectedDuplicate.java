package com.trackmywealth.backend.dto;

import java.time.LocalDate;
import java.util.UUID;

/**
 * US-07-45: one booking the ledger may hold more than once. A query projection of {@code
 * TransactionRepository}; internal, not part of any API response.
 */
public interface SuspectedDuplicate {
  UUID getAccountId();

  LocalDate getBookingDate();

  /** The equal rows, oldest first, separated by commas. */
  String getTransactionIds();
}
