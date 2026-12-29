package com.trackmywealth.backend.service;

import java.time.LocalDate;
import java.time.Period;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * #380: the one rule for when a value was last confirmed too long ago, more than {@code
 * app.valuation.snapshot-stale-after} before the valuation date. An account's value and the
 * positions of its holdings statement (#872) both follow it, so they change status on the same day.
 */
@Service
public class ValueAgeService {

  private final Period staleAfter;

  public ValueAgeService(
      @Value("${app.valuation.snapshot-stale-after:P45D}") Period snapshotStaleAfter) {
    // A non-positive period would mark every snapshot stale, one taken today included.
    if (snapshotStaleAfter.isNegative() || snapshotStaleAfter.isZero()) {
      throw new IllegalArgumentException(
          "app.valuation.snapshot-stale-after must be a positive period.");
    }
    this.staleAfter = snapshotStaleAfter;
  }

  /**
   * Whether a value last confirmed on {@code confirmedOn} is out of date on {@code asOf}; one
   * exactly as old as the limit is not. A value without such a date, e.g. from the ledger, never
   * is.
   */
  public boolean isOutdated(@Nullable LocalDate confirmedOn, LocalDate asOf) {
    return confirmedOn != null && confirmedOn.isBefore(asOf.minus(staleAfter));
  }
}
