package com.trackmywealth.backend.db;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.persistence.EntityManager;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Reads the plans PostgreSQL's {@code auto_explain} logs for a repository read back from the
 * container's server log, so a test sees the SQL Hibernate really sends. The container must be
 * started with {@code session_preload_libraries=auto_explain}.
 */
record PlanCapture(
    PostgreSQLContainer<?> postgres,
    PlatformTransactionManager transactionManager,
    EntityManager entityManager) {

  private static final Duration LOG_WAIT = Duration.ofSeconds(10);

  /**
   * Runs {@code read} in one transaction, as {@code role} in {@code workspace} ({@code null}: as
   * the connecting superuser, without a workspace), with every statement's plan logged, and returns
   * the plans logged for {@code read}. Rolled back, so the role and settings end with it.
   * auto_explain's settings are superuser-only, so they are made before the role is switched.
   */
  LoggedPlans capture(String role, UUID workspace, Supplier<?> read) {
    String marker = "plan-capture-" + UUID.randomUUID();
    new TransactionTemplate(transactionManager)
        .executeWithoutResult(
            status -> {
              if (role != null) {
                entityManager
                    .createNativeQuery("SELECT set_config('app.current_workspace_id', ?1, true)")
                    .setParameter(1, workspace.toString())
                    .getSingleResult();
              }
              execute("SET LOCAL auto_explain.log_min_duration = 0");
              execute("SET LOCAL auto_explain.log_analyze = on");
              execute("SET LOCAL auto_explain.log_buffers = on");
              mark(marker + "-start");
              if (role != null) {
                execute("SET LOCAL ROLE " + role);
              }
              read.get();
              mark(marker + "-end");
              status.setRollbackOnly();
            });
    return LoggedPlans.between(serverLog(marker + "-end"), marker);
  }

  private void execute(String sql) {
    entityManager.createNativeQuery(sql).executeUpdate();
  }

  private void mark(String marker) {
    entityManager.createNativeQuery("SELECT '" + marker + "'").getSingleResult();
  }

  // The container's output arrives a moment after the statement; wait for the end marker.
  private String serverLog(String until) {
    Instant deadline = Instant.now().plus(LOG_WAIT);
    String log = postgres.getLogs();
    while (!log.contains(until) && Instant.now().isBefore(deadline)) {
      Thread.onSpinWait();
      log = postgres.getLogs();
    }
    assertThat(log).as("auto_explain output").contains(until);
    return log;
  }
}
