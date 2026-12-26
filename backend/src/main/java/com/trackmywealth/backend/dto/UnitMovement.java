package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * US-07-45: a buy or sell in effect, as the units check reads it.
 *
 * @param quantity signed as the ledger stores it: positive for a buy, negative for a sell
 * @param tradeDate the trade date, or the booking date for a row without one
 */
public record UnitMovement(
    UUID transactionId,
    UUID accountId,
    UUID securityId,
    BigDecimal quantity,
    LocalDate tradeDate) {}
