package com.trackmywealth.backend.dto;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Locale;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** The country grouping of the allocation by region (#696). */
class RegionTest {

  @ParameterizedTest
  @CsvSource({
    "CH, EUROPE",
    "GB, EUROPE",
    "US, NORTH_AMERICA",
    "MX, LATIN_AMERICA",
    "JP, ASIA_PACIFIC",
    "TR, MIDDLE_EAST_AFRICA",
    "ZA, MIDDLE_EAST_AFRICA"
  })
  void aCountryBelongsToItsRegion(String country, Region region) {
    assertThat(Region.of(country)).isEqualTo(region);
  }

  @Test
  void noCountryAndNoRealCountryAreUnknown() {
    assertThat(Region.of(null)).isEqualTo(Region.UNKNOWN);
    assertThat(Region.of("XS")).isEqualTo(Region.UNKNOWN);
    assertThat(Region.of("")).isEqualTo(Region.UNKNOWN);
  }

  @Test
  void everyIsoCountryHasARegionExceptUninhabitedTerritories() {
    assertThat(
            Stream.of(Locale.getISOCountries())
                .filter(country -> Region.of(country) == Region.UNKNOWN))
        .containsExactlyInAnyOrder("AQ", "BV", "GS", "HM", "IO", "TF");
  }
}
