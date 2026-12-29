package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import com.trackmywealth.backend.dto.AccountListItemResponse;
import com.trackmywealth.backend.dto.AccountPositionsResponse;
import com.trackmywealth.backend.dto.AccountSnapshotResponse;
import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.AllocationResponse;
import com.trackmywealth.backend.dto.AllocationShareResponse;
import com.trackmywealth.backend.dto.CreateAccountRequest;
import com.trackmywealth.backend.dto.CreateSecurityRequest;
import com.trackmywealth.backend.dto.MissingGainReason;
import com.trackmywealth.backend.dto.PageResponse;
import com.trackmywealth.backend.dto.RecordAccountSnapshotRequest;
import com.trackmywealth.backend.dto.SecurityPositionResponse;
import com.trackmywealth.backend.dto.SecurityPositionsResponse;
import com.trackmywealth.backend.dto.SecurityResponse;
import com.trackmywealth.backend.dto.SnapshotHoldingRequest;
import com.trackmywealth.backend.dto.ValueStatus;
import com.trackmywealth.backend.entity.FxRate;
import com.trackmywealth.backend.repository.FxRateRepository;
import com.trackmywealth.backend.testsupport.AccountRequests;
import com.trackmywealth.backend.testsupport.LedgerCleanup;
import com.trackmywealth.backend.testsupport.WorkspaceLoginFixtures;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/** US-15-13 (#696): positions per security and allocation, over HTTP and PostgreSQL. */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SecurityPositionControllerTest {

  private static final String PASSWORD = "correct-horse-battery-staple";
  private static final String POSITIONS = "/api/v1/positions";
  private static final String ALLOCATION = "/api/v1/positions/allocation";
  private static final int STALE_AFTER_DAYS = 10;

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
    // #872: not the default, to show that the account and its positions follow the setting.
    registry.add("app.valuation.snapshot-stale-after", () -> "P" + STALE_AFTER_DAYS + "D");
  }

  @LocalServerPort int port;

  @Autowired DataSource dataSource;
  @Autowired FxRateRepository fxRateRepository;

  @BeforeEach
  void cleanDatabase() throws Exception {
    try (Connection connection = dataSource.getConnection();
        Statement statement = connection.createStatement()) {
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
              "account_pension",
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

  @Test
  void aSecurityInTwoDepotsIsMergedAndOneDepotCanBeAskedForAlone() {
    String token = bootstrapStandardUser();
    UUID first = createAccount(token, "First", "SECURITIES").id();
    UUID second = createAccount(token, "Second", "SECURITIES").id();
    UUID shared = createSecurity(token, "CH0038863350", "Nestle", "CHF", "EQUITY", "CH");
    UUID single = createSecurity(token, "US9220427424", "Vanguard", "USD", "ETF", "US");
    saveFxRate("0.80");
    // The cash of the first depot is no position.
    record(
        token,
        first,
        "1000",
        held(shared, "10", "600", "CHF", "500", false),
        held(single, "1", "100", "USD", null, false));
    record(token, second, null, held(shared, "5", "320", "CHF", "250", true));

    SecurityPositionsResponse all = get(token, POSITIONS, SecurityPositionsResponse.class);

    assertThat(all.currency()).isEqualTo("CHF");
    assertThat(all.asOf()).isEqualTo(today());
    assertThat(all.complete()).isTrue();
    assertThat(all.totalValue()).isEqualByComparingTo("1000");
    assertThat(all.positions())
        .extracting(SecurityPositionResponse::securityId)
        .containsExactly(shared, single);
    SecurityPositionResponse merged = all.positions().get(0);
    assertThat(merged.accountIds()).containsExactly(first, second);
    assertThat(merged.isin()).isEqualTo("CH0038863350");
    assertThat(merged.quantity()).isEqualByComparingTo("15");
    assertThat(merged.value()).isEqualByComparingTo("920");
    assertThat(merged.share()).isEqualTo("92.00");
    assertThat(merged.costBasis()).isEqualByComparingTo("750");
    assertThat(merged.unrealisedGain()).isEqualByComparingTo("170");
    assertThat(merged.costBasisEstimated()).isTrue();
    assertThat(merged.valueStatus()).isEqualTo(ValueStatus.ESTIMATED);
    assertThat(all.positions().get(1).missingGainReason())
        .isEqualTo(MissingGainReason.COST_BASIS_MISSING);

    SecurityPositionsResponse one =
        get(token, POSITIONS + "?accountId=" + second, SecurityPositionsResponse.class);
    assertThat(one.positions()).hasSize(1);
    assertThat(one.positions().get(0).value()).isEqualByComparingTo("320");
    assertThat(one.positions().get(0).share()).isEqualTo("100.00");

    SecurityPositionsResponse inUsd =
        get(token, POSITIONS + "?currency=USD", SecurityPositionsResponse.class);
    assertThat(inUsd.currency()).isEqualTo("USD");
    assertThat(inUsd.totalValue()).isEqualByComparingTo("1250");
  }

  @Test
  void theAllocationSplitsByWeightCurrencyAndRegion() throws SQLException {
    String token = bootstrapStandardUser();
    UUID depot = createAccount(token, "Depot", "SECURITIES").id();
    UUID stock = createSecurity(token, "CH0038863350", "Nestle", "CHF", "EQUITY", "CH");
    UUID fund = createSecurity(token, "IE00B4L5Y983", "Balanced fund", "EUR", "ETF", "IE");
    UUID bond = createSecurity(token, "US9220427424", "US bond", "USD", "BOND", "US");
    // A newer vintage replaces the declared 100 % equity: 60/30, with 10 % not classified. One
    // dated tomorrow is not in force yet.
    execute(
        "UPDATE security_asset_class_weight SET effective_date = CURRENT_DATE - 30"
            + " WHERE security_id = ?",
        fund);
    weight(fund, "EQUITY", "0.6", 0);
    weight(fund, "FIXED_INCOME", "0.3", 0);
    weight(fund, "CRYPTOCURRENCY", "1", 1);
    execute("DELETE FROM security_asset_class_weight WHERE security_id = ?", bond);
    record(
        token,
        depot,
        "5000",
        held(stock, "1", "100", "CHF", null, false),
        held(fund, "1", "100", "CHF", null, false),
        held(bond, "1", "100", "CHF", null, false));

    AllocationResponse allocation = get(token, ALLOCATION, AllocationResponse.class);

    assertThat(allocation.totalValue()).isEqualByComparingTo("300");
    assertThat(allocation.pensionIncluded()).isFalse();
    assertThat(allocation.valueStatus()).isEqualTo(ValueStatus.CURRENT);
    assertThat(groups(allocation.byAssetClass()))
        .containsExactly("EQUITY 53.33", "FIXED_INCOME 10.00", "UNKNOWN 36.67");
    assertThat(allocation.byAssetClass())
        .extracting(AllocationShareResponse::estimated)
        .containsExactly(true, false, false);
    assertThat(allocation.byAssetClass().get(0).value()).isEqualByComparingTo("160");
    assertThat(groups(allocation.byCurrency()))
        .containsExactly("CHF 33.34", "EUR 33.33", "USD 33.33");
    // The Irish fund does not count as Europe.
    assertThat(groups(allocation.byRegion()))
        .containsExactly("EUROPE 33.34", "NORTH_AMERICA 33.33", "UNKNOWN 33.33");
  }

  // Weights that round to more than 1 must not allocate more than the position is worth.
  @Test
  void weightsAboveOneAreScaledDown() throws SQLException {
    String token = bootstrapStandardUser();
    UUID depot = createAccount(token, "Depot", "SECURITIES").id();
    UUID fund = createSecurity(token, "IE00B4L5Y983", "Fund", "CHF", "ETF", null);
    weight(fund, "FIXED_INCOME", "1", 0);
    record(token, depot, null, held(fund, "1", "100", "CHF", null, false));

    assertThat(get(token, ALLOCATION, AllocationResponse.class).byAssetClass())
        .extracting(share -> share.value().toPlainString())
        .containsExactly("50.0000", "50.0000");
  }

  // US-17-03: a Pillar 3a counts like a depot, and the response says so.
  @Test
  void pensionPositionsCountOnTheSameBasis() {
    String token = bootstrapStandardUser();
    UUID depot = createAccount(token, "Depot", "SECURITIES").id();
    UUID pension =
        createAccount(
                token,
                AccountRequests.account("3a", "PENSION", "CHF")
                    .holdsPositions(true)
                    .pensionScheme("CH_PILLAR_3A")
                    .build())
            .id();
    UUID fund = createSecurity(token, "IE00B4L5Y983", "World", "USD", "ETF", null);
    record(token, depot, null, held(fund, "1", "100", "CHF", null, false));
    record(token, pension, null, held(fund, "2", "200", "CHF", null, false));

    assertThat(get(token, POSITIONS, SecurityPositionsResponse.class).positions())
        .singleElement()
        .satisfies(position -> assertThat(position.accountIds()).containsExactly(depot, pension));
    assertThat(get(token, ALLOCATION, AllocationResponse.class).pensionIncluded()).isTrue();
    assertThat(
            get(token, ALLOCATION + "?accountId=" + depot, AllocationResponse.class)
                .pensionIncluded())
        .isFalse();
  }

  // A pension position without a value is in no share, so neither it nor its date is claimed.
  @Test
  void aPensionPositionWithoutAValueIsNotIncluded() {
    String token = bootstrapStandardUser();
    UUID depot = createAccount(token, "Depot", "SECURITIES").id();
    UUID pension =
        createAccount(
                token,
                AccountRequests.account("3a", "PENSION", "CHF")
                    .holdsPositions(true)
                    .pensionScheme("CH_PILLAR_3A")
                    .build())
            .id();
    UUID stock = createSecurity(token, "CH0038863350", "Nestle", "CHF", "EQUITY", "CH");
    UUID fund = createSecurity(token, "IE00B4L5Y983", "World", "USD", "ETF", null);
    record(token, depot, null, held(stock, "1", "100", "CHF", null, false));
    recordOn(
        today().minusDays(20),
        token,
        pension,
        null,
        new SnapshotHoldingRequest(fund, BigDecimal.ONE, null, null));

    AllocationResponse allocation = get(token, ALLOCATION, AllocationResponse.class);

    assertThat(allocation.complete()).isFalse();
    assertThat(allocation.pensionIncluded()).isFalse();
    assertThat(allocation.asOf()).isEqualTo(today());
  }

  // PR-011: shares at an outdated rate say so, even beside a position left out for its value.
  @Test
  void theAllocationIsStaleWhenARateInItIs() {
    String token = bootstrapStandardUser();
    UUID depot = createAccount(token, "Depot", "SECURITIES").id();
    UUID stock = createSecurity(token, "CH0038863350", "Nestle", "CHF", "EQUITY", "CH");
    UUID bond = createSecurity(token, "US9220427424", "US bond", "USD", "BOND", "US");
    UUID unvalued = createSecurity(token, "IE00B4L5Y983", "World", "USD", "ETF", null);
    saveFxRate("0.80", today().minusDays(30));
    record(
        token,
        depot,
        null,
        held(stock, "1", "100", "CHF", null, false),
        held(bond, "1", "100", "USD", null, false),
        new SnapshotHoldingRequest(unvalued, BigDecimal.ONE, null, null));

    AllocationResponse allocation = get(token, ALLOCATION, AllocationResponse.class);
    assertThat(allocation.totalValue()).isEqualByComparingTo("180");
    assertThat(allocation.complete()).isFalse();
    assertThat(allocation.valueStatus()).isEqualTo(ValueStatus.STALE);
    // In USD the franc position needs the same old rate.
    assertThat(get(token, ALLOCATION + "?currency=USD", AllocationResponse.class).valueStatus())
        .isEqualTo(ValueStatus.STALE);
  }

  // #872: one depot's statement ages past the limit; the other's stays new.
  @Test
  void anOutdatedStatementMakesTheMergedPositionAndTheAllocationStale() {
    String token = bootstrapStandardUser();
    UUID recent = createAccount(token, "Recent", "SECURITIES").id();
    UUID old = createAccount(token, "Old", "SECURITIES").id();
    UUID shared = createSecurity(token, "CH0038863350", "Nestle", "CHF", "EQUITY", "CH");
    UUID single = createSecurity(token, "US9220427424", "Vanguard", "USD", "ETF", "US");
    record(
        token,
        recent,
        "0",
        held(shared, "1", "300", "CHF", null, false),
        held(single, "1", "100", "CHF", null, false));

    LocalDate limit = today().minusDays(STALE_AFTER_DAYS);
    recordOn(limit.minusDays(1), token, old, "0", held(shared, "1", "200", "CHF", "150", true));

    SecurityPositionsResponse positions = get(token, POSITIONS, SecurityPositionsResponse.class);
    assertThat(positions.positions())
        .extracting(SecurityPositionResponse::securityId, SecurityPositionResponse::valueStatus)
        .containsExactly(tuple(shared, ValueStatus.STALE), tuple(single, ValueStatus.CURRENT));
    assertThat(positions.valueStatus()).isEqualTo(ValueStatus.STALE);
    assertThat(get(token, ALLOCATION, AllocationResponse.class).valueStatus())
        .isEqualTo(ValueStatus.STALE);
    assertThat(statusesOf(token, old)).containsOnly(ValueStatus.STALE);
    assertThat(statusesOf(token, recent)).containsOnly(ValueStatus.CURRENT);

    // A statement exactly as old as the limit: only the estimated cost basis is left to report.
    recordOn(limit, token, old, "0", held(shared, "1", "200", "CHF", "150", true));

    assertThat(get(token, POSITIONS, SecurityPositionsResponse.class).valueStatus())
        .isEqualTo(ValueStatus.ESTIMATED);
    assertThat(get(token, ALLOCATION, AllocationResponse.class).valueStatus())
        .isEqualTo(ValueStatus.ESTIMATED);
    assertThat(statusesOf(token, old)).containsExactly(ValueStatus.CURRENT, ValueStatus.ESTIMATED);
  }

  // #779: a currency an import only took from the statement is marked, a stated one is not.
  @Test
  void aCurrencyKnownOnlyFromAStatementIsEstimated() throws SQLException {
    String token = bootstrapStandardUser();
    UUID depot = createAccount(token, "Depot", "SECURITIES").id();
    UUID imported = createSecurity(token, "IE00B4L5Y983", "World", "CHF", "ETF", null);
    UUID stated = createSecurity(token, "US9220427424", "US bond", "USD", "BOND", "US");
    execute(
        "UPDATE security_field_provenance SET confidence = 'DERIVED'"
            + " WHERE security_id = ? AND field_name = 'denominationCurrency'",
        imported);
    record(
        token,
        depot,
        null,
        held(imported, "1", "300", "CHF", null, false),
        held(stated, "1", "100", "CHF", null, false));

    assertThat(get(token, ALLOCATION, AllocationResponse.class).byCurrency())
        .extracting(AllocationShareResponse::key, AllocationShareResponse::estimated)
        .containsExactly(tuple("CHF", true), tuple("USD", false));
  }

  // FR-LIF-005: an archived depot is no part of the current figures.
  @Test
  void anArchivedDepotIsLeftOut() throws SQLException {
    String token = bootstrapStandardUser();
    UUID depot = createAccount(token, "Closed", "SECURITIES").id();
    UUID stock = createSecurity(token, "CH0038863350", "Nestle", "CHF", "EQUITY", "CH");
    record(token, depot, null, held(stock, "1", "100", "CHF", null, false));
    execute("UPDATE account SET status = 'ARCHIVED', archived_at = now() WHERE id = ?", depot);

    assertThat(get(token, POSITIONS, SecurityPositionsResponse.class).positions()).isEmpty();
  }

  @Test
  void aWorkspaceWithoutPositionsHasEmptyLists() {
    String token = bootstrapStandardUser();
    createAccount(token, "Cash", "CASH");
    createAccount(token, "Empty depot", "SECURITIES");

    assertThat(get(token, POSITIONS, SecurityPositionsResponse.class).positions()).isEmpty();
    AllocationResponse allocation = get(token, ALLOCATION, AllocationResponse.class);
    assertThat(allocation.asOf()).isNull();
    assertThat(allocation.totalValue()).isZero();
    assertThat(allocation.byAssetClass()).isEmpty();
    assertThat(allocation.byCurrency()).isEmpty();
    assertThat(allocation.byRegion()).isEmpty();
  }

  @Test
  void aCashAccountAndAnInvalidCurrencyAreRefused() {
    String token = bootstrapStandardUser();
    UUID cash = createAccount(token, "Cash", "CASH").id();

    for (String path : List.of(POSITIONS, ALLOCATION)) {
      client(token)
          .get()
          .uri(path + "?accountId=" + cash)
          .exchange()
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
          .expectBody()
          .jsonPath("$.code")
          .isEqualTo("POSITIONS_NOT_APPLICABLE");
      client(token).get().uri(path + "?currency=NOPE").exchange().expectStatus().isBadRequest();
    }
  }

  @Test
  void anotherWorkspacesPositionsAreNeitherListedNorReadable() throws SQLException {
    String token = bootstrapStandardUser();
    createAccount(token, "Empty depot", "SECURITIES");
    UUID security = createSecurity(token, "CH0038863350", "Nestle", "CHF", "EQUITY", "CH");
    UUID foreign = foreignDepotHolding(security);

    assertThat(get(token, POSITIONS, SecurityPositionsResponse.class).positions()).isEmpty();
    for (String path : List.of(POSITIONS, ALLOCATION)) {
      for (UUID id : List.of(foreign, UUID.randomUUID())) {
        client(token).get().uri(path + "?accountId=" + id).exchange().expectStatus().isNotFound();
      }
      anonymousClient().get().uri(path).exchange().expectStatus().isUnauthorized();
    }
  }

  // --- Helpers ------------------------------------------------------------------------------

  // The account's own status, then that of its one or more positions.
  private List<ValueStatus> statusesOf(String token, UUID accountId) {
    List<ValueStatus> statuses = new ArrayList<>();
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
        .stream()
        .filter(account -> account.id().equals(accountId))
        .forEach(account -> statuses.add(account.valueStatus()));
    get(token, "/api/v1/accounts/" + accountId + "/positions", AccountPositionsResponse.class)
        .positions()
        .forEach(position -> statuses.add(position.valueStatus()));
    return statuses;
  }

  private static List<String> groups(List<AllocationShareResponse> shares) {
    return shares.stream().map(share -> share.key() + " " + share.share().toPlainString()).toList();
  }

  private static SnapshotHoldingRequest held(
      UUID security,
      String quantity,
      String value,
      String currency,
      String cost,
      boolean estimated) {
    return new SnapshotHoldingRequest(
        security,
        new BigDecimal(quantity),
        cost == null ? null : new BigDecimal(cost),
        cost == null ? null : "CHF",
        null,
        estimated,
        null,
        new BigDecimal(value),
        currency);
  }

  private void record(
      String token, UUID accountId, String cash, SnapshotHoldingRequest... holdings) {
    recordOn(today(), token, accountId, cash, holdings);
  }

  private void recordOn(
      LocalDate date,
      String token,
      UUID accountId,
      String cash,
      SnapshotHoldingRequest... holdings) {
    client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/snapshots")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new RecordAccountSnapshotRequest(
                date, cash == null ? null : new BigDecimal(cash), List.of(holdings)))
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(AccountSnapshotResponse.class);
  }

  private AccountSummaryResponse createAccount(String token, String name, String accountType) {
    return createAccount(token, AccountRequests.account(name, accountType, "CHF").build());
  }

  private AccountSummaryResponse createAccount(String token, CreateAccountRequest request) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private UUID createSecurity(
      String token, String isin, String name, String currency, String type, String country) {
    return client(token)
        .post()
        .uri("/api/v1/securities")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new CreateSecurityRequest(
                isin, name, currency, type, "EQUITY", country, null, null, null))
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(SecurityResponse.class)
        .returnResult()
        .getResponseBody()
        .id();
  }

  private void weight(UUID security, String assetClass, String weight, int inDays)
      throws SQLException {
    execute(
        "INSERT INTO security_asset_class_weight (security_id, asset_class, weight, effective_date)"
            + " VALUES (?, ?, ?, CURRENT_DATE + ?)",
        security,
        assetClass,
        new BigDecimal(weight),
        inDays);
  }

  private void saveFxRate(String usdToChf) {
    saveFxRate(usdToChf, today());
  }

  private void saveFxRate(String usdToChf, LocalDate date) {
    FxRate rate = new FxRate();
    rate.setBaseCurrency("USD");
    rate.setQuoteCurrency("CHF");
    rate.setRateDate(date);
    rate.setRate(new BigDecimal(usdToChf));
    rate.setSource("ECB"); // app.fx.default-source
    fxRateRepository.saveAndFlush(rate);
  }

  // Another tenant's depot, written past the API (and RLS).
  private UUID foreignDepotHolding(UUID security) throws SQLException {
    UUID workspace = UUID.randomUUID();
    UUID account = UUID.randomUUID();
    UUID snapshot = UUID.randomUUID();
    execute("INSERT INTO workspace (id, name) VALUES (?, 'Other')", workspace);
    execute(
        "INSERT INTO account (id, workspace_id, portfolio_id, account_type, name, native_currency)"
            + " SELECT ?, ?, id, 'SECURITIES', 'Other depot', 'CHF' FROM portfolio"
            + " WHERE workspace_id = ? AND is_personal_assets_default",
        account,
        workspace,
        workspace);
    execute(
        "INSERT INTO account_snapshot (id, workspace_id, account_id, snapshot_date, currency,"
            + " source) VALUES (?, ?, ?, CURRENT_DATE, 'CHF', 'MANUAL')",
        snapshot,
        workspace,
        account);
    execute(
        "INSERT INTO snapshot_holding (snapshot_id, security_id, quantity, reported_value,"
            + " reported_currency) VALUES (?, ?, 1, 100, 'CHF')",
        snapshot,
        security);
    return account;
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

  // The zone app.business-zone defaults to, as in AccountPositionsControllerTest.
  private static LocalDate today() {
    return LocalDate.now(ZoneId.of("Europe/Zurich"));
  }

  private <T> T get(String token, String uri, Class<T> type) {
    return client(token)
        .get()
        .uri(uri)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(type)
        .returnResult()
        .getResponseBody();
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
