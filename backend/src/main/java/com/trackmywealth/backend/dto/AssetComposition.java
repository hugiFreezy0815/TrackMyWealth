package com.trackmywealth.backend.dto;

import com.trackmywealth.backend.dto.AssetCompositionResponse.AssetShare;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

/**
 * The Overview's asset composition (#747): each section's gross asset value and its share of all
 * gross assets, in hundredths that add up to exactly 100.00 % ({@link LargestRemainder}). A static
 * helper like {@link SignedAmounts}, kept out of {@code service}, where every class must be a
 * service.
 */
public final class AssetComposition {
  private AssetComposition() {}

  public static AssetCompositionResponse of(
      Map<PortfolioSection, BigDecimal> grossAssets, BigDecimal liabilities, boolean complete) {
    List<GrossSection> positive =
        grossAssets.entrySet().stream()
            .map(entry -> new GrossSection(entry.getKey(), entry.getValue()))
            .filter(section -> section.value().signum() > 0)
            .sorted(
                Comparator.comparing(GrossSection::value)
                    .reversed()
                    .thenComparing(GrossSection::section))
            .toList();
    List<BigDecimal> shares =
        LargestRemainder.sharesOf(positive.stream().map(GrossSection::value).toList());
    List<AssetShare> assets = new ArrayList<>();
    for (int i = 0; i < positive.size(); i++) {
      GrossSection section = positive.get(i);
      assets.add(new AssetShare(section.section(), section.value(), shares.get(i)));
    }
    return new AssetCompositionResponse(assets, liabilities, complete);
  }

  private record GrossSection(PortfolioSection section, BigDecimal value) {}
}
