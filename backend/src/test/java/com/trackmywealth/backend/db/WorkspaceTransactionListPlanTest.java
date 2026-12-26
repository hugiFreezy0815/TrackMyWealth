package com.trackmywealth.backend.db;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.TransactionSearchFilter;
import com.trackmywealth.backend.entity.Transaction;
import com.trackmywealth.backend.repository.TransactionRepository;
import com.trackmywealth.backend.testsupport.RowLevelSecurityRole;
import jakarta.persistence.EntityManager;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * US-07-42 (#692): the plans behind the workspace transaction list's {@code securityId}, {@code
 * transactionType} and {@code section} filters, for the SQL Hibernate sends, under row-level
 * security as the runtime role (see {@link PagedListPlanTest} for the method and the pinned image).
 *
 * <p>Securities are shared master data and types are the same in every workspace, so an index that
 * does not start with the workspace reads every tenant's rows. The fixture makes that visible: the
 * workspace holds 50,000 card payments and a depot with 5,000 trades and dividends on 25
 * securities; another tenant holds 20,000 dividends on one of the same securities.
 */
@Testcontainers
@SpringBootTest
class WorkspaceTransactionListPlanTest {

  @Container
  static PostgreSQLContainer<?> postgres =
      new PostgreSQLContainer<>("postgres:16.15")
          .withDatabaseName("trackmywealth")
          .withUsername("trackmywealth")
          .withPassword("trackmywealth")
          .withCommand(
              "postgres", "-c", "fsync=off", "-c", "session_preload_libraries=auto_explain");

  @DynamicPropertySource
  static void datasourceProperties(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", postgres::getJdbcUrl);
    registry.add("spring.datasource.username", postgres::getUsername);
    registry.add("spring.datasource.password", postgres::getPassword);
  }

  private static final String RUNTIME_ROLE = "list_plan_runtime";
  private static final String RLS_CONTEXT = "current_setting('app.current_workspace_id'";
  private static final int CASH_ROWS = 50_000;
  private static final int DEPOT_ROWS = 5_000;
  private static final int OTHER_TENANT_ROWS = 20_000;
  private static final int SECURITIES = 25;
  // The controller's default order, tie-breaker included.
  private static final Pageable FIRST_PAGE =
      PageRequest.of(0, 50, Sort.by(Sort.Direction.DESC, "bookingDate", "createdAt", "id"));

  private record Ids(UUID workspace, UUID depot, UUID sharedSecurity) {}

  private static Ids fixture;

  @Autowired PlatformTransactionManager transactionManager;
  @Autowired EntityManager entityManager;
  @Autowired TransactionRepository transactions;

  @BeforeEach
  void seedOnce() throws SQLException {
    if (fixture != null) {
      return;
    }
    try (Connection admin =
        DriverManager.getConnection(
            postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())) {
      RowLevelSecurityRole.create(admin, RUNTIME_ROLE);
      fixture = seed(admin);
    }
  }

  @Test
  void aSecuritysRowsAreReadThroughItsWorkspaceLedIndex() {
    LoggedPlans plans = read(filter(List.of(), fixture.sharedSecurity()), null);

    assertReadsOnlyMatchingRowsThrough(plans, "idx_transaction_workspace_security_order");
  }

  @Test
  void oneTypesRowsAreReadThroughItsWorkspaceLedIndex() {
    LoggedPlans plans = read(filter(List.of("DIVIDEND"), null), null);

    assertReadsOnlyMatchingRowsThrough(plans, "idx_transaction_workspace_type_order");
  }

  @Test
  void severalTypesNeverReadAnotherTenantsRows() {
    LoggedPlans plans = read(filter(List.of("DIVIDEND", "INTEREST"), null), null);

    // Which workspace-led index is cheapest depends on how common the types are: the type index,
    // or a walk through the workspace in date order. Both stay inside the workspace.
    for (String plan : plans.all()) {
      assertThat(plan)
          .contains("idx_transaction_workspace_")
          .doesNotContain("Seq Scan on transaction");
    }
  }

  @Test
  void aSectionsRowsAreReadThroughItsAccounts() {
    LoggedPlans plans = read(filter(List.of(), null), List.of(fixture.depot()));

    assertThat(plans.page())
        .contains(RLS_CONTEXT)
        .containsAnyOf(
            "idx_transaction_account_ledger_order", "idx_transaction_account_date_order");
    assertNoTransactionDiscarded(plans);
    plans.assertSortFree();
  }

  // Not whether the page is sorted: with few matching rows a bitmap scan of the same index plus a
  // sort can be the cheaper plan, depending on the rows' physical order. Either way no row of
  // another tenant, and none the filter does not match, is read.
  private static void assertReadsOnlyMatchingRowsThrough(LoggedPlans plans, String index) {
    assertThat(plans.page()).contains(RLS_CONTEXT);
    for (String plan : plans.all()) {
      assertThat(plan).contains(index).doesNotContain("Seq Scan on transaction");
    }
    assertNoTransactionDiscarded(plans);
  }

