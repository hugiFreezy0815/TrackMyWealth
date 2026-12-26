package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/** US-07-45: the units of a security a holdings statement lists at the end of {@code date}. */
public record StatementUnits(
    UUID accountId, UUID securityId, LocalDate date, BigDecimal quantity) {}
