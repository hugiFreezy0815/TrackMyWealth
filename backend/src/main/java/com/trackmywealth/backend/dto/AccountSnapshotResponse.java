package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * An account snapshot and its holdings (US-25-01). {@code balance} is {@code null} for a snapshot
 * without an observed own-currency balance; {@code updatedAt} is {@code null} until the snapshot
 * first changes: replaced by hand, corrected (#689), or changed by an import or its rollback.
 * {@code unitsConfirmedAt} is when a member confirmed that the units match the broker (US-07-45),
 * {@code null} while nobody has or once the units changed.
 */
public record AccountSnapshotResponse(
    UUID id,
    UUID accountId,
    LocalDate snapshotDate,
    @Nullable BigDecimal balance,
    String currency,
    String source,
    boolean openingBalance,
    OffsetDateTime createdAt,
    @Nullable OffsetDateTime updatedAt,
    @Nullable OffsetDateTime unitsConfirmedAt,
    int version,
    List<SnapshotHoldingResponse> holdings,
    List<SnapshotCashBalance> foreignCashBalances) {

  public AccountSnapshotResponse {
    // Defensive/immutable copy (SpotBugs EI_EXPOSE_REP), same as SecurityCreation.
    holdings = List.copyOf(holdings);
    foreignCashBalances =
        foreignCashBalances == null ? List.of() : List.copyOf(foreignCashBalances);
  }
}
