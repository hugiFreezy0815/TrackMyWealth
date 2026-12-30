package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.AccountIdentifierRequest;
import com.trackmywealth.backend.dto.AccountListItemResponse;
import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.AccountValuation;
import com.trackmywealth.backend.dto.CreateAccountRequest;
import com.trackmywealth.backend.dto.CreatePortfolioRequest;
import com.trackmywealth.backend.dto.LinkSavingsPocketRequest;
import com.trackmywealth.backend.dto.LoginRequest;
import com.trackmywealth.backend.dto.LoginResponse;
import com.trackmywealth.backend.dto.NetWorthResponse;
import com.trackmywealth.backend.dto.NetWorthSectionResponse;
import com.trackmywealth.backend.dto.PageResponse;
import com.trackmywealth.backend.dto.PortfolioResponse;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.SignedAmounts;
import com.trackmywealth.backend.dto.ValueBasisValues;
import com.trackmywealth.backend.dto.ValueStatus;
import com.trackmywealth.backend.entity.FxRate;
import com.trackmywealth.backend.repository.FxRateRepository;
import com.trackmywealth.backend.testsupport.AccountRequests;
import com.trackmywealth.backend.testsupport.LedgerCleanup;
import com.trackmywealth.backend.testsupport.WorkspaceLoginFixtures;
import jakarta.persistence.EntityManagerFactory;
import java.math.BigDecimal;
import java.net.URI;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import javax.sql.DataSource;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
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

