package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.AccountDayAmount;
import com.trackmywealth.backend.dto.ImportedStatement;
import com.trackmywealth.backend.dto.StatementGap;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** US-07-45: which statements do not connect, rule by rule of {@link StatementGapService}. */
class StatementGapServiceTest {

  private static final UUID ACCOUNT = UUID.randomUUID();
  private static final LocalDate JAN_31 = LocalDate.of(2026, 1, 31);
  private static final LocalDate MAR_1 = LocalDate.of(2026, 3, 1);
  private static final ImportedStatement JANUARY =
      statement(LocalDate.of(2026, 1, 1), "50", JAN_31, "100");

  @Test
  void balancesThatConnectAreNoGapHoweverQuietTheMonthsBetween() {
    assertThat(
            StatementGapService.unconnected(
                List.of(statement(MAR_1, "100", MAR_1.plusDays(30), "90"), JANUARY)))
        .isEmpty();
  }

  @Test
  void differentBalancesWithDaysBetweenAreAGap() {
    ImportedStatement march = statement(MAR_1, "140", MAR_1.plusDays(30), "90");

    assertThat(
            StatementGapService.unconnected(List.of(march, JANUARY)).stream().flatMap(List::stream))
        .singleElement()
        .satisfies(
            gap -> {
              assertThat(gap.earlier()).isEqualTo(JANUARY);
              assertThat(gap.later()).isEqualTo(march);
              assertThat(gap.unexplained()).isEqualByComparingTo("40");
            });
  }

  @Test
  void overlappingOrSameDayStatementsHaveNoDaysBetween() {
    assertThat(
            StatementGapService.unconnected(List.of(JANUARY, statement(JAN_31, "80", MAR_1, "90"))))
        .isEmpty();
  }

  @Test
  void aStatementWithoutAnOpeningBalanceIsComparedOnlyWithTheNextOne() {
    ImportedStatement february = statement(null, null, LocalDate.of(2026, 2, 28), "140");

    assertThat(StatementGapService.unconnected(List.of(JANUARY, february))).isEmpty();
    assertThat(
            StatementGapService.unconnected(
                List.of(JANUARY, february, statement(MAR_1, "140", MAR_1.plusDays(30), "90"))))
        .isEmpty();
  }

  // A file exported before the day's last booking closes on the statement's day with another
  // balance; which of the two was imported first, or has the smaller id, must not matter.
  @Test
  void oneOfSeveralStatementsOfADayIsEnoughToConnect() {
    ImportedStatement exported = statement(null, null, JAN_31, "120");
    ImportedStatement march = statement(MAR_1, "100", MAR_1.plusDays(30), "90");
    ImportedStatement exportedInMarch =
        statement(MAR_1.plusDays(5), "95", MAR_1.plusDays(30), "92");

    for (ImportedStatement other : List.of(exported, sameWithNewId(exported))) {
      assertThat(StatementGapService.unconnected(List.of(JANUARY, other, march))).isEmpty();
      assertThat(StatementGapService.unconnected(List.of(march, other, JANUARY))).isEmpty();
    }
    assertThat(StatementGapService.unconnected(List.of(JANUARY, exportedInMarch, march))).isEmpty();
  }

  @Test
  void aDayWithSeveralStatementsIsOneGapWhenNoneConnects() {
    ImportedStatement exported = statement(null, null, JAN_31, "120");
    ImportedStatement march = statement(MAR_1, "140", MAR_1.plusDays(30), "90");

    assertThat(StatementGapService.unconnected(List.of(JANUARY, exported, march)))
        .singleElement()
        .satisfies(
            pairs ->
                assertThat(pairs)
                    .extracting(StatementGap::earlier)
                    .containsExactlyInAnyOrder(JANUARY, exported));
  }

  @Test
  void transactionsBetweenThatExplainTheChangeCloseTheGap() {
    assertThat(unexplained(false, day(10, "50"), day(12, "-10"))).isEqualByComparingTo("0");
  }

  @Test
  void whatTheTransactionsLeaveOpenRemains() {
    assertThat(unexplained(false, day(10, "15"))).isEqualByComparingTo("25");
  }

  // Money leaving a card increases what is owed.
  @Test
  void aLiabilitysBalanceMovesAgainstItsLedger() {
    assertThat(unexplained(true, day(10, "-40"))).isEqualByComparingTo("0");
    assertThat(unexplained(true, day(10, "40"))).isEqualByComparingTo("80");
  }

  @Test
  void bookingsOutsideTheGapExplainNothing() {
    assertThat(
            unexplained(
                false,
                new AccountDayAmount(ACCOUNT, JAN_31, new BigDecimal("40")),
                new AccountDayAmount(ACCOUNT, MAR_1.plusDays(1), new BigDecimal("40"))))
        .isEqualByComparingTo("40");
  }

  // Some banks date the opening balance on the day before, after that day's bookings.
  @Test
  void theOpeningDaysBookingsMayBePartOfTheOpeningBalance() {
    AccountDayAmount onOpeningDay = new AccountDayAmount(ACCOUNT, MAR_1, new BigDecimal("40"));

    assertThat(unexplained(false, onOpeningDay)).isEqualByComparingTo("0");
    assertThat(unexplained(false, onOpeningDay, day(10, "40"))).isEqualByComparingTo("0");
  }

  private static BigDecimal unexplained(boolean liability, AccountDayAmount... ledger) {
    StatementGap gap =
        new StatementGap(
            JANUARY, statement(MAR_1, "140", MAR_1.plusDays(30), "90"), new BigDecimal("40"));
    return StatementGapService.explainedBy(List.of(ledger), gap, liability).unexplained();
  }

  private static AccountDayAmount day(int dayOfFebruary, String amount) {
    return new AccountDayAmount(
        ACCOUNT, LocalDate.of(2026, 2, dayOfFebruary), new BigDecimal(amount));
  }

  private static ImportedStatement sameWithNewId(ImportedStatement statement) {
    return statement(
        null, null, statement.closingDate(), statement.closingBalance().toPlainString());
  }

  private static ImportedStatement statement(
      LocalDate openingDate, String opening, LocalDate closingDate, String closing) {
    return new ImportedStatement(
        UUID.randomUUID(),
        ACCOUNT,
        openingDate,
        opening == null ? null : new BigDecimal(opening),
        closingDate,
        new BigDecimal(closing),
        "CHF");
  }
}
