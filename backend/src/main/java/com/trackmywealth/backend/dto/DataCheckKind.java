package com.trackmywealth.backend.dto;

/**
 * What a data check found (US-07-45, S15), in the order the list shows the kinds of one severity.
 *
 * <p>Units, duplicates and statement gaps are {@link DataCheckSeverity#LIMITS_DETAIL}: a depot is
 * valued from its newest holdings statement, not from its orders, and a doubled or missing booking
 * that makes a balance wrong raises {@link #BALANCE_DIFFERS} by itself (product owner, 2026-12-25).
 */
public enum DataCheckKind {
  /** The newest observed balance disagrees with the ledger: an open reconciliation difference. */
  BALANCE_DIFFERS(DataCheckSeverity.AFFECTS_TOTAL),
  /** The account has no known value, so the totals leave it out. */
  VALUE_UNKNOWN(DataCheckSeverity.AFFECTS_TOTAL),
  /** The statement or valuation the value rests on is old. */
  VALUE_STALE(DataCheckSeverity.LIMITS_DETAIL),
  /** Positions without a cost basis: their gain cannot be shown. */
  COST_BASIS_MISSING(DataCheckSeverity.LIMITS_DETAIL),
  /** Positions with a cost basis in another currency and no cost in the account's. */
  COST_BASIS_FOREIGN(DataCheckSeverity.LIMITS_DETAIL),
  /** An open holdings import lists positions that match no security. */
  SECURITY_UNRESOLVED(DataCheckSeverity.LIMITS_DETAIL),
  /** A held security lacks master data an analysis needs. */
  SECURITY_INCOMPLETE(DataCheckSeverity.LIMITS_DETAIL),
  /** Transactions still in UNCATEGORIZED. */
  UNCATEGORISED(DataCheckSeverity.LIMITS_DETAIL),
  /** Some units of a security were known, but more were sold. */
  NEGATIVE_UNITS(DataCheckSeverity.LIMITS_DETAIL),
  /** A sale with no earlier buy and no earlier holdings statement listing the security. */
  SELL_WITHOUT_BUY(DataCheckSeverity.LIMITS_DETAIL),
  /** Two consecutive imported statements whose balances do not connect. */
  STATEMENT_GAP(DataCheckSeverity.LIMITS_DETAIL),
  /** Equal bookings of different origin. */
  DUPLICATE_SUSPECTED(DataCheckSeverity.LIMITS_DETAIL);

  private final DataCheckSeverity severity;

  DataCheckKind(DataCheckSeverity severity) {
    this.severity = severity;
  }

  public DataCheckSeverity getSeverity() {
    return severity;
  }
}