/**
 * US-05-06 (#380): {@code GET /api/v1/accounts} - one test per acceptance criterion of the story,
 * plus the filters, the signed amounts and the agreement with net worth.
 *
 * <p>A cash or savings account has a value only once it has an opening balance; opening balances,
 * snapshots and custom-asset valuations are seeded directly so their dates can lie in the past.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AccountListControllerTest {

  private static final String PASSWORD = "correct-horse-battery-staple";
  private static final ParameterizedTypeReference<PageResponse<AccountListItemResponse>> ROWS =
      new ParameterizedTypeReference<>() {};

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
    // The query-count criterion reads Hibernate's statement count.
    registry.add("spring.jpa.properties.hibernate.generate_statistics", () -> "true");
  }

  @LocalServerPort int port;

  @Autowired DataSource dataSource;
  @Autowired FxRateRepository fxRateRepository;
  @Autowired EntityManagerFactory entityManagerFactory;

  @BeforeEach
  void cleanDatabase() throws Exception {
    // Plain DELETEs in FK order, as PortfolioControllerTest explains: a TRUNCATE ... CASCADE
    // would reach the shared institution catalogue. The ledger first, through LedgerCleanup.
    try (Connection connection = dataSource.getConnection();
        Statement statement = connection.createStatement()) {
      statement.execute("DELETE FROM transaction_categorization_log");
      statement.execute(LedgerCleanup.DELETE_ALL_TRANSACTIONS);
      for (String table :
          List.of(
              "fx_rate",
              "account_snapshot",
              "custom_asset_valuation",
              "account_securities",
              "account_credit_card",
              "account_mortgage",
              "account_loan",
              "account_pension",
              "account_vested_benefits",
              "account_custom_asset",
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

  // --- Acceptance criteria -----------------------------------------------------------------

  @Test
  void equallyOldAccountsAppearOnceAcrossPages() throws Exception {
    String token = bootstrapStandardUser();
    UUID first = createAccount(token, cash("First", "CHF", null)).id();
    UUID second = createAccount(token, cash("Second", "CHF", null)).id();
    execute(
        "UPDATE account SET created_at = '2026-01-01T00:00:00Z' WHERE id IN (?, ?)", first, second);

    var page0 = page(token, "?size=1");
    var page1 = page(token, "?page=1&size=1");
    assertThat(page0.page().totalElements()).isEqualTo(2);
    assertThat(List.of(page0.content().get(0).id(), page1.content().get(0).id()))
        .containsExactlyElementsOf(
            List.of(first, second).stream()
                .sorted(java.util.Comparator.comparing(UUID::toString))
                .toList());
  }

  @Test
  void everyAccountOfBothPortfoliosAppearsOnceWithItsBalanceInAccountAndWorkspaceCurrency()
      throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse postFinance = createPortfolio(token, "PostFinance", "CHF");
    PortfolioResponse dkb = createPortfolio(token, "DKB", "EUR");
    UUID privat = createAccount(token, cash("Privatkonto", "CHF", postFinance.id())).id();
    UUID giro = createAccount(token, cash("Giro", "EUR", dkb.id())).id();
    UUID kredit =
        createAccount(
                token,
                AccountRequests.account("Kredit", "LOAN", "CHF")
                    .portfolioId(dkb.id())
                    .originalPrincipal(new BigDecimal("10000"))
                    .build())
            .id();
    seedSnapshot(privat, today().minusDays(3), "5000.0000", true);
    seedSnapshot(giro, today().minusDays(3), "1000.0000", true);
    seedFxRate("EUR", "CHF", "0.9500000000");

    List<AccountListItemResponse> rows = list(token, "");

    // Oldest first, each once.
    assertThat(rows).extracting(AccountListItemResponse::id).containsExactly(privat, giro, kredit);
    Map<UUID, AccountListItemResponse> byId = byId(rows);

    AccountListItemResponse chf = byId.get(privat);
    assertThat(chf.portfolioId()).isEqualTo(postFinance.id());
    assertThat(chf.portfolioName()).isEqualTo("PostFinance");
    assertThat(chf.accountType()).isEqualTo("CASH");
    assertThat(chf.currency()).isEqualTo("CHF");
    assertThat(chf.balance()).isEqualByComparingTo("5000");
    assertThat(chf.workspaceCurrency()).isEqualTo("CHF");
    assertThat(chf.balanceInWorkspaceCurrency()).isEqualByComparingTo("5000");
    assertThat(chf.valueKnown()).isTrue();
    assertThat(chf.valueBasis()).isEqualTo(ValueBasisValues.LEDGER_FROM_OPENING_BALANCE);
    assertThat(chf.valueStatus()).isEqualTo(ValueStatus.CURRENT);
    assertThat(chf.asOf()).isEqualTo(today());
    assertThat(chf.archived()).isFalse();
    assertThat(chf.hasTransactions()).isTrue();
    assertThat(chf.version()).isZero();

    AccountListItemResponse eur = byId.get(giro);
    assertThat(eur.portfolioName()).isEqualTo("DKB");
    assertThat(eur.currency()).isEqualTo("EUR");
    assertThat(eur.balance()).isEqualByComparingTo("1000");
    assertThat(eur.balanceInWorkspaceCurrency()).isEqualByComparingTo("950");

    // A liability is negative in both currencies, like in the Portfolio View.
    AccountListItemResponse loan = byId.get(kredit);
    assertThat(loan.nature()).isEqualTo("LIABILITY");
    assertThat(loan.balance()).isEqualByComparingTo("-10000");
    assertThat(loan.balanceInWorkspaceCurrency()).isEqualByComparingTo("-10000");
    assertThat(loan.valueStatus()).isEqualTo(ValueStatus.ESTIMATED);
    assertThat(loan.valueBasis()).isEqualTo(ValueBasisValues.ORIGINAL_PRINCIPAL);
  }

  @Test
  void aSecondMemberWhoCreatedNoneOfTheAccountsSeesExactlyTheSameList() throws Exception {
    bootstrapStandardUser();
    createStandardUser("anna@example.com");
    createStandardUser("ben@example.com");
    String anna = login("anna@example.com");
    String ben = login("ben@example.com");
    UUID annas = createAccount(anna, cash("Anna's account", "CHF", null)).id();
    createAccount(
        anna,
        AccountRequests.account("Anna's car", "CUSTOM_ASSET", "CHF")
            .customAssetType("VEHICLE")
            .build());
    seedSnapshot(annas, today().minusDays(1), "1234.5000", true);

    List<AccountListItemResponse> annasList = list(anna, "");

    assertThat(annasList).hasSize(2);
    assertThat(list(ben, "")).isEqualTo(annasList);
  }

  @Test
  void aPortfolioOfAnotherWorkspaceMatchesNothingExactlyLikeAnUnknownId() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse own = createPortfolio(token, "Own", "CHF");
    UUID inOwn = createAccount(token, cash("Mine", "CHF", own.id())).id();
    createAccount(token, cash("Elsewhere", "CHF", null));
    UUID foreignPortfolio = foreignPortfolioWithAnAccount();

    assertThat(list(token, "?portfolioId=" + own.id()))
        .extracting(AccountListItemResponse::id)
        .containsExactly(inOwn);
    assertThat(list(token, "?portfolioId=" + foreignPortfolio)).isEmpty();
    assertThat(list(token, "?portfolioId=" + UUID.randomUUID())).isEmpty();
  }

  @Test
  void oversizedOffsetKeepsTheRequestedPageAndFilteredWorkspaceTotal() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse own = createPortfolio(token, "Own", "CHF");
    createAccount(token, cash("Matching", "CHF", own.id()));
    createAccount(token, cash("Other portfolio", "CHF", null));
    foreignPortfolioWithAnAccount();

    var result = page(token, "?page=2147483647&size=201&accountType=CASH&portfolioId=" + own.id());
    assertThat(result.content()).isEmpty();
    assertThat(result.page())
        .isEqualTo(new PageResponse.PageMetadata(Integer.MAX_VALUE, 200, 1, 1));
  }

  @Test
  void anArchivedAccountIsListedOnlyWithArchivedTrue() {
    String token = bootstrapStandardUser();
    UUID active = createAccount(token, cash("Active", "CHF", null)).id();
    AccountSummaryResponse old = createAccount(token, cash("Old", "CHF", null));
    AccountSummaryResponse linked =
        client(token)
            .put()
            .uri("/api/v1/accounts/" + old.id() + "/savings-pocket")
            .header("If-Match", "\"" + old.version() + "\"")
            .contentType(MediaType.APPLICATION_JSON)
            .body(new LinkSavingsPocketRequest(active))
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(AccountSummaryResponse.class)
            .returnResult()
            .getResponseBody();
    archive(token, old.id(), linked.version());

    assertThat(list(token, "")).extracting(AccountListItemResponse::id).containsExactly(active);
    assertThat(list(token, "?archived=false"))
        .extracting(AccountListItemResponse::id)
        .containsExactly(active);
    List<AccountListItemResponse> archived = list(token, "?archived=true");
    assertThat(archived).extracting(AccountListItemResponse::id).containsExactly(old.id());
    assertThat(archived.get(0).archived()).isTrue();
    assertThat(archived.get(0).savingsPocketAccountId()).isEqualTo(active);
  }

  @Test
  void aValueFromAnOldSnapshotIsStaleWithItsDateAndNoValueIsUnknown() throws Exception {
    String token = bootstrapStandardUser();
    UUID oldVested =
        createAccount(token, AccountRequests.account("Old FZ", "VESTED_BENEFITS", "CHF").build())
            .id();
    UUID freshVested =
        createAccount(token, AccountRequests.account("New FZ", "VESTED_BENEFITS", "CHF").build())
            .id();
    UUID oldCar =
        createAccount(
                token,
                AccountRequests.account("Car", "CUSTOM_ASSET", "CHF")
                    .customAssetType("VEHICLE")
                    .build())
            .id();
    UUID nothing = createAccount(token, cash("No opening balance", "CHF", null)).id();
    LocalDate longAgo = today().minusDays(60);
    seedSnapshot(oldVested, longAgo, "80000.0000", false);
    seedSnapshot(freshVested, today().minusDays(10), "20000.0000", false);
    seedValuation(oldCar, longAgo, "15000.0000");

    Map<UUID, AccountListItemResponse> byId = byId(list(token, ""));

    assertThat(byId.get(oldVested).valueBasis()).isEqualTo(ValueBasisValues.LATEST_SNAPSHOT);
    assertThat(byId.get(oldCar).valueBasis()).isEqualTo(ValueBasisValues.MANUAL_VALUATION);
    assertThat(byId.get(nothing).valueBasis()).isNull();
    assertThat(byId.get(oldVested).valueStatus()).isEqualTo(ValueStatus.STALE);
    assertThat(byId.get(oldVested).valueSourceDate()).isEqualTo(longAgo);
    assertThat(byId.get(oldVested).valueKnown()).isTrue();
    // #492: a vested benefits account keeps no ledger, so it is no statement import target.
    assertThat(byId.get(oldVested).hasTransactions()).isFalse();
    assertThat(byId.get(oldVested).balance()).isEqualByComparingTo("80000");
    assertThat(byId.get(oldCar).valueStatus()).isEqualTo(ValueStatus.STALE);
    assertThat(byId.get(oldCar).valueSourceDate()).isEqualTo(longAgo);
    assertThat(byId.get(freshVested).valueStatus()).isEqualTo(ValueStatus.CURRENT);
    assertThat(byId.get(freshVested).valueSourceDate()).isEqualTo(today().minusDays(10));

    AccountListItemResponse unknown = byId.get(nothing);
    assertThat(unknown.valueKnown()).isFalse();
    assertThat(unknown.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(unknown.balance()).isNull();
    assertThat(unknown.balanceInWorkspaceCurrency()).isNull();
  }

  // #380 review: without an FX rate the row still shows the balance in the account's own currency,
  // and how old the valuation behind that balance is.
  @Test
  void aBalanceWithoutAnFxRateStillCarriesTheDateItRestsOn() throws Exception {
    String token = bootstrapStandardUser();
    UUID car =
        createAccount(
                token,
                AccountRequests.account("Car", "CUSTOM_ASSET", "EUR")
                    .customAssetType("VEHICLE")
                    .build())
            .id();
    LocalDate longAgo = today().minusDays(200);
    seedValuation(car, longAgo, "50000.0000");

    AccountListItemResponse row = byId(list(token, "")).get(car);

    assertThat(row.balance()).isEqualByComparingTo("50000");
    assertThat(row.valueKnown()).isFalse();
    assertThat(row.balanceInWorkspaceCurrency()).isNull();
    assertThat(row.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(row.valueSourceDate()).isEqualTo(longAgo);
  }

  // #445: a mortgage's yearly statement is kept current by payments on it - an instalment on its
  // ledger, or a payment's interest on the paying account. Nothing else booked since an old
  // statement keeps it current: not interest charged onto the loan, not a voided instalment (nor
  // its reversal), not an instalment dated after the valuation date.
  @Test
  void aMortgageIsKeptCurrentByPaymentsOnItAndGoesStaleWithoutThem() throws Exception {
    String token = bootstrapStandardUser();
    UUID current = createAccount(token, cash("Current account", "CHF", null)).id();
    UUID instalment = mortgage(token, "Instalment");
    UUID interestOnly = mortgage(token, "Interest only");
    UUID forgotten = mortgage(token, "Forgotten");
    UUID charged = mortgage(token, "Interest charged");
    UUID voided = mortgage(token, "Voided instalment");
    UUID future = mortgage(token, "Future instalment");
    LocalDate statementDate = today().minusDays(400);
    for (UUID mortgage : List.of(instalment, interestOnly, forgotten, charged, voided, future)) {
      seedSnapshot(mortgage, statementDate, "300000.0000", false);
    }
    LocalDate recent = today().minusDays(20);
    seedLedgerRow(instalment, "DEBT_REPAYMENT", recent, "1500.0000", null);
    // Indirect amortisation: only the interest is paid, from the current account.
    seedLedgerRow(current, "EXPENSE", recent, "-375.0000", interestOnly);
    seedLedgerRow(charged, "EXPENSE", recent, "-375.0000", null);
    seedVoidedRowWithReversal(voided, "DEBT_REPAYMENT", recent, "1500.0000");
    seedLedgerRow(future, "DEBT_REPAYMENT", today().plusDays(5), "1500.0000", null);

    Map<UUID, AccountListItemResponse> byId = byId(list(token, ""));

    assertStatus(byId.get(instalment), ValueStatus.CURRENT, "-298500");
    assertStatus(byId.get(interestOnly), ValueStatus.CURRENT, "-300000");
    assertStatus(byId.get(forgotten), ValueStatus.STALE, "-300000");
    assertStatus(byId.get(charged), ValueStatus.STALE, "-300375");
    assertStatus(byId.get(voided), ValueStatus.STALE, "-300000");
    assertStatus(byId.get(future), ValueStatus.STALE, "-300000");
    for (UUID mortgage : List.of(instalment, interestOnly, forgotten, charged, voided, future)) {
      assertThat(byId.get(mortgage).valueKnown()).isTrue();
      assertThat(byId.get(mortgage).valueSourceDate()).isEqualTo(statementDate);
    }
  }

  private static void assertStatus(
      AccountListItemResponse row, ValueStatus status, String balance) {
    assertThat(row.valueStatus()).as(row.name()).isEqualTo(status);
    assertThat(row.balance()).as(row.name()).isEqualByComparingTo(balance);
  }

  @Test
  void fiftyAccountsAreListedWithTheSameNumberOfQueriesAsSix() throws Exception {
    String token = bootstrapStandardUser();
    createMixedAccounts(token, 1);
    // Both requests fill a page, so both include the count query for the page totals.
    long forSix = statementsFor(() -> assertThat(list(token, "?size=6")).hasSize(6));

    createMixedAccounts(token, 7); // 6 + 42 = 48, plus two more below
    createAccount(token, cash("49", "CHF", null));
    createAccount(token, cash("50", "CHF", null));
    long forFifty = statementsFor(() -> assertThat(list(token, "")).hasSize(50));

    // Not vacuous: the statistics do count this request's queries.
    assertThat(forSix).isPositive();
    assertThat(forFifty).isEqualTo(forSix);
  }

  // --- Business rule: the same figures as net worth ------------------------------------------

  @Test
  void eachBalanceInTheWorkspaceCurrencyIsTheAccountsNetWorthContribution() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse dkb = createPortfolio(token, "DKB", "EUR");
    UUID giro = createAccount(token, cash("Giro", "EUR", dkb.id())).id();
    UUID privat = createAccount(token, cash("Privatkonto", "CHF", null)).id();
    createAccount(
        token,
        AccountRequests.account("Hypothek", "MORTGAGE", "CHF")
            .originalPrincipal(new BigDecimal("400000"))
            .interestRatePercent(new BigDecimal("1.5"))
            .build());
    UUID vested =
        createAccount(token, AccountRequests.account("FZ", "VESTED_BENEFITS", "CHF").build()).id();
    seedSnapshot(giro, today().minusDays(3), "1000.0000", true);
    seedSnapshot(privat, today().minusDays(3), "5000.0000", true);
    seedSnapshot(vested, today().minusDays(90), "30000.0000", false);
    seedFxRate("EUR", "CHF", "0.9500000000");

    List<AccountListItemResponse> rows = list(token, "");
    NetWorthResponse netWorth = netWorth(token);

    assertThat(netWorth.accounts()).hasSameSizeAs(rows);
    for (AccountValuation valuation : netWorth.accounts()) {
      AccountListItemResponse row = byId(rows).get(valuation.accountId());
      assertThat(row.valueKnown()).isEqualTo(valuation.valueKnown());
      if (valuation.valueKnown()) {
        assertThat(row.balanceInWorkspaceCurrency())
            .isEqualByComparingTo(SignedAmounts.of(valuation));
      }
      assertThat(row.valueStatus()).isEqualTo(ValueStatus.of(valuation));
    }
    BigDecimal sum =
        rows.stream()
            .filter(AccountListItemResponse::valueKnown)
            .map(AccountListItemResponse::balanceInWorkspaceCurrency)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    assertThat(sum).isEqualByComparingTo(netWorth.netWorth());
  }

  // --- Filters and errors ----------------------------------------------------------------------

  // #466: the app's savings pocket picker filters on these without reading each account.
  @Test
  void eachRowCarriesTheFlagsTheSavingsPocketPickerFiltersOn() {
    String token = bootstrapStandardUser();
    UUID cash = createAccount(token, cash("Cash", "CHF", null)).id();
    UUID card =
        createAccount(token, AccountRequests.account("Visa", "CREDIT_CARD", "CHF").build()).id();
    UUID loan =
        createAccount(
                token,
                AccountRequests.account("Kredit", "LOAN", "CHF")
                    .originalPrincipal(new BigDecimal("10000"))
                    .build())
            .id();

    Map<UUID, AccountListItemResponse> byId = byId(list(token, ""));

    assertThat(byId.get(cash))
        .extracting(
            AccountListItemResponse::hasStatementCycle,
            AccountListItemResponse::hasAmortisation,
            AccountListItemResponse::savingsPocketAccountId)
        .containsExactly(false, false, null);
    assertThat(byId.get(card))
        .extracting(
            AccountListItemResponse::hasStatementCycle, AccountListItemResponse::hasAmortisation)
        .containsExactly(true, false);
    assertThat(byId.get(loan))
        .extracting(
            AccountListItemResponse::hasStatementCycle, AccountListItemResponse::hasAmortisation)
        .containsExactly(false, true);
  }

  @Test
  void theAccountTypeFilterNarrowsTheListAndAnUnknownTypeIsABadRequest() {
    String token = bootstrapStandardUser();
    UUID cash = createAccount(token, cash("Cash", "CHF", null)).id();
    createAccount(token, AccountRequests.account("FZ", "VESTED_BENEFITS", "CHF").build());

    assertThat(list(token, "?accountType=CASH"))
        .extracting(AccountListItemResponse::id)
        .containsExactly(cash);
    assertThat(list(token, "?accountType=CREDIT_CARD")).isEmpty();
    // An empty parameter is a filter left unset, as client query builders often send it.
    assertThat(list(token, "?accountType=")).hasSize(2);
    for (String invalid : List.of("cash", "CHECKING", "CASH|SAVINGS")) {
      client(token)
          .get()
          .uri("/api/v1/accounts?accountType=" + invalid)
          .exchange()
          .expectStatus()
          .isEqualTo(HttpStatus.BAD_REQUEST);
    }
    client(token)
        .get()
        .uri("/api/v1/accounts?portfolioId=not-a-uuid")
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void aWorkspaceWithoutAccountsListsNothingAndAnAnonymousCallerIsRefused() {
    String token = bootstrapStandardUser();

    assertThat(list(token, "")).isEmpty();
    anonymousClient()
        .get()
        .uri("/api/v1/accounts")
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  // --- US-04-15 (#691): one section across all portfolios ---------------------------------------

  @Test
  void eachSectionListsExactlyTheAccountsItsNetWorthSubtotalCounts() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse dkb = createPortfolio(token, "DKB", "EUR");
    createMixedAccounts(token, 2);
    UUID giro = createAccount(token, cash("Giro", "EUR", dkb.id())).id();
    seedSnapshot(giro, today().minusDays(3), "1000.0000", true);
    createAccount(
        token,
        AccountRequests.account("House", "CUSTOM_ASSET", "CHF")
            .customAssetType("REAL_ESTATE")
            .build());
    mortgage(token, "Mortgage");
    createAccount(token, AccountRequests.account("Depot", "SECURITIES", "CHF").build());
    archive(token, createAccount(token, cash("Closed", "CHF", null)));
    foreignPortfolioWithAnAccount();
    seedFxRate("EUR", "CHF", "0.9500000000");

    NetWorthResponse netWorth = netWorth(token, "?currency=EUR");

    int listed = 0;
    for (PortfolioSection section : PortfolioSection.values()) {
      var page = page(token, "?currency=EUR&section=" + section);
      List<AccountListItemResponse> rows = page.content();
      var subtotal =
          netWorth.sections().stream().filter(total -> total.section() == section).findFirst();
      assertThat(page.page().totalElements())
          .as(section.name())
          .isEqualTo(rows.size())
          .isEqualTo(subtotal.map(NetWorthSectionResponse::accountCount).orElse(0).longValue());
      assertThat(
              rows.stream()
                  .map(AccountListItemResponse::balanceInRequestedCurrency)
                  .filter(Objects::nonNull)
                  .reduce(BigDecimal.ZERO, BigDecimal::add))
          .as(section.name())
          .isEqualByComparingTo(
              subtotal.map(NetWorthSectionResponse::subtotal).orElse(BigDecimal.ZERO));
      listed += rows.size();
    }
    // Every active account is in exactly one section, whatever its portfolio.
    assertThat(listed).isEqualTo(list(token, "").size()).isEqualTo(16);
    assertThat(list(token, "?section=CASH_AND_SAVINGS"))
        .extracting(AccountListItemResponse::portfolioName)
        .contains("DKB")
        .hasSize(3);
  }

  @Test
  void theSectionNarrowsTogetherWithTheOtherFiltersAndIsPagedWithItsOwnTotals() {
    String token = bootstrapStandardUser();
    PortfolioResponse dkb = createPortfolio(token, "DKB", "EUR");
    UUID first = createAccount(token, cash("First", "CHF", null)).id();
    createAccount(token, AccountRequests.account("Card", "CREDIT_CARD", "CHF").build());
    UUID second = createAccount(token, cash("Second", "EUR", dkb.id())).id();
    AccountSummaryResponse closed = createAccount(token, cash("Closed", "CHF", null));
    archive(token, closed);
    String cash = "?section=CASH_AND_SAVINGS";

    var secondPage = page(token, cash + "&size=1&page=1");
    assertThat(secondPage.content())
        .extracting(AccountListItemResponse::id)
        .containsExactly(second);
    assertThat(secondPage.page()).isEqualTo(new PageResponse.PageMetadata(1, 1, 2, 2));
    assertThat(list(token, cash))
        .extracting(AccountListItemResponse::id)
        .containsExactly(first, second);
    assertThat(list(token, cash + "&portfolioId=" + dkb.id()))
        .extracting(AccountListItemResponse::id)
        .containsExactly(second);
    assertThat(list(token, cash + "&accountType=CREDIT_CARD")).isEmpty();
    assertThat(list(token, cash + "&archived=true"))
        .extracting(AccountListItemResponse::id)
        .containsExactly(closed.id());
    var none = page(token, "?section=CRYPTO");
    assertThat(none.content()).isEmpty();
    assertThat(none.page().totalElements()).isZero();
  }

  @Test
  void aBlankOrUnknownSectionAndAnInvalidCurrencyAreBadRequests() {
    // No account yet: the parameters are checked whether or not there is something to list.
    String token = bootstrapStandardUser();

    for (String invalid :
        List.of(
            "?section=",
            "?section=%20",
            "?section=cards",
            "?section=UNKNOWN",
            "?currency=EURO",
            "?currency=eur",
            "?section=CARDS&currency=ZZZ")) {
      client(token)
          .get()
          .uri(URI.create("http://localhost:" + port + "/api/v1/accounts" + invalid))
          .exchange()
          .expectStatus()
          .isEqualTo(HttpStatus.BAD_REQUEST)
          .expectBody()
          .jsonPath("$.code")
          .isEqualTo("VALIDATION_FAILED");
    }
  }

  @Test
  void theValueIsAlsoGivenInTheRequestedCurrencyWithAStatusOfItsOwn() throws Exception {
    String token = bootstrapStandardUser();
    UUID giro = createAccount(token, cash("Giro", "EUR", null)).id();
    UUID loan =
        createAccount(
                token,
                AccountRequests.account("Kredit", "LOAN", "CHF")
                    .originalPrincipal(new BigDecimal("950"))
                    .build())
            .id();
    seedSnapshot(giro, today().minusDays(3), "1000.0000", true);

    // Without a rate the euro account has no value in the workspace's currency, but one in euro.
    AccountListItemResponse unconverted = byId(list(token, "?currency=EUR")).get(giro);
    assertThat(unconverted.valueKnown()).isFalse();
    assertThat(unconverted.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(unconverted.requestedCurrency()).isEqualTo("EUR");
    assertThat(unconverted.balanceInRequestedCurrency()).isEqualByComparingTo("1000");
    assertThat(unconverted.requestedValueStatus()).isEqualTo(ValueStatus.CURRENT);

    seedFxRate("EUR", "CHF", "0.9500000000");
    AccountListItemResponse owed = byId(list(token, "?currency=EUR")).get(loan);
    assertThat(owed.balance()).isEqualByComparingTo("-950");
    assertThat(owed.workspaceCurrency()).isEqualTo("CHF");
    assertThat(owed.balanceInWorkspaceCurrency()).isEqualByComparingTo("-950");
    assertThat(owed.balanceInRequestedCurrency()).isEqualByComparingTo("-1000");

    // The other way round: known in the workspace's currency, unknown in the requested one.
    AccountListItemResponse dollars = byId(list(token, "?currency=USD")).get(giro);
    assertThat(dollars.valueKnown()).isTrue();
    assertThat(dollars.valueStatus()).isEqualTo(ValueStatus.CURRENT);
    assertThat(dollars.balanceInRequestedCurrency()).isNull();
    assertThat(dollars.requestedValueStatus()).isEqualTo(ValueStatus.UNKNOWN);

    for (String workspaceCurrency : List.of("", "?currency=", "?currency=CHF")) {
      AccountListItemResponse row = byId(list(token, workspaceCurrency)).get(giro);
      assertThat(row.requestedCurrency()).isEqualTo("CHF");
      assertThat(row.balanceInRequestedCurrency())
          .isEqualByComparingTo(row.balanceInWorkspaceCurrency())
          .isEqualByComparingTo("950");
      assertThat(row.requestedValueStatus()).isEqualTo(row.valueStatus());
    }
  }

  @Test
  void rowsCarryTheMaskedIdentifierAndACardsStatementDates() throws Exception {
    String token = bootstrapStandardUser();
    UUID giro = createAccount(token, cash("Giro", "CHF", null)).id();
    UUID card =
        createAccount(token, AccountRequests.account("Card", "CREDIT_CARD", "CHF").build()).id();
    UUID unconfigured =
        createAccount(token, AccountRequests.account("New card", "CREDIT_CARD", "CHF").build())
            .id();
    client(token)
        .put()
        .uri("/api/v1/accounts/" + giro + "/identifier")
        .header("If-Match", "\"0\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new AccountIdentifierRequest("DE12 3456 7890 1200 3644 71"))
        .exchange()
        .expectStatus()
        .isOk();
    // A cycle closing today, due 20 days later.
    execute(
        "UPDATE account_credit_card SET statement_day = ?, due_date_offset_days = 20"
            + " WHERE account_id = ?",
        today().getDayOfMonth(),
        card);

    Map<UUID, AccountListItemResponse> byId = byId(list(token, ""));

    assertThat(byId.get(giro).maskedIdentifier()).isEqualTo("DE12 •••• 4471");
    assertThat(byId.get(giro).statementDate()).isNull();
    assertThat(byId.get(giro).dueDate()).isNull();
    assertThat(byId.get(card).maskedIdentifier()).isNull();
    assertThat(byId.get(card).statementDate()).isEqualTo(today());
    assertThat(byId.get(card).dueDate()).isEqualTo(today().plusDays(20));
    assertThat(byId.get(unconfigured).statementDate()).isNull();
    assertThat(byId.get(unconfigured).dueDate()).isNull();
  }

  // An account known only by its contract number (#323) shows that one; an IBAN comes first.
  @Test
  void aRowFallsBackToTheMaskedContractNumber() throws Exception {
    String token = bootstrapStandardUser();
    UUID savings = createAccount(token, cash("Bausparen", "EUR", null)).id();
    client(token)
        .put()
        .uri("/api/v1/accounts/" + savings + "/identifier")
        .header("If-Match", "\"0\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new AccountIdentifierRequest("4 268 135 009", "CONTRACT_NUMBER"))
        .exchange()
        .expectStatus()
        .isOk();

    assertThat(byId(list(token, "")).get(savings).maskedIdentifier())
        .isEqualTo("\u2022\u2022\u2022\u20225009");

    client(token)
        .put()
        .uri("/api/v1/accounts/" + savings + "/identifier")
        .header("If-Match", "\"1\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new AccountIdentifierRequest("DE12 3456 7890 1200 3644 71"))
        .exchange()
        .expectStatus()
        .isOk();

    assertThat(byId(list(token, "")).get(savings).maskedIdentifier())
        .isEqualTo("DE12 \u2022\u2022\u2022\u2022 4471");
  }

  @Test
  void aLargerSectionInAnotherCurrencyNeedsNoMoreQueries() throws Exception {
    String token = bootstrapStandardUser();
    seedFxRate("EUR", "CHF", "0.9500000000");
    createMixedAccounts(token, 2);
    String query = "?section=OTHER&currency=EUR&size=";
    // Both requests fill a page, so both include the count query for the page totals.
    long forFour = statementsFor(() -> assertThat(list(token, query + 4)).hasSize(4));

    createMixedAccounts(token, 6);
    long forSixteen = statementsFor(() -> assertThat(list(token, query + 16)).hasSize(16));

    assertThat(forFour).isPositive();
    assertThat(forSixteen).isEqualTo(forFour);
  }

  // --- Helpers ---------------------------------------------------------------------------------

  // Per round: a cash account with an opening balance, a card, a loan, a custom asset with a
  // valuation, a vested-benefits account with a snapshot and a pillar 3a account - every value
  // source valuation knows.
  private void createMixedAccounts(String token, int rounds) throws Exception {
    for (int i = 0; i < rounds; i++) {
      UUID cash = createAccount(token, cash("Cash " + i, "CHF", null)).id();
      seedSnapshot(cash, today().minusDays(5), "100.0000", true);
      createAccount(
          token,
          AccountRequests.account("Card " + i, "CREDIT_CARD", "CHF")
              .billingCurrency("CHF")
              .build());
      UUID loan =
          createAccount(
                  token,
                  AccountRequests.account("Loan " + i, "LOAN", "CHF")
                      .originalPrincipal(new BigDecimal("1000"))
                      .build())
              .id();
      seedSnapshot(loan, today().minusDays(5), "900.0000", false);
      UUID car =
          createAccount(
                  token,
                  AccountRequests.account("Car " + i, "CUSTOM_ASSET", "CHF")
                      .customAssetType("VEHICLE")
                      .build())
              .id();
      seedValuation(car, today().minusDays(5), "5000.0000");
      UUID vested =
          createAccount(token, AccountRequests.account("FZ " + i, "VESTED_BENEFITS", "CHF").build())
              .id();
      seedSnapshot(vested, today().minusDays(5), "2000.0000", false);
      createAccount(
          token,
          AccountRequests.account("3a " + i, "PENSION", "CHF")
              .pensionScheme("CH_PILLAR_3A")
              .build());
    }
  }

  private long statementsFor(Runnable action) {
    Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
    statistics.clear();
    action.run();
    return statistics.getPrepareStatementCount();
  }

  private static CreateAccountRequest cash(String name, String currency, UUID portfolioId) {
    return AccountRequests.account(name, "CASH", currency).portfolioId(portfolioId).build();
  }

  private static Map<UUID, AccountListItemResponse> byId(List<AccountListItemResponse> rows) {
    return rows.stream()
        .collect(Collectors.toMap(AccountListItemResponse::id, Function.identity()));
  }

  private List<AccountListItemResponse> list(String token, String query) {
    return page(token, query).content();
  }

  private PageResponse<AccountListItemResponse> page(String token, String query) {
    return client(token)
        .get()
        .uri("/api/v1/accounts" + query)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(ROWS)
        .returnResult()
        .getResponseBody();
  }

  private NetWorthResponse netWorth(String token) {
    return netWorth(token, "");
  }

  private NetWorthResponse netWorth(String token, String query) {
    return client(token)
        .get()
        .uri("/api/v1/net-worth" + query)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(NetWorthResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private void archive(String token, AccountSummaryResponse account) {
    archive(token, account.id(), account.version());
  }

  private void archive(String token, UUID accountId, int version) {
    client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/archive")
        .header("If-Match", "\"" + version + "\"")
        .exchange()
        .expectStatus()
        .isOk();
  }

  private PortfolioResponse createPortfolio(String token, String name, String currency) {
    return client(token)
        .post()
        .uri("/api/v1/portfolios")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new CreatePortfolioRequest(null, name, null, null, null, null, currency))
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(PortfolioResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private AccountSummaryResponse createAccount(String token, CreateAccountRequest request) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
  }

  // An opening balance or an observed balance, in the account's own currency.
  private void seedSnapshot(UUID accountId, LocalDate date, String balance, boolean opening)
      throws Exception {
    execute(
        "INSERT INTO account_snapshot (workspace_id, account_id, snapshot_date, balance,"
            + " currency, is_opening_balance) SELECT workspace_id, id, ?, ?, native_currency, ?"
            + " FROM account WHERE id = ?",
        date,
        new BigDecimal(balance),
        opening,
        accountId);
  }

  private UUID mortgage(String token, String name) {
    return createAccount(
            token,
            AccountRequests.account(name, "MORTGAGE", "CHF")
                .originalPrincipal(new BigDecimal("400000"))
                .interestRatePercent(new BigDecimal("1.5"))
                .build())
        .id();
  }

  // A live row on the account's ledger, naming counterpartyAccountId (or none). An imported
  // instalment is a positive DEBT_REPAYMENT; a loan payment's interest an EXPENSE on the paying
  // account that names the loan.
  private void seedLedgerRow(
      UUID accountId, String type, LocalDate date, String amount, UUID counterpartyAccountId)
      throws Exception {
    execute(
        "INSERT INTO transaction (workspace_id, account_id, transaction_type, booking_date,"
            + " amount, currency, counterparty_account_id) SELECT workspace_id, id, ?, ?, ?,"
            + " native_currency, ? FROM account WHERE id = ?",
        type,
        date,
        new BigDecimal(amount),
        counterpartyAccountId,
        accountId);
  }

  // A voided row and the reversal that cancels it, as a void writes them (US-07-02).
  private void seedVoidedRowWithReversal(UUID accountId, String type, LocalDate date, String amount)
      throws Exception {
    UUID original = UUID.randomUUID();
    execute(
        "INSERT INTO transaction (id, workspace_id, account_id, transaction_type, booking_date,"
            + " amount, currency, voided_at, void_reason) SELECT ?, workspace_id, id, ?, ?, ?,"
            + " native_currency, now(), 'Booked twice' FROM account WHERE id = ?",
        original,
        type,
        date,
        new BigDecimal(amount),
        accountId);
    execute(
        "INSERT INTO transaction (workspace_id, account_id, transaction_type, booking_date,"
            + " amount, currency, replaces_transaction_id) SELECT workspace_id, id, ?, ?, ?,"
            + " native_currency, ? FROM account WHERE id = ?",
        type,
        date,
        new BigDecimal(amount).negate(),
        original,
        accountId);
  }

  private void seedValuation(UUID accountId, LocalDate date, String value) throws Exception {
    execute(
        "INSERT INTO custom_asset_valuation (account_id, valuation_date, value, currency)"
            + " SELECT id, ?, ?, native_currency FROM account WHERE id = ?",
        date,
        new BigDecimal(value),
        accountId);
  }

  // A second workspace with an account in its Personal Assets portfolio (V19's trigger creates it).
  private UUID foreignPortfolioWithAnAccount() throws Exception {
    UUID workspace = UUID.randomUUID();
    execute("INSERT INTO workspace (id, name, currency) VALUES (?, 'Other', 'CHF')", workspace);
    UUID portfolio;
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "SELECT id FROM portfolio WHERE workspace_id = ? AND is_personal_assets_default")) {
      statement.setObject(1, workspace);
      try (ResultSet result = statement.executeQuery()) {
        assertThat(result.next()).isTrue();
        portfolio = result.getObject(1, UUID.class);
      }
    }
    execute(
        "INSERT INTO account (workspace_id, portfolio_id, name, account_type, native_currency)"
            + " VALUES (?, ?, 'Foreign secret', 'CASH', 'CHF')",
        workspace,
        portfolio);
    return portfolio;
  }

  private void seedFxRate(String base, String quote, String rate) {
    FxRate fxRate = new FxRate();
    fxRate.setBaseCurrency(base);
    fxRate.setQuoteCurrency(quote);
    fxRate.setRateDate(today());
    fxRate.setRate(new BigDecimal(rate));
    fxRate.setSource("ECB"); // app.fx.default-source
    fxRateRepository.save(fxRate);
  }

  private void execute(String sql, Object... parameters) throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      for (int i = 0; i < parameters.length; i++) {
        statement.setObject(i + 1, parameters[i]);
      }
      statement.executeUpdate();
    }
  }

  // app.business-zone's default: the service's "today" is Zurich's date, not this JVM's.
  private static LocalDate today() {
    return LocalDate.now(ZoneId.of("Europe/Zurich"));
  }

  private void createStandardUser(String email) {
    WorkspaceLoginFixtures.addMember(dataSource, "admin@example.com", email, PASSWORD);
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
