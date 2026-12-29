package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.AccountListItemResponse;
import com.trackmywealth.backend.dto.AccountPositionResponse;
import com.trackmywealth.backend.dto.AccountPositionsResponse;
import com.trackmywealth.backend.dto.AccountPositionsSource;
import com.trackmywealth.backend.dto.AccountSnapshotResponse;
import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.CostBasisSource;
import com.trackmywealth.backend.dto.CreateSecurityRequest;
import com.trackmywealth.backend.dto.CreateTransactionRequest;
import com.trackmywealth.backend.dto.LoginRequest;
import com.trackmywealth.backend.dto.LoginResponse;
import com.trackmywealth.backend.dto.NetWorthResponse;
import com.trackmywealth.backend.dto.PageResponse;
import com.trackmywealth.backend.dto.PortfolioViewResponse;
import com.trackmywealth.backend.dto.RecordAccountSnapshotRequest;
import com.trackmywealth.backend.dto.ReplaceAccountSnapshotRequest;
import com.trackmywealth.backend.dto.SecurityResponse;
import com.trackmywealth.backend.dto.SnapshotHoldingRequest;
import com.trackmywealth.backend.dto.TransactionResponse;
import com.trackmywealth.backend.dto.ValueHistoryResponse;
import com.trackmywealth.backend.dto.ValueStatus;
import com.trackmywealth.backend.entity.FxRate;
import com.trackmywealth.backend.repository.FxRateRepository;
import com.trackmywealth.backend.testsupport.AccountRequests;
import com.trackmywealth.backend.testsupport.LedgerCleanup;
import com.trackmywealth.backend.testsupport.WorkspaceLoginFixtures;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * US-15-05 (#478): a depot's positions from its newest holdings snapshot. One test per acceptance
 * criterion of the issue, plus the authorization rules (#389, FR-TEN-007).
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AccountPositionsControllerTest {

  private static final String PASSWORD = "correct-horse-battery-staple";

  @Container
  static PostgreSQLContainer<?> postgres =
      new PostgreSQLContainer<>("postgres:16")
          .withDatabaseName("trackmywealth")
          .withUsername("trackmywealth")
          .withPassword("trackmywealth");

  @DynamicPropertySource
  static void datasourceProperties(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", postgres::getJdbcUrl);
    registry.add("spring.datasource.username", postgres::getUsername);
    registry.add("spring.datasource.password", postgres::getPassword);
    registry.add("app.rate-limit.enabled", () -> "false");
  }

  @LocalServerPort int port;

  @Autowired DataSource dataSource;
  @Autowired FxRateRepository fxRateRepository;

  @BeforeEach
  void cleanDatabase() throws Exception {
    try (Connection connection = dataSource.getConnection();
        Statement statement = connection.createStatement()) {
      // US-15-15: the orders a cost basis is calculated from.
      statement.execute("DELETE FROM transaction_categorization_log");
      statement.execute(LedgerCleanup.DELETE_ALL_TRANSACTIONS);
      for (String table :
          List.of(
              "fx_rate",
              "snapshot_holding",
              "account_snapshot",
              "security_field_provenance",
              "security_asset_class_weight",
              "security_identifier",
              "security",
              "account_securities",
              "account",
              "admin_audit_log",
              "user_session",
              "refresh_token",
              "authorization_denial_log",
              "app_user",
              "workspace_member",
              "portfolio",
              "workspace")) {
        statement.execute("DELETE FROM " + table);
      }
    }
  }

  // AC 1 and 2: three holdings, largest first, from the 30 Sep snapshot behind a newer
  // balance-only one. AC 3: a holding without a cost basis.
  @Test
  void positionsComeFromLatestHoldingsSnapshotNotNewerBalanceOnlySnapshot() throws SQLException {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse first = createSecurity(token, "US9220427424", "Vanguard Total World");
    SecurityResponse second = createSecurity(token, "CH0038863350", "Nestle");
    SecurityResponse third = createSecurity(token, "IE00B4L5Y983", "iShares Core MSCI World");
    LocalDate holdingsDate = today().minusDays(2);
    AccountSnapshotResponse snapshot =
        recordOk(
            token,
            depot.id(),
            new RecordAccountSnapshotRequest(
                holdingsDate,
                null,
                List.of(
                    holding(first.id(), "5", "100"),
                    holding(second.id(), "2", null),
                    holding(third.id(), "3", "210"))));
    execute(
        "UPDATE snapshot_holding SET reported_value = CASE security_id"
            + " WHEN ? THEN 120 WHEN ? THEN 30 WHEN ? THEN 240 END,"
            + " reported_price = 10, reported_currency = 'CHF'"
            + " WHERE snapshot_id = ?",
        first.id(),
        second.id(),
        third.id(),
        snapshot.id());
    recordOk(token, depot.id(), balanceOnly(today(), "390"));

    AccountPositionsResponse positions = positions(token, depot.id());

    assertThat(positions.accountId()).isEqualTo(depot.id());
    assertThat(positions.currency()).isEqualTo("CHF");
    assertThat(positions.asOf()).isEqualTo(holdingsDate);
    assertThat(positions.source()).isEqualTo(AccountPositionsSource.HOLDINGS_SNAPSHOT);
    assertThat(positions.complete()).isTrue();
    assertThat(positions.positions())
        .extracting(AccountPositionResponse::securityId)
        .containsExactly(third.id(), first.id(), second.id());
    AccountPositionResponse largest = positions.positions().get(0);
    assertThat(largest.displayName()).isEqualTo("iShares Core MSCI World");
    assertThat(largest.isin()).isEqualTo("IE00B4L5Y983");
    assertThat(largest.quantity()).isEqualByComparingTo("3");
    assertThat(largest.valueStatus()).isEqualTo(ValueStatus.CURRENT);
    assertThat(largest.unrealisedGain()).isEqualByComparingTo("30");
    assertThat(largest.unrealisedGainPercent()).isEqualByComparingTo("14.29");
    AccountPositionResponse withoutCostBasis = positions.positions().get(2);
    assertThat(withoutCostBasis.value()).isEqualByComparingTo("30");
    assertThat(withoutCostBasis.valueInAccountCurrency()).isEqualByComparingTo("30");
    assertThat(withoutCostBasis.costBasis()).isNull();
    assertThat(withoutCostBasis.unrealisedGain()).isNull();
    assertThat(withoutCostBasis.unrealisedGainPercent()).isNull();
  }

  // AC 4, plus a holding without a reported value.
  @Test
  void estimatedCostBasisIsMarkedEstimatedAndMissingReportedValuesAreUnknown() throws SQLException {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse first = createSecurity(token, "US9220427424", "Vanguard Total World");
    SecurityResponse second = createSecurity(token, "CH0038863350", "Nestle");
    AccountSnapshotResponse snapshot =
        recordOk(
            token,
            depot.id(),
            new RecordAccountSnapshotRequest(
                today(),
                null,
                List.of(
                    new SnapshotHoldingRequest(
                        first.id(), BigDecimal.ONE, new BigDecimal("50"), true),
                    holding(second.id(), "1", null))));
    execute(
        "UPDATE snapshot_holding SET reported_value = 55, reported_currency = 'CHF'"
            + " WHERE snapshot_id = ? AND security_id = ?",
        snapshot.id(),
        first.id());

    AccountPositionsResponse result = positions(token, depot.id());

    assertThat(result.complete()).isFalse();
    assertThat(result.positions()).hasSize(2);
    AccountPositionResponse estimated = result.positions().get(0);
    assertThat(estimated.valueStatus()).isEqualTo(ValueStatus.ESTIMATED);
    assertThat(estimated.costBasisEstimated()).isTrue();
    assertThat(estimated.unrealisedGain()).isEqualByComparingTo("5");
    AccountPositionResponse unknown = result.positions().get(1);
    assertThat(unknown.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(unknown.value()).isNull();
    assertThat(unknown.valueInAccountCurrency()).isNull();
  }

  // AC 5. The cost basis has no currency of its own, so a USD holding in a CHF depot gets no
  // gain rather than one that mixes currencies (FR-PERF-018).
  @Test
  void foreignCurrencyHoldingUsesTodaysFxRateAgainstACostBasisInTheAccountCurrency()
      throws SQLException {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "US9220427424", "Vanguard Total World");
    LocalDate asOf = today().minusDays(2);
    AccountSnapshotResponse snapshot =
        recordOk(
            token,
            depot.id(),
            new RecordAccountSnapshotRequest(
                asOf, null, List.of(holding(security.id(), "1", "75"))));
    execute(
        "UPDATE snapshot_holding SET reported_value = 100, reported_price = 100,"
            + " reported_currency = 'USD' WHERE snapshot_id = ?",
        snapshot.id());
    saveFxRate(asOf, "0.90");
    saveFxRate(today(), "0.50");

    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);

    assertThat(position.priceCurrency()).isEqualTo("USD");
    assertThat(position.price()).isEqualByComparingTo("100");
    assertThat(position.value()).isEqualByComparingTo("100");
    assertThat(position.valueInAccountCurrency()).isEqualByComparingTo("50");
    assertThat(position.valueStatus()).isEqualTo(ValueStatus.CURRENT);
    assertThat(position.costBasis()).isEqualByComparingTo("75");
    // #527: the security is in CHF, so the cost basis defaulted to CHF: today's CHF value counts.
    assertThat(position.costBasisCurrency()).isEqualTo("CHF");
    assertThat(position.unrealisedGain()).isEqualByComparingTo("-25");
    assertThat(position.unrealisedGainCurrency()).isEqualTo("CHF");
    assertThat(position.unrealisedGainInAccountCurrency()).isEqualByComparingTo("-25");
  }

  @Test
  void missingFxRateMarksAReportedHoldingUnknown() throws SQLException {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "US9220427424", "Vanguard Total World");
    AccountSnapshotResponse snapshot =
        recordOk(
            token,
            depot.id(),
            new RecordAccountSnapshotRequest(
                today(), BigDecimal.ZERO, List.of(holding(security.id(), "1", null))));
    execute(
        "UPDATE snapshot_holding SET reported_value = 100, reported_currency = 'USD'"
            + " WHERE snapshot_id = ?",
        snapshot.id());

    AccountPositionsResponse result = positions(token, depot.id());

    assertThat(result.complete()).isFalse();
    assertThat(result.positions().get(0).value()).isEqualByComparingTo("100");
    assertThat(result.positions().get(0).valueInAccountCurrency()).isNull();
    assertThat(result.positions().get(0).valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(listedDepot(token).valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
  }

  @Test
  void aDepotWithoutHoldingsSnapshotHasAnEmptyList() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    recordOk(token, depot.id(), balanceOnly(today(), "100"));

    AccountPositionsResponse empty = positions(token, depot.id());

    assertThat(empty.asOf()).isNull();
    assertThat(empty.positions()).isEmpty();
    assertThat(empty.complete()).isTrue();
  }

  // AC 6, first half.
  @Test
  void aCurrentAccountCannotHoldPositions() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Cash", "CASH");

    client(token)
        .get()
        .uri("/api/v1/accounts/" + cash.id() + "/positions")
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo("POSITIONS_NOT_APPLICABLE");
  }

  // AC 6, second half: another workspace's depot is the audited 404 of an unknown one, and its
  // holdings are never read.
  @Test
  void anotherWorkspacesDepotIsNotFoundLikeAnUnknownOne() throws SQLException {
    String token = bootstrapStandardUser();
    UUID foreign = foreignDepot();

    for (UUID id : List.of(foreign, UUID.randomUUID())) {
      client(token)
          .get()
          .uri("/api/v1/accounts/" + id + "/positions")
          .exchange()
          .expectStatus()
          .isNotFound();
    }
    assertThat(deniedAccountLookups(foreign)).isPositive();
  }

  // FR-TEN-007: once a Standard User joins, the administrator no longer sees financial data.
  @Test
  void theAdministratorCannotReadAMembersPositions() {
    bootstrapStandardUser();
    String adminToken = WorkspaceLoginFixtures.loginAdministrator(anonymousClient()).accessToken();
    createSecondMember("first@example.com");
    String memberToken = login("first@example.com");
    AccountSummaryResponse depot = createAccount(memberToken, "Depot", "SECURITIES");

    assertThat(positions(memberToken, depot.id()).positions()).isEmpty();
    client(adminToken)
        .get()
        .uri("/api/v1/accounts/" + depot.id() + "/positions")
        .exchange()
        .expectStatus()
        .isNotFound();
  }

  @Test
  void completeManualStatementUsesEachValuationDatesRate() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Mixed Currency Depot", "SECURITIES");
    SecurityResponse domestic = createSecurity(token, "CH0038863350", "Nestle");
    SecurityResponse foreign = createSecurity(token, "US9220427424", "Vanguard Total World");
    LocalDate statementDate = today().minusDays(2);
    saveFxRate(statementDate, "0.90");
    saveFxRate(today(), "0.50");
    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            statementDate,
            new BigDecimal("1000"),
            List.of(
                reportedHolding(domestic.id(), "5000", "CHF"),
                reportedHolding(foreign.id(), "2000", "USD"))));
    recordOk(token, depot.id(), balanceOnly(today(), "2500"));

    BigDecimal positionsValue =
        positions(token, depot.id()).positions().stream()
            .map(AccountPositionResponse::valueInAccountCurrency)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    AccountListItemResponse account = listedDepot(token);
    assertThat(account.balance()).isEqualByComparingTo("7000");
    assertThat(account.balance()).isEqualByComparingTo(positionsValue.add(new BigDecimal("1000")));
    assertThat(account.valueStatus()).isEqualTo(ValueStatus.CURRENT);

    NetWorthResponse netWorth = netWorth(token);
    assertThat(netWorth.netWorth()).isEqualByComparingTo("7000");
    assertThat(netWorth.complete()).isTrue();
    PortfolioViewResponse portfolio =
        get(
            token,
            "/api/v1/portfolios/" + depot.portfolioId() + "/view",
            PortfolioViewResponse.class);
    assertThat(portfolio.total()).isEqualByComparingTo("7000");
    assertThat(portfolio.complete()).isTrue();

    ValueHistoryResponse history =
        get(token, "/api/v1/net-worth/history?period=1W&currency=CHF", ValueHistoryResponse.class);
    assertThat(history.points())
        .anySatisfy(
            point -> {
              assertThat(point.date()).isEqualTo(statementDate.minusDays(1));
              assertThat(point.value()).isEqualByComparingTo("0");
            });
    assertThat(history.points())
        .anySatisfy(
            point -> {
              assertThat(point.date()).isEqualTo(statementDate);
              assertThat(point.value()).isEqualByComparingTo("7800");
            });
  }

  @Test
  void newestIncompleteStatementDoesNotFallBackToAnOlderCompleteValue() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Incomplete Depot", "SECURITIES");
    SecurityResponse domestic = createSecurity(token, "CH0038863350", "Nestle");
    SecurityResponse missing = createSecurity(token, "US9220427424", "Vanguard Total World");
    BigDecimal cash = new BigDecimal("1000");
    SnapshotHoldingRequest priced = reportedHolding(domestic.id(), "5000", "CHF");
    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(today().minusDays(1), cash, List.of(priced)));
    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            today(), cash, List.of(priced, holding(missing.id(), "1", null))));

    AccountListItemResponse account = listedDepot(token);
    assertThat(account.balance()).isNull();
    assertThat(account.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(netWorth(token).complete()).isFalse();
    assertThat(
            get(
                    token,
                    "/api/v1/portfolios/" + depot.portfolioId() + "/view",
                    PortfolioViewResponse.class)
                .complete())
        .isFalse();
  }

  // #872: the positions change status with the depot, the day after the default limit of 45 days.
  @ParameterizedTest
  @CsvSource({"45, CURRENT", "46, STALE"})
  void anOldStatementMakesTheDepotValueAndItsPositionsStale(int age, ValueStatus expected) {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Old Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "CH0038863350", "Nestle");
    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            today().minusDays(age),
            BigDecimal.ZERO,
            List.of(reportedHolding(security.id(), "5000", "CHF"))));

    assertThat(listedDepot(token).valueStatus()).isEqualTo(expected);
    assertThat(positions(token, depot.id()).positions())
        .extracting(AccountPositionResponse::valueStatus)
        .containsExactly(expected);
  }

  @Test
  void staleValuationFxMakesTheDepotValueStale() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Stale Rate Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "US9220427424", "Vanguard Total World");
    saveFxRate(today().minusDays(10), "0.90");
    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            today(), BigDecimal.ZERO, List.of(reportedHolding(security.id(), "100", "USD"))));

    assertThat(listedDepot(token).balance()).isEqualByComparingTo("90");
    assertThat(listedDepot(token).valueStatus()).isEqualTo(ValueStatus.STALE);
  }

  @Test
  void manualReportedFiguresComeAsValueAndCurrencyWithAnOptionalPrice() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    UUID security = createSecurity(token, "CH0038863350", "Nestle").id();
    BigDecimal price = new BigDecimal("50");
    BigDecimal value = new BigDecimal("5000");
    List<SnapshotHoldingRequest> refused =
        List.of(
            new SnapshotHoldingRequest(security, BigDecimal.ONE, null, null, null, value, null),
            new SnapshotHoldingRequest(security, BigDecimal.ONE, null, null, null, null, "CHF"),
            new SnapshotHoldingRequest(security, BigDecimal.ONE, null, null, price, null, null));
    for (SnapshotHoldingRequest holding : refused) {
      client(token)
          .post()
          .uri("/api/v1/accounts/" + depot.id() + "/snapshots")
          .contentType(MediaType.APPLICATION_JSON)
          .body(new RecordAccountSnapshotRequest(today(), BigDecimal.ZERO, List.of(holding)))
          .exchange()
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }

    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            today(),
            BigDecimal.ZERO,
            List.of(
                new SnapshotHoldingRequest(
                    security, new BigDecimal("100"), null, null, price, value, "CHF"))));

    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);
    assertThat(position.price()).isEqualByComparingTo("50");
    assertThat(position.value()).isEqualByComparingTo("5000");
    assertThat(listedDepot(token).balance()).isEqualByComparingTo("5000");
  }

  private AccountListItemResponse listedDepot(String token) {
    AccountListItemResponse[] accounts =
        client(token)
            .get()
            .uri("/api/v1/accounts")
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(new ParameterizedTypeReference<PageResponse<AccountListItemResponse>>() {})
            .returnResult()
            .getResponseBody()
            .content()
            .toArray(AccountListItemResponse[]::new);
    assertThat(accounts).hasSize(1);
    return accounts[0];
  }

  private NetWorthResponse netWorth(String token) {
    return get(token, "/api/v1/net-worth?currency=CHF", NetWorthResponse.class);
  }

  private <T> T get(String token, String path, Class<T> responseType) {
    return client(token)
        .get()
        .uri(path)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(responseType)
        .returnResult()
        .getResponseBody();
  }

  // --- #527: the cost basis currency -----------------------------------------------------------

  // AC 1 through the manual API: a USD cost basis gives the gain in USD; with its cost at the
  // purchase-date rate the CHF gain comes beside it (PO 2026-11-23).
  @Test
  void aUsdCostBasisGivesAUsdGainAndItsPurchaseRateCostACurrencyGain() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse security =
        createSecurity(token, "US9220427424", "Vanguard Total World", "USD");
    saveFxRate(today(), "0.90");

    AccountSnapshotResponse snapshot =
        recordOk(
            token,
            depot.id(),
            new RecordAccountSnapshotRequest(
                today(),
                BigDecimal.ZERO,
                List.of(costedHolding(security.id(), "75", "USD", "72", "100", "USD"))));
    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);

    assertThat(snapshot.holdings().get(0).reportedCostBasisCurrency()).isEqualTo("USD");
    assertThat(snapshot.holdings().get(0).costBasisInAccountCurrency()).isEqualByComparingTo("72");
    assertThat(position.valueInAccountCurrency()).isEqualByComparingTo("90");
    assertThat(position.costBasisCurrency()).isEqualTo("USD");
    assertThat(position.unrealisedGain()).isEqualByComparingTo("25");
    assertThat(position.unrealisedGainCurrency()).isEqualTo("USD");
    // 90 CHF today minus 72 CHF paid: the FX change since purchase is in it.
    assertThat(position.unrealisedGainInAccountCurrency()).isEqualByComparingTo("18");
  }

  // AC 2: a CHF cost basis of a USD position gives the gain in CHF against today's CHF value.
  @Test
  void aChfCostBasisOfAUsdPositionGivesAChfGain() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse security =
        createSecurity(token, "US9220427424", "Vanguard Total World", "USD");
    saveFxRate(today(), "0.90");

    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            today(),
            BigDecimal.ZERO,
            List.of(costedHolding(security.id(), "70", "CHF", null, "100", "USD"))));
    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);

    assertThat(position.unrealisedGain()).isEqualByComparingTo("20");
    assertThat(position.unrealisedGainCurrency()).isEqualTo("CHF");
    assertThat(position.unrealisedGainInAccountCurrency()).isEqualByComparingTo("20");
  }

  // PO 2026-11-14: without a currency, the cost basis of a security in the account currency is in
  // the account currency.
  @Test
  void aCostBasisWithoutCurrencyOfASecurityInTheAccountCurrencyIsInIt() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "CH0038863350", "Nestle");

    AccountSnapshotResponse snapshot =
        recordOk(
            token,
            depot.id(),
            new RecordAccountSnapshotRequest(
                today(), BigDecimal.ZERO, List.of(holding(security.id(), "1", "80"))));

    assertThat(snapshot.holdings().get(0).reportedCostBasisCurrency()).isEqualTo("CHF");
    assertThat(positions(token, depot.id()).positions().get(0).costBasisCurrency())
        .isEqualTo("CHF");
  }

  // PO 2026-11-14: for a security in another currency nothing is guessed - a 400 names the field,
  // and nothing is written.
  @Test
  void aCostBasisWithoutCurrencyOfAForeignSecurityIsABadRequestNamingTheField() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse franc = createSecurity(token, "CH0038863350", "Nestle");
    SecurityResponse dollar = createSecurity(token, "US9220427424", "Vanguard Total World", "USD");

    client(token)
        .post()
        .uri("/api/v1/accounts/" + depot.id() + "/snapshots")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new RecordAccountSnapshotRequest(
                today(),
                BigDecimal.ZERO,
                List.of(holding(franc.id(), "1", "80"), holding(dollar.id(), "1", "75"))))
        .exchange()
        .expectStatus()
        .isBadRequest()
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo("VALIDATION_FAILED")
        .jsonPath("$.errors[0].field")
        .isEqualTo("holdings[1].reportedCostBasisCurrency")
        .jsonPath("$.errors.length()")
        .isEqualTo(1);
    assertThat(positions(token, depot.id()).positions()).isEmpty();
  }

  // As before #527 (and as V125 backfills): a statement value in the account currency puts the cost
  // basis in it too, whatever the security's currency, so that gain stays.
  @Test
  void aCostBasisWithoutCurrencyOfAForeignSecurityValuedInTheAccountCurrencyIsInIt() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse security =
        createSecurity(token, "US9220427424", "Vanguard Total World", "USD");

    AccountSnapshotResponse snapshot =
        recordOk(
            token,
            depot.id(),
            new RecordAccountSnapshotRequest(
                today(),
                BigDecimal.ZERO,
                List.of(costedHolding(security.id(), "410", null, null, "450", "CHF"))));
    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);

    assertThat(snapshot.holdings().get(0).reportedCostBasisCurrency()).isEqualTo("CHF");
    assertThat(position.unrealisedGainInAccountCurrency()).isEqualByComparingTo("40");
    assertThat(position.unrealisedGainCurrency()).isEqualTo("CHF");
  }

  // A row from before V125 whose cost basis currency is unknown: a client may send it back as it
  // read it (no currency) to change something else, and it stays unknown. A changed cost basis
  // still needs its currency.
  @Test
  void anUnchangedCostBasisOfUnknownCurrencyCanBeSentBackAndStaysUnknown() throws SQLException {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse security =
        createSecurity(token, "US9220427424", "Vanguard Total World", "USD");
    AccountSnapshotResponse snapshot =
        recordOk(
            token,
            depot.id(),
            new RecordAccountSnapshotRequest(
                today(),
                BigDecimal.ZERO,
                List.of(costedHolding(security.id(), "75", "USD", null, "100", "USD"))));
    execute(
        "UPDATE snapshot_holding SET reported_cost_basis_currency = NULL WHERE snapshot_id = ?",
        snapshot.id());

    AccountSnapshotResponse updated =
        replace(
                token,
                depot.id(),
                snapshot,
                List.of(costedHolding(security.id(), "75", null, null, "100", "USD")))
            .expectStatus()
            .isOk()
            .expectBody(AccountSnapshotResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(updated.balance()).isEqualByComparingTo("5");
    assertThat(updated.holdings().get(0).reportedCostBasis()).isEqualByComparingTo("75");
    assertThat(updated.holdings().get(0).reportedCostBasisCurrency()).isNull();
    assertThat(positions(token, depot.id()).positions().get(0).unrealisedGain()).isNull();

    replace(
            token,
            depot.id(),
            updated,
            List.of(costedHolding(security.id(), "76", null, null, "100", "USD")))
        .expectStatus()
        .isBadRequest()
        .expectBody()
        .jsonPath("$.errors[0].field")
        .isEqualTo("holdings[0].reportedCostBasisCurrency");
  }

  private RestTestClient.ResponseSpec replace(
      String token,
      UUID accountId,
      AccountSnapshotResponse snapshot,
      List<SnapshotHoldingRequest> holdings) {
    return client(token)
        .put()
        .uri("/api/v1/accounts/" + accountId + "/snapshots/" + snapshot.id())
        .header(HttpHeaders.IF_MATCH, "\"" + snapshot.version() + "\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new ReplaceAccountSnapshotRequest(new BigDecimal("5"), holdings))
        .exchange();
  }

  @Test
  void aCostBasisCurrencyOrAccountCurrencyCostNeedsItsCostBasis() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "CHF Depot", "SECURITIES");
    SecurityResponse security =
        createSecurity(token, "US9220427424", "Vanguard Total World", "USD");
    List<SnapshotHoldingRequest> refused =
        List.of(
            costedHolding(security.id(), null, "USD", null, null, null),
            costedHolding(security.id(), null, null, "72", null, null),
            // A cost basis already in the account currency needs no second one.
            costedHolding(security.id(), "70", "CHF", "72", null, null));
    for (SnapshotHoldingRequest holding : refused) {
      client(token)
          .post()
          .uri("/api/v1/accounts/" + depot.id() + "/snapshots")
          .contentType(MediaType.APPLICATION_JSON)
          .body(new RecordAccountSnapshotRequest(today(), BigDecimal.ZERO, List.of(holding)))
          .exchange()
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }
  }

  private static SnapshotHoldingRequest costedHolding(
      UUID securityId,
      String costBasis,
      String costBasisCurrency,
      String costInAccountCurrency,
      String value,
      String valueCurrency) {
    return new SnapshotHoldingRequest(
        securityId,
        BigDecimal.ONE,
        costBasis == null ? null : new BigDecimal(costBasis),
        costBasisCurrency,
        costInAccountCurrency == null ? null : new BigDecimal(costInAccountCurrency),
        null,
        null,
        value == null ? null : new BigDecimal(value),
        valueCurrency);
  }

  private static SnapshotHoldingRequest reportedHolding(
      UUID security, String value, String currency) {
    return new SnapshotHoldingRequest(
        security, BigDecimal.ONE, null, null, null, new BigDecimal(value), currency);
  }

  // --- US-15-15 (#714): a missing cost basis from the orders -----------------------------------

  // AC 1, 5 and 7: two buys explain the 30 units the snapshot holds without a cost basis; once one
  // of them is removed, they no longer do.
  @Test
  void theOrdersGiveAMissingCostBasisAtTheirAveragePriceWhileTheyExplainThePosition() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    UUID security = createSecurity(token, "CH0038863350", "Nestle").id();
    LocalDate date = today().minusDays(1);
    buy(token, depot.id(), security, "20", "50", date.minusDays(20));
    TransactionResponse second = buy(token, depot.id(), security, "10", "80", date.minusDays(10));
    // Bought after the statement date: not part of the position it shows.
    buy(token, depot.id(), security, "5", "90", today());
    recordOk(token, depot.id(), heldWithoutCostBasis(date, security, "30", "2100"));

    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);

    // 20 x 50.00 + 10 x 80.00 = 1,800.00 (an average of 60.00), fees not included.
    assertThat(position.costBasis()).isEqualByComparingTo("1800");
    assertThat(position.costBasisCurrency()).isEqualTo("CHF");
    assertThat(position.costBasisSource()).isEqualTo(CostBasisSource.ORDERS);
    assertThat(position.costBasisEstimated()).isFalse();
    assertThat(position.unrealisedGain()).isEqualByComparingTo("300");
    assertThat(position.unrealisedGainInAccountCurrency()).isEqualByComparingTo("300");

    client(token)
        .delete()
        .uri("/api/v1/accounts/" + depot.id() + "/transactions/" + second.id())
        .header("If-Match", "\"" + second.version() + "\"")
        .exchange()
        .expectStatus()
        .isOk();

    // 20 bought of 30 held: the orders no longer explain the position - nothing is guessed.
    AccountPositionResponse unexplained = positions(token, depot.id()).positions().get(0);
    assertThat(unexplained.costBasis()).isNull();
    assertThat(unexplained.costBasisSource()).isNull();
    assertThat(unexplained.unrealisedGain()).isNull();
  }

  // AC 4: a cost basis the member entered is never replaced by the orders' one.
  @Test
  void anEnteredCostBasisComesBeforeTheOrders() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    UUID security = createSecurity(token, "CH0038863350", "Nestle").id();
    LocalDate date = today().minusDays(1);
    buy(token, depot.id(), security, "30", "60", date.minusDays(5));
    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            date,
            null,
            List.of(
                new SnapshotHoldingRequest(
                    security,
                    new BigDecimal("30"),
                    new BigDecimal("1500"),
                    null,
                    null,
                    new BigDecimal("2100"),
                    "CHF"))));

    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);

    assertThat(position.costBasis()).isEqualByComparingTo("1500");
    assertThat(position.costBasisSource()).isEqualTo(CostBasisSource.ENTERED);
  }

  // #717: a verified execution time orders a same-day sale and buy. 10 held at 100, then on one
  // day a sale of 10 (09:10) and a buy of 10 at 50 (14:30): 500, the cost of the units bought
  // after the sale. Without the times the order is unknown and the orders give no cost basis.
  @Test
  void aSameDaySaleExecutedBeforeABuyGivesTheCostItsSequenceImplies() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    UUID security = createSecurity(token, "CH0038863350", "Nestle").id();
    LocalDate date = today().minusDays(1);
    ZoneId zurich = ZoneId.of("Europe/Zurich");
    buy(token, depot.id(), security, "10", "100", date.minusDays(3));
    trade(
        token,
        depot.id(),
        security,
        "10",
        "50",
        date,
        date.atTime(14, 30).atZone(zurich).toOffsetDateTime());
    TransactionResponse sale =
        trade(
            token,
            depot.id(),
            security,
            "-10",
            "70",
            date,
            date.atTime(9, 10).atZone(zurich).toOffsetDateTime());
    recordOk(token, depot.id(), heldWithoutCostBasis(date, security, "10", "600"));

    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);

    assertThat(sale.executedAt())
        .isAtSameInstantAs(date.atTime(9, 10).atZone(zurich).toOffsetDateTime());
    assertThat(position.costBasis()).isEqualByComparingTo("500");
    assertThat(position.costBasisSource()).isEqualTo(CostBasisSource.ORDERS);
  }

  @Test
  void aSameDaySaleAndBuyWithoutExecutionTimesLeaveTheCostBasisOpen() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    UUID security = createSecurity(token, "CH0038863350", "Nestle").id();
    LocalDate date = today().minusDays(1);
    buy(token, depot.id(), security, "10", "100", date.minusDays(3));
    trade(token, depot.id(), security, "10", "50", date, null);
    trade(token, depot.id(), security, "-10", "70", date, null);
    recordOk(token, depot.id(), heldWithoutCostBasis(date, security, "10", "600"));

    AccountPositionResponse position = positions(token, depot.id()).positions().get(0);

    assertThat(position.costBasis()).isNull();
    assertThat(position.costBasisSource()).isNull();
  }

  private TransactionResponse buy(
      String token, UUID accountId, UUID security, String quantity, String price, LocalDate on) {
    return trade(token, accountId, security, quantity, price, on, null);
  }

  private TransactionResponse trade(
      String token,
      UUID accountId,
      UUID security,
      String quantity,
      String price,
      LocalDate on,
      OffsetDateTime executedAt) {
    BigDecimal amount = new BigDecimal(quantity).multiply(new BigDecimal(price)).negate();
    CreateTransactionRequest request =
        new CreateTransactionRequest(
            new BigDecimal(quantity).signum() > 0 ? "BUY" : "SELL",
            on,
            amount,
            "CHF",
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            security,
            new BigDecimal(quantity),
            new BigDecimal(price),
            on,
            null,
            null,
            null,
            null,
            null,
            null,
            executedAt);
    return client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/transactions")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(TransactionResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private static RecordAccountSnapshotRequest heldWithoutCostBasis(
      LocalDate date, UUID security, String quantity, String value) {
    return new RecordAccountSnapshotRequest(
        date,
        null,
        List.of(
            new SnapshotHoldingRequest(
                security,
                new BigDecimal(quantity),
                null,
                null,
                null,
                new BigDecimal(value),
                "CHF")));
  }

  // --- Helpers ------------------------------------------------------------------------------

  private AccountPositionsResponse positions(String token, UUID accountId) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + accountId + "/positions")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(AccountPositionsResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private static RecordAccountSnapshotRequest balanceOnly(LocalDate date, String balance) {
    return new RecordAccountSnapshotRequest(date, new BigDecimal(balance), List.of());
  }

  private static SnapshotHoldingRequest holding(
      UUID securityId, String quantity, String costBasis) {
    return new SnapshotHoldingRequest(
        securityId,
        new BigDecimal(quantity),
        costBasis == null ? null : new BigDecimal(costBasis),
        null);
  }

  private void saveFxRate(LocalDate date, String usdToChf) {
    FxRate rate = new FxRate();
    rate.setBaseCurrency("USD");
    rate.setQuoteCurrency("CHF");
    rate.setRateDate(date);
    rate.setRate(new BigDecimal(usdToChf));
    rate.setSource("ECB"); // app.fx.default-source
    fxRateRepository.saveAndFlush(rate);
  }

  private AccountSnapshotResponse recordOk(
      String token, UUID accountId, RecordAccountSnapshotRequest request) {
    return client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/snapshots")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(AccountSnapshotResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private AccountSummaryResponse createAccount(String token, String name, String accountType) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(AccountRequests.account(name, accountType, "CHF").build())
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private SecurityResponse createSecurity(String token, String isin, String displayName) {
    return createSecurity(token, isin, displayName, "CHF");
  }

  private SecurityResponse createSecurity(
      String token, String isin, String displayName, String currency) {
    return client(token)
        .post()
        .uri("/api/v1/securities")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new CreateSecurityRequest(
                isin, displayName, currency, "EQUITY", "EQUITY", null, null, null, null))
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(SecurityResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private void createSecondMember(String email) {
    WorkspaceLoginFixtures.addMember(dataSource, "admin@example.com", email, PASSWORD);
  }

  // A depot in a second workspace, written past the API (and RLS) as another tenant's data.
  private UUID foreignDepot() throws SQLException {
    UUID workspace = UUID.randomUUID();
    UUID account = UUID.randomUUID();
    execute("INSERT INTO workspace (id, name) VALUES (?, 'Other')", workspace);
    execute(
        "INSERT INTO account (id, workspace_id, portfolio_id, account_type, name, native_currency)"
            + " SELECT ?, ?, id, 'SECURITIES', 'Other depot', 'CHF' FROM portfolio"
            + " WHERE workspace_id = ? AND is_personal_assets_default",
        account,
        workspace,
        workspace);
    return account;
  }

  private long deniedAccountLookups(UUID accountId) throws SQLException {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "SELECT count(*) FROM authorization_denial_log"
                    + " WHERE requested_entity_type = 'Account' AND requested_entity_id = ?")) {
      statement.setObject(1, accountId);
      try (ResultSet result = statement.executeQuery()) {
        assertThat(result.next()).isTrue();
        return result.getLong(1);
      }
    }
  }

  private void execute(String sql, Object... parameters) throws SQLException {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      for (int i = 0; i < parameters.length; i++) {
        statement.setObject(i + 1, parameters[i]);
      }
      statement.executeUpdate();
    }
  }

  // The zone app.business-zone defaults to, as in TransactionControllerTest.
  private static LocalDate today() {
    return LocalDate.now(ZoneId.of("Europe/Zurich"));
  }

  private String login(String email) {
    return anonymousClient()
        .post()
        .uri("/api/v1/auth/login")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new LoginRequest(email, PASSWORD))
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(LoginResponse.class)
        .returnResult()
        .getResponseBody()
        .tokens()
        .accessToken();
  }

  private String bootstrapStandardUser() {
    return WorkspaceLoginFixtures.bootstrapStandardUser(
            anonymousClient(), "admin@example.com", PASSWORD, "Test Workspace", "CHF")
        .accessToken();
  }

  private RestTestClient anonymousClient() {
    return RestTestClient.bindToServer().baseUrl("http://localhost:%d".formatted(port)).build();
  }

  private RestTestClient client(String accessToken) {
    return RestTestClient.bindToServer()
        .baseUrl("http://localhost:%d".formatted(port))
        .defaultHeader("Authorization", "Bearer " + accessToken)
        .build();
  }
}
