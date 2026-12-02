package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CostFromOrders;
import com.trackmywealth.backend.dto.TradeLeg;
import com.trackmywealth.backend.repository.TransactionRepository;
import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/**
 * US-15-15 (#714): a position without a cost basis gets one calculated from the account's buy and
 * sell orders, at their average price, once the orders explain the position - product owner,
 * 2026-11-23.
 *
 * <ul>
 *   <li>Average cost: a buy adds quantity x unit price, a sell takes out its share of the cost at
 *       the average price, so the average price stays. Fees are not part of it.
 *   <li>Only the orders up to the snapshot's date count (by trade date, else booking date), and
 *       only those in effect: a voided, reversed or deleted order does not.
 *   <li>The orders count day by day. Rows of one import share their recording time, so only an
 *       execution time the source states (#717) orders a same-day buy and sell: when every trade of
 *       the day has one, no buy and sell share an instant and that order never sells more than is
 *       held, the day counts in that order. The execution time orders trades only within their day,
 *       never across days: trade dates are in each venue's local time, so a late New York sale on
 *       one day can execute after a Zurich buy dated the next, and still counts first. Days stay in
 *       trade-date order, as the statements book them. Buys among themselves, and sells among
 *       themselves, give the same cost in any order, so trades of one side tying at the source's
 *       precision (partial fills) are fine. Otherwise a day with both counts its buys before its
 *       sells when the order is known or cannot change the cost: no sale fits into the units held
 *       before any of the day's buys, so the buys came first; nothing is left at the end of the
 *       day, so the cost is 0 in any order; or every lot in play - the units held before the day
 *       and the day's buys - has one unit price. Otherwise (say 10 held at 100, then a sale of 10
 *       and a buy of 10 at 50 on one day: 500 or 750) the position has no cost basis (#719 review).
 *   <li>The orders must add up to exactly the quantity held: an order missing, a transfer-in or an
 *       opening holding without orders (#233), a split, or a sale of more than was bought leaves
 *       the position without a cost basis. Nothing is estimated (FR-PERF-018).
 *   <li>All orders of the security must be in one currency, the position's: the cost basis is in
 *       it. No FX is applied, so a foreign position has no account-currency cost (as #527/#589).
 * </ul>
 *
 * <p>The cost basis is derived when positions are read, never stored (FR-DAT-008): it follows the
 * orders as they are recorded, corrected, voided or rolled back, and a cost basis the snapshot
 * holds - printed by a statement, entered by the member - always comes first.
 */
@Service
public class OrderCostBasisService {

  private final TransactionRepository transactionRepository;

  public OrderCostBasisService(TransactionRepository transactionRepository) {
    this.transactionRepository = transactionRepository;
  }

  /**
   * The buys and sells of {@code securityIds} in effect on {@code accountIds} up to {@code asOf},
   * per account and security. Only the securities asked for are read, not the account's whole order
   * history.
   */
  public Map<UUID, Map<UUID, List<TradeLeg>>> tradesFor(
      Collection<UUID> accountIds, Collection<UUID> securityIds, LocalDate asOf) {
    if (accountIds.isEmpty() || securityIds.isEmpty()) {
      return Map.of();
    }
    return transactionRepository.findTradesAsOf(accountIds, securityIds, asOf).stream()
        .collect(
            Collectors.groupingBy(
                TradeLeg::accountId, Collectors.groupingBy(TradeLeg::securityId)));
  }

  /** {@code securityId}'s trades on {@code accountId} out of {@link #tradesFor}; empty if none. */
  public static List<TradeLeg> tradesOf(
      Map<UUID, Map<UUID, List<TradeLeg>>> trades, UUID accountId, UUID securityId) {
    return trades.getOrDefault(accountId, Map.of()).getOrDefault(securityId, List.of());
  }

  /**
   * The cost basis of {@code heldQuantity} units of {@code securityId} held on {@code date}, from
   * the account's {@code trades}, in any order; empty when the orders do not explain the position
   * or a same-day buy and sell leave it open (see the class comment).
   *
   * @param positionCurrency the currency the position is quoted in, null when not reported
   */
  public static Optional<CostFromOrders> costBasis(
      List<TradeLeg> trades,
      UUID securityId,
      LocalDate date,
      BigDecimal heldQuantity,
      @Nullable String positionCurrency) {
    BigDecimal quantity = BigDecimal.ZERO;
    BigDecimal cost = BigDecimal.ZERO;
    String currency = null;
    List<TradeLeg> ordered =
        trades.stream()
            .filter(trade -> trade.securityId().equals(securityId))
            .filter(trade -> !trade.tradeDate().isAfter(date))
            .sorted(
                Comparator.comparing(TradeLeg::tradeDate)
                    .thenComparing(trade -> trade.quantity().signum() < 0))
            .toList();
    int start = 0;
    while (start < ordered.size()) {
      LocalDate day = ordered.get(start).tradeDate();
      int end = start + 1;
      while (end < ordered.size() && ordered.get(end).tradeDate().equals(day)) {
        end++;
      }
      List<TradeLeg> sameDay = ordered.subList(start, end);
      start = end;
      Optional<List<TradeLeg>> executed = inExecutionOrder(sameDay, quantity);
      if (executed.isPresent()) {
        sameDay = executed.get();
      } else if (sameDayOrderMatters(sameDay, quantity, cost)) {
        return Optional.empty();
      }
      for (TradeLeg trade : sameDay) {
        if (currency != null && !currency.equals(trade.currency())) {
          return Optional.empty();
        }
        currency = trade.currency();
        if (trade.quantity().signum() > 0) {
          cost = cost.add(trade.quantity().multiply(trade.unitPrice()));
          quantity = quantity.add(trade.quantity());
          continue;
        }
        BigDecimal remaining = quantity.add(trade.quantity());
        if (remaining.signum() < 0) {
          // A sale of more than the orders bought: they do not explain the position.
          return Optional.empty();
        }
        cost =
            remaining.signum() == 0
                ? BigDecimal.ZERO
                : cost.multiply(remaining).divide(quantity, MathContext.DECIMAL128);
        quantity = remaining;
      }
    }
    if (currency == null
        || quantity.compareTo(heldQuantity) != 0
        || positionCurrency != null && !positionCurrency.equals(currency)) {
      return Optional.empty();
    }
    return Optional.of(
        new CostFromOrders(
            cost.setScale(FxRateService.MONEY_SCALE, RoundingMode.HALF_UP), currency));
  }

