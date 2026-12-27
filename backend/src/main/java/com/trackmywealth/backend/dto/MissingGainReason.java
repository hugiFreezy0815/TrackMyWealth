package com.trackmywealth.backend.dto;

/** Why a security held in one or more accounts has no total unrealised gain (US-15-13, #696). */
public enum MissingGainReason {
  /** At least one account's position has no cost basis. */
  COST_BASIS_MISSING,
  /**
   * The cost bases are not all known in one currency that every account's value is stated in - a
   * cost is never converted at today's rate (#527).
   */
  COST_CURRENCY,
  /** At least one account's position has no known value. */
  VALUE_UNKNOWN
}
