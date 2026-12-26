package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * US-07-45: a security of which an account sold more units than were known.
 *
 * @param missingUnits the units sold beyond those known, over all of {@code sales}
 * @param newest the trade date of the newest of {@code sales}
 * @param sales the sales that exceeded the known units, newest first
 */
public record UnitsFinding(
    DataCheckKind kind,
    UUID accountId,
    UUID securityId,
    BigDecimal missingUnits,
    LocalDate newest,
    List<UUID> sales) {

  public UnitsFinding {
    // Defensive/immutable copy (SpotBugs EI_EXPOSE_REP).
    sales = List.copyOf(sales);
  }
}
