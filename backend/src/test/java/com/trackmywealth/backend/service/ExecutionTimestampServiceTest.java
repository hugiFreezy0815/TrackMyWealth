package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

/** #717: PF-3 timestamps as execution instants, only where they resolve reliably. */
class ExecutionTimestampServiceTest {

  @Test
  void aPostFinanceTimestampKeepsItsTimeOfDayInSwissLocalTime() {
    // Winter (CET, +01:00) and summer (CEST, +02:00).
    assertThat(ExecutionTimestampService.postFinanceETrading("Kauf", "03-02-2031 09:17:43"))
        .contains(OffsetDateTime.parse("2031-02-03T09:17:43+01:00"));
    assertThat(ExecutionTimestampService.postFinanceETrading("Kauf", " 14-07-2031 21:04:09 "))
        .contains(OffsetDateTime.parse("2031-07-14T21:04:09+02:00"));
  }

  @Test
  void twoTradesOfOneDayKeepTheirSequence() {
    OffsetDateTime sale =
        ExecutionTimestampService.postFinanceETrading("Kauf", "14-07-2031 10:05:01").orElseThrow();
    OffsetDateTime buy =
        ExecutionTimestampService.postFinanceETrading("Kauf", "14-07-2031 10:05:02").orElseThrow();

    assertThat(sale).isBefore(buy);
    // Partial fills tie at the source's precision: the same instant, not an invented order.
    assertThat(ExecutionTimestampService.postFinanceETrading("Kauf", "14-07-2031 10:05:01"))
        .contains(sale);
  }

  // #743 review: every PF-3 row has a time, but only a buy or sale is executed; the ledger
  // refuses an execution time on any other type.
  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"Dividende", "Einzahlung", "Depotgebühr", "Titelumbuchung", "kauf"})
  void onlyATradeRowGetsAnExecutionTime(String transactionType) {
    assertThat(
            ExecutionTimestampService.postFinanceETrading(transactionType, "03-02-2031 09:17:43"))
        .isEmpty();
    assertThat(ExecutionTimestampService.postFinanceETrading(" Verkauf ", "03-02-2031 09:17:43"))
        .isPresent();
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(
      strings = {
        " ",
        // Date only: the trade date stays usable, the execution time stays empty.
        "14-07-2031",
        // Another layout, or no such day.
        "2031-07-14 10:05:01",
        "14.07.2031 10:05:01",
        "31-06-2031 10:05:01",
        "14-07-2031 24:00:00",
        // An offset the PF-3 layout does not have.
        "14-07-2031 10:05:01+02:00"
      })
  void aMissingOrUnreadableTimestampResolvesToNone(String datum) {
    assertThat(ExecutionTimestampService.postFinanceETrading("Kauf", datum)).isEmpty();
  }

  @Test
  void aLocalTimeTheClockChangeSkipsOrRepeatsHasNoInstant() {
    // 2031: Swiss summer time starts on 30 March (02:00 -> 03:00), ends on 26 October (03:00 ->
    // 02:00, so 02:00-02:59 happens twice).
    assertThat(ExecutionTimestampService.postFinanceETrading("Kauf", "30-03-2031 02:30:00"))
        .isEmpty();
    assertThat(ExecutionTimestampService.postFinanceETrading("Kauf", "26-10-2031 02:30:00"))
        .isEmpty();

    assertThat(ExecutionTimestampService.postFinanceETrading("Kauf", "30-03-2031 03:00:00"))
        .contains(OffsetDateTime.parse("2031-03-30T03:00:00+02:00"));
    assertThat(ExecutionTimestampService.postFinanceETrading("Kauf", "26-10-2031 03:00:00"))
        .contains(OffsetDateTime.parse("2031-10-26T03:00:00+01:00"));
  }

  @Test
  void resolveTakesAnyZone() {
    assertThat(
            ExecutionTimestampService.resolve(
                LocalDateTime.of(2031, 7, 14, 15, 30), ZoneId.of("America/New_York")))
        .contains(OffsetDateTime.parse("2031-07-14T15:30:00-04:00"));
  }
}
