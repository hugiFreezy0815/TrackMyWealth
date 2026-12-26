package com.trackmywealth.backend.dto;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/** The rounding rule of every share (#747, #696). */
class LargestRemainderTest {

  @Test
  void theLeftoverHundredthGoesToTheEarlierOfEqualRemainders() {
    assertThat(shares("1", "1", "1")).containsExactly("33.34", "33.33", "33.33");
  }

  @Test
  void theLeftoverHundredthGoesToTheLargestRemainder() {
    // 16.666… and 83.333…: the smaller value has the larger remainder.
    assertThat(shares("5", "1")).containsExactly("83.33", "16.67");
  }

  @Test
  void manySmallValuesStillAddUpToExactlyOneHundred() {
    List<BigDecimal> shares = LargestRemainder.sharesOf(Collections.nCopies(30_007, one()));

    assertThat(shares.stream().reduce(BigDecimal.ZERO, BigDecimal::add)).isEqualTo("100.00");
  }

  @Test
  void aValueOfZeroOrLessTakesNoPart() {
    assertThat(shares("2", "0", "-5", "1")).containsExactly("66.67", "0.00", "0.00", "33.33");
  }

  @Test
  void withoutAPositiveValueThereIsNothingToShare() {
    assertThat(shares("0", "-1")).containsExactly("0.00", "0.00");
    assertThat(shares()).isEmpty();
  }

  private static BigDecimal one() {
    return BigDecimal.ONE;
  }

  private static List<String> shares(String... values) {
    return LargestRemainder.sharesOf(Stream.of(values).map(BigDecimal::new).toList()).stream()
        .map(BigDecimal::toPlainString)
        .toList();
  }
}
