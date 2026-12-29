package com.trackmywealth.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.trackmywealth.backend.dto.CurrencyConversionResult;
import com.trackmywealth.backend.dto.MissingGainReason;
import com.trackmywealth.backend.dto.ReportedHoldingValue;
import com.trackmywealth.backend.dto.SecurityPositionResponse;
import com.trackmywealth.backend.dto.SecurityPositionsResponse;
import com.trackmywealth.backend.dto.TradeLeg;
import com.trackmywealth.backend.dto.ValueStatus;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Security;
import com.trackmywealth.backend.error.ApiException;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.AccountSnapshotRepository;
import com.trackmywealth.backend.repository.SecurityRepository;
import com.trackmywealth.backend.repository.SnapshotHoldingRepository;
import com.trackmywealth.backend.repository.TransactionRepository;
import com.trackmywealth.backend.repository.WorkspaceRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** The merge rules of US-15-13 (#696): values, common cost currency, gain and status. */
class SecurityPositionServiceTest {

  private static final LocalDate TODAY = LocalDate.of(2026, 12, 26);
  private static final LocalDate STATEMENT = LocalDate.of(2026, 11, 30);
  private static final Period STALE_AFTER = Period.ofDays(45);
  private static final LocalDate OLDEST_CURRENT = TODAY.minus(STALE_AFTER);

  private final AccessControlService access = mock(AccessControlService.class);
  private final AccountLookupService lookup = mock(AccountLookupService.class);
  private final AccountSnapshotRepository snapshots = mock(AccountSnapshotRepository.class);
  private final SecurityRepository securities = mock(SecurityRepository.class);
  private final TransactionRepository transactions = mock(TransactionRepository.class);
  private final AccountCurrencyService currencies = mock(AccountCurrencyService.class);
  private final FxRateService fx = mock(FxRateService.class);
  private final BusinessDateService dates = mock(BusinessDateService.class);
  private final SecurityPositionService service =
      new SecurityPositionService(
          access,
          lookup,
          mock(AccountRepository.class),
          mock(WorkspaceRepository.class),
          securities,
          currencies,
          new AccountPositionsService(
              lookup,
              access,
              currencies,
              snapshots,
              mock(SnapshotHoldingRepository.class),
              securities,
              fx,
              new OrderCostBasisService(transactions),
              dates,
              new ValueAgeService(STALE_AFTER),
              "ECB"),
          fx,
          dates,
          "ECB");

  private final List<Account> accounts = new ArrayList<>();
  private final Map<UUID, String> accountCurrencies = new HashMap<>();
  private final List<ReportedHoldingValue> lines = new ArrayList<>();
  private final List<Security> known = new ArrayList<>();
  private final UUID world = security("World ETF");

  @BeforeEach
  void stubs() {
    when(dates.today()).thenReturn(TODAY);
    when(currencies.ownCurrencies(anyCollection())).thenReturn(accountCurrencies);
    when(securities.findAllById(any())).thenReturn(known);
    when(snapshots.findLatestReportedHoldings(anyCollection(), any())).thenReturn(lines);
    when(fx.applyRate(any(), any())).thenCallRealMethod();
  }

  @Test
  void oneSecurityInTwoDepotsIsOnePosition() {
    UUID first = depot("CHF");
    UUID second = depot("CHF");
    lines.add(line(first, world).units("10").value("1100", "CHF").cost("1000", "CHF"));
    lines.add(
        line(second, world)
            .on(STATEMENT.minusDays(5))
            .units("5.5")
            .value("605", "CHF")
            .cost("500", "CHF"));

    SecurityPositionResponse position = only(read("CHF"));

    assertThat(position.accountIds()).containsExactly(first, second);
    assertThat(position.asOf()).isEqualTo(STATEMENT.minusDays(5));
    assertThat(position.quantity()).isEqualByComparingTo("15.5");
    assertThat(position.value()).isEqualByComparingTo("1705");
    assertThat(position.share()).isEqualTo("100.00");
    assertThat(position.costBasis()).isEqualByComparingTo("1500");
    assertThat(position.costBasisCurrency()).isEqualTo("CHF");
    assertThat(position.unrealisedGain()).isEqualByComparingTo("205");
    assertThat(position.unrealisedGainPercent()).isEqualTo("13.67");
    assertThat(position.missingGainReason()).isNull();
    assertThat(position.valueStatus()).isEqualTo(ValueStatus.CURRENT);
  }

  @Test
  void aMissingCostBasisLeavesNoPartialCostOrGain() {
    lines.add(line(depot("CHF"), world).value("1100", "CHF").cost("1000", "CHF"));
    lines.add(line(depot("CHF"), world).value("600", "CHF"));

    SecurityPositionResponse position = only(read("CHF"));

    assertThat(position.value()).isEqualByComparingTo("1700");
    assertThat(position.costBasis()).isNull();
    assertThat(position.costBasisCurrency()).isNull();
    assertThat(position.missingCostBasisCount()).isEqualTo(1);
    assertThat(position.unrealisedGain()).isNull();
    assertThat(position.unrealisedGainPercent()).isNull();
    assertThat(position.missingGainReason()).isEqualTo(MissingGainReason.COST_BASIS_MISSING);
  }

  // PO 2026-12-26: a CHF and a EUR cost are never added up at today's rate.
  @Test
  void costsInDifferentCurrenciesGiveNoTotalGainButStillAValue() {
    rate("EUR", "CHF", "0.9", false);
    lines.add(line(depot("CHF"), world).value("1100", "CHF").cost("1000", "CHF"));
    lines.add(line(depot("EUR"), world).value("1000", "EUR").cost("800", "EUR"));

    SecurityPositionResponse position = only(read("CHF"));

    assertThat(position.value()).isEqualByComparingTo("2000");
    assertThat(position.costBasis()).isNull();
    assertThat(position.missingCostBasisCount()).isZero();
    assertThat(position.missingGainReason()).isEqualTo(MissingGainReason.COST_CURRENCY);
  }

  @Test
  void aCommonForeignCostCurrencyGivesTheGainInThatCurrency() {
    rate("USD", "CHF", "0.8", false);
    rate("USD", "EUR", "0.9", false);
    lines.add(line(depot("CHF"), world).value("1000", "USD").cost("800", "USD"));
    lines.add(line(depot("EUR"), world).value("500", "USD").cost("400", "USD"));

    SecurityPositionResponse position = only(read("CHF"));

    assertThat(position.value()).isEqualByComparingTo("1200");
    assertThat(position.costBasisCurrency()).isEqualTo("USD");
    assertThat(position.costBasis()).isEqualByComparingTo("1200");
    assertThat(position.unrealisedGain()).isEqualByComparingTo("300");
    assertThat(position.unrealisedGainPercent()).isEqualTo("25.00");
  }

  // #527: the cost at the purchase-date rates is known in CHF, so it counts in the display
  // currency.
  @Test
  void theDisplayCurrencyWinsWhenEveryCostIsKnownInIt() {
    rate("USD", "CHF", "0.8", false);
    lines.add(line(depot("CHF"), world).value("1000", "USD").cost("800", "USD").costInOwn("760"));
    lines.add(line(depot("CHF"), world).value("500", "USD").cost("400", "USD").costInOwn("390"));

    assertThat(only(read("CHF")).costBasisCurrency()).isEqualTo("CHF");
    assertThat(only(read("CHF")).unrealisedGain()).isEqualByComparingTo("50");
    rate("USD", "USD", "1", false);
    assertThat(only(read("USD")).costBasisCurrency()).isEqualTo("USD");
    assertThat(only(read("USD")).unrealisedGain()).isEqualByComparingTo("300");
  }

  // Without a USD/CHF rate the CHF cost gives no gain, but the USD one needs no rate.
  @Test
  void aMissingRateToOneCostCurrencyDoesNotHideTheGainInAnother() {
    rate("USD", "EUR", "0.9", false);
    lines.add(line(depot("CHF"), world).value("1000", "USD").cost("800", "USD").costInOwn("760"));

    SecurityPositionResponse position = only(read("EUR"));

    assertThat(position.value()).isEqualByComparingTo("900");
    assertThat(position.costBasisCurrency()).isEqualTo("USD");
    assertThat(position.unrealisedGain()).isEqualByComparingTo("200");
    assertThat(position.missingGainReason()).isNull();
  }

  @Test
  void aCostInAThirdCurrencyIsShownWithoutAGain() {
    lines.add(line(depot("CHF"), world).value("1000", "CHF").cost("900", "GBP"));

    SecurityPositionResponse position = only(read("CHF"));

    assertThat(position.costBasis()).isEqualByComparingTo("900");
    assertThat(position.costBasisCurrency()).isEqualTo("GBP");
    assertThat(position.unrealisedGain()).isNull();
    assertThat(position.missingGainReason()).isEqualTo(MissingGainReason.COST_CURRENCY);
  }

  @Test
  void aCostOfUnknownCurrencyIsNotTotalled() {
    lines.add(line(depot("CHF"), world).value("1000", "CHF").cost("900", null));

    SecurityPositionResponse position = only(read("CHF"));

    assertThat(position.costBasis()).isNull();
    assertThat(position.missingGainReason()).isEqualTo(MissingGainReason.COST_CURRENCY);
  }

  @Test
  void anUnknownValueKeepsUnitsAndCostButNoValueOrShare() {
    UUID other = security("Other");
    UUID depot = depot("CHF");
    lines.add(line(depot, world).units("3").value("300", "CHF").cost("200", "CHF"));
    lines.add(line(depot("CHF"), world).units("4").cost("250", "CHF"));
    lines.add(line(depot, other).value("50", "CHF").cost("40", "CHF"));

    SecurityPositionsResponse result = read("CHF");
    SecurityPositionResponse unknown = result.positions().get(1);

    assertThat(result.complete()).isFalse();
    assertThat(result.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(result.totalValue()).isEqualByComparingTo("50");
    assertThat(result.positions().get(0).share()).isEqualTo("100.00");
    assertThat(unknown.securityId()).isEqualTo(world);
    assertThat(unknown.quantity()).isEqualByComparingTo("7");
    assertThat(unknown.value()).isNull();
    assertThat(unknown.share()).isNull();
    assertThat(unknown.costBasis()).isEqualByComparingTo("450");
    assertThat(unknown.missingGainReason()).isEqualTo(MissingGainReason.VALUE_UNKNOWN);
    assertThat(unknown.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
  }

  @Test
  void theWorstStatusOfTheAccountsCounts() {
    UUID other = security("Other");
    rate("USD", "CHF", "0.8", true);
    UUID depot = depot("CHF");
    lines.add(line(depot, world).value("1000", "CHF").cost("900", "CHF"));
    lines.add(line(depot("CHF"), world).value("10", "USD").cost("9", "CHF"));
    lines.add(line(depot, other).value("100", "CHF").cost("90", "CHF").estimated());

    SecurityPositionsResponse result = read("CHF");

    assertThat(result.positions().get(0).valueStatus()).isEqualTo(ValueStatus.STALE);
    assertThat(result.positions().get(0).costBasisEstimated()).isFalse();
    assertThat(result.positions().get(1).valueStatus()).isEqualTo(ValueStatus.ESTIMATED);
    assertThat(result.positions().get(1).costBasisEstimated()).isTrue();
    assertThat(result.valueStatus()).isEqualTo(ValueStatus.STALE);
  }

  // #872: one old statement is enough, whichever depot it belongs to.
  @Test
  void anOutdatedStatementMakesTheMergedPositionStale() {
    UUID other = security("Other");
    UUID depot = depot("CHF");
    lines.add(line(depot, world).value("1000", "CHF").cost("900", "CHF"));
    lines.add(
        line(depot("CHF"), world)
            .on(OLDEST_CURRENT.minusDays(1))
            .value("500", "CHF")
            .cost("400", "CHF")
            .estimated());
    lines.add(line(depot, other).value("100", "CHF").cost("90", "CHF"));

    SecurityPositionsResponse result = read("CHF");

    assertThat(result.positions())
        .extracting(SecurityPositionResponse::valueStatus)
        .containsExactly(ValueStatus.STALE, ValueStatus.CURRENT);
    assertThat(result.valueStatus()).isEqualTo(ValueStatus.STALE);
    assertThat(result.positions().get(0).value()).isEqualByComparingTo("1500");
    assertThat(result.positions().get(0).unrealisedGain()).isEqualByComparingTo("200");
  }

  @Test
  void aStatementExactlyAsOldAsTheLimitIsNotOutdated() {
    lines.add(line(depot("CHF"), world).on(OLDEST_CURRENT).value("1000", "CHF"));

    assertThat(only(read("CHF")).valueStatus()).isEqualTo(ValueStatus.CURRENT);
  }

  @Test
  void anUnknownValueFromAnOutdatedStatementStaysUnknown() {
    lines.add(line(depot("CHF"), world).on(OLDEST_CURRENT.minusDays(1)).cost("250", "CHF"));

    assertThat(only(read("CHF")).valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
  }

  // The value needs no rate in USD, the CHF gain a stale one.
  @Test
  void aGainAtAStaleRateMarksThePosition() {
    rate("USD", "CHF", "0.8", true);
    lines.add(line(depot("CHF"), world).value("1000", "USD").cost("700", "CHF"));

    SecurityPositionResponse position = only(read("USD"));

    assertThat(position.value()).isEqualByComparingTo("1000");
    assertThat(position.unrealisedGain()).isEqualByComparingTo("100");
    assertThat(position.valueStatus()).isEqualTo(ValueStatus.STALE);
  }

  @Test
  void aCostOfZeroHasAGainButNoPercentage() {
    lines.add(line(depot("CHF"), world).value("1000", "CHF").cost("0", "CHF"));

    SecurityPositionResponse position = only(read("CHF"));

    assertThat(position.unrealisedGain()).isEqualByComparingTo("1000");
    assertThat(position.unrealisedGainPercent()).isNull();
    assertThat(position.missingGainReason()).isNull();
  }

  @Test
  void aCostBasisFromOrdersCountsAndIsMarked() {
    UUID depot = depot("CHF");
    lines.add(line(depot, world).units("10").value("600", "CHF").estimated());
    when(transactions.findTradesAsOf(anyCollection(), anyCollection(), any()))
        .thenReturn(
            List.of(
                new TradeLeg(
                    depot,
                    world,
                    BigDecimal.TEN,
                    new BigDecimal("50"),
                    "CHF",
                    STATEMENT.minusDays(9),
                    null)));

    SecurityPositionResponse position = only(read("CHF"));

    assertThat(position.costBasis()).isEqualByComparingTo("500");
    assertThat(position.costBasisFromOrders()).isTrue();
    assertThat(position.costBasisEstimated()).isFalse();
    assertThat(position.unrealisedGain()).isEqualByComparingTo("100");
  }

  @Test
  void statementCashIsNoPositionAndEachRateIsResolvedOnce() {
    rate("USD", "CHF", "0.8", false);
    UUID other = security("Other");
    UUID depot = depot("CHF");
    lines.add(line(depot, null).value("5000", "CHF"));
    lines.add(line(depot, world).value("300", "USD"));
    lines.add(line(depot, other).value("100", "USD"));

    SecurityPositionsResponse result = read("CHF");

    assertThat(result.totalValue()).isEqualByComparingTo("320");
    assertThat(result.positions())
        .extracting(position -> position.share().toPlainString())
        .containsExactly("75.00", "25.00");
    verify(fx, times(1)).tryGetConversionRate("USD", "CHF", TODAY, "ECB");
  }

  @Test
  void withoutAccountsNothingIsRead() {
    SecurityPositionsResponse result = read("CHF");

    assertThat(result.positions()).isEmpty();
    assertThat(result.asOf()).isNull();
    assertThat(result.totalValue()).isZero();
    assertThat(result.complete()).isTrue();
    assertThat(result.valueStatus()).isEqualTo(ValueStatus.CURRENT);
    verifyNoInteractions(snapshots);
  }

  @Test
  void anAccountWithoutPositionsIsRefusedAfterTheAccessCheck() {
    AuthenticatedUserPrincipal actor = mock(AuthenticatedUserPrincipal.class);
    Account cash = mock(Account.class);
    UUID id = UUID.randomUUID();
    when(lookup.findAccountOrThrow(id, actor)).thenReturn(cash);

    assertThatThrownBy(() -> service.accountsInScope(id, actor))
        .isInstanceOfSatisfying(
            ApiException.class,
            problem ->
                assertThat(problem.getCode()).isEqualTo(ProblemCode.POSITIONS_NOT_APPLICABLE));
    verify(access).requireAccountAccess(actor, cash);
  }

  private SecurityPositionsResponse read(String currency) {
    return service.positionsOf(accounts, currency);
  }

  private static SecurityPositionResponse only(SecurityPositionsResponse result) {
    assertThat(result.positions()).hasSize(1);
    return result.positions().get(0);
  }

  private UUID depot(String currency) {
    UUID id = UUID.randomUUID();
    Account account = mock(Account.class);
    when(account.getId()).thenReturn(id);
    accounts.add(account);
    accountCurrencies.put(id, currency);
    return id;
  }

  private UUID security(String name) {
    UUID id = UUID.randomUUID();
    Security security = mock(Security.class);
    when(security.getId()).thenReturn(id);
    when(security.getDisplayName()).thenReturn(name);
    known.add(security);
    return id;
  }

  private void rate(String from, String to, String rate, boolean stale) {
    when(fx.tryGetConversionRate(from, to, TODAY, "ECB"))
        .thenReturn(
            Optional.of(
                new CurrencyConversionResult(
                    new BigDecimal(rate), from, to, TODAY, true, null, stale, stale)));
  }

  private static Line line(UUID account, UUID security) {
    return new Line(
        account, security, STATEMENT, BigDecimal.ONE, null, null, null, null, null, false);
  }

  /** One statement component; cash without a security. */
  private record Line(
      UUID getAccountId,
      UUID getSecurityId,
      LocalDate getSnapshotDate,
      BigDecimal getQuantity,
      BigDecimal getReportedValue,
      String getReportedCurrency,
      BigDecimal getReportedCostBasis,
      String getReportedCostBasisCurrency,
      BigDecimal getCostBasisInAccountCurrency,
      boolean isCostBasisEstimated)
      implements ReportedHoldingValue {

    @Override
    public boolean isUnrecordedCash() {
      return false;
    }

    @Override
    public boolean isHolding() {
      return getSecurityId != null;
    }

    Line on(LocalDate date) {
      return new Line(
          getAccountId,
          getSecurityId,
          date,
          getQuantity,
          getReportedValue,
          getReportedCurrency,
          getReportedCostBasis,
          getReportedCostBasisCurrency,
          getCostBasisInAccountCurrency,
          isCostBasisEstimated);
    }

    Line units(String units) {
      return new Line(
          getAccountId,
          getSecurityId,
          getSnapshotDate,
          new BigDecimal(units),
          getReportedValue,
          getReportedCurrency,
          getReportedCostBasis,
          getReportedCostBasisCurrency,
          getCostBasisInAccountCurrency,
          isCostBasisEstimated);
    }

    Line value(String value, String currency) {
      return new Line(
          getAccountId,
          getSecurityId,
          getSnapshotDate,
          getQuantity,
          new BigDecimal(value),
          currency,
          getReportedCostBasis,
          getReportedCostBasisCurrency,
          getCostBasisInAccountCurrency,
          isCostBasisEstimated);
    }

    Line cost(String cost, String currency) {
      return new Line(
          getAccountId,
          getSecurityId,
          getSnapshotDate,
          getQuantity,
          getReportedValue,
          getReportedCurrency,
          new BigDecimal(cost),
          currency,
          getCostBasisInAccountCurrency,
          isCostBasisEstimated);
    }

    Line costInOwn(String cost) {
      return new Line(
          getAccountId,
          getSecurityId,
          getSnapshotDate,
          getQuantity,
          getReportedValue,
          getReportedCurrency,
          getReportedCostBasis,
          getReportedCostBasisCurrency,
          new BigDecimal(cost),
          isCostBasisEstimated);
    }

    Line estimated() {
      return new Line(
          getAccountId,
          getSecurityId,
          getSnapshotDate,
          getQuantity,
          getReportedValue,
          getReportedCurrency,
          getReportedCostBasis,
          getReportedCostBasisCurrency,
          getCostBasisInAccountCurrency,
          true);
    }
  }
}
