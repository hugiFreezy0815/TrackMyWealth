package com.trackmywealth.backend.dto;

/** How much a data check matters (US-07-45, S15), the more severe first. */
public enum DataCheckSeverity {
  /** Net worth and a section total are uncertain because of it. */
  AFFECTS_TOTAL,
  /** The totals stand as shown, but a detail is missing, old or doubtful. */
  LIMITS_DETAIL
}
