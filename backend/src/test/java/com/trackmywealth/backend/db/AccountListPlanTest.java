package com.trackmywealth.backend.db;

import static org.assertj.core.api.Assertions.assertThat;

import com.trackmywealth.backend.dto.AccountListFilter;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.testsupport.RowLevelSecurityRole;
import jakarta.persistence.EntityManager;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.Supplier;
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
 * US-04-15 (#691): the plans behind the account list's {@code section} filter, for the SQL
 * Hibernate sends, under row-level security as the runtime role (see {@link PagedListPlanTest} for
 * the method and the pinned image). A section is resolved in two reads: the workspace's accounts,
 * then the page of the ones placed in it. The workspace holds 60 accounts, another tenant 20,000:
 * neither read may touch the other tenant's rows.
 */
@Testcontainers
@SpringBootTest
class AccountListPlanTest {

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

  private static final String RUNTIME_ROLE = "account_plan_runtime";
  private static final String RLS_CONTEXT = "current_setting('app.current_workspace_id'";
  private static final int ACCOUNTS = 60;
  private static final int OTHER_TENANT_ACCOUNTS = 20_000;
  private static final AccountListFilter ACTIVE = new AccountListFilter(null, null, null, false);

  private record Ids(UUID workspace, List<UUID> accounts) {}

  private static Ids fixture;

  @Autowired PlatformTransactionManager transactionManager;
  @Autowired EntityManager entityManager;
  @Autowired AccountRepository accounts;

  @BeforeEach
  void seedOnce() throws SQLException {
    if (fixture != null) {
      return;
    }
    try (Connection admin =
        DriverManager.getConnection(
            postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())) {
      RowLevelSecurityRole.create(admin, RUNTIME_ROLE);
      UUID workspace = insertWorkspace(admin, "Plan test");
      List<UUID> own = insertAccounts(admin, workspace, ACCOUNTS);
      insertAccounts(admin, insertWorkspace(admin, "Other tenant"), OTHER_TENANT_ACCOUNTS);
      try (Statement statement = admin.createStatement()) {
        // The whole table, not a sample: the plans follow the cost model, not luck.
        statement.execute("SET default_statistics_target = 1000");
        statement.execute("VACUUM (ANALYZE) account");
      }
      fixture = new Ids(workspace, own);
    }
  }

  @Test
  void theAccountsASectionIsPickedFromAreReadThroughTheirWorkspace() {
    LoggedPlans plans =
        capture(() -> accounts.findAll(AccountRepository.listedBy(fixture.workspace(), ACTIVE)));

    assertReadsNoOtherTenantsAccount(plans);
    assertThat(plans.page()).contains("idx_account_workspace");
  }

  @Test
  void aSectionsPageAndItsCountReadOnlyItsOwnAccounts() {
    // More accounts than a page holds, so that the total takes a count query as well.
    Specification<Account> inSection =
        AccountRepository.listedBy(fixture.workspace(), ACTIVE)
            .and(AccountRepository.anyOf(fixture.accounts().subList(0, ACCOUNTS / 2)));
    Pageable firstPage = PageRequest.of(0, 10, Sort.by("createdAt", "id"));

    LoggedPlans plans = capture(() -> accounts.findAll(inSection, firstPage));

    assertReadsNoOtherTenantsAccount(plans);
    assertThat(plans.count()).contains("count(");
  }

  private static void assertReadsNoOtherTenantsAccount(LoggedPlans plans) {
    assertThat(plans.page()).contains(RLS_CONTEXT);
    for (String plan : plans.all()) {
      assertThat(plan)
          .containsAnyOf("idx_account_workspace", "account_pkey")
          .doesNotContain("Seq Scan on account");
    }
  }

  private LoggedPlans capture(Supplier<?> read) {
    return new PlanCapture(postgres, transactionManager, entityManager)
        .capture(RUNTIME_ROLE, fixture.workspace(), read);
  }

  private static UUID insertWorkspace(Connection admin, String name) throws SQLException {
    return returningUuids(admin, "INSERT INTO workspace (name) VALUES (?) RETURNING id", name)
        .get(0);
  }

  // In the workspace's Personal Assets portfolio, which V19's trigger creates.
  private static List<UUID> insertAccounts(Connection admin, UUID workspace, int count)
      throws SQLException {
    return returningUuids(
        admin,
        "INSERT INTO account (workspace_id, portfolio_id, account_type, name, native_currency)"
            + " SELECT workspace_id, id, 'CASH', 'Plan account ' || g, 'CHF'"
            + " FROM portfolio CROSS JOIN generate_series(1, ?) AS g"
            + " WHERE workspace_id = ? RETURNING id",
        count,
        workspace);
  }

  private static List<UUID> returningUuids(Connection admin, String sql, Object... parameters)
      throws SQLException {
    List<UUID> ids = new ArrayList<>();
    try (PreparedStatement statement = admin.prepareStatement(sql)) {
      PagedListFixture.bind(statement, parameters);
      try (ResultSet rows = statement.executeQuery()) {
        while (rows.next()) {
          ids.add(rows.getObject(1, UUID.class));
        }
      }
    }
    assertThat(ids).as(sql).isNotEmpty();
    return ids;
  }
}
