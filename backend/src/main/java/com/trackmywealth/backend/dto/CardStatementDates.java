package com.trackmywealth.backend.dto;

import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/**
 * The dates of a credit card's current statement, for a list row to show without reading the
 * statement itself.
 *
 * @param statementDate the most recently closed statement date; {@code null} without a statement
 *     day
 * @param dueDate when that statement is due; {@code null} while the statement cycle is not fully
 *     configured
 */
public record CardStatementDates(@Nullable LocalDate statementDate, @Nullable LocalDate dueDate) {

  /** An account that is no card, or a card without a statement cycle. */
  public static final CardStatementDates NONE = new CardStatementDates(null, null);
}
