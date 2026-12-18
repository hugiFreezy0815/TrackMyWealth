package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.util.Objects;

/**
 * The signed form of a valuation, shared by every response that shows signed amounts (the Portfolio
 * View, the account list): assets positive, liabilities negative, so a client adds them up as they
 * are. An {@link AccountValuation} itself keeps a magnitude plus a {@code nature}.
 *
 * <p>{@link #assetPart} and {@link #liabilityPart} split a value for responses with separate asset
 * and liability totals (net worth, a portfolio's summary). PO decision 2026-12-17 (#747): a
 * liability in credit, such as a card after a refund, counts as an asset, so liabilities are never
 * negative and a card credit never hides part of other debt. {@code assetPart - liabilityPart} is
 * always the signed value, so net worth stays the same.
 */
public final class SignedAmounts {

  private static final String LIABILITY = "LIABILITY";

  private SignedAmounts() {}

  /** The valuation's value with the sign of its nature; {@code null} when it is unknown. */
  public static BigDecimal of(AccountValuation valuation) {
    if (!valuation.valueKnown()) {
      return null;
    }
    // valueKnown: the value is there.
    BigDecimal value = Objects.requireNonNull(valuation.value(), "value");
    return LIABILITY.equals(valuation.nature()) ? value.negate() : value;
  }

  /**
   * What a known value adds to the assets: an asset's value, or the magnitude of a liability in
   * credit (a negative amount owed); zero for a liability that is owed.
   */
  public static BigDecimal assetPart(String nature, BigDecimal value) {
    return LIABILITY.equals(nature) ? value.min(BigDecimal.ZERO).negate() : value;
  }

  /**
   * What a known value adds to the liabilities: the amount a liability owes, never negative; zero
   * for an asset and for a liability in credit.
   */
  public static BigDecimal liabilityPart(String nature, BigDecimal value) {
    return LIABILITY.equals(nature) ? value.max(BigDecimal.ZERO) : BigDecimal.ZERO;
  }
}