  // The node that reads the ledger: from its first line up to the next node's.
  private static void assertNoTransactionDiscarded(LoggedPlans plans) {
    String fromLedger = plans.page().substring(plans.page().indexOf(" on transaction "));
    assertThat(fromLedger.split("->")[0]).doesNotContain("Rows Removed by Filter:");
  }

  private LoggedPlans read(TransactionSearchFilter filter, List<UUID> sectionAccounts) {
    Specification<Transaction> matching =
        TransactionRepository.searchedBy(fixture.workspace(), filter, null);
    Specification<Transaction> narrowed =
        sectionAccounts == null
            ? matching
            : matching.and(TransactionRepository.bookedOnAnyOf(sectionAccounts));
    return new PlanCapture(postgres, transactionManager, entityManager)
        .capture(
            RUNTIME_ROLE, fixture.workspace(), () -> transactions.findAll(narrowed, FIRST_PAGE));
  }

  private static TransactionSearchFilter filter(List<String> types, UUID securityId) {
    return new TransactionSearchFilter(
        List.of(),
        List.of(),
        List.of(),
        null,
        types,
        securityId,
        null,
        null,
        false,
        null,
        null,
        null,
        null);
  }

  private static Ids seed(Connection admin) throws SQLException {
    UUID workspace = insertWorkspace(admin, "Plan test");
    UUID cash = insertAccount(admin, workspace, "CASH");
    UUID depot = insertAccount(admin, workspace, "SECURITIES");
    UUID otherTenant = insertWorkspace(admin, "Other tenant");
    UUID otherDepot = insertAccount(admin, otherTenant, "SECURITIES");
    UUID[] securities = new UUID[SECURITIES];
    for (int i = 0; i < SECURITIES; i++) {
      securities[i] =
          returningUuid(
              admin,
              "INSERT INTO security (synthetic_key, legal_name, display_name,"
                  + " denomination_currency) VALUES (?, 'Plan ETF', 'Plan ETF', 'CHF')"
                  + " RETURNING id",
              "MANUAL-PLAN-" + i);
    }
    insertRows(admin, workspace, cash, CASH_ROWS, "'EXPENSE'", "NULL::UUID");
    // One depot row in ten is a dividend, the others are sales.
    insertRows(
        admin,
        workspace,
        depot,
        DEPOT_ROWS,
        "CASE WHEN g % 10 = 0 THEN 'DIVIDEND' ELSE 'SELL' END",
        "(ARRAY["
            + String.join(", ", Arrays.stream(securities).map(id -> "'" + id + "'::UUID").toList())
            + "])[1 + g % "
            + SECURITIES
            + "]");
    insertRows(
        admin,
        otherTenant,
        otherDepot,
        OTHER_TENANT_ROWS,
        "'DIVIDEND'",
        "'" + securities[0] + "'::UUID");
    try (Statement statement = admin.createStatement()) {
      // The whole table, not a sample: the plans follow the cost model, not luck.
      statement.execute("SET default_statistics_target = 1000");
      statement.execute("VACUUM (ANALYZE) transaction");
    }
    return new Ids(workspace, depot, securities[0]);
  }

  // type and security are SQL expressions over the row number g, written by this class only.
  private static void insertRows(
      Connection admin, UUID workspace, UUID account, int rows, String type, String security)
      throws SQLException {
    try (PreparedStatement insert =
        admin.prepareStatement(
            "INSERT INTO transaction (workspace_id, account_id, transaction_type, booking_date,"
                + " amount, currency, security_id, quantity, unit_price, created_at)"
                + " SELECT ?, ?, t.type, CURRENT_DATE - (g % 365), 1 + (g % 200), 'CHF',"
                + " t.security, CASE WHEN t.type = 'SELL' THEN -1 END,"
                + " CASE WHEN t.type = 'SELL' THEN 1 + (g % 200) END,"
                + " now() - (g * INTERVAL '1 second')"
                + " FROM generate_series(1, ?) AS g CROSS JOIN LATERAL (SELECT "
                + type
                + " AS type, "
                + security
                + " AS security) AS t")) {
      insert.setObject(1, workspace);
      insert.setObject(2, account);
      insert.setInt(3, rows);
      insert.executeUpdate();
    }
  }

  private static UUID insertWorkspace(Connection admin, String name) throws SQLException {
    return returningUuid(admin, "INSERT INTO workspace (name) VALUES (?) RETURNING id", name);
  }

  private static UUID insertAccount(Connection admin, UUID workspace, String type)
      throws SQLException {
    return returningUuid(
        admin,
        "INSERT INTO account (workspace_id, portfolio_id, account_type, name, native_currency)"
            + " SELECT workspace_id, id, ?, 'Plan account', 'CHF' FROM portfolio"
            + " WHERE workspace_id = ? RETURNING id",
        type,
        workspace);
  }

  private static UUID returningUuid(Connection admin, String sql, Object... parameters)
      throws SQLException {
    try (PreparedStatement statement = admin.prepareStatement(sql)) {
      PagedListFixture.bind(statement, parameters);
      try (ResultSet rows = statement.executeQuery()) {
        assertThat(rows.next()).as(sql).isTrue();
        return rows.getObject(1, UUID.class);
      }
    }
  }
}
