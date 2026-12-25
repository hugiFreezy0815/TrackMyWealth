package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.CorrectedImportRowResponse;
import com.trackmywealth.backend.dto.CreateTransactionRequest;
import com.trackmywealth.backend.dto.ImportBatchResponse;
import com.trackmywealth.backend.dto.ImportColumnMapping;
import com.trackmywealth.backend.dto.ImportRowCorrectionRequest;
import com.trackmywealth.backend.dto.ImportRowInclusionRequest;
import com.trackmywealth.backend.dto.ImportRowResponse;
import com.trackmywealth.backend.dto.ImportTemplateRequest;
import com.trackmywealth.backend.dto.ImportTemplateResponse;
import com.trackmywealth.backend.dto.LoginRequest;
import com.trackmywealth.backend.dto.LoginResponse;
import com.trackmywealth.backend.dto.PageResponse;
import com.trackmywealth.backend.dto.TransactionHistoryEntryResponse;
import com.trackmywealth.backend.dto.TransactionResponse;
import com.trackmywealth.backend.testsupport.AccountRequests;
import com.trackmywealth.backend.testsupport.LedgerCleanup;
import com.trackmywealth.backend.testsupport.TransactionRequests;
import com.trackmywealth.backend.testsupport.WorkspaceLoginFixtures;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.client.EntityExchangeResult;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.test.web.servlet.client.StatusAssertions;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * US-07-43 against a real PostgreSQL: a member corrects a preview row, the duplicate check runs
 * again, the commit books the corrected values and the row and the transaction's history show it.
 * Every row is synthetic.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ImportRowCorrectionControllerTest {

  private static final String PASSWORD = "correct-horse-battery-staple";
  private static final String SIMPLE_HEADER = "Date;Amount;Currency;Text;Reference;MCC";
  private static final List<String> SIMPLE_COLUMNS =
      List.of("Date", "Amount", "Currency", "Text", "Reference", "MCC");
  private static final LocalDate DAY = LocalDate.of(2019, 1, 5);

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

  private String token;
  private UUID account;
  private UUID template;

  @BeforeEach
  void cleanDatabaseAndSignIn() throws Exception {
    try (Connection connection = dataSource.getConnection();
        Statement statement = connection.createStatement()) {
      for (String sql :
          List.of(
              "DELETE FROM reconciliation_result",
              "DELETE FROM settlement_match",
              "DELETE FROM transfer_detection_fx_pending",
              "DELETE FROM transaction_categorization_log",
              "DELETE FROM import_row_raw",
              LedgerCleanup.DELETE_ALL_TRANSACTIONS,
              "DELETE FROM import_file",
              "DELETE FROM import_batch",
              "DELETE FROM import_template",
              "DELETE FROM snapshot_holding",
              "DELETE FROM account_snapshot",
              "DELETE FROM account_credit_card",
              "DELETE FROM account",
              "DELETE FROM admin_audit_log",
              "DELETE FROM user_session",
              "DELETE FROM refresh_token",
              "DELETE FROM authorization_denial_log",
              "DELETE FROM app_user",
              "DELETE FROM workspace_member",
              "DELETE FROM portfolio",
              "DELETE FROM workspace",
              LedgerCleanup.SETTLE_LEDGER_STATISTICS)) {
        statement.execute(sql);
      }
    }
    token = bootstrapStandardUser();
    account = createAccount("Privatkonto", "CASH", "CHF");
    template = createTemplate(simpleTemplate("Simple", SIMPLE_COLUMNS)).id();
  }

  // --- the duplicate check ----------------------------------------------------------------------

  /** Acceptance criterion 1. */
  @Test
  void aRowCorrectedToABookedTransactionBecomesAnExcludedDuplicate() {
    TransactionResponse booked = recordManual("-20.00", "Pharmacy");
    ImportBatchResponse batch =
        upload("2019-01-05;-2.00;CHF;Pharmcy;;", "2019-01-07;-7.00;CHF;Kiosk;;");
    assertThat(batch.counts().duplicates()).isZero();

    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("EXPENSE", DAY, "-20.00", "Pharmacy"));

    assertThat(corrected.row().status()).isEqualTo("DUPLICATE");
    assertThat(corrected.row().included()).isFalse();
    assertThat(corrected.row().duplicateOfTransactionId()).isEqualTo(booked.id());
    assertThat(corrected.row().duplicateOf().merchantDescription()).isEqualTo("Pharmacy");
    assertThat(corrected.row().recheck()).as("stored, not only shown").isNull();
    assertThat(corrected.batch().counts().duplicates()).isEqualTo(1);
    assertThat(corrected.batch().counts().newRows()).isEqualTo(1);
    assertThat(corrected.batch().counts().included()).isEqualTo(1);
    assertThat(corrected.batch().version()).isGreaterThan(batch.version());
    assertThat(storedCounts(batch.id())).containsExactly(1, 0);
    // The answer is what every later read says.
    assertThat(row(batch.id(), 1)).isEqualTo(corrected.row());
    assertThat(get(batch.id())).isEqualTo(corrected.batch());

    commit(account, batch.id(), corrected.batch().version());
    assertThat(count("SELECT count(*) FROM transaction")).isEqualTo(2);
  }

  @Test
  void aDuplicateCorrectedToOtherValuesIsNewAndItsBookingGoesToTheNextRowThatMatchesIt() {
    TransactionResponse booked = recordManual("-3.50", "Coffee");
    ImportBatchResponse batch =
        upload("2019-01-05;-3.50;CHF;Coffee;;", "2019-01-05;-3.50;CHF;Coffee;;");
    assertThat(row(batch.id(), 1).status()).isEqualTo("DUPLICATE");
    assertThat(row(batch.id(), 2).status()).isEqualTo("PARSED");

    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("EXPENSE", DAY, "-4.50", "Coffee"));

    assertThat(corrected.row().status()).isEqualTo("PARSED");
    assertThat(corrected.row().included()).isTrue();
    // One ledger row is the duplicate of one import row: the second coffee is that one now.
    assertThat(row(batch.id(), 2).status()).isEqualTo("DUPLICATE");
    assertThat(row(batch.id(), 2).duplicateOfTransactionId()).isEqualTo(booked.id());
    assertThat(corrected.batch().counts().duplicates()).isEqualTo(1);
    assertThat(storedCounts(batch.id())).containsExactly(1, 0);
  }

  @Test
  void aForcedInDuplicateIsLeftOutAgainOnceCorrected() {
    recordManual("-3.50", "Coffee");
    ImportBatchResponse batch = upload("2019-01-05;-3.50;CHF;Coffee;;");
    ImportBatchResponse forced = include(batch.id(), batch.version(), 1, true);
    assertThat(forced.counts().included()).isEqualTo(1);

    CorrectedImportRowResponse corrected =
        correct(forced, 1, request("EXPENSE", DAY, "-3.50", "Espresso"));

    assertThat(corrected.row().status()).isEqualTo("DUPLICATE");
    assertThat(corrected.row().included()).isFalse();
    assertThat(corrected.batch().counts().included()).isZero();
  }

  @Test
  void aNewRowTheMemberLeftOutStaysOutAndIsStillCheckedForDuplicates() {
    recordManual("-20.00", "Pharmacy");
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    ImportBatchResponse left = include(batch.id(), batch.version(), 1, false);

    CorrectedImportRowResponse renamed =
        correct(left, 1, request("EXPENSE", DAY, "-2.00", "Kiosk Bern"));
    assertThat(renamed.row().status()).isEqualTo("PARSED");
    assertThat(renamed.row().included()).isFalse();

    CorrectedImportRowResponse matching =
        correct(renamed.batch(), 1, request("EXPENSE", DAY, "-20.00", "Kiosk Bern"));
    assertThat(matching.row().status()).isEqualTo("DUPLICATE");
    assertThat(matching.row().included()).isFalse();
  }

  @Test
  void aLeftOutRowStaysOutWhenItWasADuplicateInBetween() {
    TransactionResponse booked = recordManual("-20.00", "Pharmacy");
    ImportBatchResponse batch =
        upload("2019-01-05;-2.00;CHF;Kiosk;;", "2019-01-07;-7.00;CHF;Bakery;;");
    ImportBatchResponse left = include(batch.id(), batch.version(), 1, false);
    CorrectedImportRowResponse duplicate =
        correct(left, 1, request("EXPENSE", DAY, "-20.00", "Kiosk"));
    assertThat(duplicate.row().status()).isEqualTo("DUPLICATE");

    CorrectedImportRowResponse again =
        correct(duplicate.batch(), 1, request("EXPENSE", DAY, "-21.00", "Kiosk"));
    assertThat(again.row().status()).isEqualTo("PARSED");
    assertThat(again.row().included()).isFalse();
    CorrectedImportRowResponse reset =
        reset(correct(again.batch(), 1, request("EXPENSE", DAY, "-20.00", "Kiosk")).batch(), 1);
    assertThat(reset.row().status()).isEqualTo("PARSED");
    assertThat(reset.row().included()).isFalse();

    // Nor does it come back when the booking it duplicated goes away.
    CorrectedImportRowResponse matching =
        correct(reset.batch(), 1, request("EXPENSE", DAY, "-20.00", "Kiosk"));
    removeFromLedger(booked.id());
    assertThat(row(batch.id(), 1).status()).isEqualTo("PARSED");
    assertThat(row(batch.id(), 1).included()).isFalse();
    ImportBatchResponse committed = commit(account, batch.id(), matching.batch().version());
    assertThat(committed.counts().imported()).isEqualTo(1);
    assertThat(row(batch.id(), 1).included()).isFalse();
  }

  @Test
  void aLeftOutRowTheMemberIncludesAgainIsAnOrdinaryRow() {
    recordManual("-20.00", "Pharmacy");
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    ImportBatchResponse left = include(batch.id(), batch.version(), 1, false);
    CorrectedImportRowResponse renamed =
        correct(left, 1, request("EXPENSE", DAY, "-2.00", "Kiosk Bern"));
    ImportBatchResponse in = include(batch.id(), renamed.batch().version(), 1, true);

    CorrectedImportRowResponse duplicate =
        correct(in, 1, request("EXPENSE", DAY, "-20.00", "Kiosk"));
    assertThat(duplicate.row().included()).isFalse();
    assertThat(reset(duplicate.batch(), 1).row().included()).isTrue();
  }

  // --- the next import ---------------------------------------------------------------------------

  /** Product owner's standing rule: importing a file twice never books anything twice. */
  @Test
  void theSameRowInALaterFileIsTheDuplicateOfItsCorrectedBooking() {
    ImportBatchResponse batch =
        upload("2019-01-05;-2.00;CHF;Kiosk;;", "2019-01-06;-6.00;CHF;Bakery;;");
    CorrectedImportRowResponse amount =
        correct(batch, 1, request("EXPENSE", DAY, "-20.00", "Pharmacy"));
    // Its corrected date is outside the later file's dates.
    CorrectedImportRowResponse date =
        correct(amount.batch(), 2, request("EXPENSE", DAY.plusDays(60), "-6.00", "Bakery"));
    commit(account, batch.id(), date.batch().version());

    ImportBatchResponse later =
        upload(
            "2019-01-05;-2.00;CHF;Kiosk;;",
            "2019-01-06;-6.00;CHF;Bakery;;",
            "2019-01-09;-9.00;CHF;Cinema;;");

    assertThat(rows(later.id(), "").content())
        .extracting(ImportRowResponse::status)
        .containsExactly("DUPLICATE", "DUPLICATE", "PARSED");
    assertThat(row(later.id(), 1).duplicateOf().amount()).isEqualByComparingTo("-20.00");
    commit(account, later.id(), later.version());
    assertThat(count("SELECT count(*) FROM transaction")).isEqualTo(3);
  }

  /** An edit in the ledger replaces the row; the file's values still lead to the one in effect. */
  @Test
  void aCorrectedBookingEditedInTheLedgerIsStillTheDuplicate() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("EXPENSE", DAY, "-20.00", "Kiosk"));
    commit(account, batch.id(), corrected.batch().version());
    editInLedger(row(batch.id(), 1).resultingTransactionId(), "-22.00", "Kiosk Bern");

    ImportBatchResponse later = upload("2019-01-05;-2.00;CHF;Kiosk;;");

    assertThat(row(later.id(), 1).status()).isEqualTo("DUPLICATE");
    assertThat(row(later.id(), 1).duplicateOf().amount()).isEqualByComparingTo("-22.00");
  }

  @Test
  void aCorrectedBookingThatWasRemovedIsNoDuplicate() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("EXPENSE", DAY, "-20.00", "Kiosk"));
    commit(account, batch.id(), corrected.batch().version());
    removeFromLedger(row(batch.id(), 1).resultingTransactionId());

    ImportBatchResponse later = upload("2019-01-05;-2.00;CHF;Kiosk;;");

    assertThat(row(later.id(), 1).status()).isEqualTo("PARSED");
    assertThat(row(later.id(), 1).included()).isTrue();
  }

  /** The file pairs the legs by reference and day; a corrected date does not part them. */
  @Test
  void theLegsOfAnExchangeAreLinkedAlthoughOneDateWasCorrected() throws Exception {
    template =
        createTemplate(
                simpleTemplate(
                    "Exchange",
                    SIMPLE_COLUMNS,
                    new ImportColumnMapping(
                        "Date",
                        null,
                        "Amount",
                        null,
                        null,
                        "Currency",
                        "Text",
                        null,
                        null,
                        null,
                        null,
                        null,
                        null,
                        null,
                        null,
                        null,
                        "Reference")))
            .id();
    storeRate("EUR", "CHF", "1.10");
    ImportBatchResponse batch =
        upload("2019-01-05;-110.00;CHF;Exchange;G1;", "2019-01-05;100.00;EUR;Exchange;G1;");
    assertThat(batch.counts().newRows()).isEqualTo(2);
    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("EXPENSE", DAY.plusDays(1), "-110.00", "Exchange"));

    commit(account, batch.id(), corrected.batch().version());

    assertThat(count("SELECT count(*) FROM transaction WHERE is_internal_transfer")).isEqualTo(2);
  }

  // --- commit and history -----------------------------------------------------------------------

  /** Acceptance criterion 2. */
  @Test
  void theCommitBooksTheCorrectedValuesAndTheHistoryShowsTheCorrection() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;R1;5994");

    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("FEE", DAY.plusDays(1), "-2.50", " Card fee "));
    assertThat(corrected.row().canonical().description()).isEqualTo("Card fee");
    ImportBatchResponse committed = commit(account, batch.id(), corrected.batch().version());
    assertThat(committed.counts().imported()).isEqualTo(1);

    assertThat(
            rowsOf(
                "SELECT transaction_type, booking_date::text AS booking_date, amount::text AS"
                    + " amount, merchant_description, external_id,"
                    + " raw_source_data -> 'cells' ->> 'Amount' AS file_amount FROM transaction"))
        .containsExactly(
            Map.of(
                "transaction_type", "FEE",
                "booking_date", "2019-01-06",
                "amount", "-2.5000",
                "merchant_description", "Card fee",
                "external_id", "R1",
                "file_amount", "-2.00"));

    // The import keeps the file's values beside the corrected ones.
    ImportRowResponse row = row(batch.id(), 1);
    assertThat(row.canonical().amount()).isEqualByComparingTo("-2.50");
    assertThat(row.rawData()).containsEntry("Amount", "-2.00").containsEntry("Text", "Kiosk");
    assertThat(row.correction().correctedAt()).isNotNull();
    assertThat(row.correction().fileError()).isNull();
    assertThat(row.correction().fileValues().transactionType()).isEqualTo("EXPENSE");
    assertThat(row.correction().fileValues().bookingDate()).isEqualTo(DAY);
    assertThat(row.correction().fileValues().amount()).isEqualByComparingTo("-2.00");
    assertThat(row.correction().fileValues().description()).isEqualTo("Kiosk");

    List<TransactionHistoryEntryResponse> history = history(row.resultingTransactionId());
    assertThat(history.subList(0, 2))
        .extracting(TransactionHistoryEntryResponse::kind)
        .containsExactly("IMPORTED", "IMPORT_CORRECTED");
    TransactionHistoryEntryResponse entry = history.get(1);
    assertThat(entry.actorDisplayName()).isNotBlank();
    assertThat(entry.occurredAt()).isEqualTo(row.correction().correctedAt());
    assertThat(entry.importBatch().id()).isEqualTo(batch.id());
  }

  @Test
  void aRowThatWasNotCorrectedHasNoCorrectionAndNoHistoryEntry() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    commit(account, batch.id(), batch.version());

    ImportRowResponse row = row(batch.id(), 1);
    assertThat(row.correction()).isNull();
    assertThat(history(row.resultingTransactionId()))
        .extracting(TransactionHistoryEntryResponse::kind)
        .contains("IMPORTED")
        .doesNotContain("IMPORT_CORRECTED");
  }

  // --- rows the file got wrong -------------------------------------------------------------------

  @Test
  void anUnreadableRowBecomesImportableInTheAccountsCurrency() {
    ImportBatchResponse batch = upload("not a date;-2.00;CHF;Kiosk;;");
    assertThat(batch.counts().errors()).isEqualTo(1);

    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("EXPENSE", DAY, "-2.00", "Kiosk"));

    assertThat(corrected.row().status()).isEqualTo("PARSED");
    assertThat(corrected.row().included()).isTrue();
    assertThat(corrected.row().error()).isNull();
    assertThat(corrected.row().canonical().currency()).isEqualTo("CHF");
    assertThat(corrected.row().correction().fileValues()).isNull();
    assertThat(corrected.row().correction().fileError().code())
        .isEqualTo("IMPORT_ROW_DATE_UNPARSEABLE");
    assertThat(corrected.row().correction().fileError().message()).contains("not a date");
    assertThat(corrected.batch().counts().errors()).isZero();
    assertThat(storedCounts(batch.id())).containsExactly(0, 0);

    commit(account, batch.id(), corrected.batch().version());
    assertThat(count("SELECT count(*) FROM transaction WHERE amount = -2.00")).isEqualTo(1);
  }

  @Test
  void aRepeatedReferenceIsImportedWithoutItOnceCorrected() {
    ImportBatchResponse batch =
        upload("2019-01-05;-2.00;CHF;Kiosk;R1;", "2019-01-05;-3.00;CHF;Bakery;R1;");
    assertThat(row(batch.id(), 2).error().code()).isEqualTo("IMPORT_ROW_EXTERNAL_ID_REPEATED");

    CorrectedImportRowResponse corrected =
        correct(batch, 2, request("EXPENSE", DAY, "-3.00", "Bakery"));
    assertThat(corrected.row().status()).isEqualTo("PARSED");
    commit(account, batch.id(), corrected.batch().version());

    assertThat(count("SELECT count(*) FROM transaction")).isEqualTo(2);
    assertThat(count("SELECT count(*) FROM transaction WHERE external_id = 'R1'")).isEqualTo(1);
  }

  @Test
  void aSkippedRowCannotBeCorrectedOrReset() {
    ImportBatchResponse batch = upload("2019-01-05;0.00;CHF;Info;;");

    correction(batch.id(), 1, batch.version(), request("EXPENSE", DAY, "-1.00", "Info"))
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    resetStatus(batch.id(), 1, batch.version()).isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    assertThat(get(batch.id()).version()).isEqualTo(batch.version());
  }

  // --- refused corrections
  // ------------------------------------------------------------------------

  @Test
  void valuesTheLedgerRefusesAreA422WithItsReasonAndChangeNothing() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    ImportRowResponse before = row(batch.id(), 1);

    for (ImportRowCorrectionRequest refused :
        List.of(
            request("EXPENSE", DAY, "2.00", "Wrong sign"),
            request("CREDIT_CARD_PURCHASE", DAY, "-2.00", "No card"),
            request("BUY", DAY, "-2.00", "No security"),
            request("TRANSFER", DAY, "0.00", "Moves nothing"))) {
      correction(batch.id(), 1, batch.version(), refused)
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
          .expectBody()
          .jsonPath("$.code")
          .isEqualTo("UNPROCESSABLE")
          .jsonPath("$.detail")
          .isNotEmpty();
    }
    correction(batch.id(), 1, batch.version(), request(null, null, "1.23456", "x".repeat(501)))
        .isBadRequest();

    assertThat(row(batch.id(), 1)).isEqualTo(before);
    assertThat(get(batch.id())).isEqualTo(batch);
  }

  @Test
  void aForeignRowNeedsAnExchangeRateForItsCorrectedDate() throws Exception {
    // No provider or rate knows this currency, so the file's row is an error and stays one.
    ImportBatchResponse batch = upload("2019-01-05;-2.00;XAF;Kiosk;;");
    assertThat(row(batch.id(), 1).error().code()).isEqualTo("IMPORT_ROW_FX_RATE_UNAVAILABLE");

    correction(batch.id(), 1, batch.version(), request("EXPENSE", DAY, "-3.00", "Kiosk"))
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
        .expectBody()
        .jsonPath("$.detail")
        .isEqualTo("No exchange rate from XAF to CHF is available for 2019-01-05.");
  }

  /** A CSV row's own text is not cut, so it must not stand in the way of its other values. */
  @Test
  void aLongTextOfTheFileCanStayButNotBeReplacedByAnother() {
    String text = "x".repeat(620);
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;" + text + ";;");

    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("EXPENSE", DAY, "-3.00", text));
    assertThat(corrected.row().canonical().amount()).isEqualByComparingTo("-3.00");
    assertThat(corrected.row().canonical().description()).isEqualTo(text);

    int version = corrected.batch().version();
    correction(batch.id(), 1, version, request("EXPENSE", DAY, "-3.00", "y".repeat(501)))
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
        .expectBody()
        .jsonPath("$.detail")
        .isEqualTo("A changed description can have at most 500 characters.");
    correction(batch.id(), 1, version, request("EXPENSE", DAY, "-3.00", "y".repeat(500))).isOk();
  }

  // --- access ------------------------------------------------------------------------------------

  @Test
  void aBatchUnderAnotherOrAnUnknownAccountIsTheAuditedNotFound() throws Exception {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    UUID own = account;

    for (UUID other : List.of(createAccount("Other", "CASH", "CHF"), UUID.randomUUID())) {
      account = other;
      assertNotFound(token, batch);
    }

    account = own;
    awaitDenials(batch.id(), 2);
    assertThat(row(batch.id(), 1).correction()).isNull();
  }

  @Test
  void neitherAnotherWorkspaceNorAnAdministratorReachesARow() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    String administrator =
        WorkspaceLoginFixtures.loginAdministrator(anonymousClient()).accessToken();
    WorkspaceLoginFixtures.createStandardUser(
        anonymousClient(), administrator, "other@example.com", PASSWORD, "Other", "CHF");

    assertNotFound(login("other@example.com"), batch);
    for (RestTestClient.ResponseSpec response : bothWrites(administrator, batch)) {
      response.expectStatus().is4xxClientError();
    }
    assertThat(row(batch.id(), 1).correction()).isNull();
  }

  @Test
  void anArchivedAccountTakesNoCorrection() throws Exception {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    execute("UPDATE account SET status = 'ARCHIVED', archived_at = now() WHERE id = ?", account);

    for (RestTestClient.ResponseSpec response : bothWrites(token, batch)) {
      response
          .expectStatus()
          .isEqualTo(HttpStatus.CONFLICT)
          .expectBody()
          .jsonPath("$.code")
          .isEqualTo("ACCOUNT_ARCHIVED");
    }
  }

  @Test
  void aCorrectionNeedsTheBatchsCurrentVersionAnOpenBatchAndAnExistingRow() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    ImportRowCorrectionRequest valid = request("EXPENSE", DAY, "-3.00", "Kiosk");

    correction(batch.id(), 1, null, valid).isEqualTo(HttpStatus.PRECONDITION_REQUIRED);
    correction(batch.id(), 1, batch.version() + 1, valid).isEqualTo(HttpStatus.PRECONDITION_FAILED);
    resetStatus(batch.id(), 1, batch.version() + 1).isEqualTo(HttpStatus.PRECONDITION_FAILED);
    correction(batch.id(), 9, batch.version(), valid).isNotFound();
    correction(UUID.randomUUID(), 1, 0, valid).isNotFound();

    ImportBatchResponse committed = commit(account, batch.id(), batch.version());
    correction(batch.id(), 1, committed.version(), valid)
        .isEqualTo(HttpStatus.CONFLICT)
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo("IMPORT_BATCH_STATE");
    resetStatus(batch.id(), 1, committed.version()).isEqualTo(HttpStatus.CONFLICT);
  }

  // --- reset -------------------------------------------------------------------------------------

  @Test
  void aResetBringsTheFilesValuesBackAndChecksForDuplicatesAgain() {
    ImportBatchResponse batch = upload("2019-01-05;-20.00;CHF;Pharmacy;;");
    CorrectedImportRowResponse first =
        correct(batch, 1, request("EXPENSE", DAY, "-21.00", "Pharmacy"));
    CorrectedImportRowResponse second =
        correct(first.batch(), 1, request("FEE", DAY, "-22.00", "Fee"));
    // Still the file's values, not the first correction's.
    assertThat(second.row().correction().fileValues().amount()).isEqualByComparingTo("-20.00");
    TransactionResponse booked = recordManual("-20.00", "Pharmacy");

    CorrectedImportRowResponse reset = reset(second.batch(), 1);

    assertThat(reset.row().correction()).isNull();
    assertThat(reset.row().canonical().transactionType()).isEqualTo("EXPENSE");
    assertThat(reset.row().canonical().description()).isEqualTo("Pharmacy");
    assertThat(reset.row().status()).isEqualTo("DUPLICATE");
    assertThat(reset.row().duplicateOfTransactionId()).isEqualTo(booked.id());
    assertThat(storedCounts(batch.id())).containsExactly(1, 0);
    assertThat(reset(reset.batch(), 1)).as("nothing left to reset").isEqualTo(reset);
  }

  @Test
  void aResetErrorRowIsTheSameErrorAgain() {
    ImportBatchResponse batch = upload("not a date;-2.00;CHF;Kiosk;;");
    ImportRowResponse error = row(batch.id(), 1);
    CorrectedImportRowResponse corrected =
        correct(batch, 1, request("EXPENSE", DAY, "-2.00", "Kiosk"));

    CorrectedImportRowResponse reset = reset(corrected.batch(), 1);

    assertThat(reset.row()).isEqualTo(error);
    assertThat(reset.batch().counts()).isEqualTo(batch.counts());
    assertThat(storedCounts(batch.id())).containsExactly(0, 1);
  }

  @Test
  void sendingTheFilesOwnValuesIsNoCorrectionAndTheSameCorrectionTwiceChangesNothing() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");
    ImportRowCorrectionRequest asInTheFile = request("EXPENSE", DAY, "-2.0", "Kiosk");

    CorrectedImportRowResponse unchanged = correct(batch, 1, asInTheFile);
    assertThat(unchanged.row().correction()).isNull();
    assertThat(unchanged.batch()).isEqualTo(batch);

    ImportRowCorrectionRequest other = request("EXPENSE", DAY, "-3.00", "Kiosk");
    CorrectedImportRowResponse corrected = correct(batch, 1, other);
    assertThat(correct(corrected.batch(), 1, other)).isEqualTo(corrected);
    assertThat(correct(corrected.batch(), 1, asInTheFile).row().correction()).isNull();
  }

  // --- the database's own rule
  // --------------------------------------------------------------------

  @Test
  void theDatabaseRefusesACorrectionWithoutItsAuthor() {
    ImportBatchResponse batch = upload("2019-01-05;-2.00;CHF;Kiosk;;");

    assertThatThrownBy(
            () ->
                execute(
                    "UPDATE import_row_raw SET corrected_at = now() WHERE import_batch_id = ?",
                    batch.id()))
        .hasMessageContaining("chk_import_row_raw_correction_recorded");
  }

  // --- helpers
  // ------------------------------------------------------------------------------------

  private static ImportRowCorrectionRequest request(
      String type, LocalDate day, String amount, String description) {
    return new ImportRowCorrectionRequest(type, day, new BigDecimal(amount), description);
  }

  private void assertNotFound(String bearer, ImportBatchResponse batch) {
    for (RestTestClient.ResponseSpec response : bothWrites(bearer, batch)) {
      response.expectStatus().isNotFound();
    }
  }

  // A valid correction and a reset of the batch's first row, as bearer.
  private List<RestTestClient.ResponseSpec> bothWrites(String bearer, ImportBatchResponse batch) {
    String version = "\"" + batch.version() + "\"";
    return List.of(
        client(bearer)
            .put()
            .uri(correctionUri(batch.id(), 1))
            .header(HttpHeaders.IF_MATCH, version)
            .contentType(MediaType.APPLICATION_JSON)
            .body(request("EXPENSE", DAY, "-3.00", "Kiosk"))
            .exchange(),
        client(bearer)
            .delete()
            .uri(correctionUri(batch.id(), 1))
            .header(HttpHeaders.IF_MATCH, version)
            .exchange());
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

  // The denials are written in their own transactions, after the answer.
  private void awaitDenials(UUID batchId, int atLeast) throws InterruptedException {
    Instant deadline = Instant.now().plus(Duration.ofSeconds(10));
    long found;
    do {
      found =
          count(
              "SELECT count(*) FROM authorization_denial_log"
                  + " WHERE requested_entity_type = 'ImportBatch' AND requested_entity_id = ?",
              batchId);
      if (found >= atLeast) {
        return;
      }
      Thread.sleep(100);
    } while (Instant.now().isBefore(deadline));
    assertThat(found).isGreaterThanOrEqualTo(atLeast);
  }

  private void storeRate(String base, String quote, String rate) throws SQLException {
    execute(
        "INSERT INTO fx_rate (base_currency, quote_currency, rate_date, rate, source)"
            + " VALUES (?, ?, ?, ?, 'ECB') ON CONFLICT DO NOTHING",
        base,
        quote,
        DAY,
        new BigDecimal(rate));
  }

  // An imported row is voided, which needs a reason; one recorded by hand is deleted.
  private void removeFromLedger(UUID transactionId) {
    client()
        .delete()
        .uri(transactionUri(transactionId) + "?reason=Booked%20twice")
        .header(HttpHeaders.IF_MATCH, transactionEtag(transactionId))
        .exchange()
        .expectStatus()
        .is2xxSuccessful();
  }

  private void editInLedger(UUID transactionId, String amount, String description) {
    client()
        .put()
        .uri(transactionUri(transactionId))
        .header(HttpHeaders.IF_MATCH, transactionEtag(transactionId))
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            Map.of(
                "transactionType",
                "EXPENSE",
                "bookingDate",
                DAY.toString(),
                "amount",
                amount,
                "currency",
                "CHF",
                "merchantDescription",
                description,
                "reason",
                "Wrong amount",
                "clearExecutedAt",
                false))
        .exchange()
        .expectStatus()
        .is2xxSuccessful();
  }

  private String transactionUri(UUID transactionId) {
    return "/api/v1/accounts/" + account + "/transactions/" + transactionId;
  }

  private String transactionEtag(UUID transactionId) {
    return client()
        .get()
        .uri(transactionUri(transactionId))
        .exchange()
        .expectStatus()
        .isOk()
        .returnResult(String.class)
        .getResponseHeaders()
        .getETag();
  }

  private CorrectedImportRowResponse correct(
      ImportBatchResponse batch, int rowNumber, ImportRowCorrectionRequest request) {
    return stored(
        batch.id(),
        client()
            .put()
            .uri(correctionUri(batch.id(), rowNumber))
            .header(HttpHeaders.IF_MATCH, "\"" + batch.version() + "\"")
            .contentType(MediaType.APPLICATION_JSON)
            .body(request)
            .exchange());
  }

  private CorrectedImportRowResponse reset(ImportBatchResponse batch, int rowNumber) {
    return stored(
        batch.id(),
        client()
            .delete()
            .uri(correctionUri(batch.id(), rowNumber))
            .header(HttpHeaders.IF_MATCH, "\"" + batch.version() + "\"")
            .exchange());
  }

  private CorrectedImportRowResponse stored(UUID batchId, RestTestClient.ResponseSpec response) {
    return CurrentVersion.storedEtag(
        response.expectStatus().isOk().expectBody(CorrectedImportRowResponse.class).returnResult(),
        dataSource,
        "import_batch",
        batchId);
  }

  private RestTestClient.ResponseSpec exchangeCorrection(
      UUID batchId, int rowNumber, Integer version, ImportRowCorrectionRequest request) {
    RestTestClient.RequestBodySpec spec = client().put().uri(correctionUri(batchId, rowNumber));
    if (version != null) {
      spec = spec.header(HttpHeaders.IF_MATCH, "\"" + version + "\"");
    }
    return spec.contentType(MediaType.APPLICATION_JSON).body(request).exchange();
  }

  private StatusAssertions correction(
      UUID batchId, int rowNumber, Integer version, ImportRowCorrectionRequest request) {
    return exchangeCorrection(batchId, rowNumber, version, request).expectStatus();
  }

  private StatusAssertions resetStatus(UUID batchId, int rowNumber, int version) {
    return client()
        .delete()
        .uri(correctionUri(batchId, rowNumber))
        .header(HttpHeaders.IF_MATCH, "\"" + version + "\"")
        .exchange()
        .expectStatus();
  }

  private String correctionUri(UUID batchId, int rowNumber) {
    return imports() + "/" + batchId + "/rows/" + rowNumber + "/correction";
  }

  private ImportBatchResponse upload(String... rows) {
    return upload(token, account, csv(rows), template)
        .expectStatus()
        .isCreated()
        .expectBody(ImportBatchResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private ImportRowResponse row(UUID batchId, int rowNumber) {
    return rows(batchId, "").content().get(rowNumber - 1);
  }

  // The batch's stored duplicate and error counts.
  private List<Object> storedCounts(UUID batchId) {
    return List.copyOf(
        rowsOf(
                "SELECT duplicate_row_count, error_row_count FROM import_batch WHERE id = ?",
                batchId)
            .get(0)
            .values());
  }

  private List<TransactionHistoryEntryResponse> history(UUID transactionId) {
    return client()
        .get()
        .uri(
            "/api/v1/accounts/"
                + account
                + "/transactions/"
                + transactionId
                + "/history?sort=occurredAt,asc")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(
            new ParameterizedTypeReference<PageResponse<TransactionHistoryEntryResponse>>() {})
        .returnResult()
        .getResponseBody()
        .content();
  }

  private TransactionResponse recordManual(String amount, String description) {
    return recordManual(account, "EXPENSE", amount, "CHF", description, null);
  }

  private RestTestClient.ResponseSpec upload(
      String bearer, UUID accountId, byte[] content, UUID templateId) {
    HttpHeaders fileHeaders = new HttpHeaders();
    fileHeaders.setContentType(MediaType.parseMediaType("text/csv"));
    fileHeaders.setContentDispositionFormData("file", "statement.csv");
    MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
    body.add("file", new HttpEntity<>(new ByteArrayResource(content), fileHeaders));
    if (templateId != null) {
      body.add("templateId", templateId.toString());
    }
    return client(bearer)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/imports")
        .contentType(MediaType.MULTIPART_FORM_DATA)
        .body(body)
        .exchange();
  }

  private ImportBatchResponse get(UUID batchId) {
    return client()
        .get()
        .uri(imports() + "/" + batchId)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(ImportBatchResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private PageResponse<ImportRowResponse> rows(UUID batchId, String query) {
    return client()
        .get()
        .uri(imports() + "/" + batchId + "/rows" + query)
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(new ParameterizedTypeReference<PageResponse<ImportRowResponse>>() {})
        .returnResult()
        .getResponseBody();
  }

  private ImportBatchResponse include(UUID batchId, int version, int rowNumber, boolean included) {
    EntityExchangeResult<ImportBatchResponse> result =
        client()
            .patch()
            .uri(imports() + "/" + batchId + "/rows/" + rowNumber)
            .header(HttpHeaders.IF_MATCH, "\"" + version + "\"")
            .contentType(MediaType.APPLICATION_JSON)
            .body(new ImportRowInclusionRequest(included))
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(ImportBatchResponse.class)
            .returnResult();
    return CurrentVersion.storedEtag(result, dataSource, "import_batch", batchId);
  }

  private ImportBatchResponse commit(UUID accountId, UUID batchId, int version) {
    EntityExchangeResult<ImportBatchResponse> result =
        client()
            .post()
            .uri("/api/v1/accounts/" + accountId + "/imports/" + batchId + "/commit")
            .header(HttpHeaders.IF_MATCH, "\"" + version + "\"")
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(ImportBatchResponse.class)
            .returnResult();
    return CurrentVersion.storedEtag(result, dataSource, "import_batch", batchId);
  }

  private TransactionResponse recordManual(
      UUID accountId, String type, String amount, String currency, String description, String mcc) {
    CreateTransactionRequest request =
        TransactionRequests.cash(
            type,
            DAY,
            new BigDecimal(amount),
            currency,
            description,
            mcc,
            null,
            null,
            null,
            null,
            null);
    return client()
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

  private UUID createAccount(String name, String type, String currency) {
    return client()
        .post()
        .uri("/api/v1/accounts")
        .contentType(MediaType.APPLICATION_JSON)
        .body(AccountRequests.account(name, type, currency).build())
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(AccountSummaryResponse.class)
        .returnResult()
        .getResponseBody()
        .id();
  }

  private ImportTemplateResponse createTemplate(ImportTemplateRequest request) {
    return client()
        .post()
        .uri("/api/v1/import-templates")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(ImportTemplateResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private String bootstrapStandardUser() {
    return WorkspaceLoginFixtures.bootstrapStandardUser(
            anonymousClient(), "admin@example.com", PASSWORD, "Test Workspace", "CHF")
        .accessToken();
  }

  private String imports() {
    return "/api/v1/accounts/" + account + "/imports";
  }

  private RestTestClient client() {
    return client(token);
  }

  private RestTestClient client(String bearer) {
    return RestTestClient.bindToServer()
        .baseUrl("http://localhost:%d".formatted(port))
        .defaultHeader("Authorization", "Bearer " + bearer)
        .build();
  }

  private RestTestClient anonymousClient() {
    return RestTestClient.bindToServer().baseUrl("http://localhost:%d".formatted(port)).build();
  }

  private static byte[] csv(String... rows) {
    return (SIMPLE_HEADER + "\n" + String.join("\n", rows) + "\n").getBytes(StandardCharsets.UTF_8);
  }

  private long count(String sql, Object... parameters) {
    return ((Number) single(sql, parameters)).longValue();
  }

  private Object single(String sql, Object... parameters) {
    List<Map<String, Object>> rows = rowsOf(sql, parameters);
    assertThat(rows).hasSize(1);
    return rows.get(0).values().iterator().next();
  }

  private List<Map<String, Object>> rowsOf(String sql, Object... parameters) {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement = connection.prepareStatement(sql)) {
      for (int i = 0; i < parameters.length; i++) {
        statement.setObject(i + 1, parameters[i]);
      }
      try (ResultSet resultSet = statement.executeQuery()) {
        List<Map<String, Object>> rows = new ArrayList<>();
        int columns = resultSet.getMetaData().getColumnCount();
        while (resultSet.next()) {
          Map<String, Object> row = new LinkedHashMap<>();
          for (int i = 1; i <= columns; i++) {
            row.put(resultSet.getMetaData().getColumnName(i), resultSet.getObject(i));
          }
          rows.add(row);
        }
        return rows;
      }
    } catch (SQLException e) {
      throw new IllegalStateException(e);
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

  private static ImportTemplateRequest simpleTemplate(String name, List<String> headerColumns) {
    return simpleTemplate(
        name,
        headerColumns,
        new ImportColumnMapping(
            "Date",
            null,
            "Amount",
            null,
            null,
            "Currency",
            "Text",
            null,
            "Reference",
            null,
            "MCC",
            null,
            null));
  }

  private static ImportTemplateRequest simpleTemplate(
      String name, List<String> headerColumns, ImportColumnMapping mapping) {
    return new ImportTemplateRequest(
        name,
        null,
        null,
        ";",
        "UTF-8",
        ".",
        null,
        "yyyy-MM-dd",
        0,
        0,
        0,
        "SINGLE_SIGNED_COLUMN",
        "PER_ROW",
        null,
        mapping,
        Map.of(),
        null,
        headerColumns,
        null,
        null);
  }
}
