package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.AccountSnapshotResponse;
import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.CreateSecurityRequest;
import com.trackmywealth.backend.dto.CreateTransactionRequest;
import com.trackmywealth.backend.dto.DataCheckKind;
import com.trackmywealth.backend.dto.DataCheckResponse;
import com.trackmywealth.backend.dto.DataCheckSeverity;
import com.trackmywealth.backend.dto.DataChecksResponse;
import com.trackmywealth.backend.dto.LoginRequest;
import com.trackmywealth.backend.dto.LoginResponse;
import com.trackmywealth.backend.dto.OpeningBalanceRequest;
import com.trackmywealth.backend.dto.PortfolioSection;
import com.trackmywealth.backend.dto.ReconciliationDecisionRequest;
import com.trackmywealth.backend.dto.RecordAccountSnapshotRequest;
import com.trackmywealth.backend.dto.ResolvedDataCheckResponse;
import com.trackmywealth.backend.dto.SecurityResponse;
import com.trackmywealth.backend.dto.SnapshotHoldingRequest;
import com.trackmywealth.backend.dto.TransactionResponse;
import com.trackmywealth.backend.testsupport.AccountRequests;
import com.trackmywealth.backend.testsupport.LedgerCleanup;
import com.trackmywealth.backend.testsupport.TransactionRequests;
import com.trackmywealth.backend.testsupport.WorkspaceLoginFixtures;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * US-07-45 (#699): {@code GET /api/v1/data-checks}, at least one test per kind plus the resolved
 * list and the authorization rules. An import is written to the database directly: what matters
 * here is what a committed one left behind, not how it was read.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class DataCheckControllerTest {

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
  @Autowired JdbcTemplate jdbc;

  @BeforeEach
  void cleanDatabase() {
    jdbc.execute("DELETE FROM import_row_raw");
    jdbc.execute("DELETE FROM transaction_categorization_log");
    jdbc.execute(LedgerCleanup.DELETE_ALL_TRANSACTIONS);
    for (String table :
        List.of(
            "reconciliation_result",
            "snapshot_holding",
            "account_snapshot",
            "import_holding_row",
            "import_batch",
            "workspace_security_ticker",
            "security_field_provenance",
            "security_asset_class_weight",
            "security_identifier",
            "security",
            "account_securities",
            "account_credit_card",
            "account",
            "admin_audit_log",
            "user_session",
            "refresh_token",
            "authorization_denial_log",
            "app_user",
            "workspace_member",
            "portfolio",
            "workspace",
            "fx_rate")) {
      jdbc.execute("DELETE FROM " + table);
    }
  }

  // --- Checks that affect a total ----------------------------------------------------------

  @Test
  void anOpenBalanceDifferenceNamesItsReconciliationAndIsListedAsResolvedOnceDecided() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    recordOpeningBalance(token, cash.id(), "100");
    recordOk(token, cash.id(), balanceOnly(today(), "142.10"));

    DataCheckResponse check = only(token, DataCheckKind.BALANCE_DIFFERS);

    assertThat(check.severity()).isEqualTo(DataCheckSeverity.AFFECTS_TOTAL);
    assertThat(check.affectedSections()).containsExactly(PortfolioSection.CASH_AND_SAVINGS);
    assertThat(check.accountId()).isEqualTo(cash.id());
    assertThat(check.accountName()).isEqualTo("Everyday");
    assertThat(check.portfolioId()).isEqualTo(cash.portfolioId());
    assertThat(check.portfolioName()).isNotBlank();
    assertThat(check.asOf()).isEqualTo(today());
    assertThat(check.differenceAmount().abs()).isEqualByComparingTo("42.10");
    assertThat(check.currency()).isEqualTo("CHF");
    assertThat(check.probableCause()).isNotBlank();
    assertThat(dataChecks(token).resolved()).isEmpty();

    dismiss(token, cash.id(), check.reconciliationId());

    DataChecksResponse after = dataChecks(token);
    assertThat(after.open())
        .extracting(DataCheckResponse::kind)
        .doesNotContain(DataCheckKind.BALANCE_DIFFERS);
    ResolvedDataCheckResponse resolved = after.resolved().get(0);
    assertThat(after.resolved()).hasSize(1);
    assertThat(resolved.kind()).isEqualTo(DataCheckKind.BALANCE_DIFFERS);
    assertThat(resolved.reconciliationId()).isEqualTo(check.reconciliationId());
    assertThat(resolved.accountId()).isEqualTo(cash.id());
    assertThat(resolved.resolution()).isEqualTo("DISMISSED");
    assertThat(resolved.differenceAmount()).isEqualByComparingTo(check.differenceAmount());
  }

  @Test
  void theResolvedListEndsAfterThirtyDaysAndLeavesOutSupersededComparisons() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    recordOpeningBalance(token, cash.id(), "100");
    recordOk(token, cash.id(), balanceOnly(today(), "142.10"));
    dismiss(token, cash.id(), only(token, DataCheckKind.BALANCE_DIFFERS).reconciliationId());

    jdbc.update("UPDATE reconciliation_result SET resolved_at = now() - interval '29 days'");
    assertThat(dataChecks(token).resolved()).hasSize(1);
    jdbc.update("UPDATE reconciliation_result SET resolved_at = now() - interval '31 days'");
    assertThat(dataChecks(token).resolved()).isEmpty();
    jdbc.update("UPDATE reconciliation_result SET resolved_at = now(), status = 'SUPERSEDED'");
    assertThat(dataChecks(token).resolved()).isEmpty();
  }

  @Test
  void anAccountWithoutAValueIsUnknownAndComesBeforeTheChecksThatOnlyLimitDetail() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "CH0038863350", "Nestle");
    // No reported value, so neither the position nor the depot has one.
    recordOk(token, depot.id(), holdings(today(), security.id(), "5", null, null));

    DataChecksResponse checks = dataChecks(token);

    DataCheckResponse unknown = checks.open().get(0);
    assertThat(unknown.kind()).isEqualTo(DataCheckKind.VALUE_UNKNOWN);
    assertThat(unknown.affectedSections()).containsExactly(PortfolioSection.DEPOT);
    assertThat(unknown.accountHasTransactions()).isTrue();
    assertThat(checks.open()).hasSizeGreaterThan(1);
    assertThat(checks.open().stream().skip(1))
        .allSatisfy(
            check -> {
              assertThat(check.severity()).isEqualTo(DataCheckSeverity.LIMITS_DETAIL);
              assertThat(check.affectedSections()).isEmpty();
            });
  }

  // --- Values and holdings -----------------------------------------------------------------

  @Test
  void anOldStatementMakesTheValueStale() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "CH0038863350", "Nestle");
    LocalDate old = today().minusYears(1);
    recordOk(token, depot.id(), holdings(old, security.id(), "5", "500", "400"));

    DataCheckResponse check = only(token, DataCheckKind.VALUE_STALE);

    assertThat(check.accountId()).isEqualTo(depot.id());
    assertThat(check.asOf()).isEqualTo(old);
  }

  // An import cannot renew the rate, so the check would never go away.
  @Test
  void anOldExchangeRateAloneDoesNotMakeTheStatementOld() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "US9220427424", "Vanguard Total World");
    jdbc.update(
        "INSERT INTO fx_rate (base_currency, quote_currency, rate_date, rate, source)"
            + " VALUES ('USD', 'CHF', ?, 0.8, 'ECB')",
        today().minusDays(60));
    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            today(),
            BigDecimal.ZERO,
            List.of(
                new SnapshotHoldingRequest(
                    security.id(),
                    new BigDecimal("5"),
                    null,
                    null,
                    null,
                    new BigDecimal("500"),
                    "USD"))));

    // The value is STALE all the same, as the account list shows it.
    client(token)
        .get()
        .uri("/api/v1/accounts")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(String.class)
        .value(accounts -> assertThat(accounts).contains("\"valueStatus\":\"STALE\""));
    assertThat(ofKind(token, DataCheckKind.VALUE_STALE)).isEmpty();
    assertThat(ofKind(token, DataCheckKind.VALUE_UNKNOWN)).isEmpty();
  }

  @Test
  void anOldStatementIsReportedBesideAnOpenBalanceDifference() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    recordOpeningBalance(token, cash.id(), "100");
    recordOk(token, cash.id(), balanceOnly(today(), "142.10"));
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "CH0038863350", "Nestle");
    AccountSnapshotResponse old =
        recordOk(
            token, depot.id(), holdings(today().minusYears(1), security.id(), "5", "500", "400"));
    // The difference moves to the depot: its value is UNRECONCILED now, not STALE.
    jdbc.update(
        "UPDATE reconciliation_result SET account_id = ?, snapshot_id = ? WHERE status = 'OPEN'",
        depot.id(),
        old.id());

    assertThat(only(token, DataCheckKind.BALANCE_DIFFERS).accountId()).isEqualTo(depot.id());
    assertThat(only(token, DataCheckKind.VALUE_STALE).accountId()).isEqualTo(depot.id());
  }

  @Test
  void aMissingCostBasisNamesItsPositionsAndAForeignOneIsItsOwnKind() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse without = createSecurity(token, "CH0038863350", "Nestle");
    SecurityResponse foreign = createSecurity(token, "US9220427424", "Vanguard Total World");
    SecurityResponse complete = createSecurity(token, "IE00B4L5Y983", "iShares Core MSCI World");
    recordOk(
        token,
        depot.id(),
        new RecordAccountSnapshotRequest(
            today(),
            BigDecimal.ZERO,
            List.of(
                position(without.id(), "5", "500", null),
                position(foreign.id(), "5", "500", "400"),
                position(complete.id(), "5", "500", "400"))));
    jdbc.update(
        "UPDATE snapshot_holding SET reported_cost_basis_currency = 'USD' WHERE security_id = ?",
        foreign.id());

    DataCheckResponse missing = only(token, DataCheckKind.COST_BASIS_MISSING);
    assertThat(missing.accountId()).isEqualTo(depot.id());
    assertThat(missing.count()).isEqualTo(1);
    assertThat(missing.securityIds()).containsExactly(without.id());
    assertThat(missing.asOf()).isEqualTo(today());
    DataCheckResponse inUsd = only(token, DataCheckKind.COST_BASIS_FOREIGN);
    assertThat(inUsd.count()).isEqualTo(1);
    assertThat(inUsd.securityIds()).containsExactly(foreign.id());
  }

  @Test
  void aHeldSecurityWithoutItsMasterDataIsListedOnceHoweverManyDepotsHoldIt() {
    String token = bootstrapStandardUser();
    List<AccountSummaryResponse> depots =
        List.of(
            createAccount(token, "Depot 1", "SECURITIES"),
            createAccount(token, "Depot 2", "SECURITIES"));
    SecurityResponse security = createSecurity(token, "CH0038863350", "Nestle");
    createSecurity(token, "US9220427424", "Not held");
    for (AccountSummaryResponse depot : depots) {
      recordOk(token, depot.id(), holdings(today(), security.id(), "5", "500", "400"));
    }

    DataCheckResponse check = only(token, DataCheckKind.SECURITY_INCOMPLETE);

    assertThat(check.securityId()).isEqualTo(security.id());
    assertThat(check.securityName()).isEqualTo("Nestle");
    assertThat(check.accountId()).isNull();
    assertThat(check.missingFields())
        .isEqualTo(security.completeness().missingFields())
        .isNotEmpty();
  }

  @Test
  void anOpenHoldingsImportCountsThePositionsThatMatchNoSecurity() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    createSecurity(token, "CH0038863350", "Nestle");
    UUID batch = holdingsImport(depot.id(), "PARSED");
    holdingRow(batch, 1, "CH0038863350", null);
    // A new ISIN is added by the commit (#779), so only the unknown ticker is open.
    holdingRow(batch, 2, "US9220427424", null);
    holdingRow(batch, 3, null, "UNKNOWN");
    holdingRow(holdingsImport(depot.id(), "DISCARDED"), 1, null, "UNKNOWN");

    DataCheckResponse check = only(token, DataCheckKind.SECURITY_UNRESOLVED);

    assertThat(check.count()).isEqualTo(1);
    assertThat(check.importBatchIds()).containsExactly(batch);
    assertThat(check.accountId()).isEqualTo(depot.id());
    assertThat(check.asOf()).isEqualTo(today());
  }

  // --- Transactions ------------------------------------------------------------------------

  @Test
  void uncategorisedTransactionsAreCountedPerAccountWithoutVoidedOnes() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    expense(token, cash.id(), "-10", "Unheard-of shop");
    expense(token, cash.id(), "-11", "Unheard-of shop");
    TransactionResponse voided = expense(token, cash.id(), "-12", "Unheard-of shop");
    markVoided(voided);

    DataCheckResponse check = only(token, DataCheckKind.UNCATEGORISED);

    assertThat(check.accountId()).isEqualTo(cash.id());
    assertThat(check.count()).isEqualTo(2);
  }

  @Test
  void salesBeyondTheKnownUnitsAreReportedPerDepotAndSecurity() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse oversold = createSecurity(token, "CH0038863350", "Nestle");
    SecurityResponse neverBought = createSecurity(token, "US9220427424", "Vanguard Total World");
    SecurityResponse listed = createSecurity(token, "IE00B4L5Y983", "iShares Core MSCI World");
    trade(token, depot.id(), oversold.id(), "4", "10", today().minusDays(9));
    TransactionResponse tooMuch =
        trade(token, depot.id(), oversold.id(), "-10", "10", today().minusDays(8));
    TransactionResponse unexplained =
        trade(token, depot.id(), neverBought.id(), "-3", "10", today().minusDays(7));
    recordOk(token, depot.id(), holdings(today().minusDays(6), listed.id(), "5", "50", "40"));
    trade(token, depot.id(), listed.id(), "-5", "10", today().minusDays(5));

    DataCheckResponse negative = only(token, DataCheckKind.NEGATIVE_UNITS);
    assertThat(negative.severity()).isEqualTo(DataCheckSeverity.LIMITS_DETAIL);
    assertThat(negative.accountId()).isEqualTo(depot.id());
    assertThat(negative.securityId()).isEqualTo(oversold.id());
    assertThat(negative.securityName()).isEqualTo("Nestle");
    assertThat(negative.missingUnits()).isEqualByComparingTo("6");
    assertThat(negative.transactionIds()).containsExactly(tooMuch.id());
    DataCheckResponse withoutBuy = only(token, DataCheckKind.SELL_WITHOUT_BUY);
    assertThat(withoutBuy.securityId()).isEqualTo(neverBought.id());
    assertThat(withoutBuy.asOf()).isEqualTo(today().minusDays(7));
    assertThat(withoutBuy.transactionIds()).containsExactly(unexplained.id());

    // A withdrawn statement is no evidence any more.
    UUID batch = holdingsImport(depot.id(), "DISCARDED");
    jdbc.update(
        "UPDATE account_snapshot SET source = 'DOCUMENT', import_batch_id = ?, withdrawn_at = now()"
            + " WHERE account_id = ?",
        batch,
        depot.id());
    assertThat(ofKind(token, DataCheckKind.SELL_WITHOUT_BUY)).hasSize(2);
  }

  @Test
  void statementsWhoseBalancesDoNotConnectAreAGapUntilTheLedgerExplainsIt() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    LocalDate closed = today().minusDays(60);
    LocalDate opened = today().minusDays(30);
    UUID earlier = statement(cash.id(), "COMMITTED", closed.minusDays(30), "50", closed, "100");
    UUID later = statement(cash.id(), "COMMITTED", opened, "80", today(), "70");
    // Neither an open nor a rolled-back import takes part.
    statement(cash.id(), "PARSED", closed.plusDays(1), "1", closed.plusDays(2), "2");

    DataCheckResponse gap = only(token, DataCheckKind.STATEMENT_GAP);

    assertThat(gap.accountId()).isEqualTo(cash.id());
    assertThat(gap.periodStart()).isEqualTo(closed);
    assertThat(gap.asOf()).isEqualTo(opened);
    assertThat(gap.differenceAmount()).isEqualByComparingTo("-20");
    assertThat(gap.currency()).isEqualTo("CHF");
    assertThat(gap.importBatchIds()).containsExactly(earlier, later);

    book(token, cash.id(), "-20", "By hand", closed.plusDays(5));
    assertThat(ofKind(token, DataCheckKind.STATEMENT_GAP)).isEmpty();
  }

  // The file was exported before the day's last booking. What it lists - booked by it, found in the
  // ledger, or corrected since - is in its balance; only the rest may explain the change.
  @Test
  void aBookingAfterTheExportOfItsDayExplainsTheGap() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    LocalDate closed = today().minusDays(60);
    LocalDate opened = today().minusDays(30);
    UUID earlier = statement(cash.id(), "COMMITTED", closed.minusDays(30), "50", closed, "100");
    statement(cash.id(), "COMMITTED", opened, "80", today(), "70");
    TransactionResponse listed = book(token, cash.id(), "-20", "Listed", closed);
    imported(listed, earlier);
    correctAmount(token, cash.id(), listed, "-21");
    foundAsDuplicate(earlier, 1, book(token, cash.id(), "-7", "Listed too", closed));
    assertThat(only(token, DataCheckKind.STATEMENT_GAP).differenceAmount())
        .isEqualByComparingTo("-20");

    book(token, cash.id(), "-20", "In the evening", closed);

    assertThat(ofKind(token, DataCheckKind.STATEMENT_GAP)).isEmpty();
  }

  @Test
  void equalBookingsOfDifferentOriginAreSuspectedAndEqualRowsOfOneFileAreNot() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    UUID first = statement(cash.id(), "COMMITTED", null, null, today(), "1");
    UUID second = statement(cash.id(), "COMMITTED", null, null, today(), "1");
    // Two coffees of one file, and two entered by hand.
    imported(expense(token, cash.id(), "-4", "Coffee"), first);
    imported(expense(token, cash.id(), "-4", "Coffee"), first);
    expense(token, cash.id(), "-5", "Bakery");
    expense(token, cash.id(), "-5", "Bakery");
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).isEmpty();

    TransactionResponse byHand = expense(token, cash.id(), "-30", "Groceries");
    TransactionResponse fromFile = expense(token, cash.id(), "-30", "GROCERIES 0815");
    imported(fromFile, first);
    TransactionResponse fromOneBank = expense(token, cash.id(), "-31", "Fuel");
    imported(fromOneBank, first);
    TransactionResponse fromAnother = expense(token, cash.id(), "-31", "FUEL STATION");
    imported(fromAnother, second);

    DataCheckResponse check = only(token, DataCheckKind.DUPLICATE_SUSPECTED);
    assertThat(check.accountId()).isEqualTo(cash.id());
    assertThat(check.count()).isEqualTo(2);
    assertThat(check.asOf()).isEqualTo(today());
    assertThat(check.transactionIds())
        .containsExactly(fromOneBank.id(), fromAnother.id(), byHand.id(), fromFile.id());
  }

  @Test
  void aDuplicateAMemberForcedInIsADecisionNotASuspicion() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    UUID batch = statement(cash.id(), "COMMITTED", null, null, today(), "1");
    expense(token, cash.id(), "-30", "Groceries");
    TransactionResponse forced = expense(token, cash.id(), "-30", "Groceries");
    imported(forced, batch);
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).hasSize(1);

    jdbc.update(
        "INSERT INTO import_row_raw (workspace_id, import_batch_id, row_number, raw_data,"
            + " parse_status, included, resulting_transaction_id)"
            + " SELECT workspace_id, id, 1, '{}', 'DUPLICATE', true, ? FROM import_batch"
            + " WHERE id = ?",
        forced.id(),
        batch);
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).isEmpty();
  }

  // Two coffees of one day: the first export ends between them, the next one holds both.
  @Test
  void bookingsOneFileListsSeparatelyAreNotSuspected() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    UUID first = statement(cash.id(), "COMMITTED", null, null, today(), "1");
    UUID second = statement(cash.id(), "COMMITTED", null, null, today(), "1");
    TransactionResponse morning = expense(token, cash.id(), "-4", "Coffee");
    imported(morning, first);
    TransactionResponse noon = expense(token, cash.id(), "-4", "Coffee");
    imported(noon, second);
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).hasSize(1);

    foundAsDuplicate(second, 1, morning);
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).isEmpty();

    // A third one entered by hand is in no file: all three are shown to compare.
    TransactionResponse byHand = expense(token, cash.id(), "-4", "Coffee");
    assertThat(only(token, DataCheckKind.DUPLICATE_SUSPECTED).transactionIds())
        .containsExactly(morning.id(), noon.id(), byHand.id());

    // A preview nobody committed is no evidence.
    UUID preview = statement(cash.id(), "PARSED", null, null, today(), "1");
    foundAsDuplicate(preview, 1, morning);
    foundAsDuplicate(preview, 2, byHand);
    foundAsDuplicate(preview, 3, noon);
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).hasSize(1);
  }

  @Test
  void differentReferencesOfOneSourceAreDifferentBookings() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    TransactionResponse one = expense(token, cash.id(), "-4", "Coffee");
    imported(one, statement(cash.id(), "COMMITTED", null, null, today(), "1"));
    TransactionResponse other = expense(token, cash.id(), "-4", "Coffee");
    imported(other, statement(cash.id(), "COMMITTED", null, null, today(), "1"));

    referenced(one, "DOCUMENT", "REF-1");
    referenced(other, "DOCUMENT", "REF-2");
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).isEmpty();
    // A CAMT reference and a PDF's say nothing about each other, nor do those of two sources.
    referenced(other, "DOCUMENT", "CAMT:NTRY:2");
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).hasSize(1);
    referenced(other, "CSV", "REF-2");
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).hasSize(1);
  }

  @Test
  void theTransactionIdsAreCutAtFiftyButTheCountIsNot() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse depot = createAccount(token, "Depot", "SECURITIES");
    SecurityResponse security = createSecurity(token, "CH0038863350", "Nestle");
    int sales = DataCheckResponse.MAX_TRANSACTION_IDS + 1;
    TransactionResponse oldest =
        trade(token, depot.id(), security.id(), "-1", "10", today().minusDays(sales));
    for (int day = 1; day < sales; day++) {
      trade(token, depot.id(), security.id(), "-1", "10", today().minusDays(day));
    }

    DataCheckResponse check = only(token, DataCheckKind.SELL_WITHOUT_BUY);

    assertThat(check.count()).isEqualTo(sales);
    assertThat(check.transactionIds())
        .hasSize(DataCheckResponse.MAX_TRANSACTION_IDS)
        .doesNotContain(oldest.id());
  }

  // A correction or a restored void does not name the import its booking came from.
  @Test
  void aCorrectedImportedRowKeepsItsOrigin() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    UUID batch = statement(cash.id(), "COMMITTED", null, null, today(), "1");
    imported(expense(token, cash.id(), "-4", "Coffee"), batch);
    TransactionResponse original = expense(token, cash.id(), "-40", "Coffee");
    imported(original, batch);
    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).isEmpty();

    correctAmount(token, cash.id(), original, "-4");

    assertThat(ofKind(token, DataCheckKind.DUPLICATE_SUSPECTED)).isEmpty();
  }

  // --- Workspace boundary ------------------------------------------------------------------

  @Test
  void aNewWorkspaceHasNoChecks() {
    DataChecksResponse checks = dataChecks(bootstrapStandardUser());

    assertThat(checks.open()).isEmpty();
    assertThat(checks.resolved()).isEmpty();
  }

  @Test
  void anArchivedAccountHasNoChecks() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    expense(token, cash.id(), "-10", "Unheard-of shop");
    assertThat(dataChecks(token).open()).isNotEmpty();

    jdbc.update(
        "UPDATE account SET status = 'ARCHIVED', archived_at = now() WHERE id = ?", cash.id());

    assertThat(dataChecks(token).open()).isEmpty();
  }

  @Test
  void anotherWorkspaceAndTheAdministratorSeeNothingOfIt() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse cash = createAccount(token, "Everyday", "CASH");
    recordOpeningBalance(token, cash.id(), "100");
    recordOk(token, cash.id(), balanceOnly(today(), "142.10"));
    expense(token, cash.id(), "-10", "Unheard-of shop");
    assertThat(dataChecks(token).open()).hasSizeGreaterThan(1);

    String administrator =
        WorkspaceLoginFixtures.loginAdministrator(anonymousClient()).accessToken();
    WorkspaceLoginFixtures.createStandardUser(
        anonymousClient(), administrator, "other@example.com", PASSWORD, "Other Workspace", "CHF");

    assertThat(dataChecks(login("other@example.com")).open()).isEmpty();
    client(administrator).get().uri("/api/v1/data-checks").exchange().expectStatus().isNotFound();
    anonymousClient().get().uri("/api/v1/data-checks").exchange().expectStatus().isUnauthorized();
  }

  // --- Helpers -----------------------------------------------------------------------------

  private DataChecksResponse dataChecks(String token) {
    return client(token)
        .get()
        .uri("/api/v1/data-checks")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(DataChecksResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private List<DataCheckResponse> ofKind(String token, DataCheckKind kind) {
    return dataChecks(token).open().stream().filter(check -> check.kind() == kind).toList();
  }

  private DataCheckResponse only(String token, DataCheckKind kind) {
    List<DataCheckResponse> checks = ofKind(token, kind);
    assertThat(checks).as("%s", kind).hasSize(1);
    return checks.get(0);
  }

  private void recordOpeningBalance(String token, UUID accountId, String amount) {
    client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/opening-balance")
        .contentType(MediaType.APPLICATION_JSON)
        .body(new OpeningBalanceRequest(today().minusDays(90), new BigDecimal(amount), "CHF", null))
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED);
  }

  private void dismiss(String token, UUID accountId, UUID reconciliationId) {
    client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/reconciliations/" + reconciliationId + "/dismiss")
        .headers(CurrentVersion.ifMatch(dataSource, "reconciliation_result", reconciliationId))
        .contentType(MediaType.APPLICATION_JSON)
        .body(new ReconciliationDecisionRequest("Known difference"))
        .exchange()
        .expectStatus()
        .isOk();
  }

  private static RecordAccountSnapshotRequest balanceOnly(LocalDate date, String balance) {
    return new RecordAccountSnapshotRequest(date, new BigDecimal(balance), List.of());
  }

  private static RecordAccountSnapshotRequest holdings(
      LocalDate date, UUID security, String quantity, String value, String costBasis) {
    return new RecordAccountSnapshotRequest(
        date, BigDecimal.ZERO, List.of(position(security, quantity, value, costBasis)));
  }

  private static SnapshotHoldingRequest position(
      UUID security, String quantity, String value, String costBasis) {
    return new SnapshotHoldingRequest(
        security,
        new BigDecimal(quantity),
        costBasis == null ? null : new BigDecimal(costBasis),
        null,
        null,
        value == null ? null : new BigDecimal(value),
        value == null ? null : "CHF");
  }

  private void correctAmount(
      String token, UUID accountId, TransactionResponse original, String amount) {
    // Read anew: marking the row as imported raised its version.
    Integer version =
        jdbc.queryForObject(
            "SELECT version FROM transaction WHERE id = ?", Integer.class, original.id());
    client(token)
        .put()
        .uri("/api/v1/accounts/{accountId}/transactions/{id}", accountId, original.id())
        .header("If-Match", "\"" + version + "\"")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            Map.of(
                "transactionType", original.transactionType(),
                "bookingDate", original.bookingDate(),
                "amount", amount,
                "currency", original.currency(),
                "merchantDescription", original.merchantDescription(),
                "clearExecutedAt", false))
        .exchange()
        .expectStatus()
        .isOk();
  }

  private TransactionResponse expense(
      String token, UUID accountId, String amount, String description) {
    return book(token, accountId, amount, description, today());
  }

  private TransactionResponse book(
      String token, UUID accountId, String amount, String description, LocalDate on) {
    return record(
        token,
        accountId,
        TransactionRequests.cash(
            "EXPENSE",
            on,
            new BigDecimal(amount),
            "CHF",
            description,
            null,
            null,
            null,
            null,
            null,
            null));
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
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(TransactionResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private void imported(TransactionResponse transaction, UUID batch) {
    jdbc.update("UPDATE transaction SET import_batch_id = ? WHERE id = ?", batch, transaction.id());
  }

  // What a commit leaves of a row the ledger held already.
  private void foundAsDuplicate(UUID batch, int row, TransactionResponse booked) {
    jdbc.update(
        "INSERT INTO import_row_raw (workspace_id, import_batch_id, row_number, raw_data,"
            + " parse_status, included, duplicate_of_transaction_id)"
            + " SELECT workspace_id, id, ?, '{}', 'DUPLICATE', false, ? FROM import_batch"
            + " WHERE id = ?",
        row,
        booked.id(),
        batch);
  }

  private void referenced(TransactionResponse transaction, String source, String reference) {
    jdbc.update(
        "UPDATE transaction SET source = ?, external_id = ? WHERE id = ?",
        source,
        reference,
        transaction.id());
  }

  private UUID statement(
      UUID accountId,
      String status,
      LocalDate openingDate,
      String opening,
      LocalDate closingDate,
      String closing) {
    return jdbc.queryForObject(
        "INSERT INTO import_batch (workspace_id, account_id, status, source_kind,"
            + " opening_balance_date, opening_balance, statement_balance_outcome,"
            + " statement_balance_date, statement_balance, statement_balance_currency)"
            + " SELECT workspace_id, id, ?, 'CSV', ?, ?, 'FOUND', ?, ?, 'CHF' FROM account"
            + " WHERE id = ? RETURNING id",
        UUID.class,
        status,
        openingDate,
        opening == null ? null : new BigDecimal(opening),
        closingDate,
        new BigDecimal(closing),
        accountId);
  }

  private UUID holdingsImport(UUID accountId, String status) {
    return jdbc.queryForObject(
        "INSERT INTO import_batch (workspace_id, account_id, status, source_kind,"
            + " holdings_snapshot_date, holdings_date_source)"
            + " SELECT workspace_id, id, ?, 'DOCUMENT', ?, 'STATEMENT' FROM account"
            + " WHERE id = ? RETURNING id",
        UUID.class,
        status,
        today(),
        accountId);
  }

  private void markVoided(TransactionResponse transaction) {
    jdbc.update(
        "UPDATE transaction SET voided_at = now(), void_reason = 'Test',"
            + " voided_by = created_by WHERE id = ?",
        transaction.id());
  }

  private void holdingRow(UUID batch, int row, String isin, String symbol) {
    jdbc.update(
        "INSERT INTO import_holding_row (workspace_id, import_batch_id, row_number, kind, isin,"
            + " symbol, security_name, quantity, reported_value, currency)"
            + " SELECT workspace_id, id, ?, 'POSITION', ?, ?, 'Some fund', 1, 10, 'CHF'"
            + " FROM import_batch WHERE id = ?",
        row,
        isin,
        symbol,
        batch);
  }

  private TransactionResponse trade(
      String token, UUID accountId, UUID security, String quantity, String price, LocalDate on) {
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
            null);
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
    return client(token)
        .post()
        .uri("/api/v1/securities")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new CreateSecurityRequest(
                isin, displayName, "CHF", "EQUITY", "EQUITY", null, null, null, null))
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.CREATED)
        .expectBody(SecurityResponse.class)
        .returnResult()
        .getResponseBody();
  }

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
