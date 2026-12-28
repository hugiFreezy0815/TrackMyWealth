package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.CreatePortfolioRequest;
import com.trackmywealth.backend.dto.CreateTransactionRequest;
import com.trackmywealth.backend.dto.LoginRequest;
import com.trackmywealth.backend.dto.LoginResponse;
import com.trackmywealth.backend.dto.PageResponse;
import com.trackmywealth.backend.dto.PortfolioResponse;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.TransactionResponse;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.testsupport.AccountRequests;
import com.trackmywealth.backend.testsupport.LedgerCleanup;
import com.trackmywealth.backend.testsupport.TransactionRequests;
import com.trackmywealth.backend.testsupport.WorkspaceLoginFixtures;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * US-07-35 (#382), against a real PostgreSQL: {@code GET /api/v1/transactions} lists every
 * transaction of the workspace across its accounts - newest first, paged, filtered and searched -
 * and nothing of another workspace. One test per acceptance criterion of the story, plus the
 * filters' edges.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class WorkspaceTransactionControllerTest {

  private static final String PASSWORD = "correct-horse-battery-staple";
  private static final LocalDate DAY_1 = LocalDate.of(2026, 9, 1);
  private static final LocalDate DAY_2 = LocalDate.of(2026, 9, 2);
  private static final LocalDate DAY_3 = LocalDate.of(2026, 9, 3);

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

  @BeforeEach
  void cleanDatabase() throws Exception {
    try (Connection connection = dataSource.getConnection();
        Statement statement = connection.createStatement()) {
      for (String sql :
          List.of(
              "DELETE FROM settlement_match",
              "DELETE FROM transfer_detection_fx_pending",
              "DELETE FROM transaction_categorization_log",
              "DELETE FROM transaction_category_split",
              LedgerCleanup.DELETE_ALL_TRANSACTIONS,
              "DELETE FROM account_snapshot",
              "DELETE FROM account_credit_card",
              "DELETE FROM account_custom_asset",
              "DELETE FROM account_pension",
              "DELETE FROM account_securities",
              "DELETE FROM account",
              "DELETE FROM admin_audit_log",
              "DELETE FROM user_session",
              "DELETE FROM refresh_token",
              "DELETE FROM authorization_denial_log",
              "DELETE FROM app_user",
              "DELETE FROM workspace_member",
              "DELETE FROM portfolio",
              "DELETE FROM workspace")) {
        statement.execute(sql);
      }
    }
  }

  // --- acceptance criteria -----------------------------------------------------------------------

  @Test
  void withoutFiltersEveryAccountsRowsAppearNewestFirstAndPaged() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    AccountSummaryResponse savings = createAccount(token, "Savings", "SAVINGS", "CHF", null);
    AccountSummaryResponse card = createAccount(token, "Card", "CREDIT_CARD", "CHF", null);
    TransactionResponse oldest = record(token, checking.id(), expense(DAY_1, "-10.00", "Rent"));
    TransactionResponse middle = record(token, savings.id(), expense(DAY_2, "-20.00", "Fee"));
    TransactionResponse newest = record(token, card.id(), purchase(DAY_3, "-30.00", "Bookshop"));

    PageResponse<TransactionResponse> first = list(token, "?size=2");
    PageResponse<TransactionResponse> second = list(token, "?size=2&page=1");

    assertThat(first.content())
        .extracting(TransactionResponse::id)
        .containsExactly(newest.id(), middle.id());
    assertThat(second.content()).extracting(TransactionResponse::id).containsExactly(oldest.id());
    assertThat(first.page().totalElements()).isEqualTo(3);
    assertThat(first.page().totalPages()).isEqualTo(2);
    // One row shape for both lists: the per-account row plus the account's id and name.
    assertThat(first.content())
        .extracting(TransactionResponse::accountId, TransactionResponse::accountName)
        .containsExactly(tuple(card.id(), "Card"), tuple(savings.id(), "Savings"));
    assertThat(perAccount(token, card.id()).content().get(0))
        .usingRecursiveComparison()
        .isEqualTo(first.content().get(0));
  }

  @Test
  void anotherMembersRowsAppearLikeAnyOther() {
    bootstrapStandardUser();
    createStandardUser("anna@example.com");
    createStandardUser("ben@example.com");
    String anna = login("anna@example.com");
    String ben = login("ben@example.com");
    AccountSummaryResponse annas = createAccount(anna, "Anna's account", "CASH", "CHF", null);
    TransactionResponse annasRow = record(anna, annas.id(), expense(DAY_1, "-12.00", "Lunch"));

    assertThat(list(ben, "").content())
        .extracting(TransactionResponse::id)
        .containsExactly(annasRow.id());
  }

  @Test
  void anAccountOrPortfolioOfAnotherWorkspaceMatchesNothingExactlyLikeAnUnknownId()
      throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    record(token, checking.id(), expense(DAY_1, "-10.00", "Rent"));
    UUID foreignAccount = accountInAnotherWorkspace();
    UUID foreignPortfolio =
        (UUID) query("SELECT portfolio_id FROM account WHERE id = ?", foreignAccount);
    insertRow(foreignAccount, DAY_1, "-99.00", "Foreign secret");

    String foreign = list(token, "?accountId=" + foreignAccount).content().toString();
    String unknown = list(token, "?accountId=" + UUID.randomUUID()).content().toString();

    assertThat(foreign).isEqualTo("[]").isEqualTo(unknown);
    assertThat(list(token, "?portfolioId=" + foreignPortfolio).content()).isEmpty();
    // Unfiltered, the other workspace's row is not there either.
    assertThat(list(token, "").content())
        .extracting(TransactionResponse::merchantDescription)
        .containsExactly("Rent");
  }

  @Test
  void uncategorizedListsOnlyRowsInUncategorizedAcrossAccounts() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    AccountSummaryResponse card = createAccount(token, "Card", "CREDIT_CARD", "CHF", null);
    TransactionResponse open1 = record(token, checking.id(), expense(DAY_1, "-1.00", "A"));
    TransactionResponse open2 = record(token, card.id(), purchase(DAY_2, "-2.00", "B"));
    TransactionResponse done = record(token, card.id(), purchase(DAY_3, "-3.00", "C"));
    setCategory(open1.id(), "UNCATEGORIZED");
    setCategory(open2.id(), "UNCATEGORIZED");
    setCategory(done.id(), "SHOPPING");

    assertThat(list(token, "?uncategorized=true").content())
        .extracting(TransactionResponse::id)
        .containsExactly(open2.id(), open1.id());
    assertThat(list(token, "?categoryId=" + defaultCategory("SHOPPING")).content())
        .extracting(TransactionResponse::id)
        .containsExactly(done.id());
  }

  @Test
  void qFindsTheDescriptionOrTheCounterpartyIgnoringCaseAndAccents() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    TransactionResponse byDescription =
        record(token, checking.id(), expense(DAY_1, "-5.00", "MIGROS M-Budget"));
    TransactionResponse byCounterparty =
        record(
            token,
            checking.id(),
            TransactionRequests.withCounterpartyName(
                expense(DAY_2, "-6.00", "Card payment"), "Migros Genossenschaft"));
    TransactionResponse accented =
        record(
            token,
            checking.id(),
            TransactionRequests.withCounterpartyName(
                expense(DAY_3, "-7.00", "Brot"), "Bäckerei Zürich"));
    record(token, checking.id(), expense(DAY_3, "-8.00", "Coop"));

    assertThat(list(token, "?q=migros").content())
        .extracting(TransactionResponse::id)
        .containsExactlyInAnyOrder(byDescription.id(), byCounterparty.id());
    assertThat(list(token, "?q=zurich").content())
        .extracting(TransactionResponse::id)
        .containsExactly(accented.id());
    assertThat(list(token, "?q=BÄCKEREI").content())
        .extracting(TransactionResponse::id)
        .containsExactly(accented.id());
  }

  @Test
  void aSoftDeletedRowIsNotListed() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    TransactionResponse typo = record(token, checking.id(), expense(DAY_1, "-50.00", "Typo"));
    TransactionResponse kept = record(token, checking.id(), expense(DAY_2, "-5.00", "Kept"));

    client(token)
        .delete()
        .uri("/api/v1/accounts/" + checking.id() + "/transactions/" + typo.id())
        .headers(CurrentVersion.ifMatch(dataSource, "transaction", typo.id()))
        .exchange()
        .expectStatus()
        .isOk();

    assertThat(list(token, "").content())
        .extracting(TransactionResponse::id)
        .containsExactly(kept.id());
  }

  // --- filters -----------------------------------------------------------------------------------

  @Test
  void accountAndPortfolioFiltersTakeSeveralValues() {
    String token = bootstrapStandardUser();
    UUID bank = createPortfolio(token, "Bank");
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    AccountSummaryResponse savings = createAccount(token, "Savings", "SAVINGS", "CHF", bank);
    AccountSummaryResponse card = createAccount(token, "Card", "CREDIT_CARD", "CHF", bank);
    TransactionResponse a = record(token, checking.id(), expense(DAY_1, "-1.00", "A"));
    TransactionResponse b = record(token, savings.id(), expense(DAY_2, "-2.00", "B"));
    TransactionResponse c = record(token, card.id(), purchase(DAY_3, "-3.00", "C"));

    assertThat(list(token, "?accountId=" + checking.id() + "&accountId=" + card.id()).content())
        .extracting(TransactionResponse::id)
        .containsExactly(c.id(), a.id());
    assertThat(list(token, "?portfolioId=" + bank).content())
        .extracting(TransactionResponse::id)
        .containsExactly(c.id(), b.id());
    assertThat(list(token, "?portfolioId=" + bank + "&accountId=" + checking.id()).content())
        .as("filters combine with AND")
        .isEmpty();
  }

  @Test
  void sectionListsTheRowsOfEveryAccountThePortfolioViewShowsInIt() throws Exception {
    String token = bootstrapStandardUser();
    UUID bank = createPortfolio(token, "Bank");
    Map<PortfolioSection, List<UUID>> accounts =
        Map.of(
            PortfolioSection.CASH_AND_SAVINGS,
            List.of(
                createAccount(token, "Checking", "CASH", "CHF", null).id(),
                createAccount(token, "Savings", "SAVINGS", "CHF", bank).id()),
            PortfolioSection.PILLAR_3A,
            List.of(createPension(token, "3a", "CH_PILLAR_3A")),
            PortfolioSection.PENSION,
            List.of(createPension(token, "Riester", "DE_RIESTER")),
            PortfolioSection.DEPOT,
            List.of(createAccount(token, "Depot", "SECURITIES", "CHF", bank).id()),
            PortfolioSection.CARDS,
            List.of(createAccount(token, "Card", "CREDIT_CARD", "CHF", null).id()),
            PortfolioSection.PROPERTY_AND_MORTGAGE,
            List.of(createCustomAsset(token, "House", "REAL_ESTATE")),
            PortfolioSection.OTHER,
            List.of(createCustomAsset(token, "Car", "VEHICLE")));
    for (List<UUID> inSection : accounts.values()) {
      for (UUID account : inSection) {
        insertRow(account, DAY_1, "-1.00", "Row");
      }
    }

    accounts.forEach(
        (section, inSection) ->
            assertThat(list(token, "?section=" + section).content())
                .as(section.name())
                .extracting(TransactionResponse::accountId)
                .containsExactlyInAnyOrderElementsOf(inSection));
    PageResponse<TransactionResponse> crypto = list(token, "?section=CRYPTO&size=7&page=2");
    assertThat(crypto.content()).as("a section without accounts").isEmpty();
    assertThat(crypto.page()).isEqualTo(new PageResponse.PageMetadata(2, 7, 0, 0));
  }

  @Test
  void sectionLeavesOutArchivedAccountsWhichStayReachableByAccount() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse open = createAccount(token, "Open", "CASH", "CHF", null);
    AccountSummaryResponse closed = createAccount(token, "Closed", "CASH", "CHF", null);
    insertRow(open.id(), DAY_1, "-1.00", "Open row");
    insertRow(closed.id(), DAY_2, "-2.00", "Closed row");
    archive(token, closed);

    assertThat(list(token, "?section=CASH_AND_SAVINGS").content())
        .extracting(TransactionResponse::merchantDescription)
        .containsExactly("Open row");
    assertThat(list(token, "?section=CASH_AND_SAVINGS&accountId=" + closed.id()).content())
        .as("filters combine with AND")
        .isEmpty();
    assertThat(list(token, "?accountId=" + closed.id()).content())
        .extracting(TransactionResponse::merchantDescription)
        .containsExactly("Closed row");
    assertThat(list(token, "").content()).hasSize(2);
  }

  @Test
  void sectionNeverReachesAnotherWorkspacesAccounts() throws Exception {
    String token = bootstrapStandardUser();
    insertRow(accountInAnotherWorkspace(), DAY_1, "-99.00", "Foreign secret");

    assertThat(list(token, "?section=CASH_AND_SAVINGS").content()).isEmpty();
  }

  @Test
  void typeAndSecurityFiltersFindTheMatchingRowsAcrossAccounts() throws Exception {
    String token = bootstrapStandardUser();
    UUID depotA = createAccount(token, "Depot A", "SECURITIES", "CHF", null).id();
    UUID depotB = createAccount(token, "Depot B", "SECURITIES", "CHF", null).id();
    UUID etf = insertSecurity("ETF");
    UUID share = insertSecurity("Share");
    UUID buy = insertInvestmentRow(depotA, "BUY", DAY_1, etf);
    UUID dividendA = insertInvestmentRow(depotA, "DIVIDEND", DAY_2, etf);
    UUID dividendB = insertInvestmentRow(depotB, "DIVIDEND", DAY_3, share);
    UUID foreignAccount = accountInAnotherWorkspace();
    insertInvestmentRow(foreignAccount, "DIVIDEND", DAY_3, etf);
    insertRow(depotB, DAY_3, "-5.00", "Custody fee");

    assertThat(ids(list(token, "?transactionType=DIVIDEND"))).containsExactly(dividendB, dividendA);
    assertThat(ids(list(token, "?transactionType=BUY&transactionType=DIVIDEND")))
        .containsExactly(dividendB, dividendA, buy);
    assertThat(ids(list(token, "?securityId=" + etf))).containsExactly(dividendA, buy);
    assertThat(ids(list(token, "?securityId=" + etf + "&transactionType=BUY")))
        .containsExactly(buy);
    assertThat(ids(list(token, "?section=DEPOT&securityId=" + share))).containsExactly(dividendB);
    assertThat(ids(list(token, "?section=CARDS&securityId=" + share))).isEmpty();
    assertThat(ids(list(token, "?securityId=" + UUID.randomUUID()))).isEmpty();
  }

  @Test
  void aTypeFilterKeepsAVoidedRowAndItsReversalMarkedAsSuch() throws Exception {
    String token = bootstrapStandardUser();
    UUID checking = createAccount(token, "Checking", "CASH", "CHF", null).id();
    insertRow(checking, DAY_1, "-10.00", "Imported twice");
    UUID imported = list(token, "").content().get(0).id();
    client(token)
        .delete()
        .uri("/api/v1/accounts/" + checking + "/transactions/" + imported + "?reason=Duplicate")
        .headers(CurrentVersion.ifMatch(dataSource, "transaction", imported))
        .exchange()
        .expectStatus()
        .isOk();

    assertThat(list(token, "?transactionType=EXPENSE&section=CASH_AND_SAVINGS").content())
        .hasSize(2)
        .anySatisfy(
            row -> {
              assertThat(row.id()).isEqualTo(imported);
              assertThat(row.voidedAt()).isNotNull();
            })
        .anySatisfy(row -> assertThat(row.replacesTransactionId()).isEqualTo(imported));
  }

  @Test
  void rowsOfTheSameDayAndEntryTimeKeepOneOrderAcrossFilteredPages() throws Exception {
    String token = bootstrapStandardUser();
    UUID depot = createAccount(token, "Depot", "SECURITIES", "CHF", null).id();
    UUID etf = insertSecurity("ETF");
    for (int i = 0; i < 5; i++) {
      insertInvestmentRow(depot, "DIVIDEND", DAY_1, etf);
    }

    for (String filter :
        List.of("section=DEPOT", "transactionType=DIVIDEND", "securityId=" + etf)) {
      List<UUID> whole = ids(list(token, "?" + filter));
      List<UUID> paged = new ArrayList<>();
      for (int page = 0; page < 3; page++) {
        paged.addAll(ids(list(token, "?" + filter + "&size=2&page=" + page)));
      }

      assertThat(whole).as(filter).hasSize(5).doesNotHaveDuplicates();
      assertThat(paged).as(filter).containsExactlyElementsOf(whole);
    }
  }

  @Test
  void dateAmountAndCurrencyFiltersAreInclusiveAndAmountsAreInTheAccountsCurrency() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    TransactionResponse small = record(token, checking.id(), expense(DAY_1, "-10.00", "Small"));
    TransactionResponse large = record(token, checking.id(), expense(DAY_2, "-100.00", "Large"));
    TransactionResponse income = record(token, checking.id(), income(DAY_3, "50.00"));

    assertThat(list(token, "?bookingDateFrom=" + DAY_2 + "&bookingDateTo=" + DAY_3).content())
        .extracting(TransactionResponse::id)
        .containsExactly(income.id(), large.id());
    assertThat(list(token, "?amountMin=-100.00&amountMax=-10.00").content())
        .extracting(TransactionResponse::id)
        .containsExactly(large.id(), small.id());
    assertThat(list(token, "?amountMin=0").content())
        .extracting(TransactionResponse::id)
        .containsExactly(income.id());
    assertThat(list(token, "?currency=CHF").content()).hasSize(3);
    assertThat(list(token, "?currency=EUR").content()).isEmpty();
    assertThat(list(token, "?sort=amount,asc").content())
        .extracting(TransactionResponse::id)
        .containsExactly(large.id(), small.id(), income.id());
  }

  @Test
  void wildcardsInQMatchThemselves() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    TransactionResponse percent = record(token, checking.id(), expense(DAY_1, "-1.00", "100% Bio"));
    record(token, checking.id(), expense(DAY_2, "-2.00", "100 Bio"));
    TransactionResponse underscore =
        record(token, checking.id(), expense(DAY_3, "-3.00", "ref_42"));
    record(token, checking.id(), expense(DAY_3, "-4.00", "refX42"));

    assertThat(list(token, "?q=100%").content())
        .extracting(TransactionResponse::id)
        .containsExactly(percent.id());
    assertThat(list(token, "?q=ref_4").content())
        .extracting(TransactionResponse::id)
        .containsExactly(underscore.id());
    assertThat(list(token, "?q=  ").content()).as("a blank q is no filter").hasSize(4);
    // U+FF05 (fullwidth percent) folds to "%": escaped after folding, it is no wildcard either.
    assertThat(list(token, "?q=100\uFF05").content())
        .extracting(TransactionResponse::id)
        .containsExactly(percent.id());
  }

  @Test
  void qIgnoresSurroundingSpaceAndNeverMatchesAcrossTheTwoFields() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    TransactionResponse migros =
        record(
            token,
            checking.id(),
            TransactionRequests.withCounterpartyName(
                expense(DAY_1, "-5.00", "Einkauf AG"), "Migros"));

    assertThat(list(token, "?q= migros ").content())
        .as("a keyboard's trailing or leading space")
        .extracting(TransactionResponse::id)
        .containsExactly(migros.id());
    assertThat(list(token, "?q=AG Migros").content())
        .as("the end of the description and the start of the counterparty are not one text")
        .isEmpty();
  }

  @Test
  void aBlankSectionOrTypeIsA400InsteadOfTheUnfilteredList() {
    String token = bootstrapStandardUser();

    for (String filter : List.of("section", "transactionType")) {
      for (String query :
          List.of(
              "?" + filter + "=",
              "?" + filter,
              "?" + filter + "=  ",
              "?" + filter + "=&" + filter + "=")) {
        client(token)
            .get()
            .uri("/api/v1/transactions" + query)
            .exchange()
            .expectStatus()
            .isBadRequest()
            .expectBody()
            .jsonPath("$.code")
            .isEqualTo(ProblemCode.VALIDATION_FAILED.name());
      }
    }
  }

  @Test
  void aPageBeyondTheLargestOffsetIsEmptyWithTheUnchangedTotals() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse checking = createAccount(token, "Checking", "CASH", "CHF", null);
    AccountSummaryResponse card = createAccount(token, "Card", "CREDIT_CARD", "CHF", null);
    record(token, checking.id(), expense(DAY_1, "-10.00", "Rent"));
    record(token, card.id(), purchase(DAY_2, "-20.00", "Bookshop"));

    PageResponse<TransactionResponse> all = list(token, "?page=2147483647&size=200");
    PageResponse<TransactionResponse> cards =
        list(token, "?section=CARDS&page=2147483647&size=200");

    assertThat(all.content()).isEmpty();
    assertThat(all.page()).isEqualTo(new PageResponse.PageMetadata(Integer.MAX_VALUE, 200, 2, 1));
    assertThat(cards.content()).isEmpty();
    assertThat(cards.page())
        .as("the totals still follow the filter")
        .isEqualTo(new PageResponse.PageMetadata(Integer.MAX_VALUE, 200, 1, 1));
  }

  @Test
  void aFilterThatCannotMatchByConstructionIsA400() {
    String token = bootstrapStandardUser();
    String tooManyAccounts =
        IntStream.rangeClosed(0, 50)
            .mapToObj(i -> "accountId=" + UUID.randomUUID())
            .collect(Collectors.joining("&", "?", ""));

    for (String query :
        List.of(
            "?amountMin=10&amountMax=5",
            "?bookingDateFrom=" + DAY_3 + "&bookingDateTo=" + DAY_1,
            "?q=" + "x".repeat(101),
            "?currency=chf",
            "?currency=XYZ",
            "?q=a\u001Fb",
            "?section=SAVINGS",
            "?transactionType=dividend",
            "?transactionType=DIVIDEND&transactionType=BONUS",
            "?securityId=not-a-uuid",
            "?" + "transactionType=FEE&".repeat(51),
            tooManyAccounts)) {
      client(token)
          .get()
          .uri("/api/v1/transactions" + query)
          .exchange()
          .expectStatus()
          .isBadRequest();
    }
    client(token)
        .get()
        .uri("/api/v1/transactions?sort=merchantDescription,asc")
        .exchange()
        .expectStatus()
        .isBadRequest()
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo(ProblemCode.INVALID_SORT.name());
  }

  // --- helpers -----------------------------------------------------------------------------------

  private static CreateTransactionRequest expense(LocalDate day, String amount, String text) {
    return cash("EXPENSE", day, amount, text);
  }

  private static CreateTransactionRequest income(LocalDate day, String amount) {
    return cash("INCOME", day, amount, "Salary");
  }

  private static CreateTransactionRequest purchase(LocalDate day, String amount, String text) {
    return cash("CREDIT_CARD_PURCHASE", day, amount, text);
  }

  private static CreateTransactionRequest cash(
      String type, LocalDate day, String amount, String text) {
    return TransactionRequests.cash(
        type, day, new BigDecimal(amount), "CHF", text, null, null, null, null, null, null);
  }

  // The client encodes the URI, so a query is written with its raw characters ("100%", "Ä").
  private PageResponse<TransactionResponse> list(String token, String query) {
    return client(token)
        .get()
        .uri("/api/v1/transactions" + query)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(new ParameterizedTypeReference<PageResponse<TransactionResponse>>() {})
        .returnResult()
        .getResponseBody();
  }

  private PageResponse<TransactionResponse> perAccount(String token, UUID accountId) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + accountId + "/transactions")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(new ParameterizedTypeReference<PageResponse<TransactionResponse>>() {})
        .returnResult()
        .getResponseBody();
  }

  private TransactionResponse record(
      String token, UUID accountId, CreateTransactionRequest request) {
    return client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/transactions")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(TransactionResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private AccountSummaryResponse createAccount(
      String token, String name, String type, String currency, UUID portfolioId) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(AccountRequests.account(name, type, currency).portfolioId(portfolioId).build())
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private UUID createPension(String token, String name, String scheme) {
    return createAccount(
        token, AccountRequests.account(name, "PENSION", "CHF").pensionScheme(scheme));
  }

  private UUID createCustomAsset(String token, String name, String type) {
    return createAccount(
        token, AccountRequests.account(name, "CUSTOM_ASSET", "CHF").customAssetType(type));
  }

  private UUID createAccount(String token, AccountRequests.Builder account) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(account.build())
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody()
        .id();
  }

  private void archive(String token, AccountSummaryResponse account) {
    client(token)
        .post()
        .uri("/api/v1/accounts/" + account.id() + "/archive")
        .headers(CurrentVersion.ifMatch(dataSource, "account", account.id()))
        .exchange()
        .expectStatus()
        .isOk();
  }

  private static List<UUID> ids(PageResponse<TransactionResponse> page) {
    return page.content().stream().map(TransactionResponse::id).toList();
  }

  private UUID createPortfolio(String token, String name) {
    return client(token)
        .post()
        .uri("/api/v1/portfolios")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new CreatePortfolioRequest(null, name, "CH", "BANK", null, null, "CHF"))
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(PortfolioResponse.class)
        .returnResult()
        .getResponseBody()
        .id();
  }

  // The category is an annotation, not a frozen ledger field: set directly so the test does not
  // depend on what automatic categorization picks for a made-up merchant.
  private void setCategory(UUID transactionId, String code) throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement("UPDATE transaction SET category_id = ? WHERE id = ?")) {
      statement.setObject(1, defaultCategory(code));
      statement.setObject(2, transactionId);
      statement.executeUpdate();
    }
  }

  private UUID defaultCategory(String code) {
    return (UUID) query("SELECT id FROM category WHERE workspace_id IS NULL AND code = ?", code);
  }

  // Workspace B, set up directly: this instance's API only ever bootstraps one workspace.
  private UUID accountInAnotherWorkspace() throws Exception {
    UUID workspace = UUID.randomUUID();
    UUID account = UUID.randomUUID();
    try (Connection connection = dataSource.getConnection();
        PreparedStatement insertWorkspace =
            connection.prepareStatement("INSERT INTO workspace (id, name) VALUES (?, 'B')");
        PreparedStatement insertAccount =
            connection.prepareStatement(
                "INSERT INTO account (id, workspace_id, portfolio_id, account_type, name,"
                    + " native_currency) SELECT ?, ?, id, 'CASH', 'B checking', 'CHF'"
                    + " FROM portfolio WHERE workspace_id = ?")) {
      insertWorkspace.setObject(1, workspace);
      insertWorkspace.executeUpdate();
      insertAccount.setObject(1, account);
      insertAccount.setObject(2, workspace);
      insertAccount.setObject(3, workspace);
      insertAccount.executeUpdate();
    }
    return account;
  }

  private void insertRow(UUID accountId, LocalDate day, String amount, String description)
      throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "INSERT INTO transaction (workspace_id, account_id, transaction_type,"
                    + " booking_date, amount, currency, merchant_description, source)"
                    + " SELECT workspace_id, id, 'EXPENSE', ?, ?, 'CHF', ?, 'CSV'"
                    + " FROM account WHERE id = ?")) {
      statement.setObject(1, day);
      statement.setBigDecimal(2, new BigDecimal(amount));
      statement.setString(3, description);
      statement.setObject(4, accountId);
      statement.executeUpdate();
    }
  }

  private UUID insertSecurity(String name) {
    return (UUID)
        query(
            "INSERT INTO security (synthetic_key, legal_name, display_name, denomination_currency)"
                + " VALUES ('MANUAL-' || gen_random_uuid(), ?, 'Test security', 'CHF')"
                + " RETURNING id",
            name);
  }

  // Booked directly, with one entry time for all rows: only the id can order two of the same day.
  private UUID insertInvestmentRow(UUID accountId, String type, LocalDate day, UUID securityId)
      throws Exception {
    boolean trade = "BUY".equals(type);
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "INSERT INTO transaction (workspace_id, account_id, transaction_type,"
                    + " booking_date, amount, currency, security_id, quantity, unit_price, source,"
                    + " created_at) SELECT workspace_id, id, ?, ?, ?, 'CHF', ?, ?, ?, 'CSV',"
                    + " TIMESTAMPTZ '2026-09-05 12:00:00Z' FROM account WHERE id = ?"
                    + " RETURNING id")) {
      statement.setString(1, type);
      statement.setObject(2, day);
      statement.setBigDecimal(3, new BigDecimal(trade ? "-10.00" : "1.00"));
      statement.setObject(4, securityId);
      statement.setBigDecimal(5, trade ? BigDecimal.ONE : null);
      statement.setBigDecimal(6, trade ? BigDecimal.TEN : null);
      statement.setObject(7, accountId);
      try (ResultSet row = statement.executeQuery()) {
        row.next();
        return row.getObject(1, UUID.class);
      }
    }
  }

  private Object query(String sql, Object parameter) {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      statement.setObject(1, parameter);
      try (ResultSet resultSet = statement.executeQuery()) {
        return resultSet.next() ? resultSet.getObject(1) : null;
      }
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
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
            anonymousClient(), "admin@example.com", PASSWORD, "Workspace A", "CHF")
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
