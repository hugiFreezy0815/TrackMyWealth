package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * Position count, valuation and unrealised gain from the same holdings statement (#440).
 *
 * @param securityIds the securities the statement holds, whether or not its value is known
 * @param missingCostBasisSecurityIds the positions {@code missingCostBasisCount} counts (US-07-45)
 * @param foreignCostBasisSecurityIds the positions {@code foreignCurrencyCostBasisCount} counts
 */
public record ReportedAccountHoldings(
    LocalDate snapshotDate,
    int positionsCount,
    @Nullable NativeAccountValue value,
    @Nullable BigDecimal totalReturn,
    @Nullable BigDecimal totalReturnPercent,
    @Nullable Integer missingCostBasisCount,
    @Nullable Integer foreignCurrencyCostBasisCount,
    List<UUID> securityIds,
    List<UUID> missingCostBasisSecurityIds,
    List<UUID> foreignCostBasisSecurityIds) {

  public ReportedAccountHoldings {
    // Defensive/immutable copies (SpotBugs EI_EXPOSE_REP).
    securityIds = List.copyOf(securityIds);
    missingCostBasisSecurityIds = List.copyOf(missingCostBasisSecurityIds);
    foreignCostBasisSecurityIds = List.copyOf(foreignCostBasisSecurityIds);
  }

  /** A statement whose value is not known: only what it holds. */
  public ReportedAccountHoldings(LocalDate snapshotDate, List<UUID> securityIds) {
    this(
        snapshotDate,
        securityIds.size(),
        null,
        null,
        null,
        null,
        null,
        securityIds,
        List.of(),
        List.of());
  }
}
