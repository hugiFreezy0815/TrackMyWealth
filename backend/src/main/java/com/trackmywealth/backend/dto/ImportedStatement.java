package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * US-07-45: the balances a committed statement states. The opening ones are {@code null} when its
 * file states only one. A liability's balance is the positive amount owed.
 *
 * @param openingAfterDay whether the opening balance is known to include its own day's bookings
 */
public record ImportedStatement(
    UUID importBatchId,
    UUID accountId,
    @Nullable LocalDate openingDate,
    @Nullable BigDecimal openingBalance,
    boolean openingAfterDay,
    LocalDate closingDate,
    BigDecimal closingBalance,
    String currency) {}
