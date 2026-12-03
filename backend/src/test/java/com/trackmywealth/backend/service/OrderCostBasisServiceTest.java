package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.CostFromOrders;
import com.trackmywealth.backend.dto.TradeLeg;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** US-15-15 (#714): the average-cost rules for a cost basis from the orders. */
class OrderCostBasisServiceTest {

  private static final LocalDate DATE = LocalDate.of(2031, 12, 31);
  private final UUID account = UUID.randomUUID();
  private final UUID security = UUID.randomUUID();

  @Test
  void twoBuysGiveTheirTotalCostAtTheAveragePrice() {
    List<TradeLeg> trades = List.of(trade("20", "50"), trade("10", "80"));

    assertThat(cost(trades, "30", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("1800.0000"), "CHF"));
  }

  @Test
  void aSaleKeepsTheAveragePrice() {
    // An average of 60.00 after the buys; 20 units left at 60.00.
    List<TradeLeg> trades =
        List.of(
            trade("20", "50", DATE.minusDays(1)),
            trade("10", "80", DATE.minusDays(1)),
            trade("-10", "90", DATE));

    assertThat(cost(trades, "20", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("1200.0000"), "CHF"));
  }

  @Test
  void aPositionSoldOffStartsAgainAtTheNextBuy() {
    List<TradeLeg> trades =
        List.of(
            trade("10", "50", DATE.minusDays(2)),
            trade("-10", "70", DATE.minusDays(1)),
            trade("5", "100", DATE));

    assertThat(cost(trades, "5", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("500.0000"), "CHF"));
  }

  // #719 review: one import records a day's orders at the same time, so nothing orders a
  // same-day buy and sell. A day's buys count before its sells only where the order cannot change
  // the cost: every lot in play has one unit price.
  @Test
  void aDaysBuysCountBeforeItsSellsWhenTheOrderCannotChangeTheCost() {
    LocalDate day = DATE.minusDays(5);
    TradeLeg buy = trade("10", "50", day);
    TradeLeg sell = trade("-10", "70", day);
    TradeLeg later = trade("5", "100", DATE);

    // Nothing held before the day: the sale can only follow the buy.
    assertThat(cost(List.of(sell, buy, later), "5", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("500.0000"), "CHF"))
        .isEqualTo(cost(List.of(later, buy, sell), "5", "CHF"));

    // 10 held at 50 before the day, and the day's buy at 50 too: 500 either way.
    TradeLeg heldAtTheSamePrice = trade("10", "50", day.minusDays(1));
    assertThat(cost(List.of(heldAtTheSamePrice, sell, buy), "10", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("500.0000"), "CHF"))
        .isEqualTo(cost(List.of(buy, heldAtTheSamePrice, sell), "10", "CHF"));
  }

  // #719 review: different prices, but only one order is possible or none changes the cost.
  @Test
  void aDaysBuysCountBeforeItsSellsWhenNoSaleFitsBeforeThemOrNothingIsLeft() {
    LocalDate day = DATE.minusDays(5);
    TradeLeg later = trade("5", "80", DATE);

    // 10 held at 100, a buy of 10 at 50 and a sale of 20: selling first would oversell, so the
    // buy came first and nothing is left; the later buy alone makes the cost.
    TradeLeg tenHeld = trade("10", "100", day.minusDays(1));
    assertThat(
            cost(
                List.of(tenHeld, trade("-20", "70", day), trade("10", "50", day), later),
                "5",
                "CHF"))
        .contains(new CostFromOrders(new BigDecimal("400.0000"), "CHF"));

    // 5 held at 100, a buy of 10 at 50 and a sale of 12: the sale does not fit into the 5 held,
    // so 3 of 15 units costing 1000 are left.
    TradeLeg fiveHeld = trade("5", "100", day.minusDays(1));
    assertThat(cost(List.of(fiveHeld, trade("-12", "70", day), trade("10", "50", day)), "3", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("200.0000"), "CHF"));

    // 10 held at 100, a sale of 5 and a buy of 5 at 50, then a sale of 10: it fits either way,
    // but nothing is left at the end of the day.
    assertThat(
            cost(
                List.of(
                    tenHeld,
                    trade("-5", "70", day),
                    trade("5", "50", day),
                    trade("-10", "70", day),
                    later),
                "5",
                "CHF"))
        .contains(new CostFromOrders(new BigDecimal("400.0000"), "CHF"));

    // Nothing held, buys of 3 at 20 and 10 at 50 and a sale of 11: it fits after neither buy
    // alone, so both came first; 2 of 13 units costing 560 are left.
    TradeLeg small = trade("3", "20", day);
    TradeLeg big = trade("10", "50", day);
    assertThat(cost(List.of(trade("-11", "70", day), small, big), "2", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("86.1538"), "CHF"));

    // A sale of 4 instead fits after the buy of 10 alone, before the buy at 20: open.
    assertThat(cost(List.of(trade("-4", "70", day), small, big), "9", "CHF")).isEmpty();
  }

  @Test
  void aSameDayBuyAndSellWhoseOrderChangesTheCostGiveNone() {
    LocalDate day = DATE.minusDays(5);
    TradeLeg sell = trade("-10", "70", day);

    // 10 held at 100, then a sale of 10 and a buy of 10 at 50 on one day: 500 if the sale came
    // first, 750 if the buy did.
    TradeLeg held = trade("10", "100", day.minusDays(1));
    assertThat(cost(List.of(held, sell, trade("10", "50", day)), "10", "CHF")).isEmpty();

    // Nothing held, but two buys at different prices around a sale: 300 or 350.
    assertThat(
            cost(
                List.of(trade("10", "20", day), trade("5", "50", day), trade("-5", "60", day)),
                "10",
                "CHF"))
        .isEmpty();

    // A later day's orders do not reopen it.
    assertThat(
            cost(List.of(held, sell, trade("10", "50", day), trade("5", "50", DATE)), "15", "CHF"))
        .isEmpty();
  }

  // #717: a verified execution time orders a same-day buy and sell. 10 held at 100, then a sale of
  // 10 and a buy of 10 at 50 on one day: 500 when the sale was executed first, 750 when the buy
  // was.
  @Test
  void aSameDaySaleExecutedBeforeABuyGivesTheCostItsSequenceImplies() {
    LocalDate day = DATE.minusDays(5);
    TradeLeg held = trade("10", "100", day.minusDays(1));

    // Compared as instants: 09:10+01:00 is 08:10 UTC, before the buy's 08:30 UTC.
    TradeLeg saleFirst = executed("-10", "70", day, "2031-12-26T09:10:00+01:00");
    TradeLeg buyAfter = executed("10", "50", day, "2031-12-26T08:30:00Z");
    assertThat(cost(List.of(held, buyAfter, saleFirst), "10", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("500.0000"), "CHF"));

    TradeLeg buyFirst = executed("10", "50", day, "2031-12-26T09:10:00+01:00");
    TradeLeg saleAfter = executed("-10", "70", day, "2031-12-26T14:45:30+01:00");
    assertThat(cost(List.of(held, saleAfter, buyFirst), "10", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("750.0000"), "CHF"));

    // Two buys at different prices around a sale, now in a known order: 5 x 20 and 5 x 50
    // (partial fills of one order, tying at the second), then 5 of the 10 sold at the average 35.
    String fill = "2031-12-26T10:00:00+01:00";
    assertThat(
            cost(
                List.of(
                    executed("-5", "60", day, "2031-12-26T11:00:00+01:00"),
                    executed("5", "20", day, fill),
                    executed("5", "50", day, fill)),
                "5",
                "CHF"))
        .contains(new CostFromOrders(new BigDecimal("175.0000"), "CHF"));
  }

  // #717: the sequence stays unknown while a trade of the day has no execution time, or a buy and a
  // sale share one instant; the buys-before-sells rule decides, which leaves this day open.
  @Test
  void aSameDayBuyAndSellWithoutAKnownSequenceKeepTheBuysBeforeSellsRule() {
    LocalDate day = DATE.minusDays(5);
    TradeLeg held = trade("10", "100", day.minusDays(1));
    String at = "2031-12-26T09:10:00+01:00";

    assertThat(
            cost(
                List.of(held, executed("-10", "70", day, at), trade("10", "50", day)), "10", "CHF"))
        .isEmpty();
    assertThat(
            cost(
                List.of(held, executed("-10", "70", day, at), executed("10", "50", day, at)),
                "10",
                "CHF"))
        .isEmpty();

    // Where the rule settles the day, a missing time on one trade still gives a cost basis.
    assertThat(
            cost(
                List.of(executed("-10", "70", day, at), trade("10", "50", day), trade("5", "100")),
                "5",
                "CHF"))
        .contains(new CostFromOrders(new BigDecimal("500.0000"), "CHF"));
  }

  // #743 review: execution times that would sell more than is held (a source time off by a
  // second) are not the sequence; the buys-before-sells rule decides the day, as without times.
  @Test
  void anExecutionOrderThatOversellsFallsBackToTheBuysBeforeSellsRule() {
    LocalDate day = DATE.minusDays(5);
    assertThat(
            cost(
                List.of(
                    executed("10", "100", day, "2031-12-26T15:30:00Z"),
                    executed("-5", "120", day, "2031-12-26T15:29:59Z")),
                "5",
                "CHF"))
        .contains(new CostFromOrders(new BigDecimal("500.0000"), "CHF"));

    // 5 held at 100, a sale of 10 timed before a buy of 10 at 50: it cannot fit into the 5, so
    // the buy came first - 15 units at 1000, 5 left at the average.
    assertThat(
            cost(
                List.of(
                    trade("5", "100", day.minusDays(1)),
                    executed("10", "50", day, "2031-12-26T10:00:00+01:00"),
                    executed("-10", "70", day, "2031-12-26T09:00:00+01:00")),
                "5",
                "CHF"))
        .contains(new CostFromOrders(new BigDecimal("333.3333"), "CHF"));
  }

  @Test
  void anAverageThatDoesNotDivideEvenlyIsRoundedOnlyAtTheEnd() {
    // 3 units cost 100.00; selling 1 leaves two thirds of it: 66.6666... -> 66.6667.
    List<TradeLeg> trades =
        List.of(
            trade("1", "10", DATE.minusDays(1)),
            trade("2", "45", DATE.minusDays(1)),
            trade("-1", "1", DATE));

    assertThat(cost(trades, "2", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("66.6667"), "CHF"));
  }

  @Test
  void ordersThatDoNotAddUpToTheQuantityHeldGiveNone() {
    // An order missing, or a transfer-in / opening holding without an order (#233).
    assertThat(cost(List.of(trade("20", "50")), "30", "CHF")).isEmpty();
    assertThat(cost(List.of(trade("40", "50")), "30", "CHF")).isEmpty();
    assertThat(cost(List.of(), "30", "CHF")).isEmpty();
  }

  @Test
  void aSaleOfMoreThanWasBoughtGivesNone() {
    List<TradeLeg> trades =
        List.of(
            trade("10", "50", DATE.minusDays(2)),
            trade("-15", "60", DATE.minusDays(1)),
            trade("15", "40", DATE));

    assertThat(cost(trades, "10", "CHF")).isEmpty();
  }

  @Test
  void ordersInAnotherOrMoreThanOneCurrencyGiveNone() {
    assertThat(cost(List.of(trade("10", "50", "USD")), "10", "CHF")).isEmpty();
    assertThat(cost(List.of(trade("5", "50", "CHF"), trade("5", "50", "EUR")), "10", null))
        .isEmpty();
    // A position quoted in no currency takes the orders' one.
    assertThat(cost(List.of(trade("10", "50", "USD")), "10", null))
        .contains(new CostFromOrders(new BigDecimal("500.0000"), "USD"));
  }

  @Test
  void onlyThisSecuritysOrdersUpToTheDateCount() {
    List<TradeLeg> trades =
        List.of(
            trade("10", "50"),
            new TradeLeg(
                account, UUID.randomUUID(), BigDecimal.TEN, BigDecimal.ONE, "CHF", DATE, null),
            new TradeLeg(
                account, security, BigDecimal.TEN, BigDecimal.ONE, "CHF", DATE.plusDays(1), null));

    assertThat(cost(trades, "10", "CHF"))
        .contains(new CostFromOrders(new BigDecimal("500.0000"), "CHF"));
  }

  private Optional<CostFromOrders> cost(List<TradeLeg> trades, String held, String currency) {
    return OrderCostBasisService.costBasis(trades, security, DATE, new BigDecimal(held), currency);
  }

  private TradeLeg trade(String quantity, String price) {
    return trade(quantity, price, "CHF");
  }

  private TradeLeg trade(String quantity, String price, String currency) {
    return new TradeLeg(
        account, security, new BigDecimal(quantity), new BigDecimal(price), currency, DATE, null);
  }

  private TradeLeg trade(String quantity, String price, LocalDate date) {
    return new TradeLeg(
        account, security, new BigDecimal(quantity), new BigDecimal(price), "CHF", date, null);
  }

  private TradeLeg executed(String quantity, String price, LocalDate date, String executedAt) {
    return new TradeLeg(
        account,
        security,
        new BigDecimal(quantity),
        new BigDecimal(price),
        "CHF",
        date,
        OffsetDateTime.parse(executedAt));
  }
}
