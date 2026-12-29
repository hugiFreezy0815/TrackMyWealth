package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import com.trackmywealth.backend.dto.AccountIdentifierRequest;
import com.trackmywealth.backend.dto.AccountPositionResponse;
import com.trackmywealth.backend.dto.AccountPositionsResponse;
import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.CreateAccountRequest;
import com.trackmywealth.backend.dto.CreateCustomAssetValuationRequest;
import com.trackmywealth.backend.dto.CreatePortfolioRequest;
import com.trackmywealth.backend.dto.NetWorthResponse;
import com.trackmywealth.backend.dto.PortfolioResponse;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.PortfolioType;
import com.trackmywealth.backend.dto.PortfolioViewResponse;
import com.trackmywealth.backend.dto.PortfolioViewResponse.AccountRow;
import com.trackmywealth.backend.dto.PortfolioViewResponse.Section;
import com.trackmywealth.backend.dto.ReassignAccountPortfolioRequest;
import com.trackmywealth.backend.dto.ReconciliationStatusValues;
import com.trackmywealth.backend.dto.SetStatementConfigRequest;
import com.trackmywealth.backend.dto.UpdatePortfolioRequest;
import com.trackmywealth.backend.dto.ValueStatus;
import com.trackmywealth.backend.entity.FxRate;
import com.trackmywealth.backend.repository.FxRateRepository;
import com.trackmywealth.backend.testsupport.AccountRequests;
import com.trackmywealth.backend.testsupport.WorkspaceLoginFixtures;
import jakarta.persistence.EntityManagerFactory;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.EntityExchangeResult;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.test.web.servlet.client.StatusAssertions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * US-04-06 (#390): reading and updating a portfolio, its suggested type, and the Portfolio View -
 * one test per acceptance criterion of the story plus the contract details around them (ETag and
 * If-Match, audited 404, type-specific row fields).
 *
 * <p>A cash, savings or pension account has a value only once it has an opening balance (its ledger
 * starts there); opening balances and holdings snapshots are seeded directly.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class PortfolioViewControllerTest {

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
    registry.add("spring.jpa.properties.hibernate.generate_statistics", () -> "true");
  }

  @LocalServerPort int port;

  @Autowired DataSource dataSource;
  @Autowired FxRateRepository fxRateRepository;
  @Autowired EntityManagerFactory entityManagerFactory;

  @BeforeEach
  void cleanDatabase() throws Exception {
    // Plain DELETEs in FK order, as PortfolioControllerTest explains: a TRUNCATE ... CASCADE
    // would reach the shared institution catalogue.
    try (Connection connection = dataSource.getConnection();
        Statement statement = connection.createStatement()) {
      for (String table :
          List.of(
              "fx_rate",
              "reconciliation_result",
              "import_batch",
              "snapshot_holding",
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
        if ("account_snapshot".equals(table)) {
          // Only the securities holding() created; reference data stays.
          statement.execute("DELETE FROM security WHERE legal_name = 'Test ETF'");
        }
      }
    }
  }

  // --- Acceptance criteria -----------------------------------------------------------------

  @Test
  void thePostFinanceViewHasASectionPerKindOfAccountInOrderAndItsTypeIsMixed() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse postFinance = createPortfolio(token, "PostFinance", "CHF");
    UUID privateAccount = createAccount(token, cash("Privatkonto", postFinance.id())).id();
    UUID savings =
        createAccount(
                token,
                AccountRequests.account("Sparkonto", "SAVINGS", "CHF")
                    .portfolioId(postFinance.id())
                    .build())
            .id();
    UUID pillar3a = createAccount(token, pillar3a("3a Konto", postFinance.id())).id();
    UUID depot =
        createAccount(
                token,
                AccountRequests.account("Depot", "SECURITIES", "CHF")
                    .portfolioId(postFinance.id())
                    .holdsPositions(true)
                    .build())
            .id();
    seedSnapshot(privateAccount, today().minusDays(10), "5000.0000", true);
    seedSnapshot(savings, today().minusDays(10), "20000.0000", true);
    seedSnapshot(pillar3a, today().minusDays(2), "30000.0000", true);

    PortfolioViewResponse view = getView(token, postFinance.id());

    // The story's text says "four sections" but lists three: two accounts share cash & savings.
    assertThat(view.sections())
        .extracting(Section::section)
        .containsExactly(
            PortfolioSection.CASH_AND_SAVINGS, PortfolioSection.PILLAR_3A, PortfolioSection.DEPOT);
    assertThat(view.sections().get(0).accounts())
        .extracting(AccountRow::accountId)
        .containsExactly(privateAccount, savings);
    assertThat(view.sections().get(0).subtotal()).isEqualByComparingTo("25000");
    assertThat(view.sections().get(1).subtotal()).isEqualByComparingTo("30000");
    assertThat(
            view.sections().stream()
                .map(Section::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add))
        .isEqualByComparingTo(view.total())
        .isEqualByComparingTo("55000");
    assertThat(view.portfolioType()).isEqualTo(PortfolioType.MIXED);
    assertThat(view.portfolioTypeOverridden()).isFalse();
    // A depot's value needs positions valued (EPIC 15): it is left out and the total says so.
    AccountRow depotRow = view.sections().get(2).accounts().get(0);
    assertThat(depotRow.accountId()).isEqualTo(depot);
    assertThat(depotRow.valueKnown()).isFalse();
    assertThat(depotRow.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(view.complete()).isFalse();
    assertThat(view.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(view.sections().get(0).complete()).isTrue();
    assertThat(view.portfolioCurrency()).isEqualTo("CHF");
    assertThat(view.workspaceCurrency()).isEqualTo("CHF");
    assertThat(view.totalInWorkspaceCurrency()).isEqualByComparingTo(view.total());
    assertThat(getPortfolio(token, postFinance.id()).getResponseBody().portfolioType())
        .isEqualTo(PortfolioType.MIXED);
  }

  @Test
  void aSetTypeIsKeptWhenAccountsAreAddedAndClearingItGoesBackToTheSuggestion() {
    String token = bootstrapStandardUser();
    PortfolioResponse viac = createPortfolio(token, "VIAC", "CHF");
    createAccount(token, pillar3a("3a Strategie 1", viac.id()));
    createAccount(token, pillar3a("3a Strategie 2", viac.id()));
    assertThat(getPortfolio(token, viac.id()).getResponseBody().portfolioType())
        .isEqualTo(PortfolioType.PILLAR_3A);

    PortfolioResponse set = updatePortfolio(token, viac.id(), "VIAC", "BANK");
    assertThat(set.portfolioType()).isEqualTo(PortfolioType.BANK);
    assertThat(set.portfolioTypeOverridden()).isTrue();

    createAccount(
        token,
        AccountRequests.account("Depot", "SECURITIES", "CHF").portfolioId(viac.id()).build());
    assertThat(getPortfolio(token, viac.id()).getResponseBody().portfolioType())
        .isEqualTo(PortfolioType.BANK);

    PortfolioResponse cleared = updatePortfolio(token, viac.id(), "VIAC", null);
    assertThat(cleared.portfolioType()).isEqualTo(PortfolioType.MIXED);
    assertThat(cleared.portfolioTypeOverridden()).isFalse();
  }

  @Test
  void aPortfolioWithoutAnInstitutionIsCreatedNamedFreelyAndHoldsAccounts() {
    String token = bootstrapStandardUser();
    PortfolioResponse home = createPortfolio(token, "Home", "CHF");

    assertThat(home.catalogueInstitutionId()).isNull();
    assertThat(home.portfolioType()).isEqualTo(PortfolioType.BANK);
    PortfolioResponse renamed = updatePortfolio(token, home.id(), "Our home", null);
    assertThat(renamed.name()).isEqualTo("Our home");

    AccountSummaryResponse account = createAccount(token, cash("Household", home.id()));
    assertThat(account.portfolioId()).isEqualTo(home.id());
    assertThat(getView(token, home.id()).sections()).hasSize(1);
  }

  @Test
  void personalAssetsWithAPropertyAndALargerMortgageHasANegativeTotal() throws Exception {
    String token = bootstrapStandardUser();
    // No portfolio given: both land in the workspace's Personal Assets portfolio.
    UUID property =
        createAccount(
                token,
                AccountRequests.account("Wohnung", "CUSTOM_ASSET", "CHF")
                    .customAssetType("REAL_ESTATE")
                    .build())
            .id();
    recordValuation(token, property, "500000");
    AccountSummaryResponse mortgage =
        createAccount(
            token,
            AccountRequests.account("Hypothek", "MORTGAGE", "CHF")
                .originalPrincipal(new BigDecimal("600000"))
                .interestRatePercent(new BigDecimal("1.2"))
                .build());
    execute(
        "UPDATE account_mortgage SET linked_asset_account_id = ? WHERE account_id = ?",
        property,
        mortgage.id());

    PortfolioViewResponse view = getView(token, mortgage.portfolioId());

    assertThat(view.personalAssetsDefault()).isTrue();
    assertThat(view.portfolioType()).isEqualTo(PortfolioType.PERSONAL_ASSETS);
    assertThat(view.total()).isEqualByComparingTo("-100000");
    assertThat(view.sections()).hasSize(1);
    Section section = view.sections().get(0);
    assertThat(section.section()).isEqualTo(PortfolioSection.PROPERTY_AND_MORTGAGE);
    assertThat(section.subtotal()).isEqualByComparingTo("-100000");
    AccountRow mortgageRow = section.accounts().get(1);
    assertThat(mortgageRow.nature()).isEqualTo("LIABILITY");
    assertThat(mortgageRow.balance()).isEqualByComparingTo("-600000");
    assertThat(mortgageRow.linkedPropertyAccountId()).isEqualTo(property);
    // The original principal stands in for what is still owed: an approximation.
    assertThat(mortgageRow.valueStatus()).isEqualTo(ValueStatus.ESTIMATED);
    assertThat(section.accounts().get(0).linkedPropertyAccountId()).isNull();
  }

  @Test
  void aPillar3aPortfolioStillTakesADepot() {
    String token = bootstrapStandardUser();
    PortfolioResponse portfolio = createPortfolio(token, "3a only", "CHF");
    updatePortfolio(token, portfolio.id(), "3a only", "PILLAR_3A");

    AccountSummaryResponse depot =
        createAccount(
            token,
            AccountRequests.account("Depot", "SECURITIES", "CHF")
                .portfolioId(portfolio.id())
                .build());

    assertThat(depot.portfolioId()).isEqualTo(portfolio.id());
    assertThat(getPortfolio(token, portfolio.id()).getResponseBody().portfolioType())
        .isEqualTo(PortfolioType.PILLAR_3A);
  }

  @Test
  void onlyTheCatalogueSearchIsLeftUnderInstitutions() {
    String token = bootstrapStandardUser();

    client(token)
        .post()
        .uri("/api/v1/institutions")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new CreatePortfolioRequest(null, "Old path", null, null, null, null, "CHF"))
        .exchange()
        .expectStatus()
        .is4xxClientError();
    client(token).get().uri("/api/v1/institutions/catalogue").exchange().expectStatus().isOk();
  }

  // --- Type follows the accounts --------------------------------------------------------------

  @Test
  void movingArchivingAndRestoringAnAccountChangesTheTypesOfBothPortfolios() {
    String token = bootstrapStandardUser();
    PortfolioResponse bank = createPortfolio(token, "Bank", "CHF");
    PortfolioResponse broker = createPortfolio(token, "Broker", "CHF");
    createAccount(token, cash("Konto", bank.id()));
    AccountSummaryResponse depot =
        createAccount(
            token,
            AccountRequests.account("Depot", "SECURITIES", "CHF").portfolioId(bank.id()).build());
    assertThat(typeOf(token, bank.id())).isEqualTo(PortfolioType.MIXED);

    AccountSummaryResponse moved =
        client(token)
            .post()
            .uri("/api/v1/accounts/" + depot.id() + "/reassign-portfolio")
            .header("If-Match", "\"" + depot.version() + "\"")
            .contentType(MediaType.APPLICATION_JSON)
            .body(new ReassignAccountPortfolioRequest(broker.id()))
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(AccountSummaryResponse.class)
            .returnResult()
            .getResponseBody();
    assertThat(typeOf(token, bank.id())).isEqualTo(PortfolioType.BANK);
    assertThat(typeOf(token, broker.id())).isEqualTo(PortfolioType.PORTFOLIO);

    AccountSummaryResponse archived = lifecycle(token, moved.id(), "archive", moved.version());
    assertThat(typeOf(token, broker.id())).isEqualTo(PortfolioType.BANK);

    lifecycle(token, moved.id(), "restore", archived.version());
    assertThat(typeOf(token, broker.id())).isEqualTo(PortfolioType.PORTFOLIO);
  }

  // The suggested type is derived on read: an account write changes neither portfolio's row, so a
  // member who opened the rename before it still saves with the ETag read then - no 412 for a
  // change nobody made to the portfolio.
  @Test
  void accountWritesLeaveThePortfolioVersionSoAnOpenRenameStillSaves() {
    String token = bootstrapStandardUser();
    PortfolioResponse bank = createPortfolio(token, "Bank", "CHF");
    PortfolioResponse broker = createPortfolio(token, "Broker", "CHF");
    String bankEtag = getPortfolio(token, bank.id()).getResponseHeaders().getETag();
    String brokerEtag = getPortfolio(token, broker.id()).getResponseHeaders().getETag();

    AccountSummaryResponse depot =
        createAccount(
            token,
            AccountRequests.account("Depot", "SECURITIES", "CHF").portfolioId(bank.id()).build());
    AccountSummaryResponse moved =
        client(token)
            .post()
            .uri("/api/v1/accounts/" + depot.id() + "/reassign-portfolio")
            .header("If-Match", "\"" + depot.version() + "\"")
            .contentType(MediaType.APPLICATION_JSON)
            .body(new ReassignAccountPortfolioRequest(broker.id()))
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(AccountSummaryResponse.class)
            .returnResult()
            .getResponseBody();
    lifecycle(token, moved.id(), "archive", moved.version());

    EntityExchangeResult<PortfolioResponse> brokerNow = getPortfolio(token, broker.id());
    assertThat(brokerNow.getResponseHeaders().getETag()).isEqualTo(brokerEtag);
    assertThat(getPortfolio(token, bank.id()).getResponseHeaders().getETag()).isEqualTo(bankEtag);
    PortfolioResponse renamed =
        client(token)
            .put()
            .uri("/api/v1/portfolios/" + broker.id())
            .header("If-Match", brokerEtag)
            .contentType(MediaType.APPLICATION_JSON)
            .body(new UpdatePortfolioRequest("Broker AG", null, null, null))
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(PortfolioResponse.class)
            .returnResult()
            .getResponseBody();
    assertThat(renamed.name()).isEqualTo("Broker AG");
    assertThat(renamed.portfolioType()).isEqualTo(PortfolioType.BANK);
  }

  // --- Contract details ------------------------------------------------------------------------

  @Test
  void readingAndUpdatingAPortfolioUseItsStoredVersionAsETag() {
    String token = bootstrapStandardUser();
    PortfolioResponse created = createPortfolio(token, "Yuh", "CHF");

    EntityExchangeResult<PortfolioResponse> read = getPortfolio(token, created.id());
    CurrentVersion.storedEtag(read, dataSource, "portfolio", created.id());

    EntityExchangeResult<PortfolioResponse> updated =
        client(token)
            .put()
            .uri("/api/v1/portfolios/" + created.id())
            .header("If-Match", read.getResponseHeaders().getETag())
            .contentType(MediaType.APPLICATION_JSON)
            .body(new UpdatePortfolioRequest("Yuh", "CH", null, "CRYPTO"))
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(PortfolioResponse.class)
            .returnResult();
    PortfolioResponse body =
        CurrentVersion.storedEtag(updated, dataSource, "portfolio", created.id());
    assertThat(body.version()).isGreaterThan(created.version());
    assertThat(body.country()).isEqualTo("CH");
  }

  @Test
  void updatingWithoutOrWithAStaleIfMatchIsRefused() {
    String token = bootstrapStandardUser();
    PortfolioResponse created = createPortfolio(token, "Yuh", "CHF");
    UpdatePortfolioRequest request = new UpdatePortfolioRequest("Yuh", null, null, null);

    client(token)
        .put()
        .uri("/api/v1/portfolios/" + created.id())
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.PRECONDITION_REQUIRED);
    client(token)
        .put()
        .uri("/api/v1/portfolios/" + created.id())
        .header("If-Match", "\"" + (created.version() + 5) + "\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.PRECONDITION_FAILED);
  }

  @Test
  void anUpdateMustSayWhetherTheTypeIsSetAndNameAValidType() {
    String token = bootstrapStandardUser();
    PortfolioResponse created = createPortfolio(token, "Yuh", "CHF");

    for (Map<String, Object> body :
        List.<Map<String, Object>>of(
            Map.of("name", "Yuh"),
            Map.of("name", "Yuh", "portfolioType", "SAVINGS"),
            Map.of("name", " ", "portfolioType", "BANK"))) {
      client(token)
          .put()
          .uri("/api/v1/portfolios/" + created.id())
          .header("If-Match", "\"" + created.version() + "\"")
          .contentType(MediaType.APPLICATION_JSON)
          .body(body)
          .exchange()
          .expectStatus()
          .isEqualTo(HttpStatus.BAD_REQUEST);
    }
  }

  @Test
  void anotherWorkspacesPortfolioIsNotFoundLikeAnUnknownOne() throws Exception {
    String token = bootstrapStandardUser();
    UUID foreign = foreignPortfolio();

    for (UUID id : List.of(foreign, UUID.randomUUID())) {
      client(token).get().uri("/api/v1/portfolios/" + id).exchange().expectStatus().isNotFound();
      client(token)
          .get()
          .uri("/api/v1/portfolios/" + id + "/view")
          .exchange()
          .expectStatus()
          .isNotFound();
      client(token)
          .put()
          .uri("/api/v1/portfolios/" + id)
          .header("If-Match", "\"0\"")
          .contentType(MediaType.APPLICATION_JSON)
          .body(new UpdatePortfolioRequest("Taken over", null, null, null))
          .exchange()
          .expectStatus()
          .isNotFound();
    }
    assertThat(queryString("SELECT name FROM portfolio WHERE id = ?", foreign))
        .isEqualTo("Personal Assets");
    // US-28-02: each refusal is the audited 404, for the foreign id as for the unknown one.
    assertThat(deniedPortfolioLookups(foreign)).isPositive();
  }

  @Test
  void anEmptyPortfolioHasAZeroTotalAndNoSections() {
    String token = bootstrapStandardUser();
    PortfolioResponse empty = createPortfolio(token, "Empty", "CHF");

    PortfolioViewResponse view = getView(token, empty.id());

    assertThat(view.sections()).isEmpty();
    assertThat(view.total()).isEqualByComparingTo("0");
    assertThat(view.complete()).isTrue();
    assertThat(view.valueStatus()).isEqualTo(ValueStatus.CURRENT);
    assertThat(view.conversionRate()).isNull();
    assertThat(view.conversionRateDate()).isNull();
    assertThat(view.lastImport()).isNull();
  }

  @Test
  void aForeignPortfolioShowsBalancesInTheirOwnAndBothTotalCurrencies() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse dkb = createPortfolio(token, "DKB", "EUR");
    UUID euro =
        createAccount(
                token, AccountRequests.account("Giro", "CASH", "EUR").portfolioId(dkb.id()).build())
            .id();
    UUID dollar =
        createAccount(
                token, AccountRequests.account("USD", "CASH", "USD").portfolioId(dkb.id()).build())
            .id();
    seedSnapshot(euro, today().minusDays(3), "1000.0000", true);
    seedSnapshot(dollar, today().minusDays(3), "200.0000", true);
    seedFxRate("EUR", "CHF", "0.9500000000");
    seedFxRate("USD", "EUR", "0.9000000000");
    seedFxRate("USD", "CHF", "0.8500000000");

    PortfolioViewResponse view = getView(token, dkb.id());

    AccountRow dollarRow = view.sections().get(0).accounts().get(1);
    assertThat(dollarRow.currency()).isEqualTo("USD");
    assertThat(dollarRow.balance()).isEqualByComparingTo("200");
    assertThat(dollarRow.valueInPortfolioCurrency()).isEqualByComparingTo("180");
    assertThat(view.total()).isEqualByComparingTo("1180");
    assertThat(view.workspaceCurrency()).isEqualTo("CHF");
    assertThat(view.totalInWorkspaceCurrency()).isEqualByComparingTo("1120");
    assertThat(view.conversionRate()).isEqualByComparingTo("0.9500000000");
    assertThat(view.conversionRateDate()).isEqualTo(today());
    assertThat(view.conversionRateCarriedForward()).isFalse();
    assertThat(view.conversionRateStale()).isFalse();
  }

  // FR-CON-008: the portfolio tabs and the workspace tab show the same money. Every portfolio's
  // total in the workspace currency - the empty Personal Assets one included - adds up to net
  // worth.
  @Test
  void thePortfolioTotalsInTheWorkspaceCurrencyAddUpToNetWorth() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse postFinance = createPortfolio(token, "PostFinance", "CHF");
    PortfolioResponse dkb = createPortfolio(token, "DKB", "EUR");
    UUID cash = createAccount(token, cash("Privatkonto", postFinance.id())).id();
    UUID giro =
        createAccount(
                token, AccountRequests.account("Giro", "CASH", "EUR").portfolioId(dkb.id()).build())
            .id();
    createAccount(
        token,
        AccountRequests.account("Kredit", "LOAN", "CHF")
            .portfolioId(dkb.id())
            .originalPrincipal(new BigDecimal("10000"))
            .build());
    seedSnapshot(cash, today().minusDays(3), "5000.0000", true);
    seedSnapshot(giro, today().minusDays(3), "1000.0000", true);
    seedFxRate("EUR", "CHF", "0.9500000000");
    UUID personalAssets =
        UUID.fromString(
            queryString(
                "SELECT id::TEXT FROM portfolio WHERE is_personal_assets_default"
                    + " AND workspace_id = (SELECT workspace_id FROM portfolio WHERE id = ?)",
                postFinance.id()));

    BigDecimal sumOfPortfolios =
        Stream.of(personalAssets, postFinance.id(), dkb.id())
            .map(id -> getView(token, id).totalInWorkspaceCurrency())
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    NetWorthResponse netWorth =
        client(token)
            .get()
            .uri("/api/v1/net-worth")
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(NetWorthResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(netWorth.complete()).isTrue();
    assertThat(sumOfPortfolios)
        .isEqualByComparingTo(netWorth.netWorth())
        .isEqualByComparingTo("-4050");
  }

  // A value without an FX rate into one of the two total currencies is left out of that total; the
  // value status says so as `complete` does, and a row still shows its balance in its own currency.
  @Test
  void aMissingRateMarksTheTotalItIsLeftOutOfAndKeepsTheOwnBalance() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse dkb = createPortfolio(token, "DKB", "EUR");
    UUID giro =
        createAccount(
                token, AccountRequests.account("Giro", "CASH", "EUR").portfolioId(dkb.id()).build())
            .id();
    PortfolioResponse postFinance = createPortfolio(token, "PostFinance", "CHF");
    UUID dollar =
        createAccount(
                token,
                AccountRequests.account("USD", "CASH", "USD").portfolioId(postFinance.id()).build())
            .id();
    seedSnapshot(giro, today().minusDays(3), "1000.0000", true);
    seedSnapshot(dollar, today().minusDays(3), "200.0000", true);
    // No rate at all: EUR has none into the workspace's CHF, USD none into the portfolio's CHF.

    PortfolioViewResponse euroView = getView(token, dkb.id());
    AccountRow giroRow = euroView.sections().get(0).accounts().get(0);
    assertThat(giroRow.valueKnown()).isTrue();
    assertThat(giroRow.valueStatus()).isNotEqualTo(ValueStatus.UNKNOWN);
    assertThat(euroView.total()).isEqualByComparingTo("1000");
    assertThat(euroView.totalInWorkspaceCurrency()).isEqualByComparingTo("0");
    assertThat(euroView.complete()).isFalse();
    assertThat(euroView.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(euroView.sections().get(0).complete()).isFalse();
    assertThat(euroView.sections().get(0).valueStatus()).isEqualTo(ValueStatus.UNKNOWN);

    AccountRow dollarRow = getView(token, postFinance.id()).sections().get(0).accounts().get(0);
    assertThat(dollarRow.valueKnown()).isFalse();
    assertThat(dollarRow.valueStatus()).isEqualTo(ValueStatus.UNKNOWN);
    assertThat(dollarRow.valueInPortfolioCurrency()).isNull();
    assertThat(dollarRow.currency()).isEqualTo("USD");
    assertThat(dollarRow.balance()).isEqualByComparingTo("200");
  }

  @Test
  void depotAndCardRowsCarryTheirOwnDetails() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse yuh = createPortfolio(token, "Yuh", "CHF");
    UUID depot =
        createAccount(
                token,
                AccountRequests.account("Depot", "SECURITIES", "CHF")
                    .portfolioId(yuh.id())
                    .holdsPositions(true)
                    .build())
            .id();
    UUID card =
        createAccount(
                token,
                AccountRequests.account("Card", "CREDIT_CARD", "CHF").portfolioId(yuh.id()).build())
            .id();
    UUID older = seedSnapshot(depot, today().minusDays(40), null, false);
    UUID newer = seedSnapshot(depot, today().minusDays(5), null, false);
    for (int i = 0; i < 3; i++) {
      holding(older);
    }
    holding(newer);
    holding(newer);
    // A later balance-only snapshot says nothing about positions: the count stays, with its date.
    seedSnapshot(depot, today().minusDays(1), "100.0000", false);
    client(token)
        .put()
        .uri("/api/v1/accounts/" + card + "/statement-config")
        .headers(CurrentVersion.ifMatchForCard(dataSource, card))
        .contentType(MediaType.APPLICATION_JSON)
        .body(new SetStatementConfigRequest(today().getDayOfMonth(), 20))
        .exchange()
        .expectStatus()
        .isOk();

    PortfolioViewResponse view = getView(token, yuh.id());

    AccountRow depotRow = view.sections().get(0).accounts().get(0);
    assertThat(view.sections().get(0).section()).isEqualTo(PortfolioSection.DEPOT);
    assertThat(depotRow.positionsCount()).isEqualTo(2);
    assertThat(depotRow.positionsAsOf()).isEqualTo(today().minusDays(5));
    assertThat(depotRow.totalReturn()).isNull();
    assertThat(depotRow.dueDate()).isNull();
    AccountRow cardRow = view.sections().get(1).accounts().get(0);
    assertThat(view.sections().get(1).section()).isEqualTo(PortfolioSection.CARDS);
    // Closed today: the current statement is due 20 days from now.
    assertThat(cardRow.dueDate()).isEqualTo(today().plusDays(20));
    assertThat(cardRow.statementDate()).isEqualTo(today());
    assertThat(cardRow.positionsCount()).isNull();
    assertThat(cardRow.positionsAsOf()).isNull();
    assertThat(cardRow.balance()).isEqualByComparingTo("0");
  }

  @ParameterizedTest
  @MethodSource("investmentSections")
  void investmentReturnMatchesLatestPositionsAndExcludesCash(
      String accountType, PortfolioSection section) throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse portfolio = createPortfolio(token, "Investment", "CHF");
    UUID accountId = investmentAccount(token, portfolio, accountType);
    UUID older = seedSnapshot(accountId, today().minusDays(4), "0", false);
    holding(older, "999", "CHF", "1");
    UUID snapshot = seedSnapshot(accountId, today().minusDays(2), "700", false);
    holding(snapshot, "15000", "CHF", "11800");
    holding(snapshot, "10000", "CHF", "10000");
    seedSnapshot(accountId, today().minusDays(1), "5000", false);

    Section investment = getView(token, portfolio.id()).sections().get(0);
    AccountRow row = investment.accounts().get(0);
    AccountPositionsResponse positions =
        client(token)
            .get()
            .uri("/api/v1/accounts/{id}/positions", accountId)
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(AccountPositionsResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(investment.section()).isEqualTo(section);
    assertThat(row.balance()).isEqualByComparingTo("25700");
    assertThat(row.totalReturn()).isEqualByComparingTo("3200");
    assertThat(row.totalReturnPercent()).isEqualByComparingTo("14.68");
    assertThat(row.positionsCount()).isEqualTo(positions.positions().size());
    assertThat(row.positionsAsOf()).isEqualTo(positions.asOf());
    assertThat(row.totalReturn())
        .isEqualByComparingTo(
            positions.positions().stream()
                .map(AccountPositionResponse::unrealisedGain)
                .reduce(BigDecimal.ZERO, BigDecimal::add));
    assertThat(row.missingCostBasisCount()).isNull();
    assertThat(row.foreignCurrencyCostBasisCount()).isNull();
  }

  private static Stream<Arguments> investmentSections() {
    return Stream.of(
        Arguments.of("SECURITIES", PortfolioSection.DEPOT),
        Arguments.of("CRYPTO", PortfolioSection.CRYPTO));
  }

  @Test
  void noPartialReturnWhenCostBasisIsMissingOrItsCurrencyIsUnknown() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse portfolio = createPortfolio(token, "Investment", "CHF");
    UUID depot = investmentAccount(token, portfolio, "SECURITIES");
    LocalDate date = today().minusDays(2);
    seedFxRate("USD", "CHF", "0.9", date);
    UUID snapshot = seedSnapshot(depot, date, "0", false);
    holding(snapshot, "500", "CHF", "410");
    holding(snapshot, "600", "CHF", null);

    AccountRow missingBasis = getView(token, portfolio.id()).sections().get(0).accounts().get(0);
    assertThat(missingBasis.valueKnown()).isTrue();
    assertThat(missingBasis.totalReturn()).isNull();
    assertThat(missingBasis.totalReturnPercent()).isNull();
    assertThat(missingBasis.missingCostBasisCount()).isEqualTo(1);
    assertThat(missingBasis.foreignCurrencyCostBasisCount()).isNull();

    UUID newer = seedSnapshot(depot, date.plusDays(1), "0", false);
    holding(newer, "500", "CHF", "410");
    holding(newer, "300", "USD", "100");
    holding(newer, "200", "USD", "100");

    AccountRow ambiguousBasis = getView(token, portfolio.id()).sections().get(0).accounts().get(0);
    assertThat(ambiguousBasis.valueKnown()).isTrue();
    assertThat(ambiguousBasis.totalReturn()).isNull();
    assertThat(ambiguousBasis.totalReturnPercent()).isNull();
    assertThat(ambiguousBasis.missingCostBasisCount()).isNull();
    assertThat(ambiguousBasis.foreignCurrencyCostBasisCount()).isEqualTo(2);

    // #527: a cost basis of unknown currency (before V125) has no gain either.
    UUID older = seedSnapshot(depot, date.plusDays(2), "0", false);
    holding(older, "500", "CHF", "410", null, null);

    AccountRow unknownCurrency = getView(token, portfolio.id()).sections().get(0).accounts().get(0);
    assertThat(unknownCurrency.totalReturn()).isNull();
    assertThat(unknownCurrency.foreignCurrencyCostBasisCount()).isEqualTo(1);
  }

  // PO 2026-11-23 (#527): the USD positions count with their cost at the purchase-date rate -
  // their CHF value today minus that cost - never with a USD gain converted at today's rate.
  @Test
  void foreignPositionsCountWithTheirCostAtThePurchaseRate() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse portfolio = createPortfolio(token, "Investment", "CHF");
    UUID depot = investmentAccount(token, portfolio, "SECURITIES");
    LocalDate date = today().minusDays(2);
    seedFxRate("USD", "CHF", "0.9", date);
    UUID snapshot = seedSnapshot(depot, date, "0", false);
    holding(snapshot, "500", "CHF", "410");
    holding(snapshot, "300", "USD", "250", "USD", "240");

    AccountRow row = getView(token, portfolio.id()).sections().get(0).accounts().get(0);

    // (500 - 410) + (270 - 240) = 120 of 650 cost = 18.46 %.
    assertThat(row.totalReturn()).isEqualByComparingTo("120");
    assertThat(row.totalReturnPercent()).isEqualByComparingTo("18.46");
    assertThat(row.foreignCurrencyCostBasisCount()).isNull();
  }

  @Test
  void noReturnWithoutACompleteHoldingsValue() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse portfolio = createPortfolio(token, "Investment", "CHF");
    UUID depot = investmentAccount(token, portfolio, "SECURITIES");

    AccountRow withoutSnapshot = getView(token, portfolio.id()).sections().get(0).accounts().get(0);
    assertThat(withoutSnapshot.valueKnown()).isFalse();
    assertThat(withoutSnapshot.totalReturn()).isNull();
    assertThat(withoutSnapshot.totalReturnPercent()).isNull();

    UUID snapshot = seedSnapshot(depot, today(), "0", false);
    holding(snapshot, "500", "CHF", "410");
    holding(snapshot);

    AccountRow incomplete = getView(token, portfolio.id()).sections().get(0).accounts().get(0);
    assertThat(incomplete.valueKnown()).isFalse();
    assertThat(incomplete.positionsCount()).isEqualTo(2);
    assertThat(incomplete.totalReturn()).isNull();
    assertThat(incomplete.totalReturnPercent()).isNull();
  }

  private UUID investmentAccount(String token, PortfolioResponse portfolio, String accountType) {
    return createAccount(
            token,
            AccountRequests.account(accountType, accountType, "CHF")
                .portfolioId(portfolio.id())
                .holdsPositions(true)
                .build())
        .id();
  }

  // #482's acceptance criterion: the server masks; the full IBAN is in neither the stored row nor
  // the response, which shows only the country, the check digits and the last four characters.
  @Test
  void aRowShowsOnlyTheServerMaskedIbanAndItsMatchedReconciliation() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse bank = createPortfolio(token, "DKB", "CHF");
    UUID cash = createAccount(token, cash("Giro", bank.id())).id();
    seedSnapshot(cash, today().minusDays(10), "100.0000", true);
    seedSnapshot(cash, today().minusDays(1), "100.0000", false);
    client(token)
        .put()
        .uri("/api/v1/accounts/" + cash + "/identifier")
        .header(HttpHeaders.IF_MATCH, "\"" + accountVersion(cash) + "\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new AccountIdentifierRequest("DE12 3456 7890 1200 3644 71"))
        .exchange()
        .expectStatus()
        .isOk();

    String body =
        client(token)
            .get()
            .uri("/api/v1/portfolios/" + bank.id() + "/view")
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(String.class)
            .returnResult()
            .getResponseBody();

    assertThat(body)
        .contains("\"maskedIdentifier\":\"DE12 \u2022\u2022\u2022\u2022 4471\"")
        // The middle in every spelling, never shorter than 8 digits: a random UUID in the body
        // could contain a 4-digit run by chance.
        .doesNotContain("345678901200364471")
        .doesNotContain("3456 7890 1200 3644")
        .doesNotContain("34567890")
        .doesNotContain("12003644");
    AccountRow row = getView(token, bank.id()).sections().get(0).accounts().get(0);
    assertThat(row.maskedIdentifier()).isEqualTo("DE12 \u2022\u2022\u2022\u2022 4471");
    assertThat(row.reconciliationStatus()).isEqualTo(ReconciliationStatusValues.RECONCILED);
    // The stored row, every column at once: only the hash and the mask, never the middle.
    assertThat(queryString("SELECT a::TEXT FROM account a WHERE id = ?", cash))
        .contains("DE12 \u2022\u2022\u2022\u2022 4471")
        .doesNotContain("345678901200364471")
        .doesNotContain("34567890")
        .doesNotContain("12003644");
  }

  // An account known only by its contract number (#323) shows that one; an IBAN comes first.
  @Test
  void aRowFallsBackToTheMaskedContractNumber() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse bank = createPortfolio(token, "LBS", "EUR");
    UUID savings = createAccount(token, cash("Bausparen", bank.id())).id();
    client(token)
        .put()
        .uri("/api/v1/accounts/" + savings + "/identifier")
        .header(HttpHeaders.IF_MATCH, "\"" + accountVersion(savings) + "\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new AccountIdentifierRequest("4 268 135 009", "CONTRACT_NUMBER"))
        .exchange()
        .expectStatus()
        .isOk();

    assertThat(getView(token, bank.id()).sections().get(0).accounts().get(0).maskedIdentifier())
        .isEqualTo("\u2022\u2022\u2022\u20225009");

    client(token)
        .put()
        .uri("/api/v1/accounts/" + savings + "/identifier")
        .header(HttpHeaders.IF_MATCH, "\"" + accountVersion(savings) + "\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new AccountIdentifierRequest("DE12 3456 7890 1200 3644 71"))
        .exchange()
        .expectStatus()
        .isOk();

    assertThat(getView(token, bank.id()).sections().get(0).accounts().get(0).maskedIdentifier())
        .isEqualTo("DE12 \u2022\u2022\u2022\u2022 4471");
  }

  @Test
  void aCataloguePortfolioCarriesItsInstitutionNameAndLogo() throws Exception {
    String token = bootstrapStandardUser();
    UUID postFinanceEntry =
        UUID.fromString(
            queryString("SELECT id::TEXT FROM institution_catalogue WHERE name = 'PostFinance'"));
    PortfolioResponse linked =
        client(token)
            .post()
            .uri("/api/v1/portfolios")
            .contentType(MediaType.APPLICATION_JSON)
            .body(
                new CreatePortfolioRequest(
                    postFinanceEntry, "PostFinance", null, null, null, null, null))
            .exchange()
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(PortfolioResponse.class)
            .returnResult()
            .getResponseBody();

    PortfolioViewResponse view = getView(token, linked.id());

    assertThat(view.institutionName()).isEqualTo("PostFinance");
    assertThat(view.logoUrl()).isEqualTo(linked.logoUrl());
    PortfolioViewResponse unlinked = getView(token, createPortfolio(token, "Wallet", "CHF").id());
    assertThat(unlinked.institutionName()).isNull();
    assertThat(unlinked.logoUrl()).isNull();
  }

  @Test
  void aDifferenceAndMissingOpeningAreNotMisreportedAsReconciled() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse bank = createPortfolio(token, "Bank", "CHF");
    UUID difference = createAccount(token, cash("Difference", bank.id())).id();
    UUID withoutOpening = createAccount(token, cash("No opening", bank.id())).id();
    UUID dismissed = createAccount(token, cash("Dismissed", bank.id())).id();
    UUID neverObserved = createAccount(token, cash("Never", bank.id())).id();
    seedSnapshot(difference, today().minusDays(5), "100.0000", true);
    seedSnapshot(difference, today().minusDays(1), "120.0000", false);
    seedSnapshot(withoutOpening, today().minusDays(1), "20.0000", false);
    seedSnapshot(dismissed, today().minusDays(5), "100.0000", true);
    persistedResult(seedSnapshot(dismissed, today().minusDays(1), "90.0000", false), "DISMISSED");

    List<AccountRow> rows = getView(token, bank.id()).sections().get(0).accounts();
    assertThat(rows)
        .extracting(AccountRow::accountId, AccountRow::reconciliationStatus)
        .containsExactly(
            tuple(difference, ReconciliationStatusValues.OPEN_DIFFERENCE),
            tuple(withoutOpening, ReconciliationStatusValues.NOT_RECONCILABLE),
            tuple(dismissed, ReconciliationStatusValues.DISMISSED_DIFFERENCE),
            tuple(neverObserved, ReconciliationStatusValues.NEVER));
    // The account detail tells the same story for every row.
    for (AccountRow row : rows) {
      assertThat(reconciliationOf(token, row.accountId())).isEqualTo(row.reconciliationStatus());
    }
  }

  // The story's footer: "File import - last import 18 Oct - 41 transactions". A rolled-back batch
  // is not counted, the commit time decides which batch is newest and is the date shown, and the
  // format is the public import vocabulary.
  @Test
  void theLastImportIsTheNewestCommittedBatchInThePublicFormatVocabulary() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse bank = createPortfolio(token, "Bank", "CHF");
    UUID account = createAccount(token, cash("Cash", bank.id())).id();
    OffsetDateTime october18 = OffsetDateTime.parse("2026-10-18T12:00:00+02:00");
    // Uploaded long before an import committed later, then another uploaded later but committed
    // earlier: the commit decides.
    seedBatch(account, "COMMITTED", "CSV", null, 41, october18.minusDays(9), october18);
    seedBatch(
        account, "COMMITTED", "CSV", null, 7, october18.minusHours(1), october18.minusHours(2));
    seedBatch(
        account, "ROLLED_BACK", "CSV", null, 99, october18.plusDays(2), october18.plusDays(2));

    PortfolioViewResponse.LastImport last = getView(token, bank.id()).lastImport();
    assertThat(last).isNotNull();
    assertThat(last.committedAt()).isEqualTo(october18);
    assertThat(last.uploadedAt()).isEqualTo(october18.minusDays(9));
    assertThat(last.fileFormat()).isEqualTo("CSV");
    assertThat(last.transactionCount()).isEqualTo(41);

    UUID pdfTemplate =
        UUID.fromString(
            queryString(
                "SELECT id::TEXT FROM import_template WHERE is_system_provided AND file_format IN"
                    + " ('PDF_TEXT', 'PDF_OCR') ORDER BY id LIMIT 1"));
    seedBatch(
        account,
        "COMMITTED",
        "DOCUMENT",
        pdfTemplate,
        12,
        october18.plusDays(3),
        october18.plusDays(3));
    assertThat(getView(token, bank.id()).lastImport())
        .extracting(
            PortfolioViewResponse.LastImport::fileFormat,
            PortfolioViewResponse.LastImport::transactionCount)
        .containsExactly("PDF", 12);

    seedBatch(
        account, "COMMITTED", "DOCUMENT", null, 3, october18.plusDays(4), october18.plusDays(4));
    assertThat(getView(token, bank.id()).lastImport())
        .extracting(
            PortfolioViewResponse.LastImport::fileFormat,
            PortfolioViewResponse.LastImport::transactionCount)
        .containsExactly("CAMT", 3);
  }

  @Test
  void aCarriedForwardOrStaleRateIsMarkedOnTheHeaderHint() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse dkb = createPortfolio(token, "DKB", "EUR");
    seedFxRate("EUR", "CHF", "0.9400000000", today().minusDays(2));

    PortfolioViewResponse carried = getView(token, dkb.id());
    assertThat(carried.conversionRate()).isEqualByComparingTo("0.94");
    assertThat(carried.conversionRateDate()).isEqualTo(today());
    assertThat(carried.conversionRateCarriedForward()).isTrue();
    assertThat(carried.conversionRateStale()).isFalse();

    execute("DELETE FROM fx_rate");
    // Older than app.fx.stale-after (P5D).
    seedFxRate("EUR", "CHF", "0.9300000000", today().minusDays(20));
    PortfolioViewResponse stale = getView(token, dkb.id());
    assertThat(stale.conversionRateCarriedForward()).isTrue();
    assertThat(stale.conversionRateStale()).isTrue();

    PortfolioViewResponse sameCurrency = getView(token, createPortfolio(token, "Bank", "CHF").id());
    assertThat(sameCurrency.conversionRate()).isNull();
    assertThat(sameCurrency.conversionRateCarriedForward()).isFalse();
    assertThat(sameCurrency.conversionRateStale()).isFalse();
  }

  // Every detail the rows carry - stored and derived reconciliation, card dates, identifiers and
  // the last import - is read in a fixed number of statements, however many accounts there are.
  @Test
  void moreAccountsDoNotAddPortfolioViewQueries() throws Exception {
    String token = bootstrapStandardUser();
    PortfolioResponse bank = createPortfolio(token, "Bank", "CHF");
    addDetailedAccounts(token, bank.id(), 0);
    long one = statementsFor(() -> assertThat(getView(token, bank.id()).sections()).hasSize(2));
    for (int i = 1; i <= 5; i++) {
      addDetailedAccounts(token, bank.id(), i);
    }
    long six =
        statementsFor(
            () -> {
              PortfolioViewResponse view = getView(token, bank.id());
              assertThat(view.sections().get(0).accounts())
                  .hasSize(12)
                  .allSatisfy(
                      row ->
                          assertThat(row.reconciliationStatus())
                              .isEqualTo(ReconciliationStatusValues.RECONCILED));
              assertThat(view.sections().get(1).accounts())
                  .hasSize(6)
                  .allSatisfy(row -> assertThat(row.statementDate()).isNotNull());
              assertThat(view.lastImport()).isNotNull();
            });
    assertThat(one).isPositive();
    assertThat(six).isEqualTo(one);
  }

  // One cash account reconciled by a stored result, one compared on the fly (no result yet), and a
  // card with a statement cycle; each cash account with a committed import.
  private void addDetailedAccounts(String token, UUID portfolioId, int index) throws Exception {
    UUID stored = createAccount(token, cash("Stored " + index, portfolioId)).id();
    seedSnapshot(stored, today().minusDays(10), "100.0000", true);
    persistedResult(seedSnapshot(stored, today().minusDays(1), "100.0000", false), "RESOLVED");
    UUID derived = createAccount(token, cash("Derived " + index, portfolioId)).id();
    seedSnapshot(derived, today().minusDays(10), "100.0000", true);
    seedSnapshot(derived, today().minusDays(1), "100.0000", false);
    OffsetDateTime committed = OffsetDateTime.now().minusDays(index + 1L);
    seedBatch(stored, "COMMITTED", "CSV", null, 5, committed, committed);
    seedBatch(derived, "COMMITTED", "CSV", null, 5, committed, committed);
    UUID card =
        createAccount(
                token,
                AccountRequests.account("Card " + index, "CREDIT_CARD", "CHF")
                    .portfolioId(portfolioId)
                    .build())
            .id();
    client(token)
        .put()
        .uri("/api/v1/accounts/" + card + "/statement-config")
        .headers(CurrentVersion.ifMatchForCard(dataSource, card))
        .contentType(MediaType.APPLICATION_JSON)
        .body(new SetStatementConfigRequest(28, 20))
        .exchange()
        .expectStatus()
        .isOk();
  }

  private void seedBatch(
      UUID accountId,
      String status,
      String sourceKind,
      UUID templateId,
      int importedRows,
      OffsetDateTime uploadedAt,
      OffsetDateTime committedAt)
      throws Exception {
    boolean rolledBack = "ROLLED_BACK".equals(status);
    execute(
        "INSERT INTO import_batch (id, workspace_id, account_id, status, source_kind, template_id,"
            + " template_version_used, imported_row_count, uploaded_at, committed_at,"
            + " rolled_back_at, rolled_back_by, rollback_reason)"
            + " SELECT ?, a.workspace_id, a.id, ?, ?, t.id, t.template_version, ?, ?, ?,"
            + (rolledBack
                ? " now(), (SELECT id FROM app_user LIMIT 1), 'test'"
                : " NULL, NULL, NULL")
            + " FROM account a LEFT JOIN import_template t ON t.id = ? WHERE a.id = ?",
        UUID.randomUUID(),
        status,
        sourceKind,
        importedRows,
        uploadedAt,
        committedAt,
        templateId,
        accountId);
  }

  private void persistedResult(UUID snapshotId, String status) throws Exception {
    execute(
        "INSERT INTO reconciliation_result (workspace_id, account_id, snapshot_id, status,"
            + " difference_amount) SELECT workspace_id, account_id, id, ?, 10 FROM account_snapshot"
            + " WHERE id = ?",
        status,
        snapshotId);
  }

  private String reconciliationOf(String token, UUID accountId) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + accountId)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody()
        .reconciliation()
        .status();
  }

  private int accountVersion(UUID accountId) throws Exception {
    return Integer.parseInt(
        queryString("SELECT version::TEXT FROM account WHERE id = ?", accountId));
  }

  private long statementsFor(Runnable action) {
    Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
    statistics.clear();
    action.run();
    return statistics.getPrepareStatementCount();
  }

  // --- Review of #438 ------------------------------------------------------------------------

  @Test
  void thePersonalAssetsPortfolioAlwaysKeepsItsType() throws Exception {
    String token = bootstrapStandardUser();
    // No portfolio given: the account lands in the Personal Assets portfolio.
    UUID personalAssets =
        createAccount(token, AccountRequests.account("Bargeld", "CASH", "CHF").build())
            .portfolioId();

    for (String type : List.of("BANK", "CRYPTO", "MIXED")) {
      putPortfolio(
              token,
              personalAssets,
              Map.<String, Object>of("name", "Personal Assets", "portfolioType", type))
          .isEqualTo(HttpStatus.CONFLICT);
    }
    PortfolioResponse renamed = updatePortfolio(token, personalAssets, "Privat", null);
    assertThat(renamed.name()).isEqualTo("Privat");
    assertThat(renamed.portfolioType()).isEqualTo(PortfolioType.PERSONAL_ASSETS);
    assertThat(renamed.portfolioTypeOverridden()).isFalse();

    PortfolioResponse ordinary = createPortfolio(token, "Yuh", "CHF");
    putPortfolio(
            token,
            ordinary.id(),
            Map.<String, Object>of("name", "Yuh", "portfolioType", "PERSONAL_ASSETS"))
        .isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(typeOf(token, ordinary.id())).isEqualTo(PortfolioType.BANK);
  }

  @Test
  void aPortfolioNameIdentifierAndLogoAreBoundedAndTheLogoIsAnHttpsUrl() {
    String token = bootstrapStandardUser();
    String tooLong = "x".repeat(CreatePortfolioRequest.MAX_NAME_LENGTH + 1);

    for (CreatePortfolioRequest refused :
        List.of(
            new CreatePortfolioRequest(null, tooLong, null, null, null, null, "CHF"),
            new CreatePortfolioRequest(
                null,
                "Yuh",
                null,
                null,
                "x".repeat(CreatePortfolioRequest.MAX_IDENTIFIER_LENGTH + 1),
                null,
                "CHF"),
            new CreatePortfolioRequest(null, "Yuh", null, null, null, "javascript:alert(1)", "CHF"),
            new CreatePortfolioRequest(
                null, "Yuh", null, null, null, "data:image/png;base64,AAAA", "CHF"),
            new CreatePortfolioRequest(
                null, "Yuh", null, null, null, "http://example.com/logo.png", "CHF"),
            new CreatePortfolioRequest(
                null,
                "Yuh",
                null,
                null,
                null,
                "https://example.com/" + "a".repeat(CreatePortfolioRequest.MAX_LOGO_URL_LENGTH),
                "CHF"))) {
      client(token)
          .post()
          .uri("/api/v1/portfolios")
          .contentType(MediaType.APPLICATION_JSON)
          .body(refused)
          .exchange()
          .expectStatus()
          .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    PortfolioResponse created =
        client(token)
            .post()
            .uri("/api/v1/portfolios")
            .contentType(MediaType.APPLICATION_JSON)
            .body(
                new CreatePortfolioRequest(
                    null,
                    "x".repeat(CreatePortfolioRequest.MAX_NAME_LENGTH),
                    null,
                    null,
                    null,
                    "https://example.com/logo.png",
                    "CHF"))
            .exchange()
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(PortfolioResponse.class)
            .returnResult()
            .getResponseBody();
    assertThat(created.logoUrl()).isEqualTo("https://example.com/logo.png");

    putPortfolio(
            token, created.id(), Map.<String, Object>of("name", tooLong, "portfolioType", "BANK"))
        .isEqualTo(HttpStatus.BAD_REQUEST);
    putPortfolio(
            token,
            created.id(),
            Map.<String, Object>of(
                "name", "Yuh", "logoUrl", "javascript:alert(1)", "portfolioType", "BANK"))
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  static Stream<Arguments> accountsOfEveryOtherKind() {
    return Stream.of(
        Arguments.of(
            AccountRequests.account("Mandat", "MANAGED_MANDATE", "CHF"),
            PortfolioSection.DEPOT,
            PortfolioType.PORTFOLIO),
        Arguments.of(
            AccountRequests.account("Bitcoin", "CRYPTO", "CHF"),
            PortfolioSection.CRYPTO,
            PortfolioType.CRYPTO),
        Arguments.of(
            AccountRequests.account("Freizuegigkeit", "VESTED_BENEFITS", "CHF"),
            PortfolioSection.PENSION,
            PortfolioType.PENSION_FUND),
        Arguments.of(
            AccountRequests.account("Riester", "PENSION", "EUR").pensionScheme("DE_RIESTER"),
            PortfolioSection.PENSION,
            PortfolioType.PENSION_FUND),
        Arguments.of(
            AccountRequests.account("Kredit", "LOAN", "CHF")
                .originalPrincipal(new BigDecimal("10000")),
            PortfolioSection.OTHER,
            PortfolioType.MIXED),
        Arguments.of(
            AccountRequests.account("Auto", "CUSTOM_ASSET", "CHF").customAssetType("VEHICLE"),
            PortfolioSection.OTHER,
            PortfolioType.MIXED));
  }

  @ParameterizedTest
  @MethodSource("accountsOfEveryOtherKind")
  void everyKindOfAccountHasItsSectionAndFamily(
      AccountRequests.Builder account, PortfolioSection section, PortfolioType type) {
    String token = bootstrapStandardUser();
    PortfolioResponse portfolio = createPortfolio(token, "Alone", "CHF");
    createAccount(token, account.portfolioId(portfolio.id()).build());

    PortfolioViewResponse view = getView(token, portfolio.id());

    assertThat(view.sections()).extracting(Section::section).containsExactly(section);
    assertThat(view.portfolioType()).isEqualTo(type);
  }

  @Test
  void accountsAddedAtTheSameTimeAreAllCountedInTheSuggestedType() throws Exception {
    String token = bootstrapStandardUser();
    ExecutorService pool = Executors.newFixedThreadPool(2);
    try {
      for (int round = 0; round < 5; round++) {
        PortfolioResponse portfolio = createPortfolio(token, "Race " + round, "CHF");
        CountDownLatch start = new CountDownLatch(1);
        Future<?> cash =
            pool.submit(
                () -> {
                  start.await();
                  return createAccount(token, cash("Konto", portfolio.id()));
                });
        Future<?> depot =
            pool.submit(
                () -> {
                  start.await();
                  return createAccount(
                      token,
                      AccountRequests.account("Depot", "SECURITIES", "CHF")
                          .portfolioId(portfolio.id())
                          .build());
                });
        start.countDown();
        cash.get();
        depot.get();

        // Derived on read, after both committed: both accounts count, whatever order the two
        // requests ran in. A stored type would need a lock for this.
        assertThat(typeOf(token, portfolio.id())).isEqualTo(PortfolioType.MIXED);
      }
    } finally {
      pool.shutdownNow();
    }
  }

  // --- Helpers ---------------------------------------------------------------------------------

  private static CreateAccountRequest cash(String name, UUID portfolioId) {
    return AccountRequests.account(name, "CASH", "CHF").portfolioId(portfolioId).build();
  }

  private static CreateAccountRequest pillar3a(String name, UUID portfolioId) {
    return AccountRequests.account(name, "PENSION", "CHF")
        .portfolioId(portfolioId)
        .pensionScheme("CH_PILLAR_3A")
        .build();
  }

  private PortfolioType typeOf(String token, UUID portfolioId) {
    return getPortfolio(token, portfolioId).getResponseBody().portfolioType();
  }

  private AccountSummaryResponse lifecycle(
      String token, UUID accountId, String action, int version) {
    return client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/" + action)
        .header("If-Match", "\"" + version + "\"")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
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

  private EntityExchangeResult<PortfolioResponse> getPortfolio(String token, UUID portfolioId) {
    return client(token)
        .get()
        .uri("/api/v1/portfolios/" + portfolioId)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(PortfolioResponse.class)
        .returnResult();
  }

  private PortfolioResponse updatePortfolio(
      String token, UUID portfolioId, String name, String portfolioType) {
    int version = getPortfolio(token, portfolioId).getResponseBody().version();
    return client(token)
        .put()
        .uri("/api/v1/portfolios/" + portfolioId)
        .header("If-Match", "\"" + version + "\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new UpdatePortfolioRequest(name, null, null, portfolioType))
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(PortfolioResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private StatusAssertions putPortfolio(String token, UUID portfolioId, Map<String, Object> body) {
    int version = getPortfolio(token, portfolioId).getResponseBody().version();
    return client(token)
        .put()
        .uri("/api/v1/portfolios/" + portfolioId)
        .header("If-Match", "\"" + version + "\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(body)
        .exchange()
        .expectStatus();
  }

  private long deniedPortfolioLookups(UUID portfolioId) throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "SELECT count(*) FROM authorization_denial_log"
                    + " WHERE requested_entity_type = 'Portfolio' AND requested_entity_id = ?")) {
      statement.setObject(1, portfolioId);
      try (ResultSet result = statement.executeQuery()) {
        assertThat(result.next()).isTrue();
        return result.getLong(1);
      }
    }
  }

  private PortfolioViewResponse getView(String token, UUID portfolioId) {
    return client(token)
        .get()
        .uri("/api/v1/portfolios/" + portfolioId + "/view")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(PortfolioViewResponse.class)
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

  private void recordValuation(String token, UUID accountId, String value) {
    client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/valuations")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new CreateCustomAssetValuationRequest(today(), new BigDecimal(value)))
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
  }

  // An opening balance or an observed balance (null: a holdings-only snapshot), in the account's
  // own currency.
  private UUID seedSnapshot(UUID accountId, LocalDate date, String balance, boolean opening)
      throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "INSERT INTO account_snapshot (workspace_id, account_id, snapshot_date, balance,"
                    + " currency, is_opening_balance) SELECT workspace_id, id, ?, ?,"
                    + " native_currency, ? FROM account WHERE id = ? RETURNING id")) {
      statement.setObject(1, date);
      statement.setBigDecimal(2, balance == null ? null : new BigDecimal(balance));
      statement.setBoolean(3, opening);
      statement.setObject(4, accountId);
      try (ResultSet result = statement.executeQuery()) {
        assertThat(result.next()).isTrue();
        return result.getObject(1, UUID.class);
      }
    }
  }

  private void holding(UUID snapshotId) throws Exception {
    holding(snapshotId, null, null, null);
  }

  // #527: the cost basis is in the position's own currency, as a statement prints it.
  private void holding(UUID snapshotId, String value, String currency, String costBasis)
      throws Exception {
    holding(snapshotId, value, currency, costBasis, costBasis == null ? null : currency, null);
  }

  private void holding(
      UUID snapshotId,
      String value,
      String currency,
      String costBasis,
      String costBasisCurrency,
      String costBasisInAccountCurrency)
      throws Exception {
    UUID security = UUID.randomUUID();
    execute(
        "INSERT INTO security (id, synthetic_key, legal_name, display_name, denomination_currency)"
            + " VALUES (?, 'MANUAL-' || ?::TEXT, 'Test ETF', 'Test ETF', 'CHF')",
        security,
        security);
    execute(
        "INSERT INTO snapshot_holding (snapshot_id, security_id, quantity, reported_value,"
            + " reported_currency, reported_cost_basis, reported_cost_basis_currency,"
            + " cost_basis_in_account_currency) VALUES (?, ?, 1, ?, ?, ?, ?, ?)",
        snapshotId,
        security,
        value == null ? null : new BigDecimal(value),
        currency,
        costBasis == null ? null : new BigDecimal(costBasis),
        costBasisCurrency,
        costBasisInAccountCurrency == null ? null : new BigDecimal(costBasisInAccountCurrency));
  }

  // A second workspace, created directly: V19's trigger gives it its Personal Assets portfolio.
  private UUID foreignPortfolio() throws Exception {
    UUID workspace = UUID.randomUUID();
    execute("INSERT INTO workspace (id, name, currency) VALUES (?, 'Other', 'CHF')", workspace);
    return UUID.fromString(
        queryString(
            "SELECT id::TEXT FROM portfolio WHERE workspace_id = ? AND is_personal_assets_default",
            workspace));
  }

  private void seedFxRate(String base, String quote, String rate) {
    seedFxRate(base, quote, rate, today());
  }

  private void seedFxRate(String base, String quote, String rate, LocalDate rateDate) {
    FxRate fxRate = new FxRate();
    fxRate.setBaseCurrency(base);
    fxRate.setQuoteCurrency(quote);
    fxRate.setRateDate(rateDate);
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

  private String queryString(String sql) throws Exception {
    try (Connection connection = dataSource.getConnection();
        Statement statement = connection.createStatement();
        ResultSet result = statement.executeQuery(sql)) {
      assertThat(result.next()).isTrue();
      return result.getString(1);
    }
  }

  private String queryString(String sql, UUID parameter) throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      statement.setObject(1, parameter);
      try (ResultSet result = statement.executeQuery()) {
        assertThat(result.next()).isTrue();
        return result.getString(1);
      }
    }
  }

  // app.business-zone's default: the service's "today" is Zurich's date, not this JVM's.
  private static LocalDate today() {
    return LocalDate.now(ZoneId.of("Europe/Zurich"));
  }

  private String bootstrapStandardUser() {
    return WorkspaceLoginFixtures.bootstrapStandardUser(
            RestTestClient.bindToServer().baseUrl("http://localhost:%d".formatted(port)).build(),
            "admin@example.com",
            "correct-horse-battery-staple",
            "Test Workspace",
            "CHF")
        .accessToken();
  }

  private RestTestClient client(String accessToken) {
    return RestTestClient.bindToServer()
        .baseUrl("http://localhost:%d".formatted(port))
        .defaultHeader("Authorization", "Bearer " + accessToken)
        .build();
  }
}
