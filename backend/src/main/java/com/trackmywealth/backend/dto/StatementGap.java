package com.trackmywealth.backend.dto;

import java.math.BigDecimal;

/**
 * US-07-45: two consecutive statements of an account whose balances do not connect.
 *
 * @param unexplained the change of the balance between them that no transaction explains, with the
 *     statements' own sign
 */
public record StatementGap(
    ImportedStatement earlier, ImportedStatement later, BigDecimal unexplained) {}
