package com.trackmywealth.backend.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * US-07-13 (#273): a holdings statement's batch - what its file holds and what its commit makes of
 * it. Positions are resolved afresh on every read: a security created (or a ticker mapped) since
 * the upload counts at once. #779: while no security has a position's ISIN, it {@code
 * addsSecurity}: the commit adds it to the security master, so it keeps nothing back. {@code
 * unresolvedCount} counts only the other positions that match no security: without an ISIN or a
 * valid currency.
 *
 * <p>US-07-31 (#366): the preview says exactly what the commit will do to the imported snapshot of
 * the statement's date. {@code snapshot} before the commit: {@code NEW}, {@code COMPLETES} (adds
 * the parts in {@code adds} to {@code existingSnapshot}), {@code ALREADY_RECORDED} (a duplicate:
 * discard it), {@code CONFLICTING} (differs as {@code conflicts} lists; nothing is overwritten) or
 * {@code OUT_OF_RANGE}; afterwards {@code RECORDED} or {@code COMPLETED}, and after a rollback
 * {@code DELETED}, {@code WITHDRAWN} or {@code REMOVED} (its parts taken out of a snapshot another
 * import keeps). {@code explanation} is a short text to show above the preview, in the caller's
 * language; what keeps the commit back comes first. {@code readyToCommit} is whether a commit would
 * succeed now: {@code existingSnapshot.reconciliationResultId} names a reconciliation decision that
 * keeps a {@code COMPLETES} statement back until it is reopened.
 *
 * <p>While a position resolves to no security, or two resolve to the same one, the statement's
 * holdings are not compared with the snapshot's yet (the position resolving later may be the one
 * the snapshot holds): {@code conflicts} then lists no position and an {@code ALREADY_RECORDED} is
 * no duplicate verdict, {@code readyToCommit} is false and {@code explanation} names what is
 * missing. Once every position resolves, the preview compares them.
 *
 * <p>The account-currency cash is the snapshot balance. On an account that holds positions, other
 * cash is kept in its reported currency; otherwise it is shown, not recorded.
 */
public record ImportHoldingsResponse(
    @Nullable LocalDate snapshotDate,
    @Schema(allowableValues = {"STATEMENT", "MEMBER"}) @Nullable String dateSource,
    @Schema(
            allowableValues = {
              "NEW",
              "COMPLETES",
              "ALREADY_RECORDED",
              "CONFLICTING",
              "OUT_OF_RANGE",
              "RECORDED",
              "COMPLETED",
              "DELETED",
              "WITHDRAWN",
              "REMOVED"
            })
        String snapshot,
    ImportSnapshotPlan.@Nullable Existing existingSnapshot,
    @Schema(allowableValues = {"BALANCE", "HOLDINGS", "COST_BASIS"}) List<String> adds,
    List<ImportSnapshotPlan.Conflict> conflicts,
    String explanation,
    @Nullable BigDecimal balance,
    @Nullable String balanceCurrency,
    List<Position> positions,
    List<Cash> cashBalances,
    List<Unreadable> unreadable,
    int unresolvedCount,
    boolean readyToCommit) {

  public ImportHoldingsResponse {
    adds = List.copyOf(adds);
    conflicts = List.copyOf(conflicts);
    positions = List.copyOf(positions);
    cashBalances = List.copyOf(cashBalances);
    unreadable = List.copyOf(unreadable);
  }

  /**
   * One position: as the statement reports it, and the security it resolves to ({@code securityId}
   * while {@code RESOLVED}). US-15-08: {@code reportedCostBasis} is the total cost as the statement
   * prints it (or quantity x its average price), in {@code reportedCostBasisCurrency}; both null
   * when it prints none or it is unreadable (then a warning says so). A commit stores it with a new
   * holding, or where a held position has none ({@code adds} {@code COST_BASIS}); it never
   * overwrites a cost basis the snapshot holds.
   */
  public record Position(
      int rowNumber,
      @Nullable String isin,
      @Nullable String symbol,
      @Nullable String name,
      BigDecimal quantity,
      BigDecimal reportedPrice,
      BigDecimal reportedValue,
      String reportedCurrency,
      @Schema(
              description =
                  "US-15-08: the total cost as the statement prints it. A commit stores it with a"
                      + " new holding or where a held position has none, never over one.")
          @Nullable BigDecimal reportedCostBasis,
      @Schema(description = "US-15-08: the currency of reportedCostBasis.")
          @Nullable String reportedCostBasisCurrency,
      @Schema(allowableValues = {"RESOLVED", "UNRESOLVED"}) String resolution,
      @Schema(
              description =
                  "No security has this ISIN yet: the commit adds it to the security master."
                      + " Otherwise create an UNRESOLVED position's security before the commit.")
          boolean addsSecurity,
      @Nullable UUID securityId,
      List<ImportRowErrorResponse> warnings) {

    public Position {
      warnings = List.copyOf(warnings);
    }
  }

  /**
   * A cash balance; {@code recorded} when the snapshot keeps it: in its reported currency on an
   * account that holds positions, else only in the account's own currency.
   */
  public record Cash(int rowNumber, String currency, BigDecimal amount, boolean recorded) {}

  /** A line taken for a position or a cash balance whose values could not be read. */
  public record Unreadable(int rowNumber, String line, ImportRowErrorResponse error) {}
}
