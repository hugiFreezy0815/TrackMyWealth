package com.trackmywealth.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.trackmywealth.backend.dto.AccountSummaryResponse;
import com.trackmywealth.backend.dto.AccountValuation;
import com.trackmywealth.backend.dto.AmortisationScheduleEntryRequest;
import com.trackmywealth.backend.dto.CashFlowResponse;
import com.trackmywealth.backend.dto.CorrectTransactionRequest;
import com.trackmywealth.backend.dto.CreateLoanRepaymentRequest;
import com.trackmywealth.backend.dto.LoanRepaymentResponse;
import com.trackmywealth.backend.dto.LoanRepaymentSplitValues;
import com.trackmywealth.backend.dto.LoanRepaymentYearTotalResponse;
import com.trackmywealth.backend.dto.LoanRepaymentYearlyTotalsResponse;
import com.trackmywealth.backend.dto.LoginRequest;
import com.trackmywealth.backend.dto.LoginResponse;
import com.trackmywealth.backend.dto.NetWorthResponse;
import com.trackmywealth.backend.dto.OpeningBalanceRequest;
import com.trackmywealth.backend.dto.PageResponse;
import com.trackmywealth.backend.dto.SetSettlementSourceRequest;
import com.trackmywealth.backend.dto.SettlementMatchResponse;
import com.trackmywealth.backend.dto.TransactionCorrectionResponse;
import com.trackmywealth.backend.dto.TransactionRemovalResponse;
import com.trackmywealth.backend.dto.TransactionResponse;
import com.trackmywealth.backend.dto.ValueBasisValues;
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
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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
 * US-10-02: a loan or mortgage payment is split into interest (an expense) and principal (a
 * balance-sheet movement). The DoD's V-14 of the golden verification dataset (EPIC 27) is {@link
 * #v14aMortgagePaymentIsSplitIntoInterestExpenseAndPrincipalRepayment}; the rest pin each split
 * source, the savings-rate methodology, the loan's value, and removing, restoring and correcting a
 * payment as one entry - all against PostgreSQL.
 */
