package com.trackmywealth.backend.dto;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

/** The asset/liability split behind net worth and a portfolio's summary (PO 2026-12-17, #747). */
class SignedAmountsTest {

  @Test
  void anAssetCountsInTheAssetsWithItsSign() {
    assertThat(SignedAmounts.assetPart("ASSET", new BigDecimal("1200")))
        .isEqualByComparingTo("1200");
    // An overdrawn current account stays an asset with a negative value, as before.
    assertThat(SignedAmounts.assetPart("ASSET", new BigDecimal("-30"))).isEqualByComparingTo("-30");
    assertThat(SignedAmounts.liabilityPart("ASSET", new BigDecimal("1200"))).isZero();
  }

  @Test
  void aLiabilityThatIsOwedCountsOnlyInTheLiabilities() {
    assertThat(SignedAmounts.liabilityPart("LIABILITY", new BigDecimal("600000")))
        .isEqualByComparingTo("600000");
    assertThat(SignedAmounts.assetPart("LIABILITY", new BigDecimal("600000"))).isZero();
  }

  @Test
  void aLiabilityInCreditCountsAsAnAssetAndNeverAsNegativeDebt() {
    assertThat(SignedAmounts.assetPart("LIABILITY", new BigDecimal("-50")))
        .isEqualByComparingTo("50");
    assertThat(SignedAmounts.liabilityPart("LIABILITY", new BigDecimal("-50"))).isZero();
  }

  @Test
  void thePartsAlwaysAddUpToTheSignedValue() {
    for (String nature : new String[] {"ASSET", "LIABILITY"}) {
      for (String amount : new String[] {"-50", "0", "75.25"}) {
        BigDecimal value = new BigDecimal(amount);
        BigDecimal signed = "LIABILITY".equals(nature) ? value.negate() : value;
        assertThat(
                SignedAmounts.assetPart(nature, value)
                    .subtract(SignedAmounts.liabilityPart(nature, value)))
            .as("%s %s", nature, amount)
            .isEqualByComparingTo(signed);
      }
    }
  }
}
