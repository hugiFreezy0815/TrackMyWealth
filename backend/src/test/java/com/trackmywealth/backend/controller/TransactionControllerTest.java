package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.AccountValuation;
import com.trackmywealth.backend.dto.CashFlowResponse;
import com.trackmywealth.backend.dto.CreateCustomAssetValuationRequest;
import com.trackmywealth.backend.dto.CreateSecurityRequest;
import com.trackmywealth.backend.dto.CreateTransactionRequest;
import com.trackmywealth.backend.dto.LoginRequest;
import com.trackmywealth.backend.dto.LoginResponse;
import com.trackmywealth.backend.dto.NetWorthResponse;
import com.trackmywealth.backend.dto.PageResponse;
import com.trackmywealth.backend.dto.PortfolioSummaryResponse;
import com.trackmywealth.backend.dto.SecurityResponse;
import com.trackmywealth.backend.dto.TransactionHistoryEntryResponse;
import com.trackmywealth.backend.dto.TransactionResponse;
import com.trackmywealth.backend.dto.ValueBasisValues;
import com.trackmywealth.backend.entity.FxRate;
import com.trackmywealth.backend.error.ProblemCode;
import com.trackmywealth.backend.repository.FxRateRepository;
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
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Comparator;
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

/**
 * US-09-01: credit-card purchases are individually tracked and roll up as a liability. The DoD's
 * test is {@link #theOutstandingBalanceIsSubtractedFromNetWorthNeverAdded} (records a purchase and
 * asserts both the card balance and workspace net worth); the rest pin the AC edges.
 *
 * <p>The ledger is cash-direction signed: a purchase of CHF 85.00 is sent and stored as {@code
 * -85.00}, and the card's outstanding balance (a {@code LIABILITY}, so a positive "amount owed") is
 * its negated sum.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class TransactionControllerTest {

  private static final String PASSWORD = "correct-horse-battery-staple";
  private static final String CREDIT_CARD_PURCHASE = "CREDIT_CARD_PURCHASE";
  private static final String TEST_CATEGORY_CODE = "US_09_01_TEST_CATEGORY";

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
    // transaction first - it references account/workspace/app_user and must go before its parents.
    // Only this test's own category row is removed: V19 seeds system categories other tests and
    // the app itself rely on.
    try (Connection connection = dataSource.getConnection();
        Statement statement = connection.createStatement()) {
      statement.execute("DELETE FROM fx_rate");
      statement.execute("DELETE FROM transaction_category_split");
      // US-08-01: every categorized row has a log row referencing it.
      statement.execute("DELETE FROM transaction_categorization_log");
      statement.execute(LedgerCleanup.DELETE_ALL_TRANSACTIONS);
      statement.execute("DELETE FROM category WHERE code = '" + TEST_CATEGORY_CODE + "'");
      for (String table :
          List.of(
              "custom_asset_valuation",
              "account_custom_asset",
              "account_credit_card",
              "account_mortgage",
              "account_loan",
              "account_securities",
              "import_batch",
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

  // --- US-07-38 (#480): complete, paged history -----------------------------------------------

  @Test
  void historyPaginatesAllCategoryChangesAndEnforcesSortAndAccountAccess() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    AccountSummaryResponse other = createCashAccount(token);
    UUID id = insertLedgerRow(card.id(), "-17.00", false);
    UUID category = jdbcUuid("SELECT id FROM category WHERE code = ? LIMIT 1", "UNCATEGORIZED");
    UUID actor =
        jdbcUuid(
            "SELECT id FROM app_user WHERE workspace_member_id = ? LIMIT 1",
            jdbcUuid(
                "SELECT id FROM workspace_member WHERE workspace_id = ? LIMIT 1",
                jdbcUuid("SELECT workspace_id FROM account WHERE id = ?", card.id())));
    try (Connection connection = dataSource.getConnection();
        PreparedStatement log =
            connection.prepareStatement(
                "INSERT INTO transaction_categorization_log"
                    + " (transaction_id, category_id, assigned_by, assigned_by_user_id,"
                    + " is_user_override, is_reset) VALUES (?, ?, 'USER', ?, true, false)")) {
      for (int index = 0; index < 120; index++) {
        log.setObject(1, id);
        log.setObject(2, category);
        log.setObject(3, actor);
        log.addBatch();
      }
      log.executeBatch();
    }

    var page =
        client(token)
            .get()
            .uri(
                "/api/v1/accounts/" + card.id() + "/transactions/" + id + "/history?page=0&size=50")
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(
                new ParameterizedTypeReference<PageResponse<TransactionHistoryEntryResponse>>() {})
            .returnResult()
            .getResponseBody();
    assertThat(page.content()).hasSize(50);
    assertThat(page.page().totalElements()).isEqualTo(121);
    assertThat(page.content().get(0).actorDisplayName()).isNotBlank();
    assertThat(page.content())
        .extracting(TransactionHistoryEntryResponse::occurredAt)
        .as("newest first by default")
        .isSortedAccordingTo(Comparator.reverseOrder());
    assertThat(page.content())
        .extracting(TransactionHistoryEntryResponse::kind)
        .containsOnly("CATEGORY_CHANGED");

    PageResponse<TransactionHistoryEntryResponse> last =
        history(token, card.id(), id, "page=2&size=50");
    assertThat(last.content()).hasSize(21);
    assertThat(last.content().get(20).kind()).as("the oldest entry").isEqualTo("CREATED");
    PageResponse<TransactionHistoryEntryResponse> oldestFirst =
        history(token, card.id(), id, "sort=occurredAt,asc&size=10");
    assertThat(oldestFirst.content().get(0).kind()).isEqualTo("CREATED");
    assertThat(oldestFirst.content())
        .extracting(TransactionHistoryEntryResponse::occurredAt)
        .isSortedAccordingTo(Comparator.naturalOrder());

    client(token)
        .get()
        .uri("/api/v1/accounts/" + card.id() + "/transactions/" + id + "/history?sort=amount,asc")
        .exchange()
        .expectStatus()
        .isBadRequest()
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo("INVALID_SORT");

    client(token)
        .get()
        .uri("/api/v1/accounts/" + other.id() + "/transactions/" + id + "/history")
        .exchange()
        .expectStatus()
        .isNotFound();
  }

  @Test
  void historyShowsVoidsRestoresAndCorrectionChain() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    UUID original = insertLedgerRow(card.id(), "-12.00", true);
    UUID replacement = UUID.randomUUID();
    UUID workspace = jdbcUuid("SELECT workspace_id FROM account WHERE id = ?", card.id());
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "INSERT INTO transaction (id, workspace_id, account_id, transaction_type,"
                    + " booking_date, amount, currency, corrects_transaction_id)"
                    + " VALUES (?, ?, ?, 'CREDIT_CARD_PURCHASE', CURRENT_DATE, -12, 'CHF', ?)")) {
      statement.setObject(1, replacement);
      statement.setObject(2, workspace);
      statement.setObject(3, card.id());
      statement.setObject(4, original);
      statement.executeUpdate();
    }

    var page =
        client(token)
            .get()
            .uri("/api/v1/accounts/" + card.id() + "/transactions/" + replacement + "/history")
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(
                new ParameterizedTypeReference<PageResponse<TransactionHistoryEntryResponse>>() {})
            .returnResult()
            .getResponseBody();
    assertThat(page.content())
        .extracting(TransactionHistoryEntryResponse::kind)
        .contains("CORRECTED", "VOIDED", "CREATED");
    assertThat(page.content())
        .filteredOn(entry -> entry.kind().equals("CORRECTED"))
        .extracting(TransactionHistoryEntryResponse::relatedTransactionId)
        .containsExactly(original);
    assertThat(page.content())
        .filteredOn(entry -> entry.kind().equals("VOIDED"))
        .extracting(TransactionHistoryEntryResponse::reason)
        .containsExactly("test");
  }

  private PageResponse<TransactionHistoryEntryResponse> history(
      String token, UUID accountId, UUID transactionId, String query) {
    return client(token)
        .get()
        .uri(
            "/api/v1/accounts/"
                + accountId
                + "/transactions/"
                + transactionId
                + "/history?"
                + query)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(
            new ParameterizedTypeReference<PageResponse<TransactionHistoryEntryResponse>>() {})
        .returnResult()
        .getResponseBody();
  }

  // --- US-07-37 (#479): direct read and list enrichment --------------------------------------

  @Test
  void directReadIncludesPortfolioAndStrongEtagWhileManualProvenanceIsNull() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    TransactionResponse created = recordWithKey(token, card.id(), "-24.00", "manual-detail");

    TransactionResponse read =
        client(token)
            .get()
            .uri("/api/v1/accounts/" + card.id() + "/transactions/" + created.id())
            .exchange()
            .expectStatus()
            .isOk()
            .expectHeader()
            .valueEquals("ETag", "\"" + created.version() + "\"")
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(read.id()).isEqualTo(created.id());
    assertThat(read.accountName()).isEqualTo("Visa Gold");
    assertThat(read.portfolioId()).isEqualTo(card.portfolioId());
    assertThat(read.portfolioName()).isNotBlank();
    assertThat(read.bankTransactionCode()).isNull();
    assertThat(read.importBatch()).isNull();
    assertThat(read.amountInAccountCurrency()).isNull();

    TransactionResponse listed = listTransactions(token, card.id(), "").content().get(0);
    assertThat(listed.portfolioId()).isEqualTo(read.portfolioId());
    assertThat(listed.portfolioName()).isEqualTo(read.portfolioName());
    assertThat(listed.importBatch()).isNull();
  }

  @Test
  void importedCamtCodeAndBatchAreReturnedWithoutRawSourceData() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);
    UUID batch = UUID.randomUUID();
    UUID transactionId = UUID.randomUUID();
    UUID workspace = jdbcUuid("SELECT workspace_id FROM account WHERE id = ?", cash.id());
    try (Connection connection = dataSource.getConnection();
        PreparedStatement insertBatch =
            connection.prepareStatement(
                "INSERT INTO import_batch"
                    + " (id, workspace_id, account_id, source_kind, status)"
                    + " VALUES (?, ?, ?, 'DOCUMENT', 'COMMITTED')");
        PreparedStatement insertTransaction =
            connection.prepareStatement(
                "INSERT INTO transaction"
                    + " (id, workspace_id, account_id, transaction_type, booking_date, amount,"
                    + " currency, source, import_batch_id, raw_source_data, external_id)"
                    + " VALUES (?, ?, ?, 'INCOME', CURRENT_DATE, 42, 'CHF', 'DOCUMENT', ?,"
                    + " CAST(? AS jsonb), ?)")) {
      insertBatch.setObject(1, batch);
      insertBatch.setObject(2, workspace);
      insertBatch.setObject(3, cash.id());
      insertBatch.executeUpdate();
      insertTransaction.setObject(1, transactionId);
      insertTransaction.setObject(2, workspace);
      insertTransaction.setObject(3, cash.id());
      insertTransaction.setObject(4, batch);
      insertTransaction.setString(
          5, "{\"bankTransactionCode\":\"PMNT-CCRD-POSD\",\"cells\":{\"secret\":\"private\"}}");
      insertTransaction.setString(6, "CAMT:NTRY:detail-test");
      insertTransaction.executeUpdate();
    }

    TransactionResponse detail = getTransaction(token, cash.id(), transactionId);
    assertThat(detail.bankTransactionCode()).isEqualTo("PMNT-CCRD-POSD");
    assertThat(detail.importBatch()).isNotNull();
    assertThat(detail.importBatch().id()).isEqualTo(batch);
    assertThat(detail.importBatch().fileFormat()).isEqualTo("CAMT");
    assertThat(detail.importBatch().uploadedAt()).isNotNull();
    assertThat(detail.portfolioId()).isEqualTo(cash.portfolioId());

    byte[] rawJson =
        client(token)
            .get()
            .uri("/api/v1/accounts/" + cash.id() + "/transactions/" + transactionId)
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody()
            .returnResult()
            .getResponseBody();
    assertThat(new String(rawJson, java.nio.charset.StandardCharsets.UTF_8))
        .doesNotContain("private", "rawSourceData", "cells");

    TransactionResponse perAccount = listTransactions(token, cash.id(), "").content().get(0);
    assertThat(perAccount.importBatch().fileFormat()).isEqualTo("CAMT");
    assertThat(perAccount.bankTransactionCode()).isEqualTo("PMNT-CCRD-POSD");

    // The workspace-wide ledger sends the same row shape (AC: both lists carry the new fields).
    TransactionResponse workspaceWide =
        client(token)
            .get()
            .uri("/api/v1/transactions")
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(new ParameterizedTypeReference<PageResponse<TransactionResponse>>() {})
            .returnResult()
            .getResponseBody()
            .content()
            .get(0);
    assertThat(workspaceWide.id()).isEqualTo(transactionId);
    assertThat(workspaceWide.portfolioId()).isEqualTo(detail.portfolioId());
    assertThat(workspaceWide.portfolioName()).isEqualTo(detail.portfolioName());
    assertThat(workspaceWide.bankTransactionCode()).isEqualTo("PMNT-CCRD-POSD");
    assertThat(workspaceWide.importBatch()).isEqualTo(detail.importBatch());
  }

  @Test
  void counterpartyAccountNameAndConvertedCardAmountAreIncluded() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCardWithBillingCurrency(token, "EUR", "EUR");
    AccountSummaryResponse pocket = createCashAccount(token);
    TransactionResponse purchase =
        postTransaction(
                token,
                card.id(),
                foreignPurchase("-50.00", "USD", "Shop", "0.9000000000", null, null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "UPDATE transaction SET counterparty_account_id = ?,"
                    + " is_internal_transfer = true WHERE id = ?")) {
      statement.setObject(1, pocket.id());
      statement.setObject(2, purchase.id());
      assertThat(statement.executeUpdate()).isEqualTo(1);
    }

    TransactionResponse read = getTransaction(token, card.id(), purchase.id());
    assertThat(read.counterpartyAccountId()).isEqualTo(pocket.id());
    assertThat(read.counterpartyAccountName()).isEqualTo("Everyday Checking");
    assertThat(read.amountInAccountCurrency()).isEqualByComparingTo("-45.00");
    assertThat(listTransactions(token, card.id(), "").content().get(0).counterpartyAccountName())
        .isEqualTo("Everyday Checking");
  }

  @Test
  void directReadAllowsVoidsButHidesDeletedAndWrongAccountIds() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    AccountSummaryResponse other = createCashAccount(token);
    UUID voided = insertLedgerRow(card.id(), "-8.00", true);
    TransactionResponse read = getTransaction(token, card.id(), voided);
    assertThat(read.voidedAt()).isNotNull();

    client(token)
        .get()
        .uri("/api/v1/accounts/" + other.id() + "/transactions/" + voided)
        .exchange()
        .expectStatus()
        .isNotFound();

    UUID deleted = insertLedgerRow(card.id(), "-7.00", false);
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "UPDATE transaction SET deleted_at = now(), deleted_by ="
                    + " (SELECT id FROM app_user LIMIT 1) WHERE id = ?")) {
      statement.setObject(1, deleted);
      statement.executeUpdate();
    }
    client(token)
        .get()
        .uri("/api/v1/accounts/" + card.id() + "/transactions/" + deleted)
        .exchange()
        .expectStatus()
        .isNotFound();
  }

  @Test
  void directReadOfAnotherWorkspacesTransactionIsNotFound() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    UUID foreignAccount = accountInAnotherWorkspace();
    UUID foreignTransaction = insertLedgerRow(foreignAccount, "-9.00", false);

    // Neither under one of the caller's own accounts nor under the foreign account itself.
    for (String path :
        List.of(
            "/api/v1/accounts/" + card.id() + "/transactions/" + foreignTransaction,
            "/api/v1/accounts/" + foreignAccount + "/transactions/" + foreignTransaction)) {
      client(token).get().uri(path).exchange().expectStatus().isNotFound();
    }
  }

  // Workspace B, set up directly: this instance's API only ever bootstraps one workspace.
  private UUID accountInAnotherWorkspace() throws Exception {
    UUID workspace = UUID.randomUUID();
    UUID account = UUID.randomUUID();
    try (Connection connection = dataSource.getConnection();
        PreparedStatement insertWorkspace =
            connection.prepareStatement(
                "INSERT INTO workspace (id, name) VALUES (?, 'Workspace B')");
        PreparedStatement insertAccount =
            connection.prepareStatement(
                "INSERT INTO account (id, workspace_id, portfolio_id, account_type,"
                    + " name, native_currency) SELECT ?, ?, id, 'CASH', 'B checking', 'CHF'"
                    + " FROM portfolio WHERE workspace_id = ?")) {
      insertWorkspace.setObject(1, workspace);
      insertWorkspace.executeUpdate();
      insertAccount.setObject(1, account);
      insertAccount.setObject(2, workspace);
      insertAccount.setObject(3, workspace);
      assertThat(insertAccount.executeUpdate()).isEqualTo(1);
    }
    return account;
  }

  private TransactionResponse getTransaction(String token, UUID accountId, UUID transactionId) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + accountId + "/transactions/" + transactionId)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(TransactionResponse.class)
        .returnResult()
        .getResponseBody();
  }

  // --- AC #1: recorded individually, balance reflects it immediately -------------------------

  @Test
  void recordingACardPurchaseCreatesALedgerRowAndTheBalanceReflectsItImmediately() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    TransactionResponse created =
        recordPurchase(token, card.id(), "-85.00", "Migros", "5411")
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.accountId()).isEqualTo(card.id());
    assertThat(created.transactionType()).isEqualTo(CREDIT_CARD_PURCHASE);
    assertThat(created.amount()).isEqualByComparingTo("-85.00");
    assertThat(created.currency()).isEqualTo("CHF");
    assertThat(created.merchantDescription()).isEqualTo("Migros");
    assertThat(created.mcc()).isEqualTo("5411");
    assertThat(created.source()).isEqualTo("MANUAL");
    assertThat(created.bookingDate()).isEqualTo(today());

    AccountValuation balance = balance(token, card.id());
    assertThat(balance.valueKnown()).isTrue();
    assertThat(balance.nature()).isEqualTo("LIABILITY");
    assertThat(balance.currency()).isEqualTo("CHF");
    assertThat(balance.value()).isEqualByComparingTo("85.00");
  }

  @Test
  void severalPurchasesAccumulateIntoTheOutstandingBalanceAndAreListedNewestFirst() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    recordPurchaseOn(token, card.id(), "-85.00", today().minusDays(2));
    recordPurchaseOn(token, card.id(), "-15.50", today());

    assertThat(balance(token, card.id()).value()).isEqualByComparingTo("100.50");

    List<TransactionResponse> listed = listTransactions(token, card.id(), "").content();
    assertThat(listed).extracting(TransactionResponse::amount).hasSize(2);
    assertThat(listed.get(0).amount()).isEqualByComparingTo("-15.50");
    assertThat(listed.get(1).amount()).isEqualByComparingTo("-85.00");
  }

  @Test
  void aPurchaseBookedInTheFutureDoesNotCountUntilItsBookingDate() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    recordPurchaseOn(token, card.id(), "-85.00", today());
    recordPurchaseOn(token, card.id(), "-40.00", today().plusDays(3));

    assertThat(balance(token, card.id()).value()).isEqualByComparingTo("85.00");
  }

  // --- AC #2: liability, subtracted from net worth, never added ------------------------------

  @Test
  void theOutstandingBalanceIsSubtractedFromNetWorthNeverAdded() {
    // DoD: records a purchase, asserts both the card balance and workspace net worth.
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    AccountSummaryResponse asset = createCustomAsset(token);
    recordValuation(token, asset.id(), "1000.00");
    recordPurchaseOn(token, card.id(), "-85.00", today());

    NetWorthResponse netWorth = netWorth(token);

    assertThat(netWorth.currency()).isEqualTo("CHF");
    assertThat(netWorth.totalAssets()).isEqualByComparingTo("1000.00");
    assertThat(netWorth.totalLiabilities()).isEqualByComparingTo("85.00");
    // 1000 - 85, not 1000 + 85.
    assertThat(netWorth.netWorth()).isEqualByComparingTo("915.00");
    assertThat(netWorth.complete()).isTrue();
    assertThat(netWorth.accounts())
        .filteredOn(a -> a.accountId().equals(card.id()))
        .singleElement()
        .satisfies(
            a -> {
              assertThat(a.nature()).isEqualTo("LIABILITY");
              assertThat(a.value()).isEqualByComparingTo("85.00");
            });
  }

  @Test
  void aCardOnItsOwnMakesNetWorthNegative() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    recordPurchaseOn(token, card.id(), "-85.00", today());

    NetWorthResponse netWorth = netWorth(token);

    // FR-INS-SUM-001's rule applies here too: a negative figure is shown, never clamped to zero.
    assertThat(netWorth.netWorth()).isEqualByComparingTo("-85.00");
  }

  @Test
  void theInstitutionSummaryCountsTheCardAsALiabilityToo() {
    // Guards the extraction of value resolution out of PortfolioService: a card under an
    // institution now has a value source, and must show up in its liabilities.
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    recordPurchaseOn(token, card.id(), "-85.00", today());

    PortfolioSummaryResponse summary =
        client(token)
            .get()
            .uri("/api/v1/portfolios/" + card.portfolioId() + "/summary")
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(PortfolioSummaryResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(summary.totalLiabilities()).isEqualByComparingTo("85.00");
    assertThat(summary.totalAssets()).isEqualByComparingTo("0");
    assertThat(summary.netValue()).isEqualByComparingTo("-85.00");
    assertThat(summary.complete()).isTrue();
  }

  // --- Empty ledger ---------------------------------------------------------------------------

  @Test
  void aCardWithNoLedgerHistoryHasAKnownZeroBalance() {
    // Product decision: a card with nothing recorded owes exactly CHF 0 - a known value, so it does
    // not make net worth incomplete.
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    AccountSummaryResponse asset = createCustomAsset(token);
    recordValuation(token, asset.id(), "1000.00");

    AccountValuation balance = balance(token, card.id());
    assertThat(balance.valueKnown()).isTrue();
    assertThat(balance.nature()).isEqualTo("LIABILITY");
    assertThat(balance.value()).isEqualByComparingTo("0");

    NetWorthResponse netWorth = netWorth(token);
    assertThat(netWorth.complete()).isTrue();
    assertThat(netWorth.netWorth()).isEqualByComparingTo("1000.00");
    assertThat(netWorth.totalLiabilities()).isEqualByComparingTo("0");
    assertThat(netWorth.accounts()).extracting(AccountValuation::accountId).contains(card.id());
  }

  @Test
  void aCardWhosePurchasesNetToExactlyZeroIsAKnownZero() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    insertLedgerRow(card.id(), "-50.00", false);
    insertLedgerRow(card.id(), "50.00", false);

    AccountValuation balance = balance(token, card.id());
    assertThat(balance.valueKnown()).isTrue();
    assertThat(balance.value()).isEqualByComparingTo("0");
  }

  // --- Append-only ledger: a void keeps both rows, so both must count ------------------------

  @Test
  void aVoidedPurchaseAndItsReversingEntryNetToZero() {
    // FR-LIF-002: "both records remain in the ledger". Dropping only the voided original would
    // count the +85.00 reversal alone - a balance of -85.00 (a phantom credit) instead of the
    // correct 0; the pair counts as zero together.
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    UUID voided = insertLedgerRow(card.id(), "-85.00", true);
    insertReversalOf(card.id(), "85.00", voided);
    insertLedgerRow(card.id(), "-20.00", false);

    assertThat(balance(token, card.id()).value()).isEqualByComparingTo("20.00");
  }

  // --- AC #3: MCC retained separately from the reporting category ----------------------------

  @Test
  void theMccIsRetainedSeparatelyFromTheReportingCategory() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    TransactionResponse created =
        recordPurchase(token, card.id(), "-85.00", "Migros", "5411")
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    // What EPIC 08's categorization will do: set category_id. It must leave the MCC untouched.
    UUID categoryId = insertTestCategory();
    assignCategory(created.id(), categoryId);

    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "SELECT category_id, raw_source_data ->> 'mcc' AS mcc FROM transaction WHERE id ="
                    + " ?")) {
      statement.setObject(1, created.id());
      try (ResultSet resultSet = statement.executeQuery()) {
        assertThat(resultSet.next()).isTrue();
        assertThat((UUID) resultSet.getObject("category_id")).isEqualTo(categoryId);
        assertThat(resultSet.getString("mcc")).isEqualTo("5411");
      }
    }
    // ...and the API still reports the source MCC after the category was assigned.
    List<TransactionResponse> listed = listTransactions(token, card.id(), "").content();
    assertThat(listed).singleElement().satisfies(t -> assertThat(t.mcc()).isEqualTo("5411"));
  }

  @Test
  void aPurchaseWithoutAnMccStoresNoSourceData() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    TransactionResponse created =
        recordPurchase(token, card.id(), "-85.00", "Kiosk", null)
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.mcc()).isNull();
  }

  // --- Rejections -----------------------------------------------------------------------------

  @Test
  void aNonNegativePurchaseAmountIsRejected() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    recordPurchase(token, card.id(), "85.00", "Migros", null)
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    recordPurchase(token, card.id(), "0.00", "Migros", null)
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
  }

  @Test
  void aPurchaseOnANonCardAccountIsRejectedByTheServiceLayer() {
    // No DB trigger guards transaction.account_id against the account's type (trg_extension_type_
    // guard only fires on the extension tables), so the service check is the only defence.
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    recordPurchase(token, cash.id(), "-85.00", "Migros", null)
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    assertThat(countTransactions(cash.id())).isZero();
  }

  // --- US-09-04: foreign-currency card purchases -----------------------------------------------

  @Test
  void aForeignCurrencyPurchaseWithAnExplicitRateRetainsTheOriginalAmountAndConvertsTheBalance() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token); // billed in CHF
    recordPurchaseOn(token, card.id(), "-30.00", today()); // an ordinary CHF purchase too

    TransactionResponse created =
        postTransaction(
                token,
                card.id(),
                foreignPurchase("-50.00", "EUR", "Hotel", "1.1000000000", null, null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    // AC1: both the original currency/amount and the applied rate are retained as sent.
    assertThat(created.currency()).isEqualTo("EUR");
    assertThat(created.amount()).isEqualByComparingTo("-50.00");
    assertThat(created.fxRateToAccountCurrency()).isEqualByComparingTo("1.1000000000");
    assertThat(created.fxRateEstimated()).isFalse();

    // The CHF-billed amount is derivable from the rate (50.00 * 1.10 = 55.00) - and the card's
    // balance sums the *converted* figure, not the raw EUR amount mixed in with the CHF one
    // (30.00 CHF + 55.00 CHF-equivalent = 85.00, not a nonsensical 30 + 50 = 80).
    assertThat(balance(token, card.id()).value()).isEqualByComparingTo("85.00");
  }

  @Test
  void aDisclosedBilledAmountDerivesTheRateInstead() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    TransactionResponse created =
        postTransaction(
                token, card.id(), foreignPurchase("-50.00", "EUR", "Hotel", null, "-55.00", null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.fxRateToAccountCurrency()).isEqualByComparingTo("1.1000000000");
    assertThat(created.fxRateEstimated()).isFalse();
    assertThat(balance(token, card.id()).value()).isEqualByComparingTo("55.00");
  }

  @Test
  void withNeitherARateNorABilledAmountAGenericDailyRateIsUsedAndFlaggedEstimated() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    seedFxRate("EUR", "CHF", today(), "1.0500000000");

    TransactionResponse created =
        postTransaction(
                token, card.id(), foreignPurchase("-50.00", "EUR", "Hotel", null, null, null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.fxRateToAccountCurrency()).isEqualByComparingTo("1.0500000000");
    assertThat(created.fxRateEstimated()).isTrue(); // PR-011: a generic fallback, not disclosed
    assertThat(balance(token, card.id()).value()).isEqualByComparingTo("52.50");
  }

  @Test
  void withNoDerivableRateAtAllTheRequestIsRejectedNotSilentlyRecordedWithoutOne() {
    // The story's own edge case: never leave fx_rate_to_account_currency null with no indication
    // why. Deliberately no seedFxRate: EUR/CHF has no rate at all to fall back to.
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    postTransaction(token, card.id(), foreignPurchase("-50.00", "EUR", "Hotel", null, null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    assertThat(countTransactions(card.id())).isZero();
  }

  @Test
  void anExplicitRateAndABilledAmountTogetherIsRejectedAsAmbiguous() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    postTransaction(
            token, card.id(), foreignPurchase("-50.00", "EUR", "Hotel", "1.10", "-55.00", null))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
  }

  @Test
  void fxFieldsAreRejectedOnAnOrdinarySameCurrencyPurchase() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    postTransaction(
            token, card.id(), foreignPurchase("-50.00", "CHF", "Migros", "1.10", null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    postTransaction(
            token, card.id(), foreignPurchase("-50.00", "CHF", "Migros", null, null, "2.00"))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
  }

  @Test
  void aDisclosedForeignTransactionFeeIsItsOwnLinkedFeeRowNotFoldedIntoThePurchase() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    TransactionResponse purchase =
        postTransaction(
                token,
                card.id(),
                foreignPurchase("-50.00", "EUR", "Hotel", "1.1000000000", null, "2.50"))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    // The purchase itself carries no fee - it stays exactly the disclosed original amount.
    assertThat(purchase.amount()).isEqualByComparingTo("-50.00");

    List<TransactionResponse> ledger = listTransactions(token, card.id(), "").content();
    assertThat(ledger).hasSize(2);
    TransactionResponse fee =
        ledger.stream().filter(t -> "FEE".equals(t.transactionType())).findFirst().orElseThrow();
    assertThat(fee.amount()).isEqualByComparingTo("-2.50"); // negated: it increases what is owed
    assertThat(fee.currency()).isEqualTo("CHF"); // the card's own billing currency, not EUR
    assertThat(fee.relatedTransactionId()).isEqualTo(purchase.id());

    // Both the converted purchase (55.00) and the fee (2.50) count toward what is owed.
    assertThat(balance(token, card.id()).value()).isEqualByComparingTo("57.50");

    // The story's own purpose - "see the true cost including any FX fee" - means it shows up in
    // spending on its own, not silently folded away: two lines, one per currency (US-09-02's
    // cash-flow view is per-currency, not converted). isEqualByComparingTo, not equals: the DB sum
    // and a literal "50.00" need not share the same BigDecimal scale to be the same value.
    CashFlowResponse cashFlow = cashFlow(token, today().toString().substring(0, 7));
    assertThat(cashFlow.spending()).hasSize(2);
    assertThat(cashFlow.spending())
        .filteredOn(s -> s.currency().equals("EUR"))
        .singleElement()
        .satisfies(s -> assertThat(s.amount()).isEqualByComparingTo("50.00"));
    assertThat(cashFlow.spending())
        .filteredOn(s -> s.currency().equals("CHF"))
        .singleElement()
        .satisfies(s -> assertThat(s.amount()).isEqualByComparingTo("2.50"));
  }

  // --- Review fixes: billing_currency vs nativeCurrency, rounding, overflow, replay -----------

  @Test
  void aCardsBalanceIsInItsBillingCurrencyEvenWhenItDiffersFromNativeCurrency() {
    // Regression: the balance used to be reported as if it were in account.nativeCurrency even
    // when the card's billing_currency (what the ledger is actually converted to) differs.
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCardWithBillingCurrency(token, "USD", "EUR");

    // Matches billing_currency (EUR): domestic from the card's own point of view, so no FX rate
    // is stored at all - exactly the case that used to be silently mislabeled as USD.
    postTransaction(token, card.id(), foreignPurchase("-100.00", "EUR", "Hotel", null, null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    AccountValuation balance = balance(token, card.id());
    assertThat(balance.nativeCurrency()).isEqualTo("EUR"); // billing_currency, not USD
    assertThat(balance.currency()).isEqualTo("EUR");
    assertThat(balance.value()).isEqualByComparingTo("100.00");
  }

  @Test
  void aCardsBalanceNeverCarriesMoreThanFourDecimalPlaces() {
    // Regression: amount (NUMERIC 20,4) * fxRateToAccountCurrency (NUMERIC 20,10) can carry far
    // more than 4 decimal places once summed - the same-currency read path must still round.
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    postTransaction(
            token, card.id(), foreignPurchase("-50.00", "EUR", "Hotel", "1.0345678912", null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    AccountValuation balance = balance(token, card.id());
    assertThat(balance.value()).isEqualByComparingTo("51.7284"); // 50.00 * 1.0345678912, HALF_UP
    assertThat(balance.value().scale()).isLessThanOrEqualTo(4);
  }

  @Test
  void aBilledAmountThatWouldOverflowTheRateColumnIsRejectedNotA500() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    postTransaction(
            token,
            card.id(),
            foreignPurchase("-0.0001", "EUR", "Hotel", null, "-9999999999.9999", null))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    assertThat(countTransactions(card.id())).isZero();
  }

  @Test
  void aReplayWithADifferentBilledAmountIsAConflictNotASilentReplay() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    String key = UUID.randomUUID().toString();
    postTransaction(token, card.id(), foreignPurchaseWithKey("-50.00", "EUR", "-55.00", null, key))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    postTransaction(token, card.id(), foreignPurchaseWithKey("-50.00", "EUR", "-60.00", null, key))
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(countTransactions(card.id())).isEqualTo(1);
  }

  @Test
  void aReplayWithADifferentFeeAmountIsAConflictNotASilentReplay() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    seedFxRate("EUR", "CHF", today(), "1.0500000000"); // neither rate nor billedAmount given below
    String key = UUID.randomUUID().toString();
    postTransaction(token, card.id(), foreignPurchaseWithKey("-50.00", "EUR", null, "2.50", key))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    postTransaction(token, card.id(), foreignPurchaseWithKey("-50.00", "EUR", null, "5.00", key))
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(countTransactions(card.id())).isEqualTo(2); // the original purchase + its fee row
  }

  private CreateTransactionRequest foreignPurchaseWithKey(
      String amount, String currency, String billedAmount, String feeAmount, String externalId) {
    return TransactionRequests.cash(
        CREDIT_CARD_PURCHASE,
        today(),
        new BigDecimal(amount),
        currency,
        null,
        null,
        null,
        externalId,
        null,
        billedAmount == null ? null : new BigDecimal(billedAmount),
        feeAmount == null ? null : new BigDecimal(feeAmount));
  }

  private CashFlowResponse cashFlow(String token, String month) {
    return client(token)
        .get()
        .uri("/api/v1/cash-flow?month=" + month)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(CashFlowResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private CreateTransactionRequest foreignPurchase(
      String amount,
      String currency,
      String merchant,
      String fxRateToAccountCurrency,
      String billedAmount,
      String feeAmount) {
    return TransactionRequests.cash(
        CREDIT_CARD_PURCHASE,
        today(),
        new BigDecimal(amount),
        currency,
        merchant,
        null,
        null,
        null,
        fxRateToAccountCurrency == null ? null : new BigDecimal(fxRateToAccountCurrency),
        billedAmount == null ? null : new BigDecimal(billedAmount),
        feeAmount == null ? null : new BigDecimal(feeAmount));
  }

  @Test
  void anUnsupportedTransactionTypeIsRejected() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    postTransaction(
            token,
            card.id(),
            TransactionRequests.cash(
                "EXPENSE",
                today(),
                new BigDecimal("-5.00"),
                "CHF",
                null,
                null,
                null,
                null,
                null,
                null,
                null))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
  }

  @Test
  void aMalformedMccOrTooPreciseAmountIsABadRequest() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    recordPurchase(token, card.id(), "-85.00", "Migros", "54")
        .expectStatus()
        .isEqualTo(HttpStatus.BAD_REQUEST);
    recordPurchase(token, card.id(), "-85.00", "Migros", "ABCD")
        .expectStatus()
        .isEqualTo(HttpStatus.BAD_REQUEST);
    // Money is NUMERIC(20,4): a fifth decimal would be silently rounded by the DB, not rejected.
    recordPurchase(token, card.id(), "-85.00001", "Migros", null)
        .expectStatus()
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void anArchivedCardRejectsNewPurchases() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    client(token)
        .post()
        .uri("/api/v1/accounts/" + card.id() + "/archive")
        .header("If-Match", "\"" + card.version() + "\"")
        .exchange()
        .expectStatus()
        .isOk();

    recordPurchase(token, card.id(), "-85.00", "Migros", null)
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void anUnknownAccountIsNotFoundOnEveryEndpoint() {
    String token = bootstrapStandardUser();
    UUID unknown = UUID.randomUUID();

    recordPurchase(token, unknown, "-85.00", null, null)
        .expectStatus()
        .isEqualTo(HttpStatus.NOT_FOUND);
    client(token)
        .get()
        .uri("/api/v1/accounts/" + unknown + "/transactions")
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.NOT_FOUND);
    client(token)
        .get()
        .uri("/api/v1/accounts/" + unknown + "/balance")
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.NOT_FOUND);
  }

  @Test
  void theEndpointsRequireAuthentication() {
    anonymousClient()
        .get()
        .uri("/api/v1/net-worth")
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  // --- Authorization (US-03-03) ---------------------------------------------------------------

  @Test
  void anotherMemberSeesAndRecordsOnTheFirstMembersCard() {
    String adminToken = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(adminToken);
    recordPurchaseOn(adminToken, card.id(), "-85.00", today());
    createSecondMember("bob@example.com");
    String bobToken = login("bob@example.com");

    recordPurchase(bobToken, card.id(), "-1.00", null, null)
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    client(bobToken)
        .get()
        .uri("/api/v1/accounts/" + card.id() + "/balance")
        .exchange()
        .expectStatus()
        .isOk();
    assertThat(countTransactions(card.id())).isEqualTo(2);
  }

  @Test
  void anotherMemberListsAndRecordsOnTheCardWithoutAnyGrant() {
    String adminToken = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(adminToken);
    recordPurchaseOn(adminToken, card.id(), "-85.00", today());
    createSecondMember("bob@example.com");
    String bobToken = login("bob@example.com");

    assertThat(balance(bobToken, card.id()).value()).isEqualByComparingTo("85.00");
    client(bobToken)
        .get()
        .uri("/api/v1/accounts/" + card.id() + "/transactions")
        .exchange()
        .expectStatus()
        .isOk();
    recordPurchase(bobToken, card.id(), "-1.00", null, null)
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
  }

  @Test
  void everyMembersNetWorthCoversTheWholeWorkspace() {
    bootstrapStandardUser();
    // The first member is a Standard User: once anyone else joins, the administrator's own
    // membership no longer reaches financial data (FR-TEN-007, AccessControlService).
    createSecondMember("alice@example.com");
    String aliceToken = login("alice@example.com");
    AccountSummaryResponse card = createCard(aliceToken);
    AccountSummaryResponse asset = createCustomAsset(aliceToken);
    recordValuation(aliceToken, asset.id(), "1000.00");
    recordPurchaseOn(aliceToken, card.id(), "-85.00", today());
    createSecondMember("bob@example.com");
    String bobToken = login("bob@example.com");

    NetWorthResponse bobs = netWorth(bobToken);

    assertThat(bobs.accounts())
        .extracting(AccountValuation::accountId)
        .containsExactlyInAnyOrder(card.id(), asset.id());
    assertThat(bobs.netWorth()).isEqualByComparingTo("915.00");
    assertThat(netWorth(aliceToken).netWorth()).isEqualByComparingTo("915.00");
  }

  // --- Idempotent recording (a retried request must not double the debt) ----------------------

  @Test
  void retryingAPurchaseWithTheSameExternalIdReturnsTheOriginalInsteadOfRecordingItTwice() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    String key = UUID.randomUUID().toString();

    TransactionResponse first = recordWithKey(token, card.id(), "-85.00", key);
    TransactionResponse retry = recordWithKey(token, card.id(), "-85.00", key);

    assertThat(first.externalId()).isEqualTo(key);
    assertThat(retry.id()).isEqualTo(first.id());
    assertThat(countTransactions(card.id())).isEqualTo(1);
    assertThat(balance(token, card.id()).value()).isEqualByComparingTo("85.00");
  }

  @Test
  void theSameExternalIdWithDifferentFinancialFieldsIsAConflictNotASilentReplay() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    String key = UUID.randomUUID().toString();
    recordWithKey(token, card.id(), "-85.00", key);

    postTransaction(token, card.id(), purchaseWithKey("-90.00", key))
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(countTransactions(card.id())).isEqualTo(1);
  }

  @Test
  void aReplayStillAnswersAfterTheCardHasBeenArchived() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    String key = UUID.randomUUID().toString();
    TransactionResponse first = recordWithKey(token, card.id(), "-85.00", key);
    client(token)
        .post()
        .uri("/api/v1/accounts/" + card.id() + "/archive")
        .header("If-Match", "\"" + card.version() + "\"")
        .exchange()
        .expectStatus()
        .isOk();

    // The first request succeeded; its retry must not turn into a 409 just because the card was
    // archived in between.
    assertThat(recordWithKey(token, card.id(), "-85.00", key).id()).isEqualTo(first.id());
  }

  @Test
  void anExternalIdIsScopedToItsAccount() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cardA = createCard(token);
    AccountSummaryResponse cardB = createCard(token);
    String key = UUID.randomUUID().toString();

    recordWithKey(token, cardA.id(), "-85.00", key);
    recordWithKey(token, cardB.id(), "-85.00", key);

    assertThat(countTransactions(cardA.id())).isEqualTo(1);
    assertThat(countTransactions(cardB.id())).isEqualTo(1);
  }

  // --- Paging --------------------------------------------------------------------------------

  @Test
  void theTransactionListIsPagedNewestFirstUnlessAWhitelistedSortSaysOtherwise() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    recordPurchaseOn(token, card.id(), "-10.00", today().minusDays(2));
    recordPurchaseOn(token, card.id(), "-20.00", today().minusDays(1));
    recordPurchaseOn(token, card.id(), "-30.00", today());

    PageResponse<TransactionResponse> first = listTransactions(token, card.id(), "?size=2");
    PageResponse<TransactionResponse> second = listTransactions(token, card.id(), "?size=2&page=1");
    // #373: bookingDate is on the whitelist, so the client's direction is honoured.
    PageResponse<TransactionResponse> oldestFirst =
        listTransactions(token, card.id(), "?size=2&sort=bookingDate,asc");

    assertThat(first.page().totalElements()).isEqualTo(3);
    assertThat(first.content())
        .extracting(TransactionResponse::bookingDate)
        .containsExactly(today(), today().minusDays(1));
    assertThat(second.content())
        .extracting(TransactionResponse::bookingDate)
        .containsExactly(today().minusDays(2));
    assertThat(oldestFirst.content())
        .extracting(TransactionResponse::bookingDate)
        .containsExactly(today().minusDays(2), today().minusDays(1));
  }

  // PR #388 review: amount sorts by value in the account's currency, not by the bare number of a
  // booking made in another currency.
  @Test
  void anAmountSortComparesForeignCurrencyBookingsByTheirValueInTheAccountCurrency() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token); // billed in CHF
    recordPurchaseOn(token, card.id(), "-105.00", today());
    // -100 EUR at 1.1 cost the account -110 CHF: more than the CHF purchase, though -100 > -105.
    postTransaction(
            token,
            card.id(),
            foreignPurchase("-100.00", "EUR", "Hotel", "1.1000000000", null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    assertThat(listTransactions(token, card.id(), "?sort=amount,asc").content())
        .extracting(TransactionResponse::currency)
        .containsExactly("EUR", "CHF");
    assertThat(listTransactions(token, card.id(), "?sort=amount,desc").content())
        .extracting(TransactionResponse::currency)
        .containsExactly("CHF", "EUR");
  }

  // PR #388 review: amount (16 integer digits) times the rate (10) can need 26 integer digits; the
  // generated column must hold every product the two columns allow, or the insert itself fails.
  @Test
  void aBookingWhoseValueInTheAccountCurrencyNeedsMoreThanSixteenIntegerDigitsIsStillRecorded() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token); // billed in CHF
    recordPurchaseOn(token, card.id(), "-10.00", today());
    postTransaction(
            token,
            card.id(),
            foreignPurchase(
                "-9999999999999999.9999", "EUR", "Hotel", "9999999999.9999999999", null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    assertThat(listTransactions(token, card.id(), "?sort=amount,asc").content())
        .extracting(TransactionResponse::currency)
        .containsExactly("EUR", "CHF");
  }

  @Test
  void aSortOnAnUnknownPropertyIsA400InvalidSortNotA500() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    recordPurchaseOn(token, card.id(), "-10.00", today());

    client(token)
        .get()
        .uri("/api/v1/accounts/" + card.id() + "/transactions?sort=doesNotExist,asc")
        .exchange()
        .expectStatus()
        .isBadRequest()
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo(ProblemCode.INVALID_SORT.name());
  }

  @Test
  void anMccStoredAsANumberByAnImporterStillReadsBackAsAFourDigitCode() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    insertLedgerRowWithSourceData(card.id(), "-1.00", "{\"mcc\": 742}");
    insertLedgerRowWithSourceData(card.id(), "-2.00", "{\"mcc\": \"5411\"}");
    insertLedgerRowWithSourceData(card.id(), "-3.00", "{\"other\": true}");

    assertThat(listTransactions(token, card.id(), "").content())
        .extracting(TransactionResponse::mcc)
        .containsExactlyInAnyOrder("0742", "5411", null);
  }

  // --- Where a figure came from / how sure it is ---------------------------------------------

  @Test
  void theBalanceSaysWhereItsFigureCameFrom() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    AccountSummaryResponse asset = createCustomAsset(token);
    AccountSummaryResponse cash = createCashAccount(token);
    recordValuation(token, asset.id(), "1000.00");

    assertThat(balance(token, card.id()).valueBasis()).isEqualTo(ValueBasisValues.LEDGER_EMPTY);
    recordPurchaseOn(token, card.id(), "-85.00", today());
    assertThat(balance(token, card.id()).valueBasis()).isEqualTo(ValueBasisValues.LEDGER);
    assertThat(balance(token, asset.id()).valueBasis())
        .isEqualTo(ValueBasisValues.MANUAL_VALUATION);
    // No value source at all: not known, so no basis either.
    AccountValuation unknown = balance(token, cash.id());
    assertThat(unknown.valueKnown()).isFalse();
    assertThat(unknown.valueBasis()).isNull();
  }

  @Test
  void netWorthIsApproximateWhileAnIncludedFigureIsAnAssumptionAndExactOnceItIsMeasured() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);
    AccountSummaryResponse asset = createCustomAsset(token);
    recordValuation(token, asset.id(), "1000.00");

    // An empty card ledger is an assumed zero: known, so complete - but not exact.
    NetWorthResponse assumed = netWorth(token);
    assertThat(assumed.complete()).isTrue();
    assertThat(assumed.approximate()).isTrue();

    recordPurchaseOn(token, card.id(), "-85.00", today());
    NetWorthResponse measured = netWorth(token);
    assertThat(measured.complete()).isTrue();
    assertThat(measured.approximate()).isFalse();
  }

  @Test
  void aLoanCountedAtItsOriginalPrincipalMakesNetWorthApproximate() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse mortgage =
        client(token)
            .post()
            .uri("/api/v1/accounts")
            .contentType(MediaType.APPLICATION_JSON)
            .body(
                AccountRequests.account("Home Mortgage", "MORTGAGE", "CHF")
                    .originalPrincipal(new BigDecimal("500000.00"))
                    .interestRatePercent(new BigDecimal("1.5"))
                    .build())
            .exchange()
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(AccountSummaryResponse.class)
            .returnResult()
            .getResponseBody();

    AccountValuation balance = balance(token, mortgage.id());
    assertThat(balance.valueBasis()).isEqualTo(ValueBasisValues.ORIGINAL_PRINCIPAL);
    NetWorthResponse netWorth = netWorth(token);
    assertThat(netWorth.complete()).isTrue();
    assertThat(netWorth.approximate()).isTrue();
    assertThat(netWorth.totalLiabilities()).isEqualByComparingTo("500000.00");
  }

  // --- Net worth across currencies -----------------------------------------------------------

  @Test
  void aForeignCurrencyCardIsConvertedIntoTheReportingCurrencyInNetWorth() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createAccount(token, "EUR Card", "CREDIT_CARD", "EUR", null);
    recordPurchaseIn(token, card.id(), "-100.00", "EUR");
    seedFxRate("EUR", "CHF", today(), "0.9500000000");

    // The account's own balance stays in its native currency...
    AccountValuation balance = balance(token, card.id());
    assertThat(balance.currency()).isEqualTo("EUR");
    assertThat(balance.value()).isEqualByComparingTo("100.00");

    // ...and net worth converts it into the caller's reporting currency, subtracting it.
    NetWorthResponse netWorth = netWorth(token);
    assertThat(netWorth.currency()).isEqualTo("CHF");
    assertThat(netWorth.totalLiabilities()).isEqualByComparingTo("95.00");
    assertThat(netWorth.netWorth()).isEqualByComparingTo("-95.00");
    assertThat(netWorth.complete()).isTrue();
    assertThat(netWorth.accounts())
        .singleElement()
        .satisfies(
            a -> {
              assertThat(a.conversionRate()).isEqualByComparingTo("0.95");
              assertThat(a.conversionRateCarriedForward()).isFalse();
            });
  }

  @Test
  void aForeignCurrencyCardWithNoFxRateDegradesToUnknownNotAFailedRequest() {
    // The FX-degradation regression (#78) on the new /net-worth path: a missing rate must leave the
    // one account out and flag the figure incomplete - not roll the shared transaction back and
    // 500.
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createAccount(token, "EUR Card", "CREDIT_CARD", "EUR", null);
    AccountSummaryResponse asset = createCustomAsset(token);
    recordValuation(token, asset.id(), "1000.00");
    recordPurchaseIn(token, card.id(), "-100.00", "EUR");
    // Deliberately no seedFxRate: EUR/CHF has no rate at all.

    NetWorthResponse netWorth = netWorth(token);

    assertThat(netWorth.complete()).isFalse();
    assertThat(netWorth.totalLiabilities()).isEqualByComparingTo("0");
    assertThat(netWorth.netWorth()).isEqualByComparingTo("1000.00");
    assertThat(netWorth.accounts())
        .filteredOn(a -> a.accountId().equals(card.id()))
        .singleElement()
        .satisfies(a -> assertThat(a.valueKnown()).isFalse());
  }

  // --- US-07-01: manually recorded cash transactions -------------------------------------------

  @Test
  void aCashExpenseIsRecordedAsManualWithTodaysBookingDateAndNoSecurity() {
    // The story's DoD: a CHF 45.00 expense on a CASH account, end to end through the API and DB.
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    TransactionResponse created =
        postTransaction(token, cash.id(), cashTransaction("EXPENSE", "-45.00", "CHF"))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.transactionType()).isEqualTo("EXPENSE");
    assertThat(created.source()).isEqualTo("MANUAL");
    assertThat(created.bookingDate()).isEqualTo(today());
    assertThat(created.amount()).isEqualByComparingTo("-45.00");
    assertThat(created.fxRateToAccountCurrency()).isNull();
    assertThat(
            jdbcUuid(
                "SELECT id FROM transaction WHERE id = ? AND security_id IS NULL", created.id()))
        .isEqualTo(created.id());

    List<TransactionResponse> listed = listTransactions(token, cash.id(), "").content();
    assertThat(listed).extracting(TransactionResponse::id).containsExactly(created.id());
  }

  // --- US-07-35: the counterparty name ----------------------------------------------------------

  @Test
  void aManualEntryKeepsItsCounterpartyNameApartFromItsDescription() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);
    CreateTransactionRequest groceries =
        TransactionRequests.withCounterpartyName(
            cashTransaction("EXPENSE", "-45.00", "CHF"), "Migros Zürich");

    TransactionResponse created =
        postTransaction(token, cash.id(), groceries)
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.counterpartyName()).isEqualTo("Migros Zürich");
    assertThat(created.merchantDescription()).isNull();
    assertThat(listTransactions(token, cash.id(), "").content())
        .singleElement()
        .extracting(TransactionResponse::counterpartyName)
        .isEqualTo("Migros Zürich");
  }

  @Test
  void aBlankCounterpartyNameIsStoredAsNone() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    TransactionResponse created =
        postTransaction(
                token,
                cash.id(),
                TransactionRequests.withCounterpartyName(
                    cashTransaction("EXPENSE", "-5.00", "CHF"), "   "))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.counterpartyName()).isNull();
  }

  @Test
  void aCounterpartyNameLongerThan255CharactersIsA400NamingTheField() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    postTransaction(
            token,
            cash.id(),
            TransactionRequests.withCounterpartyName(
                cashTransaction("EXPENSE", "-5.00", "CHF"), "x".repeat(256)))
        .expectStatus()
        .isBadRequest()
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo("VALIDATION_FAILED")
        .jsonPath("$.errors[0].field")
        .isEqualTo("counterpartyName");
    assertThat(countTransactions(cash.id())).isZero();
  }

  @Test
  void everyCashTypeIsAcceptedWithItsOwnSignAndRejectedWithTheOpposite() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    for (String outflow : List.of("EXPENSE", "WITHDRAWAL", "FEE", "TAX")) {
      postTransaction(token, cash.id(), cashTransaction(outflow, "10.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
      postTransaction(token, cash.id(), cashTransaction(outflow, "0.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
      postTransaction(token, cash.id(), cashTransaction(outflow, "-10.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.CREATED);
    }
    for (String inflow : List.of("INCOME", "DEPOSIT", "INTEREST", "REFUND")) {
      postTransaction(token, cash.id(), cashTransaction(inflow, "-10.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
      postTransaction(token, cash.id(), cashTransaction(inflow, "0.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
      postTransaction(token, cash.id(), cashTransaction(inflow, "10.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.CREATED);
    }
    assertThat(countTransactions(cash.id())).isEqualTo(8); // only the eight correctly-signed rows
  }

  @Test
  void typesThatBelongToLaterStoriesAreRejectedOnACashAccount() {
    // DEBT_REPAYMENT -> US-10-02; a PENSION_CONTRIBUTION without its pension account is incomplete;
    // BUY/SELL/DIVIDEND need an account that holds positions.
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    for (String type :
        List.of(
            "DEBT_REPAYMENT", "PENSION_CONTRIBUTION", "BUY", "SELL", "DIVIDEND", "NOT_A_TYPE")) {
      postTransaction(token, cash.id(), cashTransaction(type, "-10.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }
    assertThat(countTransactions(cash.id())).isZero();
  }

  @Test
  void aCardAccountRejectsCashTypes() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse card = createCard(token);

    for (String type : List.of("INCOME", "DEPOSIT", "REFUND", "FEE", "TAX", "WITHDRAWAL")) {
      postTransaction(token, card.id(), cashTransaction(type, "-10.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }
    assertThat(countTransactions(card.id())).isZero();
  }

  @Test
  void aForeignCurrencyCashEntryWithAnExplicitRateKeepsTheOriginalAmountAndTheRate() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    TransactionResponse created =
        postTransaction(
                token, cash.id(), foreignCash("EXPENSE", "-50.00", "EUR", "1.0800000000", null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.currency()).isEqualTo("EUR");
    assertThat(created.amount()).isEqualByComparingTo("-50.00");
    assertThat(created.fxRateToAccountCurrency()).isEqualByComparingTo("1.08");
    assertThat(created.fxRateEstimated()).isFalse();
  }

  @Test
  void aDisclosedBilledAmountDerivesTheRateForACashEntryToo() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    TransactionResponse created =
        postTransaction(token, cash.id(), foreignCash("EXPENSE", "-50.00", "EUR", null, "-54.00"))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.fxRateToAccountCurrency()).isEqualByComparingTo("1.08");
    assertThat(created.fxRateEstimated()).isFalse();
  }

  @Test
  void aForeignCurrencyCashEntryWithNoRateFallsBackToTheDailyRateFlaggedEstimated() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);
    seedFxRate("EUR", "CHF", today(), "1.0500000000");

    TransactionResponse created =
        postTransaction(token, cash.id(), foreignCash("INCOME", "20.00", "EUR", null, null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(created.fxRateToAccountCurrency()).isEqualByComparingTo("1.05");
    assertThat(created.fxRateEstimated()).isTrue();
  }

  @Test
  void aForeignCurrencyCashEntryWithNoDerivableRateIsRejectedNotRecordedWithoutOne() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);

    postTransaction(token, cash.id(), foreignCash("EXPENSE", "-50.00", "EUR", null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    assertThat(countTransactions(cash.id())).isZero();
  }

  @Test
  void fxFieldsAndAForeignFeeAreRejectedWhereTheyDoNotApplyToACashEntry() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);
    seedFxRate("EUR", "CHF", today(), "1.0500000000");

    // A rate on a same-currency entry has nothing to convert.
    postTransaction(token, cash.id(), foreignCash("EXPENSE", "-50.00", "CHF", "1.10", null))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    // feeAmount is a card-issuer concept; on a cash account the fee is its own FEE transaction.
    postTransaction(
            token,
            cash.id(),
            TransactionRequests.cash(
                "EXPENSE",
                today(),
                new BigDecimal("-50.00"),
                "EUR",
                null,
                null,
                null,
                null,
                null,
                null,
                new BigDecimal("2.00")))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    assertThat(countTransactions(cash.id())).isZero();
  }

  @Test
  void aCashEntryOnAnArchivedAccountIsRejected() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);
    client(token)
        .post()
        .uri("/api/v1/accounts/" + cash.id() + "/archive")
        .header("If-Match", "\"" + cash.version() + "\"")
        .exchange()
        .expectStatus()
        .is2xxSuccessful();

    postTransaction(token, cash.id(), cashTransaction("EXPENSE", "-5.00", "CHF"))
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void aCashEntryRetriedWithTheSameExternalIdIsRecordedOnce() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);
    CreateTransactionRequest request =
        TransactionRequests.cash(
            "EXPENSE",
            today(),
            new BigDecimal("-45.00"),
            "CHF",
            "Coop",
            null,
            null,
            "key-1",
            null,
            null,
            null);

    UUID first =
        postTransaction(token, cash.id(), request)
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody()
            .id();
    UUID second =
        postTransaction(token, cash.id(), request)
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody()
            .id();

    assertThat(second).isEqualTo(first);
    assertThat(countTransactions(cash.id())).isEqualTo(1);
  }

  @Test
  void anotherMemberRecordsACashEntry() {
    String adminToken = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(adminToken);
    createSecondMember("member@example.com");
    String memberToken = login("member@example.com");

    postTransaction(memberToken, cash.id(), cashTransaction("EXPENSE", "-5.00", "CHF"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    assertThat(countTransactions(cash.id())).isEqualTo(1);
  }

  private CreateTransactionRequest cashTransaction(String type, String amount, String currency) {
    return foreignCash(type, amount, currency, null, null);
  }

  private CreateTransactionRequest foreignCash(
      String type, String amount, String currency, String rate, String billedAmount) {
    return TransactionRequests.cash(
        type,
        today(),
        new BigDecimal(amount),
        currency,
        null,
        null,
        null,
        null,
        rate == null ? null : new BigDecimal(rate),
        billedAmount == null ? null : new BigDecimal(billedAmount),
        null);
  }

  @Test
  void cashExpensesAndTaxCountAsSpendingButInflowsDoNot() {
    // Review finding: EXPENSE/TAX were accepted but missing from SPENDING_TYPES, so a recorded
    // CHF 45 expense showed as 0 spending with no incomplete flag.
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);
    for (CreateTransactionRequest request :
        List.of(
            cashTransaction("EXPENSE", "-45.00", "CHF"),
            cashTransaction("TAX", "-5.00", "CHF"),
            cashTransaction("INCOME", "3000.00", "CHF"),
            cashTransaction("INTEREST", "1.20", "CHF"))) {
      postTransaction(token, cash.id(), request).expectStatus().isEqualTo(HttpStatus.CREATED);
    }

    CashFlowResponse flow = cashFlow(token, YearMonth.from(today()).toString());

    assertThat(flow.spending())
        .singleElement()
        .satisfies(
            s -> {
              assertThat(s.currency()).isEqualTo("CHF");
              assertThat(s.amount()).isEqualByComparingTo("50.00");
            });
    assertThat(flow.complete()).isTrue();
  }

  @Test
  void aCustodianAccountTakesOnlyItsOwnCashMovements() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES", "CHF", null);

    for (String outflow : List.of("WITHDRAWAL", "FEE", "TAX")) {
      postTransaction(token, depot.id(), cashTransaction(outflow, "-10.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.CREATED);
    }
    for (String inflow : List.of("DEPOSIT", "INTEREST")) {
      postTransaction(token, depot.id(), cashTransaction(inflow, "10.00", "CHF"))
          .expectStatus()
          .isEqualTo(HttpStatus.CREATED);
    }
    postTransaction(token, depot.id(), cashTransaction("EXPENSE", "-10.00", "CHF"))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    postTransaction(token, depot.id(), cashTransaction("INCOME", "10.00", "CHF"))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    postTransaction(token, depot.id(), cashTransaction("REFUND", "10.00", "CHF"))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    assertThat(countTransactions(depot.id())).isEqualTo(5);
  }

  @Test
  void aLoanOrPensionTakesNoCashTypesBecauseTheyHaveTheirOwn() {
    // INTEREST is forced positive, which on a liability would move the balance the wrong way;
    // DEBT_REPAYMENT (US-10-02) and PENSION_CONTRIBUTION (US-10-01) are the types for these.
    String token = bootstrapStandardUser();
    AccountSummaryResponse loan = createLoan(token);
    AccountSummaryResponse pension = createPension(token);

    for (AccountSummaryResponse account : List.of(loan, pension)) {
      for (String type : List.of("INTEREST", "EXPENSE", "INCOME", "WITHDRAWAL", "FEE", "TAX")) {
        String amount = List.of("INTEREST", "INCOME").contains(type) ? "10.00" : "-10.00";
        postTransaction(token, account.id(), cashTransaction(type, amount, "CHF"))
            .expectStatus()
            .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
      }
      assertThat(countTransactions(account.id())).isZero();
    }
  }

  // --- US-07-01 part 2: investment transactions ------------------------------------------------
  //
  // These pin the HTTP behaviour end to end. Several rules overlap (a wrong sign usually also
  // breaks the amount formula), so which rule rejects each request is asserted separately, with
  // its message, in TransactionServiceTest.

  @Test
  void aSecurityBuyRecordsQuantityPriceFeeAndItsNetCashImpactEndToEnd() {
    // The story's DoD: BUY 10 shares at CHF 100 with a CHF 5 fee on a depot.
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    LocalDate tradeDate = today().minusDays(2);

    postTransaction(
            token,
            depot.id(),
            investment(
                "BUY",
                "-1005.00",
                "CHF",
                security,
                "10",
                "100",
                "5",
                tradeDate,
                today(),
                null,
                null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    // Read back from the database, not the POST's echo.
    TransactionResponse stored = listTransactions(token, depot.id(), "").content().get(0);
    assertThat(stored.transactionType()).isEqualTo("BUY");
    assertThat(stored.source()).isEqualTo("MANUAL");
    assertThat(stored.securityId()).isEqualTo(security);
    assertThat(stored.quantity()).isEqualByComparingTo("10");
    assertThat(stored.unitPrice()).isEqualByComparingTo("100");
    assertThat(stored.feeAmount()).isEqualByComparingTo("5");
    assertThat(stored.amount()).isEqualByComparingTo("-1005.00");
    // FR-TRX-008: both dates retained distinctly.
    assertThat(stored.tradeDate()).isEqualTo(tradeDate);
    assertThat(stored.settlementDate()).isEqualTo(today());
    assertThat(stored.fxRateToAccountCurrency()).isNull();
    assertThat(stored.grossAmount()).isNull();
    // The fee is part of the trade, not a FEE row of its own.
    assertThat(countTransactions(depot.id())).isEqualTo(1);
  }

  // --- #717: a trade's verified execution time ----------------------------------------------

  // Two trades on one day keep their execution times, at the second, through the contract; an
  // instant is compared as such, whatever offset it was sent or is read back in.
  @Test
  void twoSameDayTradesKeepTheirExecutionTimesEndToEnd() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    LocalDate tradeDate = today().minusDays(2);
    ZoneId zurich = ZoneId.of("Europe/Zurich");
    OffsetDateTime morning = tradeDate.atTime(9, 15, 42).atZone(zurich).toOffsetDateTime();
    OffsetDateTime afternoon = tradeDate.atTime(15, 31, 7).atZone(zurich).toOffsetDateTime();

    postTransaction(
            token,
            depot.id(),
            executedAt(
                investment(
                    "BUY",
                    "-1005.00",
                    "CHF",
                    security,
                    "10",
                    "100",
                    "5",
                    tradeDate,
                    null,
                    null,
                    null),
                morning))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    postTransaction(
            token,
            depot.id(),
            executedAt(
                investment(
                    "SELL", "495.00", "CHF", security, "-5", "100", "5", tradeDate, null, null,
                    null),
                afternoon.withOffsetSameInstant(ZoneOffset.UTC)))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    // A trade from a date-only source has none; its trade date means what it did.
    postTransaction(
            token,
            depot.id(),
            investment(
                "BUY", "-1005.00", "CHF", security, "10", "100", "5", tradeDate, null, null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    List<TransactionResponse> stored = listTransactions(token, depot.id(), "").content();
    assertThat(stored)
        .filteredOn(row -> row.executedAt() != null)
        .extracting(TransactionResponse::transactionType)
        .containsExactlyInAnyOrder("BUY", "SELL");
    assertThat(stored)
        .allSatisfy(row -> assertThat(row.tradeDate()).isEqualTo(tradeDate))
        .anySatisfy(row -> assertThat(row.executedAt()).isAtSameInstantAs(morning))
        .anySatisfy(row -> assertThat(row.executedAt()).isAtSameInstantAs(afternoon))
        .anySatisfy(row -> assertThat(row.executedAt()).isNull());
  }

  @Test
  void anExecutionTimeWithoutAnOffsetIsABadRequest() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    String body =
        "{\"transactionType\":\"BUY\",\"bookingDate\":\"%s\",\"amount\":-1005.00,"
                .formatted(today())
            + "\"currency\":\"CHF\",\"securityId\":\"%s\",\"quantity\":10,".formatted(security)
            + "\"unitPrice\":100,\"feeAmount\":5,\"tradeDate\":\"%s\",".formatted(today())
            + "\"executedAt\":\"%sT09:15:42\"}".formatted(today());

    client(token)
        .post()
        .uri("/api/v1/accounts/" + depot.id() + "/transactions")
        .contentType(MediaType.APPLICATION_JSON)
        .body(body)
        .exchange()
        .expectStatus()
        .isBadRequest();
    assertThat(countTransactions(depot.id())).isZero();
  }

  @Test
  void anExecutionTimeIsOnlyForATradeAndOnItsDay() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    LocalDate tradeDate = today().minusDays(3);
    OffsetDateTime onTheDay = tradeDate.atTime(10, 0).atOffset(ZoneOffset.ofHours(1));

    expectUnprocessable(
        token,
        depot.id(),
        executedAt(dividend("65.00", security, null, null, null, null), onTheDay),
        "tradeDate, settlementDate and executedAt are only valid for a BUY or SELL.");
    // A day before the trade date even at UTC+14, or a day after it even at UTC-12.
    for (OffsetDateTime offTheDay :
        List.of(
            tradeDate.minusDays(1).atTime(9, 59).atOffset(ZoneOffset.UTC),
            tradeDate.plusDays(1).atTime(12, 1).atOffset(ZoneOffset.UTC))) {
      expectUnprocessable(
          token,
          depot.id(),
          executedAt(
              investment(
                  "BUY",
                  "-1005.00",
                  "CHF",
                  security,
                  "10",
                  "100",
                  "5",
                  tradeDate,
                  null,
                  null,
                  null),
              offTheDay),
          "executedAt must fall on tradeDate in the trading venue's time zone.");
    }
    // Without a trade date, on the booking day (today): not after it, nor weeks before it - the
    // cost basis counts such a trade on its booking day.
    for (OffsetDateTime offTheBookingDay :
        List.of(
            today().plusDays(1).atTime(12, 1).atOffset(ZoneOffset.UTC),
            today().minusDays(1).atTime(9, 59).atOffset(ZoneOffset.UTC),
            today().minusWeeks(4).atTime(9, 0).atOffset(ZoneOffset.ofHours(1)))) {
      expectUnprocessable(
          token,
          depot.id(),
          executedAt(
              investment(
                  "BUY", "-1005.00", "CHF", security, "10", "100", "5", null, null, null, null),
              offTheBookingDay),
          "executedAt must fall on bookingDate in the trading venue's time zone; send tradeDate"
              + " when the trade was executed on another day.");
    }

    // The edge of the window is still the trade's day somewhere: UTC+14 and UTC-12.
    for (OffsetDateTime edge :
        List.of(
            tradeDate.minusDays(1).atTime(10, 0).atOffset(ZoneOffset.UTC),
            tradeDate.plusDays(1).atTime(11, 59).atOffset(ZoneOffset.UTC))) {
      postTransaction(
              token,
              depot.id(),
              executedAt(
                  investment(
                      "BUY",
                      "-1005.00",
                      "CHF",
                      security,
                      "10",
                      "100",
                      "5",
                      tradeDate,
                      null,
                      null,
                      null),
                  edge))
          .expectStatus()
          .isEqualTo(HttpStatus.CREATED);
    }
  }

  // The execution time is frozen and part of what an idempotency key identifies: the same instant
  // in another offset is a replay, another instant a conflict.
  @Test
  void aReplayComparesTheExecutionInstant() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    LocalDate tradeDate = today().minusDays(1);
    OffsetDateTime at = tradeDate.atTime(9, 15, 42).atOffset(ZoneOffset.ofHours(1));
    CreateTransactionRequest trade =
        investment(
            "BUY", "-1005.00", "CHF", security, "10", "100", "5", tradeDate, null, null, null);

    postTransaction(token, depot.id(), keyed(executedAt(trade, at), "trade-717"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    postTransaction(
            token,
            depot.id(),
            keyed(executedAt(trade, at.withOffsetSameInstant(ZoneOffset.UTC)), "trade-717"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    postTransaction(token, depot.id(), keyed(executedAt(trade, at.plusSeconds(1)), "trade-717"))
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
    postTransaction(token, depot.id(), keyed(trade, "trade-717"))
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(countTransactions(depot.id())).isEqualTo(1);
  }

  // #743 review: TIMESTAMPTZ keeps microseconds. A time sent with nanoseconds is stored cut to
  // microseconds, so retrying the identical body is a replay, not a conflict, and the answer
  // already shows what a later read returns.
  @Test
  void aRetryOfAnExecutionTimeFinerThanMicrosecondsIsAReplay() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    LocalDate tradeDate = today().minusDays(1);
    String body =
        "{\"transactionType\":\"BUY\",\"bookingDate\":\"%s\",\"amount\":-1005.00,"
                .formatted(today())
            + "\"currency\":\"CHF\",\"securityId\":\"%s\",\"quantity\":10,".formatted(security)
            + "\"unitPrice\":100,\"feeAmount\":5,\"tradeDate\":\"%s\",".formatted(tradeDate)
            + "\"externalId\":\"trade-743\","
            + "\"executedAt\":\"%sT09:15:42.123456789+01:00\"}".formatted(tradeDate);
    OffsetDateTime stored = tradeDate.atTime(8, 15, 42, 123_456_000).atOffset(ZoneOffset.UTC);

    for (int attempt = 0; attempt < 2; attempt++) {
      TransactionResponse response =
          client(token)
              .post()
              .uri("/api/v1/accounts/" + depot.id() + "/transactions")
              .contentType(MediaType.APPLICATION_JSON)
              .body(body)
              .exchange()
              .expectStatus()
              .isEqualTo(HttpStatus.CREATED)
              .expectBody(TransactionResponse.class)
              .returnResult()
              .getResponseBody();
      assertThat(response.executedAt()).isAtSameInstantAs(stored);
    }
    assertThat(countTransactions(depot.id())).isEqualTo(1);
  }

  // #743 review: the API answers an execution time in UTC, on create as on a later read, whatever
  // offset the client sent - the exact string, not only the instant.
  @Test
  void anExecutionTimeIsAnsweredInUtc() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    LocalDate tradeDate = today().minusDays(1);
    OffsetDateTime zurich = tradeDate.atTime(9, 15, 42).atOffset(ZoneOffset.ofHours(1));
    String utc = tradeDate + "T08:15:42Z";

    postTransaction(
            token,
            depot.id(),
            executedAt(
                investment(
                    "BUY",
                    "-1005.00",
                    "CHF",
                    security,
                    "10",
                    "100",
                    "5",
                    tradeDate,
                    null,
                    null,
                    null),
                zurich))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody()
        .jsonPath("$.executedAt")
        .isEqualTo(utc);
    client(token)
        .get()
        .uri("/api/v1/accounts/" + depot.id() + "/transactions")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody()
        .jsonPath("$.content[0].executedAt")
        .isEqualTo(utc);
  }

  @Test
  void aSaleCarriesANegativeQuantityAndItsProceedsNetOfCosts() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    TransactionResponse sale =
        postTransaction(token, depot.id(), trade("SELL", security, "-4", "110", "3", "437.00"))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(sale.quantity()).isEqualByComparingTo("-4");
    assertThat(sale.amount()).isEqualByComparingTo("437.00");
  }

  @Test
  void aSaleWhoseCostsExceedItsProceedsIsRecordedWithItsNegativeOrZeroCashLeg() {
    // Selling a near-worthless remnant: 1 share at 0.50 with a 5.00 fee costs 4.50 in cash.
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    postTransaction(token, depot.id(), trade("SELL", security, "-1", "0.50", "5", "-4.50"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    // Proceeds exactly equal to costs: a zero cash leg.
    postTransaction(token, depot.id(), trade("SELL", security, "-1", "5", "5", "0.00"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    // No rate follows from a zero amount, so a billed amount cannot stand in for one.
    expectUnprocessable(
        token,
        depot.id(),
        foreignTrade("SELL", "0.00", "USD", security, "-1", "5", "5", null, "0.00"),
        "A zero amount implies no rate: give fxRateToAccountCurrency instead of billedAmount.");
    assertThat(countTransactions(depot.id())).isEqualTo(2);
  }

  @Test
  void tradeSignsFollowTheirDirection() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    // The story's edge case: a negative quantity on a BUY.
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", security, "-10", "100", null, "-1000.00"),
        "quantity must be positive for a BUY (e.g. 10): shares enter the position.");
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", security, "10", "100", null, "1000.00"),
        "amount must be negative for a BUY (e.g. -85.00): money leaves the account.");
    expectUnprocessable(
        token,
        depot.id(),
        trade("SELL", security, "4", "110", null, "440.00"),
        "quantity must be negative for a SELL (e.g. -10): shares leave the position.");
    // A sale's sign follows from its figures: -4 x 110 is 440 in, not 440 out.
    expectUnprocessable(
        token,
        depot.id(),
        trade("SELL", security, "-4", "110", null, "-440.00"),
        "amount must equal -(quantity x unitPrice) - feeAmount = 440.0000 within 0.03.");
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", security, "10", "-100", null, "-1000.00"),
        "unitPrice must be positive.");
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", security, "10", "100", "-5", "-995.00"),
        "feeAmount must be a positive magnitude.");
    assertThat(countTransactions(depot.id())).isZero();
  }

  @Test
  void aTradeAmountMustAgreeWithQuantityTimesPriceWithinStatementRounding() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    // 10 x 100 + 5 = 1005, not 1010: a typo, rejected (0.01 + 10 x 0.005 = 0.06 allowed).
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", security, "10", "100", "5", "-1010.00"),
        "amount must equal -(quantity x unitPrice) - feeAmount = -1005.0000 within 0.06.");
    // 3 x 33.3333 = 99.9999, booked as 100.00 on the statement: accepted.
    postTransaction(token, depot.id(), trade("BUY", security, "3", "33.3333", null, "-100.00"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    assertThat(countTransactions(depot.id())).isEqualTo(1);
  }

  @Test
  void aLargeTradeAtARoundedAveragePriceIsAcceptedButATypoIsNot() {
    // Review finding: 25,000 shares at an exact 12.345678, shown as 12.3457. The booked amount is
    // 308,641.95; the shown price gives 308,642.50. A fixed 0.01 rejected this real statement.
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    postTransaction(
            token, depot.id(), trade("BUY", security, "25000", "12.3457", null, "-308641.95"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    // The allowance is 0.01 + 25,000 x 0.00005 = 1.26, so a slip of ten is still caught.
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", security, "25000", "12.3457", null, "-308652.50"),
        "amount must equal -(quantity x unitPrice) - feeAmount = -308642.5000 within 1.26.");
    assertThat(countTransactions(depot.id())).isEqualTo(1);
  }

  @Test
  void aCurrencyWithoutCentsAllowsItsOwnMinorUnit() {
    // A fractional JPY savings-plan buy: 1.2345 x 2,345 = 2,894.9025, booked as 2,895 yen.
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    postTransaction(
            token,
            depot.id(),
            foreignTrade("BUY", "-2895", "JPY", security, "1.2345", "2345", null, "0.0056", null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    expectUnprocessable(
        token,
        depot.id(),
        foreignTrade("BUY", "-2900", "JPY", security, "1.2345", "2345", null, "0.0056", null),
        "amount must equal -(quantity x unitPrice) - feeAmount = -2894.9025 within 1.61725.");
  }

  @Test
  void aTradeNeedsAnExistingSecurityAQuantityAndAPrice() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", null, "10", "100", null, "-1000.00"),
        "securityId is required for a BUY.");
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", UUID.randomUUID(), "10", "100", null, "-1000.00"),
        "does not exist. Create it first with POST /api/v1/securities.");
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", security, null, "100", null, "-1000.00"),
        "quantity and unitPrice are required for a BUY.");
    expectUnprocessable(
        token,
        depot.id(),
        trade("BUY", security, "10", null, null, "-1000.00"),
        "quantity and unitPrice are required for a BUY.");
    assertThat(countTransactions(depot.id())).isZero();
  }

  @Test
  void investmentTypesNeedAnAccountThatHoldsPositionsWhateverItsType() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createCashAccount(token);
    AccountSummaryResponse plainPension = createPension(token);
    AccountSummaryResponse fundPension = createPensionHoldingPositions(token);
    // After the accounts: creating a security needs EDIT on an active account (US-12-01).
    UUID security = createSecurity(token);

    for (AccountSummaryResponse account : List.of(cash, plainPension)) {
      expectUnprocessable(
          token,
          account.id(),
          trade("BUY", security, "10", "100", null, "-1000.00"),
          "BUY can only be recorded on an account that holds positions.");
    }
    // A 3a that holds funds trades like a depot; its contribution limit is about contributions.
    postTransaction(token, fundPension.id(), trade("BUY", security, "10", "100", null, "-1000.00"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
  }

  @Test
  void anotherMemberTradesInTheDepot() {
    String adminToken = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(adminToken, "CHF");
    UUID security = createSecurity(adminToken);
    createSecondMember("member@example.com");
    String memberToken = login("member@example.com");

    postTransaction(memberToken, depot.id(), trade("BUY", security, "10", "100", null, "-1000.00"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
  }

  @Test
  void aDividendKeepsGrossWithheldAndNetDistinguishable() {
    // FR-TAXR-001's example: a gross dividend of 100 with 35% withheld puts 65 in the account.
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    postTransaction(
            token, depot.id(), dividend("65.00", security, "200", "0.50", "100.00", "35.00"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    TransactionResponse stored = listTransactions(token, depot.id(), "").content().get(0);
    assertThat(stored.amount()).isEqualByComparingTo("65.00");
    assertThat(stored.grossAmount()).isEqualByComparingTo("100.00");
    assertThat(stored.taxWithheldAmount()).isEqualByComparingTo("35.00");
    assertThat(stored.netAmount()).isEqualByComparingTo("65.00");
    assertThat(stored.quantity()).isEqualByComparingTo("200");
  }

  @Test
  void aDividendWithoutWithholdingNeedsOnlyItsAmount() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    TransactionResponse recorded =
        postTransaction(token, depot.id(), dividend("42.10", security, null, null, null, null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(recorded.grossAmount()).isNull();
    assertThat(recorded.netAmount()).isNull();
  }

  @Test
  void dividendFiguresThatDoNotReconcileAreRejected() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    // 100 - 30 is 70, not the 65 received.
    expectUnprocessable(
        token,
        depot.id(),
        dividend("65.00", security, null, null, "100.00", "30.00"),
        "grossAmount minus taxWithheldAmount (70.00) must equal amount, the net cash received.");
    expectUnprocessable(
        token,
        depot.id(),
        dividend("65.00", security, null, null, "100.00", null),
        "grossAmount and taxWithheldAmount must be given together.");
    expectUnprocessable(
        token,
        depot.id(),
        dividend("65.00", security, null, null, null, "35.00"),
        "grossAmount and taxWithheldAmount must be given together.");
    // 60 - (-5) is 65, but a withholding is never negative.
    expectUnprocessable(
        token,
        depot.id(),
        dividend("65.00", security, null, null, "60.00", "-5.00"),
        "taxWithheldAmount cannot be negative.");
    // 200 x 0.50 = 100 gross, but 65 arrived and no withholding was stated.
    expectUnprocessable(
        token,
        depot.id(),
        dividend("65.00", security, "200", "0.50", null, null),
        "quantity x unitPrice (100.0000) must equal the gross dividend within 1.01; if tax was withheld, give grossAmount and taxWithheldAmount.");
    expectUnprocessable(
        token,
        depot.id(),
        dividend("65.00", security, "-200", null, null, null),
        "quantity must be positive for a DIVIDEND: the shares entitled.");
    expectUnprocessable(
        token,
        depot.id(),
        dividend("65.00", security, "200", "0", null, null),
        "unitPrice must be positive.");
    expectUnprocessable(
        token,
        depot.id(),
        dividend("-65.00", security, null, null, null, null),
        "amount must be positive for a DIVIDEND (e.g. 45.00): money enters the account.");
    expectUnprocessable(
        token,
        depot.id(),
        dividend("65.00", null, null, null, null, null),
        "securityId is required for a DIVIDEND.");
    // A dividend has no trade or settlement date, nor a trade's fee.
    expectUnprocessable(
        token,
        depot.id(),
        investment(
            "DIVIDEND", "65.00", "CHF", security, null, null, null, today(), null, null, null),
        "tradeDate, settlementDate and executedAt are only valid for a BUY or SELL.");
    expectUnprocessable(
        token,
        depot.id(),
        investment(
            "DIVIDEND", "65.00", "CHF", security, null, null, null, null, today(), null, null),
        "tradeDate, settlementDate and executedAt are only valid for a BUY or SELL.");
    expectUnprocessable(
        token,
        depot.id(),
        investment("DIVIDEND", "65.00", "CHF", security, null, null, "1", null, null, null, null),
        "feeAmount is only valid on a BUY or SELL, or a foreign-currency card purchase; record a FEE transaction instead.");
    assertThat(countTransactions(depot.id())).isZero();
  }

  @Test
  void investmentFieldsAreRejectedOnEveryOtherType() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    expectUnprocessable(
        token,
        depot.id(),
        investment("DEPOSIT", "100.00", "CHF", security, null, null, null, null, null, null, null),
        "securityId, quantity, unitPrice, tradeDate, settlementDate, executedAt, grossAmount and taxWithheldAmount are only valid for BUY, DIVIDEND, SELL.");
    expectUnprocessable(
        token,
        depot.id(),
        investment("FEE", "-5.00", "CHF", null, "10", null, null, null, null, null, null),
        "securityId, quantity, unitPrice, tradeDate, settlementDate, executedAt, grossAmount and taxWithheldAmount are only valid for BUY, DIVIDEND, SELL.");
    expectUnprocessable(
        token,
        depot.id(),
        investment(
            "INTEREST", "65.00", "CHF", null, null, null, null, null, null, "100.00", "35.00"),
        "securityId, quantity, unitPrice, tradeDate, settlementDate, executedAt, grossAmount and taxWithheldAmount are only valid for BUY, DIVIDEND, SELL.");
    // A trade's fee travels on the trade; a standalone fee is its own FEE row, without feeAmount.
    expectUnprocessable(
        token,
        depot.id(),
        investment("FEE", "-5.00", "CHF", null, null, null, "5", null, null, null, null),
        "feeAmount is only valid on a BUY or SELL, or a foreign-currency card purchase; record a FEE transaction instead.");
    // Gross and withheld belong to a dividend, not a trade.
    expectUnprocessable(
        token,
        depot.id(),
        investment(
            "BUY", "-1000.00", "CHF", security, "10", "100", null, null, null, "1000.00", "0"),
        "grossAmount and taxWithheldAmount are only valid for a DIVIDEND.");
    assertThat(countTransactions(depot.id())).isZero();
  }

  @Test
  void tradeSettlementAndBookingDatesAreOrdered() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    expectUnprocessable(
        token,
        depot.id(),
        investment(
            "BUY",
            "-1000.00",
            "CHF",
            security,
            "10",
            "100",
            null,
            today(),
            today().minusDays(1),
            null,
            null),
        "settlementDate cannot be before tradeDate.");
    // Booked today, traded tomorrow: the cash cannot be booked before the trade happened.
    expectUnprocessable(
        token,
        depot.id(),
        investment(
            "BUY",
            "-1000.00",
            "CHF",
            security,
            "10",
            "100",
            null,
            today().plusDays(1),
            null,
            null,
            null),
        "tradeDate cannot be after bookingDate: a trade's cash is booked on or after its trade date.");
    // Traded two days before booking and settling on the booking day: the ordinary case.
    postTransaction(
            token,
            depot.id(),
            investment(
                "BUY",
                "-1000.00",
                "CHF",
                security,
                "10",
                "100",
                null,
                today().minusDays(2),
                today(),
                null,
                null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
  }

  @Test
  void aForeignCurrencyBuyKeepsTheTradeCurrencyAndTheBrokersRate() {
    // A CHF depot whose cash is also held in USD: the trade stays in USD; the rate is the one the
    // broker disclosed, not an estimate, and the fee stays on the trade.
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    TransactionResponse bought =
        postTransaction(
                token,
                depot.id(),
                foreignTrade("BUY", "-1005.00", "USD", security, "10", "100", "5", "0.9", null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(bought.currency()).isEqualTo("USD");
    assertThat(bought.amount()).isEqualByComparingTo("-1005.00");
    assertThat(bought.fxRateToAccountCurrency()).isEqualByComparingTo("0.9");
    assertThat(bought.fxRateEstimated()).isFalse();
    assertThat(bought.feeAmount()).isEqualByComparingTo("5");
    assertThat(countTransactions(depot.id())).isEqualTo(1);
  }

  @Test
  void aForeignCurrencyTradeWithoutADisclosedRateFallsBackToTheDailyRateFlaggedEstimated() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    seedFxRate("USD", "CHF", today(), "0.88");

    TransactionResponse bought =
        postTransaction(
                token,
                depot.id(),
                investment(
                    "BUY", "-1000.00", "USD", security, "10", "100", null, null, null, null, null))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(bought.fxRateToAccountCurrency()).isEqualByComparingTo("0.88");
    assertThat(bought.fxRateEstimated()).isTrue();
  }

  @Test
  void aRetriedTradeIsRecordedOnceAndTheSameKeyForADifferentTradeIsAConflict() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    UUID otherSecurity = createSecurity(token, "US0378331005");
    String key = UUID.randomUUID().toString();
    CreateTransactionRequest original =
        keyed(
            investment(
                "BUY",
                "-1005.00",
                "CHF",
                security,
                "10",
                "100",
                "5",
                today().minusDays(1),
                today(),
                null,
                null),
            key);

    for (int attempt = 0; attempt < 2; attempt++) {
      postTransaction(token, depot.id(), original).expectStatus().isEqualTo(HttpStatus.CREATED);
    }
    assertThat(countTransactions(depot.id())).isEqualTo(1);

    // Each variant differs from the recorded trade in exactly one frozen field. The replay check
    // runs before validation, so a variant need not be a valid trade on its own.
    List<CreateTransactionRequest> differentTrades =
        List.of(
            investment(
                "BUY",
                "-1005.00",
                "CHF",
                security,
                "20",
                "100",
                "5",
                today().minusDays(1),
                today(),
                null,
                null),
            investment(
                "BUY",
                "-1005.00",
                "CHF",
                otherSecurity,
                "10",
                "100",
                "5",
                today().minusDays(1),
                today(),
                null,
                null),
            investment(
                "BUY",
                "-1005.00",
                "CHF",
                security,
                "10",
                "100.5",
                "5",
                today().minusDays(1),
                today(),
                null,
                null),
            investment(
                "BUY",
                "-1005.00",
                "CHF",
                security,
                "10",
                "100",
                "6",
                today().minusDays(1),
                today(),
                null,
                null),
            investment(
                "BUY",
                "-1005.00",
                "CHF",
                security,
                "10",
                "100",
                "5",
                today().minusDays(2),
                today(),
                null,
                null),
            investment(
                "BUY",
                "-1005.00",
                "CHF",
                security,
                "10",
                "100",
                "5",
                today().minusDays(1),
                null,
                null,
                null));
    for (CreateTransactionRequest different : differentTrades) {
      postTransaction(token, depot.id(), keyed(different, key))
          .expectStatus()
          .isEqualTo(HttpStatus.CONFLICT);
    }
    assertThat(countTransactions(depot.id())).isEqualTo(1);
  }

  @Test
  void aRetriedDividendWithDifferentWithholdingIsAConflict() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    String key = UUID.randomUUID().toString();

    postTransaction(
            token,
            depot.id(),
            keyed(dividend("65.00", security, null, null, "100.00", "35.00"), key))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    postTransaction(
            token,
            depot.id(),
            keyed(dividend("65.00", security, null, null, "100.00", "35.00"), key))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    // Same net cash, but a different gross and withholding: another advice.
    postTransaction(
            token,
            depot.id(),
            keyed(dividend("65.00", security, null, null, "90.00", "25.00"), key))
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(countTransactions(depot.id())).isEqualTo(1);
  }

  @Test
  void tradesAndDividendsAreNotSpending() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    postTransaction(token, depot.id(), trade("BUY", security, "10", "100", "5", "-1005.00"))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
    postTransaction(token, depot.id(), dividend("20.00", security, null, null, null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);

    assertThat(cashFlow(token, YearMonth.from(today()).toString()).spending()).isEmpty();
  }

  // --- V36: the schema holds the same shape for every writer ------------------------------------

  @Test
  void theSchemaRejectsMalformedInvestmentRowsFromAnyWriter() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);

    assertSchemaRejects(
        "transaction_trade_shape",
        depot.id(),
        "'BUY', CURRENT_DATE, -1000, NULL, 10, 100, NULL, NULL, NULL, NULL, NULL",
        null);
    assertSchemaRejects(
        "transaction_trade_quantity_sign",
        depot.id(),
        "'BUY', CURRENT_DATE, -1000, ?, -10, 100, NULL, NULL, NULL, NULL, NULL",
        security);
    assertSchemaRejects(
        "transaction_trade_quantity_sign",
        depot.id(),
        "'SELL', CURRENT_DATE, 1000, ?, 10, 100, NULL, NULL, NULL, NULL, NULL",
        security);
    assertSchemaRejects(
        "transaction_price_and_fee_are_magnitudes",
        depot.id(),
        "'BUY', CURRENT_DATE, -995, ?, 10, 100, -5, NULL, NULL, NULL, NULL",
        security);
    assertSchemaRejects(
        "transaction_trade_dates_ordered",
        depot.id(),
        "'BUY', CURRENT_DATE, -1000, ?, 10, 100, NULL, CURRENT_DATE + 1, NULL, NULL, NULL",
        security);
    assertSchemaRejects(
        "transaction_dividend_shape",
        depot.id(),
        "'DIVIDEND', CURRENT_DATE, 65, ?, NULL, NULL, NULL, CURRENT_DATE, NULL, NULL, NULL",
        security);
    assertSchemaRejects(
        "transaction_dividend_sign",
        depot.id(),
        "'DIVIDEND', CURRENT_DATE, -65, ?, NULL, NULL, NULL, NULL, NULL, NULL, NULL",
        security);
    assertSchemaRejects(
        "transaction_withholding_reconciles",
        depot.id(),
        "'DIVIDEND', CURRENT_DATE, 65, ?, NULL, NULL, NULL, NULL, 100, 30, 65",
        security);
    assertSchemaRejects(
        "transaction_cash_and_card_carry_no_investment_fields",
        depot.id(),
        "'DEPOSIT', CURRENT_DATE, 100, ?, NULL, NULL, NULL, NULL, NULL, NULL, NULL",
        security);
    assertThat(countTransactions(depot.id())).isZero();
  }

  @Test
  void aReversingRowMirrorsTheSignsOfTheTradeItReverses() throws Exception {
    // FR-LIF-002: the (not yet built) void path inserts the same type with amounts negated and
    // replaces_transaction_id set. V36's sign rules must not block it; its shape rules still hold.
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createDepot(token, "CHF");
    UUID security = createSecurity(token);
    UUID original =
        postTransaction(token, depot.id(), trade("BUY", security, "10", "100", "5", "-1005.00"))
            .expectStatus()
            .isEqualTo(HttpStatus.CREATED)
            .expectBody(TransactionResponse.class)
            .returnResult()
            .getResponseBody()
            .id();
    UUID workspaceId = jdbcUuid("SELECT workspace_id FROM account WHERE id = ?", depot.id());

    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "INSERT INTO transaction (workspace_id, account_id, transaction_type,"
                    + " booking_date, amount, currency, security_id, quantity, unit_price,"
                    + " fee_amount, replaces_transaction_id) VALUES (?, ?, 'BUY', CURRENT_DATE,"
                    + " 1005, 'CHF', ?, -10, 100, 5, ?)")) {
      statement.setObject(1, workspaceId);
      statement.setObject(2, depot.id());
      statement.setObject(3, security);
      statement.setObject(4, original);
      assertThat(statement.executeUpdate()).isEqualTo(1);
    }
    assertThat(countTransactions(depot.id())).isEqualTo(2);
  }

  private AccountSummaryResponse createDepot(String token, String currency) {
    return createAccount(token, "Depot", "SECURITIES", currency, null);
  }

  private AccountSummaryResponse createPensionHoldingPositions(String token) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            AccountRequests.account("VIAC 3a", "PENSION", "CHF")
                .holdsPositions(true)
                .pensionScheme("CH_PILLAR_3A")
                .build())
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
  }

  // The story's own ISIN. The master is shared, so a later test finds the same record (200).
  private UUID createSecurity(String token) {
    return createSecurity(token, "IE00B4L5Y983");
  }

  private UUID createSecurity(String token, String isin) {
    return client(token)
        .post()
        .uri("/api/v1/securities")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new CreateSecurityRequest(
                isin, "iShares Core MSCI World", "USD", "ETF", "EQUITY", null, null, null, null))
        .exchange()
        .expectStatus()
        .is2xxSuccessful()
        .expectBody(SecurityResponse.class)
        .returnResult()
        .getResponseBody()
        .id();
  }

  private CreateTransactionRequest trade(
      String type,
      UUID securityId,
      String quantity,
      String unitPrice,
      String feeAmount,
      String amount) {
    return investment(
        type, amount, "CHF", securityId, quantity, unitPrice, feeAmount, null, null, null, null);
  }

  private CreateTransactionRequest tradeWithKey(
      UUID securityId, String quantity, String amount, String externalId) {
    return new CreateTransactionRequest(
        "BUY",
        today(),
        new BigDecimal(amount),
        "CHF",
        null,
        null,
        null,
        externalId,
        null,
        null,
        null,
        securityId,
        new BigDecimal(quantity),
        new BigDecimal("100"),
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null);
  }

  private CreateTransactionRequest investment(
      String type,
      String amount,
      String currency,
      UUID securityId,
      String quantity,
      String unitPrice,
      String feeAmount,
      LocalDate tradeDate,
      LocalDate settlementDate,
      String grossAmount,
      String taxWithheldAmount) {
    return new CreateTransactionRequest(
        type,
        today(),
        new BigDecimal(amount),
        currency,
        null,
        null,
        null,
        null,
        null,
        null,
        decimal(feeAmount),
        securityId,
        decimal(quantity),
        decimal(unitPrice),
        tradeDate,
        settlementDate,
        decimal(grossAmount),
        decimal(taxWithheldAmount),
        null,
        null,
        null,
        null);
  }

  private CreateTransactionRequest dividend(
      String amount,
      UUID securityId,
      String quantity,
      String unitPrice,
      String grossAmount,
      String taxWithheldAmount) {
    return investment(
        "DIVIDEND",
        amount,
        "CHF",
        securityId,
        quantity,
        unitPrice,
        null,
        null,
        null,
        grossAmount,
        taxWithheldAmount);
  }

  // A trade in a currency other than the account's, with the broker's rate or billed amount.
  private CreateTransactionRequest foreignTrade(
      String type,
      String amount,
      String currency,
      UUID securityId,
      String quantity,
      String unitPrice,
      String feeAmount,
      String fxRate,
      String billedAmount) {
    return new CreateTransactionRequest(
        type,
        today(),
        new BigDecimal(amount),
        currency,
        null,
        null,
        null,
        null,
        decimal(fxRate),
        decimal(billedAmount),
        decimal(feeAmount),
        securityId,
        decimal(quantity),
        decimal(unitPrice),
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null);
  }

  // The same request under an idempotency key.
  private static CreateTransactionRequest keyed(CreateTransactionRequest request, String key) {
    return new CreateTransactionRequest(
        request.transactionType(),
        request.bookingDate(),
        request.amount(),
        request.currency(),
        request.merchantDescription(),
        request.mcc(),
        request.notes(),
        key,
        request.fxRateToAccountCurrency(),
        request.billedAmount(),
        request.feeAmount(),
        request.securityId(),
        request.quantity(),
        request.unitPrice(),
        request.tradeDate(),
        request.settlementDate(),
        request.grossAmount(),
        request.taxWithheldAmount(),
        null,
        null,
        null,
        request.executedAt());
  }

  // The same request with the broker's execution time (#717).
  private static CreateTransactionRequest executedAt(
      CreateTransactionRequest request, OffsetDateTime executedAt) {
    return new CreateTransactionRequest(
        request.transactionType(),
        request.bookingDate(),
        request.amount(),
        request.currency(),
        request.merchantDescription(),
        request.mcc(),
        request.notes(),
        request.externalId(),
        request.fxRateToAccountCurrency(),
        request.billedAmount(),
        request.feeAmount(),
        request.securityId(),
        request.quantity(),
        request.unitPrice(),
        request.tradeDate(),
        request.settlementDate(),
        request.grossAmount(),
        request.taxWithheldAmount(),
        request.counterpartyAccountId(),
        request.counterpartyAmount(),
        request.counterpartyName(),
        executedAt);
  }

  // A 422 and nothing recorded, rejected by the rule whose message the body's detail carries
  // (#175): several rules overlap, so the status alone would not say which one fired. Matched by
  // containment only so a message naming a generated id can be given without it.
  private void expectUnprocessable(
      String token, UUID accountId, CreateTransactionRequest request, String expectedDetail) {
    int before = countTransactions(accountId);
    postTransaction(token, accountId, request)
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo("UNPROCESSABLE")
        .jsonPath("$.detail")
        .value(String.class, detail -> assertThat(detail).contains(expectedDetail));
    assertThat(countTransactions(accountId)).isEqualTo(before);
  }

  // Inserts a ledger row directly, bypassing TransactionService as another writer would, and
  // expects V36's named check constraint to refuse it. valuesAfterAccount lists, in order:
  // transaction_type, booking_date, amount, security_id, quantity, unit_price, fee_amount,
  // trade_date, gross_amount, tax_withheld_amount, net_amount; a "?" takes securityId.
  private void assertSchemaRejects(
      String constraint, UUID accountId, String valuesAfterAccount, UUID securityId) {
    UUID workspaceId = jdbcUuid("SELECT workspace_id FROM account WHERE id = ?", accountId);
    String sql =
        "INSERT INTO transaction (workspace_id, account_id, transaction_type, booking_date,"
            + " amount, security_id, quantity, unit_price, fee_amount, trade_date, gross_amount,"
            + " tax_withheld_amount, net_amount, currency) VALUES (?, ?, "
            + valuesAfterAccount
            + ", 'CHF')";
    assertThatThrownBy(
            () -> {
              try (Connection connection = dataSource.getConnection();
                  PreparedStatement statement = connection.prepareStatement(sql)) {
                statement.setObject(1, workspaceId);
                statement.setObject(2, accountId);
                if (valuesAfterAccount.contains("?")) {
                  statement.setObject(3, securityId);
                }
                statement.executeUpdate();
              }
            })
        .as(constraint)
        .hasMessageContaining("\"" + constraint + "\"");
  }

  private static BigDecimal decimal(String value) {
    return value == null ? null : new BigDecimal(value);
  }

  // --- helpers ---------------------------------------------------------------------------------

  private RestTestClient.ResponseSpec recordPurchase(
      String token, UUID accountId, String amount, String merchant, String mcc) {
    return postTransaction(
        token,
        accountId,
        TransactionRequests.cash(
            CREDIT_CARD_PURCHASE,
            today(),
            new BigDecimal(amount),
            "CHF",
            merchant,
            mcc,
            null,
            null,
            null,
            null,
            null));
  }

  private void recordPurchaseOn(String token, UUID accountId, String amount, LocalDate date) {
    postTransaction(
            token,
            accountId,
            TransactionRequests.cash(
                CREDIT_CARD_PURCHASE,
                date,
                new BigDecimal(amount),
                "CHF",
                null,
                null,
                null,
                null,
                null,
                null,
                null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
  }

  private RestTestClient.ResponseSpec postTransaction(
      String token, UUID accountId, CreateTransactionRequest request) {
    return client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/transactions")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange();
  }

  private AccountValuation balance(String token, UUID accountId) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + accountId + "/balance")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(AccountValuation.class)
        .returnResult()
        .getResponseBody();
  }

  private NetWorthResponse netWorth(String token) {
    return client(token)
        .get()
        .uri("/api/v1/net-worth")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(NetWorthResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private AccountSummaryResponse createCard(String token) {
    return createAccount(token, "Visa Gold", "CREDIT_CARD", null);
  }

  // US-09-04: a card whose billing_currency is set independently of its nativeCurrency
  // (CreateAccountRequest lets the two legitimately differ).
  private AccountSummaryResponse createCardWithBillingCurrency(
      String token, String nativeCurrency, String billingCurrency) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            AccountRequests.account("Business Card", "CREDIT_CARD", nativeCurrency)
                .billingCurrency(billingCurrency)
                .build())
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private AccountSummaryResponse createCashAccount(String token) {
    return createAccount(token, "Everyday Checking", "CASH", null);
  }

  private AccountSummaryResponse createLoan(String token) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            AccountRequests.account("Car Loan", "LOAN", "CHF")
                .originalPrincipal(new BigDecimal("10000"))
                .build())
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private AccountSummaryResponse createPension(String token) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            AccountRequests.account("Pillar 3a", "PENSION", "CHF")
                .pensionScheme("CH_PILLAR_3A")
                .build())
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private AccountSummaryResponse createCustomAsset(String token) {
    return createAccount(token, "Vintage Car", "CUSTOM_ASSET", "VEHICLE");
  }

  private AccountSummaryResponse createAccount(
      String token, String name, String accountType, String customAssetType) {
    return createAccount(token, name, accountType, "CHF", customAssetType);
  }

  private AccountSummaryResponse createAccount(
      String token, String name, String accountType, String currency, String customAssetType) {
    return client(token)
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            AccountRequests.account(name, accountType, currency)
                .customAssetType(customAssetType)
                .build())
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

  private UUID createSecondMember(String email) {
    return WorkspaceLoginFixtures.addMember(dataSource, "admin@example.com", email, PASSWORD);
  }

  // The zone app.business-zone defaults to: what the service treats as "today", so a test's own
  // idea of today must not depend on the machine's zone (CI runs in UTC, a laptop in CET).
  private static LocalDate today() {
    return LocalDate.now(ZoneId.of("Europe/Zurich"));
  }

  private CreateTransactionRequest purchaseWithKey(String amount, String externalId) {
    return TransactionRequests.cash(
        CREDIT_CARD_PURCHASE,
        today(),
        new BigDecimal(amount),
        "CHF",
        null,
        null,
        null,
        externalId,
        null,
        null,
        null);
  }

  private TransactionResponse recordWithKey(
      String token, UUID accountId, String amount, String externalId) {
    return postTransaction(token, accountId, purchaseWithKey(amount, externalId))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(TransactionResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private void recordPurchaseIn(String token, UUID accountId, String amount, String currency) {
    postTransaction(
            token,
            accountId,
            TransactionRequests.cash(
                CREDIT_CARD_PURCHASE,
                today(),
                new BigDecimal(amount),
                currency,
                null,
                null,
                null,
                null,
                null,
                null,
                null))
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
  }

  private PageResponse<TransactionResponse> listTransactions(
      String token, UUID accountId, String query) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + accountId + "/transactions" + query)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(new ParameterizedTypeReference<PageResponse<TransactionResponse>>() {})
        .returnResult()
        .getResponseBody();
  }

  // Only the two members of Spring Data's page JSON these tests read; the rest is ignored.
  @JsonIgnoreProperties(ignoreUnknown = true)
  private void seedFxRate(String base, String quote, LocalDate date, String rate) {
    FxRate fxRate = new FxRate();
    fxRate.setBaseCurrency(base);
    fxRate.setQuoteCurrency(quote);
    fxRate.setRateDate(date);
    fxRate.setRate(new BigDecimal(rate));
    fxRate.setSource("ECB"); // app.fx.default-source
    fxRateRepository.save(fxRate);
  }

  // A ledger row whose raw_source_data is whatever an importer (EPIC 07) might have written.
  private void insertLedgerRowWithSourceData(UUID accountId, String amount, String sourceJson) {
    UUID workspaceId = jdbcUuid("SELECT workspace_id FROM account WHERE id = ?", accountId);
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "INSERT INTO transaction (workspace_id, account_id, transaction_type, booking_date,"
                    + " amount, currency, raw_source_data) VALUES (?, ?, 'CREDIT_CARD_PURCHASE',"
                    + " CURRENT_DATE, ?, 'CHF', CAST(? AS jsonb))")) {
      statement.setObject(1, workspaceId);
      statement.setObject(2, accountId);
      statement.setBigDecimal(3, new BigDecimal(amount));
      statement.setString(4, sourceJson);
      statement.executeUpdate();
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  // Direct ledger inserts, the way US-07-02's void path leaves the table: a voided original keeps
  // its financial fields and gets voided_at and a reason (V39 requires one), and the reversing row
  // (insertReversalOf) is a new row of the opposite sign linked by replaces_transaction_id.
  private UUID insertLedgerRow(UUID accountId, String amount, boolean voided) {
    UUID id = UUID.randomUUID();
    UUID workspaceId = jdbcUuid("SELECT workspace_id FROM account WHERE id = ?", accountId);
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "INSERT INTO transaction (id, workspace_id, account_id, transaction_type,"
                    + " booking_date, amount, currency, voided_at, void_reason) VALUES (?, ?, ?,"
                    + " 'CREDIT_CARD_PURCHASE', CURRENT_DATE, ?, 'CHF', CASE WHEN ? THEN now() END,"
                    + " CASE WHEN ? THEN 'test' END)")) {
      statement.setObject(1, id);
      statement.setObject(2, workspaceId);
      statement.setObject(3, accountId);
      statement.setBigDecimal(4, new BigDecimal(amount));
      statement.setBoolean(5, voided);
      statement.setBoolean(6, voided);
      statement.executeUpdate();
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
    return id;
  }

  private void insertReversalOf(UUID accountId, String amount, UUID originalId) {
    UUID workspaceId = jdbcUuid("SELECT workspace_id FROM account WHERE id = ?", accountId);
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "INSERT INTO transaction (workspace_id, account_id, transaction_type, booking_date,"
                    + " amount, currency, replaces_transaction_id) VALUES (?, ?,"
                    + " 'CREDIT_CARD_PURCHASE', CURRENT_DATE, ?, 'CHF', ?)")) {
      statement.setObject(1, workspaceId);
      statement.setObject(2, accountId);
      statement.setBigDecimal(3, new BigDecimal(amount));
      statement.setObject(4, originalId);
      statement.executeUpdate();
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  private UUID insertTestCategory() throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                // A shared category, so a system default (V46: workspace_id IS NULL iff TRUE).
                "INSERT INTO category (code, name_en, name_de, is_system_default) VALUES (?,"
                    + " 'Groceries test', 'Lebensmittel test', TRUE) RETURNING id")) {
      statement.setString(1, TEST_CATEGORY_CODE);
      try (ResultSet resultSet = statement.executeQuery()) {
        resultSet.next();
        return (UUID) resultSet.getObject("id");
      }
    }
  }

  private void assignCategory(UUID transactionId, UUID categoryId) throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement("UPDATE transaction SET category_id = ? WHERE id = ?")) {
      statement.setObject(1, categoryId);
      statement.setObject(2, transactionId);
      assertThat(statement.executeUpdate()).isEqualTo(1);
    }
  }

  private int countTransactions(UUID accountId) {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement("SELECT count(*) FROM transaction WHERE account_id = ?")) {
      statement.setObject(1, accountId);
      try (ResultSet resultSet = statement.executeQuery()) {
        resultSet.next();
        return resultSet.getInt(1);
      }
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
  }

  private UUID jdbcUuid(String sql, Object parameter) {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      statement.setObject(1, parameter);
      try (ResultSet resultSet = statement.executeQuery()) {
        assertThat(resultSet.next()).as(sql).isTrue();
        return (UUID) resultSet.getObject(1);
      }
    } catch (Exception e) {
      throw new IllegalStateException(e);
    }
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
