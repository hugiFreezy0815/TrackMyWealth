package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * US-07-45: what an account's ledger moved on one booking date, in the account's currency.
 *
 * @param converted how many of the bookings were converted, so that the sum may miss the bank's by
 *     a rounding difference
 */
public record AccountDayAmount(UUID accountId, LocalDate date, BigDecimal amount, long converted) {}
