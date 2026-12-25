package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** US-07-45: what an account's ledger moved on one booking date, in the account's currency. */
public record AccountDayAmount(UUID accountId, LocalDate date, BigDecimal amount) {}
