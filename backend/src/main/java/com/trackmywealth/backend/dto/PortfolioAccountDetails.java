package com.trackmywealth.backend.dto;

import java.util.Map;
import java.util.UUID;

/**
 * US-04-06: the per-kind details of a portfolio's accounts for the Portfolio View, each looked up
 * once for the whole portfolio, keyed by account id. An account without such a detail has no entry.
 *
 * @param cardDates the current statement dates of a credit card
 * @param reconciliationStatuses each account's cash reconciliation status, including NEVER and
 *     NOT_RECONCILABLE where appropriate
 * @param linkedProperties the property account a mortgage finances
 */
public record PortfolioAccountDetails(
    Map<UUID, CardStatementDates> cardDates,
    Map<UUID, String> reconciliationStatuses,
    Map<UUID, UUID> linkedProperties) {

  public PortfolioAccountDetails {
    // Defensive/immutable copies (SpotBugs EI_EXPOSE_REP).
    cardDates = Map.copyOf(cardDates);
    reconciliationStatuses = Map.copyOf(reconciliationStatuses);
    linkedProperties = Map.copyOf(linkedProperties);
  }
}
