package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;

/**
 * The one rounding rule for shares of a whole (#747, #696): percentages in hundredths that add up
 * to exactly 100.00. Each share is rounded down, then the leftover hundredths go to the largest
 * remainders, the earlier value winning a tie.
 */
public final class LargestRemainder {
  private static final int HUNDRED_PERCENT = 10_000;

  private LargestRemainder() {}

  /**
   * The share of each of {@code values} in their sum, in the same order. A value of zero or less
   * takes no part and has the share 0.00; without any positive value every share is 0.00.
   */
  public static List<BigDecimal> sharesOf(List<BigDecimal> values) {
    List<BigDecimal> positive = values.stream().map(value -> value.max(BigDecimal.ZERO)).toList();
    BigDecimal total = positive.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
    if (total.signum() == 0) {
      return values.stream().map(value -> BigDecimal.valueOf(0, 2)).toList();
    }
    List<Integer> hundredths = new ArrayList<>();
    List<BigDecimal> remainders = new ArrayList<>();
    int leftover = HUNDRED_PERCENT;
    for (BigDecimal value : positive) {
      BigDecimal[] quotientAndRemainder = value.movePointRight(4).divideAndRemainder(total);
      int whole = quotientAndRemainder[0].intValueExact();
      leftover -= whole;
      hundredths.add(whole);
      remainders.add(quotientAndRemainder[1]);
    }
    // The remainders add up to leftover x total and each is below total, so a value without a
    // remainder - a zero one included - never gets an extra hundredth.
    Set<Integer> extra =
        new HashSet<>(
            IntStream.range(0, positive.size())
                .boxed()
                .sorted(Comparator.<Integer, BigDecimal>comparing(remainders::get).reversed())
                .limit(leftover)
                .toList());
    return IntStream.range(0, positive.size())
        .mapToObj(
            index ->
                BigDecimal.valueOf(hundredths.get(index) + (extra.contains(index) ? 1L : 0L), 2))
        .toList();
  }
}