  /**
   * #717: one day's trades ({@code sameDay}, buys first) in the order they were executed, or empty
   * when that order is not known - a trade without an execution time, or a buy and a sale executed
   * at the same instant. Ties within one side keep the buys-first order and cannot change the cost.
   * Also empty when that order sells more than is held at some point ({@code heldQuantity} before
   * the day): a source time off by a second must not cost the position a cost basis the buys-first
   * rule finds, so the day falls back to that rule.
   */
  private static Optional<List<TradeLeg>> inExecutionOrder(
      List<TradeLeg> sameDay, BigDecimal heldQuantity) {
    if (sameDay.size() < 2 || sameDay.stream().anyMatch(trade -> trade.executedAt() == null)) {
      return Optional.empty();
    }
    // A stable sort: same-instant trades keep the buys-first order they arrive in. Every trade has
    // an execution time here; nullsFirst only keeps the comparator total.
    Comparator<@Nullable OffsetDateTime> byInstant =
        Comparator.nullsFirst(OffsetDateTime.timeLineOrder());
    List<TradeLeg> executed =
        sameDay.stream().sorted(Comparator.comparing(TradeLeg::executedAt, byInstant)).toList();
    for (int i = 1; i < executed.size(); i++) {
      TradeLeg previous = executed.get(i - 1);
      TradeLeg trade = executed.get(i);
      if (byInstant.compare(previous.executedAt(), trade.executedAt()) == 0
          && previous.quantity().signum() != trade.quantity().signum()) {
        return Optional.empty();
      }
    }
    BigDecimal held = heldQuantity;
    for (TradeLeg trade : executed) {
      held = held.add(trade.quantity());
      if (held.signum() < 0) {
        return Optional.empty();
      }
    }
    return Optional.of(executed);
  }

  /**
   * Whether the unknown order of one day's buys and sells ({@code sameDay}) could change the cost,
   * with {@code heldQuantity} held before the day at {@code heldCost}. It cannot when the day lacks
   * a buy or a sell, when no sale fits before any buy (even the smallest sale exceeds what is held
   * with all but the smallest buy), when nothing is left at the end of the day, or when every lot
   * in play has one unit price. Two buys at different prices around a sale stay open even where
   * buying all first and selling all first happen to agree: a sale between them changes the cost.
   */
  private static boolean sameDayOrderMatters(
      List<TradeLeg> sameDay, BigDecimal heldQuantity, BigDecimal heldCost) {
    BigDecimal bought = BigDecimal.ZERO;
    BigDecimal sold = BigDecimal.ZERO;
    BigDecimal smallestBuy = null;
    BigDecimal smallestSale = null;
    BigDecimal price = null;
    boolean onePrice = true;
    for (TradeLeg trade : sameDay) {
      BigDecimal units = trade.quantity().abs();
      if (trade.quantity().signum() > 0) {
        bought = bought.add(units);
        smallestBuy = smallestBuy == null ? units : smallestBuy.min(units);
        if (price == null) {
          price = trade.unitPrice();
        } else if (price.compareTo(trade.unitPrice()) != 0) {
          onePrice = false;
        }
      } else {
        sold = sold.add(units);
        smallestSale = smallestSale == null ? units : smallestSale.min(units);
      }
    }
    if (smallestBuy == null || smallestSale == null) {
      return false;
    }
    BigDecimal withAllBuys = heldQuantity.add(bought);
    if (withAllBuys.subtract(sold).signum() <= 0
        || withAllBuys.subtract(smallestBuy).compareTo(smallestSale) < 0) {
      // Nothing left: 0 in any order (an oversale fails later). No sale fits before a buy: the
      // buys came first.
      return false;
    }
    if (!onePrice) {
      return true;
    }
    return heldQuantity.signum() > 0 && heldCost.compareTo(heldQuantity.multiply(price)) != 0;
  }
}
