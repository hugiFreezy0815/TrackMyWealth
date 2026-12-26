package com.trackmywealth.backend.db;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * The plans {@code auto_explain} logged for one read (see {@link PlanCapture}): its page query and,
 * for a full page, its count.
 */
record LoggedPlans(List<String> all) {

  private static final String PLAN_ENTRY = "LOG:  duration: ";

  static LoggedPlans between(String log, String marker) {
    String window = log.substring(log.indexOf(marker + "-start"), log.indexOf(marker + "-end"));
    List<String> plans = new ArrayList<>();
    for (String entry : window.split(PLAN_ENTRY)) {
      // The window ends inside the end marker's own entry, cut before the marker: an entry
      // without a plan node is that remnant, not a read.
      if (entry.contains("Query Text:")
          && entry.contains("(cost=")
          && !entry.contains(marker)
          && !isDriverMetadata(entry)) {
        plans.add(entry);
      }
    }
    assertThat(plans).as("plans logged for the read").isNotEmpty();
    return new LoggedPlans(List.copyOf(plans));
  }

  // The driver's own column-metadata lookup (pgjdbc PgResultSetMetaData), which Hibernate
  // triggers when it maps a native query to an interface projection (US-04-10's catalogue
  // listing). It reads pg_catalog, not the application's tables, and the driver caches its
  // answer per connection, so it is no part of the page's plan.
  private static boolean isDriverMetadata(String entry) {
    return entry.contains("Query Text: SELECT c.oid, a.attnum, a.attname, c.relname, n.nspname");
  }

  String page() {
    return all.stream()
        .filter(plan -> !isCount(plan))
        .findFirst()
        .orElseThrow(() -> new AssertionError("No page query among " + all));
  }

  String count() {
    return all.stream()
        .filter(LoggedPlans::isCount)
        .findFirst()
        .orElseThrow(() -> new AssertionError("No count query among " + all));
  }

  private static boolean isCount(String plan) {
    String query = plan.substring(plan.indexOf("Query Text:"));
    // Hibernate writes count(, a native count query (the restore list's) COUNT(.
    return query.substring(0, query.indexOf('\n')).toLowerCase(Locale.ROOT).contains("count(");
  }

  /** No statement of the read sorts: every index it used is in page order. */
  void assertSortFree() {
    for (String plan : all) {
      assertThat(plan).doesNotContain("Sort  (", "Sort Key:", "Incremental Sort");
    }
  }
}
