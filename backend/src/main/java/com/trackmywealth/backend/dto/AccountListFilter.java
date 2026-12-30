package com.trackmywealth.backend.dto;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The filters of {@code GET /api/v1/accounts} (US-05-06, #380); each one left out matches every
 * account, and several narrow the list together.
 *
 * @param portfolioId only the accounts of this portfolio; one of another workspace matches nothing,
 *     exactly like an unknown id
 * @param accountType only accounts of this type, one of the {@code account_type} values
 * @param section only the accounts shown in this section (US-04-15, #691): the ones its net-worth
 *     subtotal counts, unless {@code archived} asks for the archived ones
 * @param archived {@code true} lists the archived accounts instead of the active ones
 */
public record AccountListFilter(
    @Nullable UUID portfolioId,
    @Nullable String accountType,
    @Nullable PortfolioSection section,
    boolean archived) {}
