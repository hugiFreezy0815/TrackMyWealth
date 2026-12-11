package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.AccountValuation;
import com.trackmywealth.backend.dto.AssetCompositionResponse;
import com.trackmywealth.backend.dto.AssetCompositionResponse.AssetShare;
import com.trackmywealth.backend.dto.PortfolioSection;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;

final class AssetComposition {
  private static final int HUNDRED_PERCENT = 10_000;

  private AssetComposition() {}

  static AssetCompositionResponse of(
      Map<PortfolioSection, List<AccountValuation>> bySection,
      BigDecimal liabilities,
      boolean complete) {
    List<GrossSection> positive =
        bySection.entrySet().stream()
            .map(entry -> new GrossSection(entry.getKey(), grossValue(entry.getValue())))
            .filter(section -> section.value().signum() > 0)
            .sorted(
                Comparator.comparing(GrossSection::value)
                    .reversed()
                    .thenComparing(GrossSection::section))
            .toList();
    BigDecimal total =
        positive.stream().map(GrossSection::value).reduce(BigDecimal.ZERO, BigDecimal::add);
    List<Allocation> allocations = new ArrayList<>();
    int remaining = HUNDRED_PERCENT;
    for (GrossSection section : positive) {
      BigDecimal[] quotientAndRemainder =
          section.value().movePointRight(4).divideAndRemainder(total);
      int hundredths = quotientAndRemainder[0].intValueExact();
      remaining -= hundredths;
      allocations.add(new Allocation(section, hundredths, quotientAndRemainder[1]));
    }
    // Largest remainder: distribute the leftover hundredths without changing the legend order.
    List<PortfolioSection> extra =
        allocations.stream()
            .sorted(Comparator.comparing(Allocation::remainder).reversed())
            .limit(remaining)
            .map(allocation -> allocation.section().section())
            .toList();
    List<AssetShare> assets =
        allocations.stream()
            .map(allocation -> {
              GrossSection section = allocation.section();
              int hundredths =
                  allocation.hundredths() + (extra.contains(section.section()) ? 1 : 0);
              return new AssetShare(
                  section.section(), section.value(), BigDecimal.valueOf(hundredths, 2));
            })
            .toList();
    return new AssetCompositionResponse(assets, liabilities, complete);
  }

  private static BigDecimal grossValue(List<AccountValuation> valuations) {
    return valuations.stream()
        .filter(valuation -> valuation.valueKnown() && "ASSET".equals(valuation.nature()))
        .map(valuation -> Objects.requireNonNull(valuation.value(), "value"))
        .reduce(BigDecimal.ZERO, BigDecimal::add);
  }

  private record GrossSection(PortfolioSection section, BigDecimal value) {}

  private record Allocation(GrossSection section, int hundredths, BigDecimal remainder) {}
}
