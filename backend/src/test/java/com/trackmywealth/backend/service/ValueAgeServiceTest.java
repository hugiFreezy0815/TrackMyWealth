package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.time.Period;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** The age rule of #380, shared by account values and positions (#872). */
class ValueAgeServiceTest {

  private static final LocalDate AS_OF = LocalDate.of(2026, 12, 29);

  private final ValueAgeService service = new ValueAgeService(Period.ofDays(45));

  @Test
  void aValueIsOutdatedFromTheDayAfterTheLimit() {
    assertThat(service.isOutdated(AS_OF.minusDays(45), AS_OF)).isFalse();
    assertThat(service.isOutdated(AS_OF.minusDays(46), AS_OF)).isTrue();
  }

  @Test
  void aCalendarPeriodCountsInMonths() {
    ValueAgeService monthly = new ValueAgeService(Period.ofMonths(1));

    assertThat(monthly.isOutdated(LocalDate.of(2026, 11, 29), AS_OF)).isFalse();
    assertThat(monthly.isOutdated(LocalDate.of(2026, 11, 28), AS_OF)).isTrue();
  }

  @Test
  void aValueWithoutAConfirmationDateIsNeverOutdated() {
    assertThat(service.isOutdated(null, AS_OF)).isFalse();
  }

  @ParameterizedTest
  @ValueSource(strings = {"P0D", "P-1D"})
  void aNonPositivePeriodFailsStartup(String period) {
    assertThatThrownBy(() -> new ValueAgeService(Period.parse(period)))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessageContaining("app.valuation.snapshot-stale-after");
  }
}
