package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * US-07-45: a data check that was settled lately. Only a balance difference records when that was;
 * every other kind is derived on read and simply disappears once fixed (product owner, 2026-12-25).
 *
 * @param asOf the date of the snapshot that was compared
 * @param resolution {@code RESOLVED} (the ledger agrees again), {@code ACCEPTED} or {@code
 *     DISMISSED} (a member's decision), as in {@link ReconciliationResultResponse}
 */
public record ResolvedDataCheckResponse(
    DataCheckKind kind,
    UUID accountId,
    String accountName,
    UUID portfolioId,
    String portfolioName,
    LocalDate asOf,
    @Nullable BigDecimal differenceAmount,
    String currency,
    UUID reconciliationId,
    String resolution,
    OffsetDateTime resolvedAt) {}
