package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.DataCheckKind;
import com.trackmywealth.backend.dto.StatementUnits;
import com.trackmywealth.backend.dto.UnitMovement;
import com.trackmywealth.backend.dto.UnitsFinding;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** US-07-45: which sales exceed the units known, rule by rule of {@link UnitsCheckService}. */
class UnitsCheckServiceTest {

  private static final UUID ACCOUNT = UUID.randomUUID();
  private static final UUID SECURITY = UUID.randomUUID();
  private static final LocalDate DAY = LocalDate.of(2026, 3, 10);

  @Test
  void aSaleCoveredByEarlierBuysIsFine() {
    assertThat(
            UnitsCheckService.check(
                List.of(trade("-10", 2), trade("4", 0), trade("6", 1)), List.of()))
        .isEmpty();
  }

  @Test
  void aSaleWithNothingBeforeItIsASellWithoutBuy() {
    UnitMovement sale = trade("-10", 0);

    UnitsFinding finding =
        UnitsCheckService.check(List.of(sale, trade("10", 5)), List.of()).orElseThrow();

    assertThat(finding.kind()).isEqualTo(DataCheckKind.SELL_WITHOUT_BUY);
    assertThat(finding.accountId()).isEqualTo(ACCOUNT);
    assertThat(finding.securityId()).isEqualTo(SECURITY);
    assertThat(finding.missingUnits()).isEqualByComparingTo("10");
    assertThat(finding.newest()).isEqualTo(DAY);
    assertThat(finding.sales()).containsExactly(sale.transactionId());
  }

  @Test
  void aSaleOfMoreThanWasBoughtIsNegativeUnits() {
    UnitsFinding finding =
        UnitsCheckService.check(List.of(trade("4", 0), trade("-10.5", 1)), List.of()).orElseThrow();

    assertThat(finding.kind()).isEqualTo(DataCheckKind.NEGATIVE_UNITS);
    assertThat(finding.missingUnits()).isEqualByComparingTo("6.5");
  }

  @Test
  void theOrderOfOneDaysBuyAndSaleIsUnknownSoTheBuyCountsFirst() {
    assertThat(UnitsCheckService.check(List.of(trade("-5", 0), trade("5", 0)), List.of()))
        .isEmpty();
  }

  @Test
  void anEarlierStatementListingTheSecurityCoversASale() {
    assertThat(UnitsCheckService.check(List.of(trade("-5", 3)), List.of(statement("8", 1))))
        .isEmpty();
  }

  @Test
  void aSaleOfMoreThanTheStatementListsIsNegativeUnits() {
    UnitsFinding finding =
        UnitsCheckService.check(List.of(trade("-9", 3)), List.of(statement("8", 1))).orElseThrow();

    assertThat(finding.kind()).isEqualTo(DataCheckKind.NEGATIVE_UNITS);
    assertThat(finding.missingUnits()).isEqualByComparingTo("1");
  }

  // It shows the end of its day, so it is no evidence for a sale of that day.
  @Test
  void aStatementOfTheSalesDayIsNotEarlier() {
    assertThat(
            UnitsCheckService.check(List.of(trade("-5", 1)), List.of(statement("8", 1)))
                .orElseThrow()
                .kind())
        .isEqualTo(DataCheckKind.SELL_WITHOUT_BUY);
  }

  @Test
  void aStatementOfATradingDayCountsForTheNextOne() {
    assertThat(
            UnitsCheckService.check(
                List.of(trade("2", 1), trade("-8", 2)), List.of(statement("8", 1))))
        .isEmpty();
  }

  // Already applied to the first sale, it must not cover the second one again.
  @Test
  void aStatementSetsTheUnitsOnlyOnce() {
    UnitMovement second = trade("-5", 3);

    UnitsFinding finding =
        UnitsCheckService.check(List.of(trade("-5", 2), second), List.of(statement("8", 1)))
            .orElseThrow();

    assertThat(finding.missingUnits()).isEqualByComparingTo("2");
    assertThat(finding.sales()).containsExactly(second.transactionId());
  }

  @Test
  void theNewestStatementBeforeTheSaleCountsAndTheLastRecordedOfADay() {
    assertThat(
            UnitsCheckService.check(
                List.of(trade("-5", 4)),
                List.of(statement("1", 1), statement("2", 2), statement("5", 2))))
        .isEmpty();
  }

  @Test
  void theFirstSuchSaleDecidesTheKindAndAllAreListedNewestFirst() {
    UnitMovement first = trade("-3", 0);
    UnitMovement second = trade("-7", 2);

    UnitsFinding finding =
        UnitsCheckService.check(List.of(first, trade("5", 1), second), List.of()).orElseThrow();

    assertThat(finding.kind()).isEqualTo(DataCheckKind.SELL_WITHOUT_BUY);
    // 3, then 7 - 5: the first excess is not carried into the second.
    assertThat(finding.missingUnits()).isEqualByComparingTo("5");
    assertThat(finding.newest()).isEqualTo(DAY.plusDays(2));
    assertThat(finding.sales()).containsExactly(second.transactionId(), first.transactionId());
  }

  private static UnitMovement trade(String quantity, int day) {
    return new UnitMovement(
        UUID.randomUUID(), ACCOUNT, SECURITY, new BigDecimal(quantity), DAY.plusDays(day));
  }

  private static StatementUnits statement(String quantity, int day) {
    return new StatementUnits(ACCOUNT, SECURITY, DAY.plusDays(day), new BigDecimal(quantity));
  }
}