@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class LoanRepaymentControllerTest {

  private static final String PASSWORD = "correct-horse-battery-staple";
  private static final String DEBT_REPAYMENT = "DEBT_REPAYMENT";
  private static final String EXPENSE = "EXPENSE";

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
              // V87 refuses to delete a loan payment, as V68 a transaction.
              LedgerCleanup.withGuardsOff("DELETE FROM loan_payment"),
              "DELETE FROM amortisation_schedule_entry",
              "DELETE FROM savings_rate_methodology",
              "DELETE FROM settlement_match",
              "DELETE FROM transaction_categorization_log",
              LedgerCleanup.DELETE_ALL_TRANSACTIONS,
              "DELETE FROM account_credit_card",
              "DELETE FROM account_mortgage",
              "DELETE FROM account_loan",
              "DELETE FROM account_snapshot",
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

  // --- DoD: V-14
  // ----------------------------------------------------------------------------------

  @Test
  void v14aMortgagePaymentIsSplitIntoInterestExpenseAndPrincipalRepayment() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    scheduleEntry(token, mortgage.id(), today(), "800.00", "1200.00", "498800.00");

    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "2000.00", null, null));

    assertThat(payment.splitSource()).isEqualTo(LoanRepaymentSplitValues.SCHEDULE);
    assertThat(payment.splitEstimated()).isFalse();
    assertThat(payment.interestAmount()).isEqualByComparingTo("800.00");
    assertThat(payment.principalAmount()).isEqualByComparingTo("1200.00");
    assertThat(payment.amortisationScheduleEntryId()).isNotNull();
    TransactionResponse outflow = row(payment, current.id(), DEBT_REPAYMENT);
    TransactionResponse inflow = row(payment, mortgage.id(), DEBT_REPAYMENT);
    TransactionResponse interest = row(payment, current.id(), EXPENSE);
    assertThat(outflow.amount()).isEqualByComparingTo("-1200.00");
    assertThat(outflow.internalTransfer()).isTrue();
    assertThat(outflow.counterpartyAccountId()).isEqualTo(mortgage.id());
    assertThat(inflow.amount()).isEqualByComparingTo("1200.00");
    assertThat(inflow.internalTransfer()).isTrue();
    assertThat(inflow.relatedTransactionId()).isEqualTo(outflow.id());
    assertThat(interest.amount()).isEqualByComparingTo("-800.00");
    assertThat(interest.internalTransfer()).isFalse();
    assertThat(interest.relatedTransactionId()).isEqualTo(outflow.id());
    assertThat(interest.categoryId()).isEqualTo(shippedCategory("LOAN_INTEREST"));
    assertThat(interest.categoryAssignedBy()).isEqualTo("TRANSACTION_TYPE");

    // CHF 800 is an expense, CHF 1,200 debt repayment - saving by default, never spending.
    CashFlowResponse flow = cashFlow(token);
    assertThat(chf(flow.spending())).isEqualByComparingTo("800.00");
    assertThat(chf(flow.saving())).isEqualByComparingTo("1200.00");
    assertThat(flow.income()).isEmpty();
    assertThat(flow.pendingReview()).isEmpty();
    assertThat(flow.complete()).isTrue();

    // The debt fell by the principal only, so net worth fell by the interest only.
    AccountValuation owed = balance(token, mortgage.id());
    assertThat(owed.value()).isEqualByComparingTo("498800.00");
    assertThat(owed.valueBasis()).isEqualTo(ValueBasisValues.ORIGINAL_PRINCIPAL_LESS_REPAYMENTS);
    NetWorthResponse netWorth = netWorth(token);
    assertThat(netWorth.totalLiabilities()).isEqualByComparingTo("498800.00");
    assertThat(netWorth.approximate()).isTrue();
  }

  // --- savings-rate methodology
  // -------------------------------------------------------------------

  @Test
  void withoutMortgagePrincipalInTheMethodologyThePrincipalIsNotSaving() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    execute(
        "INSERT INTO savings_rate_methodology (workspace_id, include_mortgage_principal)"
            + " SELECT workspace_id, FALSE FROM account WHERE id = ?",
        mortgage.id());

    repay(token, mortgage.id(), payment(current.id(), "2000.00", "800.00", null));

    CashFlowResponse flow = cashFlow(token);
    assertThat(chf(flow.spending())).isEqualByComparingTo("800.00");
    assertThat(flow.saving()).isEmpty();
    assertThat(flow.complete()).isTrue();
  }

  @Test
  void principalPaidFromASavingsAccountMovesMoneyBetweenTwoSavingAccounts() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse savings = createAccount(token, "SAVINGS", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");

    repay(token, mortgage.id(), payment(savings.id(), "2000.00", "800.00", null));

    CashFlowResponse flow = cashFlow(token);
    assertThat(chf(flow.spending())).isEqualByComparingTo("800.00");
    assertThat(flow.saving()).isEmpty();
  }

  // --- the other split sources
  // --------------------------------------------------------------------

  @Test
  void aStatedSplitIsRecordedAsGivenWithoutTheEstimateFlag() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    scheduleEntry(token, mortgage.id(), today(), "800.00", "1200.00", "498800.00");

    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "2000.00", "750.00", null));

    assertThat(payment.splitSource()).isEqualTo(LoanRepaymentSplitValues.STATED);
    assertThat(payment.splitEstimated()).isFalse();
    assertThat(payment.interestAmount()).isEqualByComparingTo("750.00");
    assertThat(payment.principalAmount()).isEqualByComparingTo("1250.00");
  }

  // #473 AC: 60 rows on the same date, read as pages 0 and 1 of 50, appear exactly once each - the
  // id tie-breaker alone orders them.
  @Test
  void sixtyRepaymentsOnOneDateArePagedWithoutOverlap() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse paying = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse loan = createLoanWithoutRate(token, "20000.00");
    java.util.Set<UUID> recorded = new java.util.HashSet<>();
    for (int i = 0; i < 60; i++) {
      recorded.add(
          repay(token, loan.id(), payment(paying.id(), (100 + i) + ".00", null, null)).id());
    }

    PageResponse<LoanRepaymentResponse> page0 = repaymentPage(token, loan.id(), 0);
    PageResponse<LoanRepaymentResponse> page1 = repaymentPage(token, loan.id(), 1);

    assertThat(page0.page()).isEqualTo(new PageResponse.PageMetadata(0, 50, 60, 2));
    assertThat(page0.content()).hasSize(50);
    assertThat(page1.content()).hasSize(10);
    assertThat(
            java.util.stream.Stream.concat(page0.content().stream(), page1.content().stream())
                .map(LoanRepaymentResponse::id)
                .toList())
        .doesNotHaveDuplicates()
        .containsExactlyInAnyOrderElementsOf(recorded);
    client(token)
        .get()
        .uri("/api/v1/accounts/" + loan.id() + "/repayments?sort=unknown")
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.BAD_REQUEST)
        .expectBody()
        .jsonPath("$.code")
        .isEqualTo("INVALID_SORT");
  }

  private PageResponse<LoanRepaymentResponse> repaymentPage(String token, UUID loanId, int page) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + loanId + "/repayments?page=" + page + "&size=50")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(new ParameterizedTypeReference<PageResponse<LoanRepaymentResponse>>() {})
        .returnResult()
        .getResponseBody();
  }

  @Test
  void anExtraRepaymentAgainstTheScheduleIsFlaggedAsAnEstimate() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    scheduleEntry(token, mortgage.id(), today(), "800.00", "1200.00", "498800.00");

    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "2500.00", null, null));

    assertThat(payment.splitSource()).isEqualTo(LoanRepaymentSplitValues.SCHEDULE);
    assertThat(payment.splitEstimated()).isTrue();
    assertThat(payment.principalAmount()).isEqualByComparingTo("1700.00");
  }

  @Test
  void withoutAScheduleTheInterestIsEstimatedFromTheRateAndWhatIsStillOwed() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "480000.00", "2.0");

    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "2000.00", null, null));

    // 480,000 x 2% / 12
    assertThat(payment.splitSource()).isEqualTo(LoanRepaymentSplitValues.ESTIMATED);
    assertThat(payment.splitEstimated()).isTrue();
    assertThat(payment.interestAmount()).isEqualByComparingTo("800.00");
    assertThat(payment.principalAmount()).isEqualByComparingTo("1200.00");
  }

  @Test
  void anUnknownSplitIsPendingReviewNeverSilentlyInterestOrPrincipal() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse loan = createLoanWithoutRate(token, "20000.00");

    LoanRepaymentResponse payment =
        repay(token, loan.id(), payment(current.id(), "500.00", null, null));

    assertThat(payment.splitSource()).isEqualTo(LoanRepaymentSplitValues.UNKNOWN);
    assertThat(payment.splitEstimated()).isTrue();
    assertThat(payment.interestAmount()).isNull();
    assertThat(payment.principalAmount()).isNull();
    assertThat(payment.transactions())
        .hasSize(2)
        .allSatisfy(
            row -> {
              assertThat(row.transactionType()).isEqualTo(DEBT_REPAYMENT);
              assertThat(row.internalTransfer()).isFalse();
            });

    CashFlowResponse flow = cashFlow(token);
    assertThat(flow.spending()).isEmpty();
    assertThat(flow.saving()).isEmpty();
    assertThat(chf(flow.pendingReview())).isEqualByComparingTo("500.00");
    assertThat(flow.complete()).isFalse();
  }

  @Test
  void anInterestOnlyPaymentWritesOnlyTheExpenseAndLeavesTheDebtAsItWas() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");

    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "800.00", "800.00", null));

    assertThat(payment.principalAmount()).isEqualByComparingTo("0");
    assertThat(payment.transactions())
        .singleElement()
        .satisfies(
            row -> {
              assertThat(row.transactionType()).isEqualTo(EXPENSE);
              assertThat(row.counterpartyAccountId()).isEqualTo(mortgage.id());
              assertThat(row.relatedTransactionId()).isNull();
            });
    AccountValuation owed = balance(token, mortgage.id());
    assertThat(owed.value()).isEqualByComparingTo("500000.00");
    assertThat(owed.valueBasis()).isEqualTo(ValueBasisValues.ORIGINAL_PRINCIPAL);
  }

  // --- one entry: removed, restored and corrected together
  // ----------------------------------------

  @Test
  void removingTheInterestRemovesTheWholePaymentAndRestoringItBringsItAllBack() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "2000.00", "800.00", null));
    TransactionResponse interest = row(payment, current.id(), EXPENSE);

    TransactionRemovalResponse removed =
        client(token)
            .delete()
            .uri(rowUri(current.id(), interest.id()))
            .headers(CurrentVersion.ifMatch(dataSource, "transaction", interest.id()))
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(TransactionRemovalResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(removed.affected())
        .extracting(TransactionResponse::id)
        .containsExactlyInAnyOrderElementsOf(
            payment.transactions().stream().map(TransactionResponse::id).toList());
    assertThat(cashFlow(token).spending()).isEmpty();
    assertThat(cashFlow(token).saving()).isEmpty();
    assertThat(balance(token, mortgage.id()).value()).isEqualByComparingTo("500000.00");

    TransactionResponse inflow = row(payment, mortgage.id(), DEBT_REPAYMENT);
    TransactionRemovalResponse restored =
        client(token)
            .post()
            .uri(rowUri(mortgage.id(), inflow.id()) + "/restore")
            .headers(CurrentVersion.ifMatch(dataSource, "transaction", inflow.id()))
            .exchange()
            .expectStatus()
            .isOk()
            .expectBody(TransactionRemovalResponse.class)
            .returnResult()
            .getResponseBody();

    assertThat(restored.affected()).hasSize(3);
    assertThat(chf(cashFlow(token).spending())).isEqualByComparingTo("800.00");
    assertThat(balance(token, mortgage.id()).value()).isEqualByComparingTo("498800.00");
  }

  @Test
  void investmentFieldsOnLoanPaymentsGetTheOrdinaryExpenseValidation() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "2000.00", "800.00", null));
    TransactionResponse interest = row(payment, current.id(), EXPENSE);
    TransactionResponse expense = record(token, current.id(), EXPENSE, "-800.00", today());
    List<TransactionResponse> payingBefore = list(token, current.id());
    List<TransactionResponse> loanBefore = list(token, mortgage.id());
    Map<String, Object> investmentFields =
        Map.of(
            "securityId",
            UUID.randomUUID(),
            "quantity",
            new BigDecimal("2"),
            "unitPrice",
            new BigDecimal("4"),
            "tradeDate",
            today(),
            "settlementDate",
            today(),
            "executedAt",
            "2026-03-02T09:15:42Z",
            "grossAmount",
            new BigDecimal("8"),
            "taxWithheldAmount",
            new BigDecimal("1"));
    String investmentError =
        "securityId, quantity, unitPrice, tradeDate, settlementDate, executedAt, grossAmount"
            + " and taxWithheldAmount are only valid for BUY, DIVIDEND, SELL.";

    correct(token, expense, Map.of("securityId", investmentFields.get("securityId")))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
        .expectBody()
        .jsonPath("$.detail")
        .isEqualTo(investmentError);

    for (var field : investmentFields.entrySet()) {
      correct(
              token,
              interest,
              Map.of(field.getKey(), field.getValue(), "merchantDescription", "Rejected edit"))
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
          .expectBody()
          .jsonPath("$.detail")
          .isEqualTo(investmentError);
    }

    assertThat(list(token, current.id())).containsExactlyInAnyOrderElementsOf(payingBefore);
    assertThat(list(token, mortgage.id())).containsExactlyInAnyOrderElementsOf(loanBefore);
  }

  @Test
  void loanPaymentFinancialChangesConflictAndLeaveTheWholePaymentIntact() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "2000.00", "800.00", null));
    List<TransactionResponse> payingBefore = list(token, current.id());
    List<TransactionResponse> loanBefore = list(token, mortgage.id());
    Map<String, Object> changedFields =
        Map.of(
            "amount", new BigDecimal("1"),
            "feeAmount", new BigDecimal("4"),
            "fxRateToAccountCurrency", new BigDecimal("1.2"),
            "billedAmount", new BigDecimal("-801"),
            "counterpartyAccountId", UUID.randomUUID(),
            "counterpartyAmount", new BigDecimal("801"),
            "mcc", "5411");

    for (TransactionResponse leg : payment.transactions()) {
      for (var field : changedFields.entrySet()) {
        correct(
                token,
                leg,
                Map.of(field.getKey(), field.getValue(), "merchantDescription", "Rejected edit"))
            .expectStatus()
            .isEqualTo(HttpStatus.CONFLICT)
            .expectBody()
            .jsonPath("$.detail")
            .value(
                detail ->
                    assertThat(detail.toString())
                        .contains("remove the payment and record it again"));
      }
    }

    assertThat(list(token, current.id())).containsExactlyInAnyOrderElementsOf(payingBefore);
    assertThat(list(token, mortgage.id())).containsExactlyInAnyOrderElementsOf(loanBefore);
    assertThat(repayments(token, mortgage.id()))
        .extracting(LoanRepaymentResponse::id)
        .containsExactly(payment.id());
  }

  @ParameterizedTest(name = "echo optional financial fields: {0}")
  @ValueSource(booleans = {true, false})
  void loanPaymentTextChangesEditTheSameRows(boolean echoFinancialFields) throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    client(token)
        .post()
        .uri("/api/v1/accounts/" + current.id() + "/opening-balance")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new OpeningBalanceRequest(
                today().minusDays(1), new BigDecimal("10000.00"), "CHF", null))
        .exchange()
        .expectStatus()
        .isCreated();
    repay(token, mortgage.id(), payment(current.id(), "2000.00", "800.00", null));
    LoanRepaymentResponse payment = repayments(token, mortgage.id()).get(0);
    BigDecimal payingBalance = balance(token, current.id()).value();
    BigDecimal loanBalance = balance(token, mortgage.id()).value();
    Map<String, Object> textChanges =
        Map.of(
            "merchantDescription", "Mortgage payment Q1",
            "counterpartyName", "Mortgage servicer",
            "notes", "First quarter");

    for (TransactionResponse leg : payment.transactions()) {
      assertThat(leg.counterpartyAccountId())
          .isEqualTo(leg.accountId().equals(current.id()) ? mortgage.id() : current.id());
      Map<String, Object> body =
          echoFinancialFields ? financialEcho(leg) : requiredCorrectionFields(leg);
      body.putAll(textChanges);
      submitCorrection(token, leg, body)
          .expectStatus()
          .isOk()
          .expectBody(TransactionCorrectionResponse.class)
          .value(
              result -> {
                assertThat(result.transaction().id()).isEqualTo(leg.id());
                assertThat(result.removal()).isNull();
              });
    }

    List<TransactionResponse> stored = repayments(token, mortgage.id()).get(0).transactions();
    assertThat(stored)
        .extracting(TransactionResponse::id)
        .containsExactlyInAnyOrderElementsOf(
            payment.transactions().stream().map(TransactionResponse::id).toList());
    for (TransactionResponse leg : stored) {
      TransactionResponse original = row(payment, leg.accountId(), leg.transactionType());
      assertThat(leg.merchantDescription()).isEqualTo("Mortgage payment Q1");
      assertThat(leg.counterpartyName()).isEqualTo("Mortgage servicer");
      assertThat(leg.notes()).isEqualTo("First quarter");
      // Description edits can also trigger automatic categorization.
      assertThat(leg)
          .usingRecursiveComparison()
          .ignoringFields(
              "merchantDescription",
              "counterpartyName",
              "notes",
              "version",
              "categoryId",
              "categoryAssignedBy")
          .isEqualTo(original);
    }
    assertThat(balance(token, current.id()).value()).isEqualByComparingTo(payingBalance);
    assertThat(balance(token, mortgage.id()).value()).isEqualByComparingTo(loanBalance);
    // Count stored rows as well, including entries hidden by the default ledger view.
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "SELECT count(*) FROM transaction WHERE account_id IN (?, ?)")) {
      statement.setObject(1, current.id());
      statement.setObject(2, mortgage.id());
      try (ResultSet result = statement.executeQuery()) {
        assertThat(result.next()).isTrue();
        assertThat(result.getInt(1)).isEqualTo(3);
      }
    }
  }

  // --- idempotency, listing
  // -----------------------------------------------------------------------

  @Test
  void aRetryWithTheSameKeyReplaysThePaymentAndAnotherPaymentUnderItIsAConflict() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    CreateLoanRepaymentRequest request = payment(current.id(), "2000.00", "800.00", "pay-03");

    LoanRepaymentResponse first = repay(token, mortgage.id(), request);
    LoanRepaymentResponse retry = repay(token, mortgage.id(), request);

    assertThat(retry.id()).isEqualTo(first.id());
    assertThat(list(token, current.id())).hasSize(2);
    postRepayment(token, mortgage.id(), payment(current.id(), "2100.00", "800.00", "pay-03"))
        .expectStatus()
        .isEqualTo(HttpStatus.CONFLICT);
    assertThat(repayments(token, mortgage.id()))
        .singleElement()
        .satisfies(
            listed -> {
              assertThat(listed.id()).isEqualTo(first.id());
              assertThat(listed.transactions()).hasSize(3);
            });
  }

  @Test
  void aRemovedPaymentLeavesTheListAndKeepsItsKeyUntilItIsRestored() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    CreateLoanRepaymentRequest request = payment(current.id(), "2000.00", "800.00", "pay-07");
    LoanRepaymentResponse payment = repay(token, mortgage.id(), request);
    TransactionResponse interest = row(payment, current.id(), EXPENSE);
    client(token)
        .delete()
        .uri(rowUri(current.id(), interest.id()))
        .headers(CurrentVersion.ifMatch(dataSource, "transaction", interest.id()))
        .exchange()
        .expectStatus()
        .isOk();

    // Gone from the list, and its key is not replayed as if the payment were still recorded.
    assertThat(repayments(token, mortgage.id())).isEmpty();
    postRepayment(token, mortgage.id(), request).expectStatus().isEqualTo(HttpStatus.CONFLICT);
    assertThat(list(token, current.id())).as("nothing recorded by the refused retry").isEmpty();

    TransactionResponse inflow = row(payment, mortgage.id(), DEBT_REPAYMENT);
    client(token)
        .post()
        .uri(rowUri(mortgage.id(), inflow.id()) + "/restore")
        .headers(CurrentVersion.ifMatch(dataSource, "transaction", inflow.id()))
        .exchange()
        .expectStatus()
        .isOk();

    assertThat(repayments(token, mortgage.id()))
        .singleElement()
        .satisfies(listed -> assertThat(listed.transactions()).hasSize(3));
    assertThat(repay(token, mortgage.id(), request).id()).isEqualTo(payment.id());
  }

  @Test
  void deletingTheScheduleEntryAPaymentWasSplitByKeepsTheSplitAsRecorded() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    scheduleEntry(token, mortgage.id(), today(), "800.00", "1200.00", "498800.00");
    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "2000.00", null, null));
    UUID entryId = payment.amortisationScheduleEntryId();
    assertThat(entryId).isNotNull();

    // V83's ON DELETE SET NULL, the one change V87 lets through.
    client(token)
        .delete()
        .uri("/api/v1/accounts/" + mortgage.id() + "/amortisation-schedule/" + entryId)
        .headers(CurrentVersion.ifMatch(dataSource, "amortisation_schedule_entry", entryId))
        .exchange()
        .expectStatus()
        .isNoContent();

    assertThat(repayments(token, mortgage.id()))
        .singleElement()
        .satisfies(
            listed -> {
              assertThat(listed.splitSource()).isEqualTo(LoanRepaymentSplitValues.SCHEDULE);
              assertThat(listed.interestAmount()).isEqualByComparingTo("800.00");
              assertThat(listed.amortisationScheduleEntryId()).isNull();
            });
  }

  @Test
  void aLoanPaymentsRecordCannotBeChangedOrDeletedInTheDatabase() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    UUID paymentId =
        repay(token, mortgage.id(), payment(current.id(), "2000.00", "800.00", null)).id();

    for (String sql :
        List.of(
            "UPDATE loan_payment SET interest_amount = 0, principal_amount = 2000 WHERE id = ?",
            "UPDATE loan_payment SET external_id = 'other' WHERE id = ?",
            "DELETE FROM loan_payment WHERE id = ?")) {
      assertThatThrownBy(() -> execute(sql, paymentId))
          .as(sql)
          .hasMessageContaining("loan_payment_append_only");
    }
    assertThat(repayments(token, mortgage.id()))
        .singleElement()
        .satisfies(listed -> assertThat(listed.interestAmount()).isEqualByComparingTo("800.00"));
  }

  @Test
  void anotherWorkspacesLoanOrPayingAccountIsTheGenericNotFoundAndEachDenialIsAudited()
      throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    UUID foreign = accountInAnotherWorkspace();

    postRepayment(token, foreign, payment(current.id(), "2000.00", "800.00", null))
        .expectStatus()
        .isNotFound();
    client(token)
        .get()
        .uri("/api/v1/accounts/" + foreign + "/repayments")
        .exchange()
        .expectStatus()
        .isNotFound();
    client(token)
        .get()
        .uri("/api/v1/accounts/" + foreign + "/amortisation-schedule")
        .exchange()
        .expectStatus()
        .isNotFound();
    client(token)
        .post()
        .uri("/api/v1/accounts/" + foreign + "/amortisation-schedule")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new AmortisationScheduleEntryRequest(
                today(), new BigDecimal("800.00"), new BigDecimal("1200.00"), BigDecimal.ONE))
        .exchange()
        .expectStatus()
        .isNotFound();
    // Paid from another workspace's account onto the member's own mortgage.
    postRepayment(token, mortgage.id(), payment(foreign, "2000.00", "800.00", null))
        .expectStatus()
        .isNotFound();

    assertThat(deniedRequestsFor(foreign)).isEqualTo(5);
    assertThat(repayments(token, mortgage.id())).isEmpty();
  }

  // --- #693: yearly totals
  // -----------------------------------------------------------------------

  @Test
  void yearlyTotalsSumEachYearsPaymentsNewestYearFirstWithoutRemovedOnes() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "480000.00", "2.0");
    LocalDate lastYear = today().minusYears(1);
    repay(token, mortgage.id(), paymentOn(current.id(), lastYear, "2000.00", "800.00"));
    repay(token, mortgage.id(), paymentOn(current.id(), today(), "2000.00", "750.00"));
    LoanRepaymentResponse estimated =
        repay(token, mortgage.id(), paymentOn(current.id(), today(), "1500.00", null));
    LoanRepaymentResponse removed =
        repay(token, mortgage.id(), paymentOn(current.id(), today(), "999.00", "99.00"));
    TransactionResponse removedInterest = row(removed, current.id(), EXPENSE);
    client(token)
        .delete()
        .uri(rowUri(current.id(), removedInterest.id()))
        .headers(CurrentVersion.ifMatch(dataSource, "transaction", removedInterest.id()))
        .exchange()
        .expectStatus()
        .isOk();

    LoanRepaymentYearlyTotalsResponse totals = yearlyTotals(token, mortgage.id());

    assertThat(estimated.splitSource()).isEqualTo(LoanRepaymentSplitValues.ESTIMATED);
    assertThat(totals.loanAccountId()).isEqualTo(mortgage.id());
    assertThat(totals.currency()).isEqualTo("CHF");
    assertThat(totals.years())
        .extracting(LoanRepaymentYearTotalResponse::year)
        .containsExactly(today().getYear(), lastYear.getYear());
    LoanRepaymentYearTotalResponse thisYear = totals.years().get(0);
    assertThat(thisYear.amountPaid()).isEqualByComparingTo("3500.00");
    assertThat(thisYear.interestPaid())
        .isEqualByComparingTo(new BigDecimal("750.00").add(estimated.interestAmount()));
    assertThat(thisYear.principalPaid())
        .isEqualByComparingTo(new BigDecimal("1250.00").add(estimated.principalAmount()));
    assertThat(thisYear.unknownSplitAmount()).isEqualByComparingTo("0");
    assertThat(thisYear.paymentCount()).isEqualTo(2);
    assertThat(thisYear.splitEstimated()).isTrue();
    LoanRepaymentYearTotalResponse previous = totals.years().get(1);
    assertThat(previous.amountPaid()).isEqualByComparingTo("2000.00");
    assertThat(previous.interestPaid()).isEqualByComparingTo("800.00");
    assertThat(previous.principalPaid()).isEqualByComparingTo("1200.00");
    assertThat(previous.paymentCount()).isEqualTo(1);
    assertThat(previous.splitEstimated()).isFalse();
  }

  @Test
  void anUnknownSplitIsNeitherPrincipalNorInterestButItsOwnAmountAndFlagsItsYear() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse loan = createLoanWithoutRate(token, "20000.00");
    assertThat(yearlyTotals(token, loan.id()).years()).isEmpty();

    repay(token, loan.id(), payment(current.id(), "500.00", null, null));

    assertThat(yearlyTotals(token, loan.id()).years())
        .singleElement()
        .satisfies(
            year -> {
              assertThat(year.amountPaid()).isEqualByComparingTo("500.00");
              assertThat(year.principalPaid()).isNull();
              assertThat(year.interestPaid()).isNull();
              assertThat(year.unknownSplitAmount()).isEqualByComparingTo("500.00");
              assertThat(year.paymentCount()).isEqualTo(1);
              assertThat(year.splitEstimated()).isTrue();
            });

    repay(token, loan.id(), payment(current.id(), "300.00", "40.00", null));

    assertThat(yearlyTotals(token, loan.id()).years())
        .singleElement()
        .satisfies(
            year -> {
              assertThat(year.amountPaid()).isEqualByComparingTo("800.00");
              assertThat(year.principalPaid()).isEqualByComparingTo("260.00");
              assertThat(year.interestPaid()).isEqualByComparingTo("40.00");
              assertThat(year.unknownSplitAmount()).isEqualByComparingTo("500.00");
              assertThat(year.paymentCount()).isEqualTo(2);
            });
  }

  @Test
  void anotherWorkspacesLoanHasNoYearlyTotals() throws Exception {
    String token = bootstrapStandardUser();
    UUID foreign = accountInAnotherWorkspace();

    client(token)
        .get()
        .uri("/api/v1/accounts/" + foreign + "/repayments/yearly-totals")
        .exchange()
        .expectStatus()
        .isNotFound();
    assertThat(deniedRequestsFor(foreign)).isEqualTo(1);
  }

  private LoanRepaymentYearlyTotalsResponse yearlyTotals(String token, UUID loanId) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + loanId + "/repayments/yearly-totals")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(LoanRepaymentYearlyTotalsResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private static CreateLoanRepaymentRequest paymentOn(
      UUID payingAccountId, LocalDate bookingDate, String amount, String interestAmount) {
    return new CreateLoanRepaymentRequest(
        payingAccountId,
        bookingDate,
        new BigDecimal(amount),
        "CHF",
        interestAmount == null ? null : new BigDecimal(interestAmount),
        "Mortgage payment",
        null,
        null);
  }

  // --- refusals
  // -----------------------------------------------------------------------------------

  @Test
  void aDebtRepaymentCannotBeRecordedAsAPlainTransaction() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");

    client(token)
        .post()
        .uri("/api/v1/accounts/" + current.id() + "/transactions")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            TransactionRequests.cash(
                DEBT_REPAYMENT,
                today(),
                new BigDecimal("-2000.00"),
                "CHF",
                null,
                null,
                null,
                null,
                null,
                null,
                null))
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT)
        .expectBody()
        .jsonPath("$.detail")
        .value(detail -> assertThat((String) detail).contains("/repayments"));
    client(token)
        .post()
        .uri("/api/v1/accounts/" + mortgage.id() + "/transactions")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            TransactionRequests.cash(
                EXPENSE,
                today(),
                new BigDecimal("-800.00"),
                "CHF",
                null,
                null,
                null,
                null,
                null,
                null,
                null))
        .exchange()
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
  }

  @Test
  void aRepaymentNeedsALoanAnOrdinaryPayingAccountOneCurrencyAndAPlausibleSplit() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse euro = createAccount(token, "CASH", "EUR");
    AccountSummaryResponse card = createAccount(token, "CREDIT_CARD", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");

    for (CreateLoanRepaymentRequest invalid :
        List.of(
            payment(card.id(), "2000.00", null, null),
            payment(mortgage.id(), "2000.00", null, null),
            payment(euro.id(), "2000.00", null, null),
            payment(current.id(), "0", null, null),
            payment(current.id(), "2000.00", "2000.01", null),
            payment(current.id(), "2000.00", "-1", null))) {
      postRepayment(token, mortgage.id(), invalid)
          .expectStatus()
          .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    }
    postRepayment(token, current.id(), payment(current.id(), "2000.00", null, null))
        .expectStatus()
        .isEqualTo(HttpStatus.UNPROCESSABLE_CONTENT);
    assertThat(list(token, current.id())).isEmpty();
  }

  @Test
  void anotherMemberRecordsAPaymentOnTheLoanWithoutAnyGrant() {
    bootstrapStandardUser();
    // The first member is a Standard User: once anyone else joins, the administrator's own
    // membership no longer reaches financial data (FR-TEN-007, AccessControlService).
    createSecondMember("first@example.com");
    String firstToken = login("first@example.com");
    AccountSummaryResponse mortgage = createMortgage(firstToken, "500000.00", "2.0");
    createSecondMember("partner@example.com");
    String memberToken = login("partner@example.com");
    AccountSummaryResponse own = createAccount(memberToken, "CASH", "CHF");

    repay(memberToken, mortgage.id(), payment(own.id(), "2000.00", "800.00", null));

    assertThat(repayments(firstToken, mortgage.id())).hasSize(1);
  }

  @Test
  void anotherMemberSeesTheRepaymentsAndTheLoanLedgerKeepsThePayingAccountsText() {
    String ownerToken = bootstrapStandardUser();
    AccountSummaryResponse paying = createAccount(ownerToken, "CASH", "CHF");
    AccountSummaryResponse loan = createMortgage(ownerToken, "500000.00", "2.0");
    LoanRepaymentResponse original =
        repay(
            ownerToken,
            loan.id(),
            new CreateLoanRepaymentRequest(
                paying.id(),
                today(),
                new BigDecimal("2000.00"),
                "CHF",
                new BigDecimal("800.00"),
                "Rent share from joint account",
                "private note",
                "private-key"));

    createSecondMember("reader@example.com");
    String readerToken = login("reader@example.com");

    assertThat(repayments(readerToken, loan.id()))
        .extracting(LoanRepaymentResponse::id)
        .containsExactly(original.id());
    // The loan's own ledger shows the repayment, not what was written on the paying account.
    assertThat(list(readerToken, loan.id()))
        .singleElement()
        .satisfies(
            inflow -> {
              assertThat(inflow.amount()).isEqualByComparingTo("1200.00");
              assertThat(inflow.merchantDescription()).isNull();
              assertThat(inflow.notes()).isNull();
            });
  }

  @Test
  void unknownSplitLeavesLoanValueUnknownAndPendingPaymentVisibleFromPayingAccount() {
    String ownerToken = bootstrapStandardUser();
    AccountSummaryResponse paying = createAccount(ownerToken, "CASH", "CHF");
    AccountSummaryResponse loan = createLoanWithoutRate(ownerToken, "20000.00");
    repay(ownerToken, loan.id(), payment(paying.id(), "500.00", null, null));

    assertThat(balance(ownerToken, loan.id()).valueKnown()).isFalse();
    // Left out of the totals, so net worth says it is incomplete rather than overstating it
    // silently.
    assertThat(netWorth(ownerToken).complete()).isFalse();

    // Another member sees both legs; the same payment still counts only once.
    createSecondMember("payer-reader@example.com");
    CashFlowResponse flow = cashFlow(login("payer-reader@example.com"));
    assertThat(chf(flow.pendingReview())).isEqualByComparingTo("500.00");
    assertThat(flow.complete()).isFalse();
  }

  // --- card settlements
  // ---------------------------------------------------------------------------

  @Test
  void aLoansInterestIsNeverTakenForACardPaymentOfTheSameAmount() {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    AccountSummaryResponse mortgage = createMortgage(token, "500000.00", "2.0");
    UUID card = createCardPaidFrom(token, current.id());
    record(token, card, "CREDIT_CARD_PURCHASE", "-800.00", today().minusDays(5));

    LoanRepaymentResponse payment =
        repay(token, mortgage.id(), payment(current.id(), "800.00", "800.00", null));

    assertThat(settlementMatches(token)).isEmpty();
    TransactionResponse interest = row(payment, current.id(), EXPENSE);
    assertThat(list(token, current.id()))
        .singleElement()
        .satisfies(
            row -> {
              assertThat(row.id()).isEqualTo(interest.id());
              assertThat(row.counterpartyAccountId()).isEqualTo(mortgage.id());
              assertThat(row.internalTransfer()).isFalse();
            });
  }

  @Test
  void aCardPaymentConfirmedAsASettlementStaysAnOrdinaryCorrectableExpense() throws Exception {
    String token = bootstrapStandardUser();
    AccountSummaryResponse current = createAccount(token, "CASH", "CHF");
    UUID card = createCardPaidFrom(token, current.id());
    record(token, card, "CREDIT_CARD_PURCHASE", "-300.00", today().minusDays(5));
    TransactionResponse cardBill = record(token, current.id(), EXPENSE, "-300.00", today());
    SettlementMatchResponse proposal = settlementMatches(token).get(0);
    client(token)
        .post()
        .uri("/api/v1/settlement-matches/" + proposal.id() + "/confirm")
        .headers(CurrentVersion.ifMatch(dataSource, "settlement_match", proposal.id()))
        .exchange()
        .expectStatus()
        .isOk();
    TransactionResponse settled = list(token, current.id()).get(0);
    assertThat(settled.counterpartyAccountId()).isEqualTo(card);
    assertThat(settled.internalTransfer()).isTrue();

    // An EXPENSE naming the card is not a loan payment's interest: a financial correction is no
    // 409, and it never becomes loan interest.
    assertThat(settled.categoryId()).isNotEqualTo(shippedCategory("LOAN_INTEREST"));
    client(token)
        .put()
        .uri(rowUri(current.id(), cardBill.id()))
        .headers(CurrentVersion.ifMatch(dataSource, "transaction", cardBill.id()))
        .contentType(MediaType.APPLICATION_JSON)
        .body(correction(settled, "-250.00", "Card bill"))
        .exchange()
        .expectStatus()
        .isOk();
  }

  // --- helpers
  // ------------------------------------------------------------------------------------

  private static CreateLoanRepaymentRequest payment(
      UUID payingAccountId, String amount, String interestAmount, String externalId) {
    return new CreateLoanRepaymentRequest(
        payingAccountId,
        today(),
        new BigDecimal(amount),
        "CHF",
        interestAmount == null ? null : new BigDecimal(interestAmount),
        "Mortgage payment",
        null,
        externalId);
  }

  private static CorrectTransactionRequest correction(
      TransactionResponse original, String amount, String merchant) {
    return new CorrectTransactionRequest(
        null,
        original.transactionType(),
        original.bookingDate(),
        new BigDecimal(amount),
        original.currency(),
        merchant,
        null,
        original.notes(),
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        null,
        "typo",
        null,
        null,
        false);
  }

  private RestTestClient.ResponseSpec correct(
      String token, TransactionResponse original, Map<String, Object> changes) {
    Map<String, Object> body = financialEcho(original);
    body.putAll(changes);
    return submitCorrection(token, original, body);
  }

  private static Map<String, Object> requiredCorrectionFields(TransactionResponse original) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("transactionType", original.transactionType());
    body.put("bookingDate", original.bookingDate());
    body.put("amount", original.amount());
    body.put("currency", original.currency());
    body.put("clearExecutedAt", false);
    return body;
  }

  private static Map<String, Object> financialEcho(TransactionResponse original) {
    Map<String, Object> body = requiredCorrectionFields(original);
    body.put("mcc", original.mcc());
    body.put("fxRateToAccountCurrency", original.fxRateToAccountCurrency());
    body.put("feeAmount", original.feeAmount());
    body.put("securityId", original.securityId());
    body.put("quantity", original.quantity());
    body.put("unitPrice", original.unitPrice());
    body.put("tradeDate", original.tradeDate());
    body.put("settlementDate", original.settlementDate());
    body.put("executedAt", original.executedAt());
    body.put("grossAmount", original.grossAmount());
    body.put("taxWithheldAmount", original.taxWithheldAmount());
    body.put("counterpartyAccountId", original.counterpartyAccountId());
    return body;
  }

  private RestTestClient.ResponseSpec submitCorrection(
      String token, TransactionResponse original, Map<String, Object> body) {
    return client(token)
        .put()
        .uri(rowUri(original.accountId(), original.id()))
        .headers(CurrentVersion.ifMatch(dataSource, "transaction", original.id()))
        .contentType(MediaType.APPLICATION_JSON)
        .body(body)
        .exchange();
  }

  private static TransactionResponse row(
      LoanRepaymentResponse payment, UUID accountId, String type) {
    return payment.transactions().stream()
        .filter(row -> row.accountId().equals(accountId) && row.transactionType().equals(type))
        .findFirst()
        .orElseThrow(() -> new AssertionError("no " + type + " on " + accountId));
  }

  private LoanRepaymentResponse repay(
      String token, UUID loanId, CreateLoanRepaymentRequest request) {
    return postRepayment(token, loanId, request)
        .expectStatus()
        .isCreated()
        .expectBody(LoanRepaymentResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private RestTestClient.ResponseSpec postRepayment(
      String token, UUID loanId, CreateLoanRepaymentRequest request) {
    return client(token)
        .post()
        .uri("/api/v1/accounts/" + loanId + "/repayments")
        .contentType(MediaType.APPLICATION_JSON)
        .body(request)
        .exchange();
  }

  private List<LoanRepaymentResponse> repayments(String token, UUID loanId) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + loanId + "/repayments")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(new ParameterizedTypeReference<PageResponse<LoanRepaymentResponse>>() {})
        .returnResult()
        .getResponseBody()
        .content();
  }

  private void scheduleEntry(
      String token,
      UUID loanId,
      LocalDate dueDate,
      String interest,
      String principal,
      String remaining) {
    client(token)
        .post()
        .uri("/api/v1/accounts/" + loanId + "/amortisation-schedule")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            new AmortisationScheduleEntryRequest(
                dueDate,
                new BigDecimal(interest),
                new BigDecimal(principal),
                new BigDecimal(remaining)))
        .exchange()
        .expectStatus()
        .isCreated();
  }

  private List<TransactionResponse> list(String token, UUID accountId) {
    return client(token)
        .get()
        .uri("/api/v1/accounts/" + accountId + "/transactions")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(new ParameterizedTypeReference<PageResponse<TransactionResponse>>() {})
        .returnResult()
        .getResponseBody()
        .content();
  }

  private CashFlowResponse cashFlow(String token) {
    return client(token)
        .get()
        .uri("/api/v1/cash-flow?month=" + YearMonth.from(today()))
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(CashFlowResponse.class)
        .returnResult()
        .getResponseBody();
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

  private static BigDecimal chf(List<CashFlowResponse.CurrencyAmount> amounts) {
    return amounts.stream()
        .filter(line -> "CHF".equals(line.currency()))
        .map(CashFlowResponse.CurrencyAmount::amount)
        .findFirst()
        .orElseThrow(() -> new AssertionError("no CHF line in " + amounts));
  }

  private static LocalDate today() {
    return LocalDate.now(ZoneId.of("Europe/Zurich"));
  }

  private static String rowUri(UUID accountId, UUID transactionId) {
    return "/api/v1/accounts/" + accountId + "/transactions/" + transactionId;
  }

  // A credit card whose bills are paid from sourceAccountId (US-09-02's settlement source).
  private UUID createCardPaidFrom(String token, UUID sourceAccountId) {
    UUID card = create(token, AccountRequests.account("Visa", "CREDIT_CARD", "CHF").build()).id();
    client(token)
        .put()
        .uri("/api/v1/accounts/" + card + "/settlement-source")
        .headers(CurrentVersion.ifMatchForCard(dataSource, card))
        .contentType(MediaType.APPLICATION_JSON)
        .body(new SetSettlementSourceRequest(sourceAccountId))
        .exchange()
        .expectStatus()
        .isOk();
    return card;
  }

  private TransactionResponse record(
      String token, UUID accountId, String type, String amount, LocalDate date) {
    return client(token)
        .post()
        .uri("/api/v1/accounts/" + accountId + "/transactions")
        .contentType(MediaType.APPLICATION_JSON)
        .body(
            TransactionRequests.cash(
                type,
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
        .exchange()
        .expectStatus()
        .isCreated()
        .expectBody(TransactionResponse.class)
        .returnResult()
        .getResponseBody();
  }

  private List<SettlementMatchResponse> settlementMatches(String token) {
    return client(token)
        .get()
        .uri("/api/v1/settlement-matches")
        .exchange()
        .expectStatus()
        .isOk()
        .expectBody(new ParameterizedTypeReference<PageResponse<SettlementMatchResponse>>() {})
        .returnResult()
        .getResponseBody()
        .content();
  }

  private AccountSummaryResponse createAccount(String token, String type, String currency) {
    return create(token, AccountRequests.account(type, type, currency).build());
  }

  private AccountSummaryResponse createMortgage(String token, String principal, String rate) {
    return create(
        token,
        AccountRequests.account("Home Mortgage", "MORTGAGE", "CHF")
            .originalPrincipal(new BigDecimal(principal))
            .interestRatePercent(new BigDecimal(rate))
            .build());
  }

  private AccountSummaryResponse createLoanWithoutRate(String token, String principal) {
    return create(
        token,
        AccountRequests.account("Car Loan", "LOAN", "CHF")
            .originalPrincipal(new BigDecimal(principal))
            .build());
  }

  private AccountSummaryResponse create(String token, Object request) {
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

  private UUID shippedCategory(String code) throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "SELECT id FROM category WHERE workspace_id IS NULL AND code = ?")) {
      statement.setString(1, code);
      try (ResultSet resultSet = statement.executeQuery()) {
        resultSet.next();
        return (UUID) resultSet.getObject(1);
      }
    }
  }

  // Workspace B, set up directly: this instance's API only ever bootstraps one workspace. V19's
  // trigger gives it the personal-assets institution its account needs.
  private UUID accountInAnotherWorkspace() throws Exception {
    UUID workspace = UUID.randomUUID();
    UUID account = UUID.randomUUID();
    execute("INSERT INTO workspace (id, name) VALUES (?, 'Workspace B')", workspace);
    execute(
        "INSERT INTO account (id, workspace_id, portfolio_id, account_type, name,"
            + " native_currency) SELECT ?, ?, id, 'CASH', 'B checking', 'CHF'"
            + " FROM portfolio WHERE workspace_id = ?",
        account,
        workspace,
        workspace);
    return account;
  }

  private long deniedRequestsFor(UUID entityId) throws Exception {
    try (Connection connection = dataSource.getConnection();
        PreparedStatement statement =
            connection.prepareStatement(
                "SELECT count(*) FROM authorization_denial_log WHERE requested_entity_id = ?")) {
      statement.setObject(1, entityId);
      try (ResultSet resultSet = statement.executeQuery()) {
        resultSet.next();
        return resultSet.getLong(1);
      }
    }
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

  private UUID createSecondMember(String email) {
    return WorkspaceLoginFixtures.addMember(dataSource, "admin@example.com", email, PASSWORD);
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
