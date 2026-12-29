package com.trackmywealth.backend.dto;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Where an account is shown in the Portfolio View (US-04-06): its section, and its type for the
 * client to label it. Decided by {@code AccountService#portfolioPlacementsOf}, the only place
 * allowed to read {@code account_type} (US-05-04).
 */
public record PortfolioPlacement(String accountType, PortfolioSection section) {

  /** The accounts of {@code placements} (keyed by account id) shown in {@code section}. */
  public static List<UUID> accountsIn(
      PortfolioSection section, Map<UUID, PortfolioPlacement> placements) {
    return placements.entrySet().stream()
        .filter(placement -> placement.getValue().section() == section)
        .map(Map.Entry::getKey)
        .toList();
  }
}
