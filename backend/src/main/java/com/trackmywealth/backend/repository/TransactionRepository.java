package com.trackmywealth.backend.repository;

import com.trackmywealth.backend.dto.AccountDayAmount;
import com.trackmywealth.backend.dto.FuzzyCategoryCandidate;
import com.trackmywealth.backend.dto.ImportBatchValues;
import com.trackmywealth.backend.dto.ImportCorrectedBooking;
import com.trackmywealth.backend.dto.ImportDuplicateCandidate;
import com.trackmywealth.backend.dto.KeyedAmount;
import com.trackmywealth.backend.dto.KeyedCount;
import com.trackmywealth.backend.dto.KeyedDate;
import com.trackmywealth.backend.dto.SuspectedDuplicate;
import com.trackmywealth.backend.dto.TradeLeg;
import com.trackmywealth.backend.dto.TransactionSearchFilter;
import com.trackmywealth.backend.dto.UnitMovement;
import com.trackmywealth.backend.dto.UnlistedBookings;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.Transaction;
import jakarta.persistence.LockModeType;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface TransactionRepository
    extends JpaRepository<Transaction, UUID>, JpaSpecificationExecutor<Transaction> {

  /** The escape character of V114's {@code search_like_pattern}. */
  char LIKE_ESCAPE = '\\';

  /**
   * US-07-35 (#382): the rows of the workspace-wide list - {@code workspaceId}'s rows matching
   * {@code filter} (see {@link TransactionSearchFilter}). Soft-deleted rows are left out by the
   * entity's own restriction. The workspace is matched explicitly as well as by row-level security,
   * so the query also uses the workspace's indexes (V114). {@code uncategorizedCategoryId} is
   * UNCATEGORIZED's id when {@code filter.uncategorized()}, otherwise ignored. The page's rows
   * fetch their account with them (the response names it); the count query does not. {@code
   * filter.section()} is not applied here: a section is no column but {@code AccountService}'s
   * decision, so the caller adds {@link #bookedOnAnyOf} with the accounts it resolved.
   */
  static Specification<Transaction> searchedBy(
      UUID workspaceId, TransactionSearchFilter filter, UUID uncategorizedCategoryId) {
    return (root, query, builder) -> {
      if (!isCount(query)) {
        root.fetch("account");
      }
      List<Predicate> where = new ArrayList<>();
      where.add(builder.equal(root.get("workspace").get("id"), workspaceId));
      Path<UUID> accountId = root.get("account").get("id");
      if (!filter.accountIds().isEmpty()) {
        where.add(accountId.in(filter.accountIds()));
      }
      if (!filter.portfolioIds().isEmpty()) {
        Subquery<UUID> inPortfolios = query.subquery(UUID.class);
        Root<Account> account = inPortfolios.from(Account.class);
        inPortfolios
            .select(account.get("id"))
            .where(account.get("portfolio").get("id").in(filter.portfolioIds()));
        where.add(accountId.in(inPortfolios));
      }
      if (!filter.categoryIds().isEmpty()) {
        where.add(root.get("categoryId").in(filter.categoryIds()));
      }
      if (filter.uncategorized()) {
        where.add(builder.equal(root.get("categoryId"), uncategorizedCategoryId));
        where.add(builder.isNull(root.get("voidedAt")));
        where.add(builder.isNull(root.get("replacesTransactionId")));
      }
      if (!filter.transactionTypes().isEmpty()) {
        where.add(root.get("transactionType").in(filter.transactionTypes()));
      }
      if (filter.securityId() != null) {
        where.add(builder.equal(root.get("securityId"), filter.securityId()));
      }
      addRanges(where, root, builder, filter);
      if (filter.currency() != null) {
        where.add(builder.equal(root.get("currency"), filter.currency()));
      }
      if (filter.q() != null) {
        where.add(matchesSearch(root, builder, filter.q()));
      }
      return builder.and(where.toArray(new Predicate[0]));
    };
  }

  /** The rows booked on one of {@code accountIds}, to narrow {@link #searchedBy} further. */
  static Specification<Transaction> bookedOnAnyOf(Collection<UUID> accountIds) {
    return (root, query, builder) -> root.get("account").get("id").in(accountIds);
  }

  private static boolean isCount(CriteriaQuery<?> query) {
    return Long.class.equals(query.getResultType()) || long.class.equals(query.getResultType());
  }

  private static void addRanges(
      List<Predicate> where,
      Root<Transaction> root,
      CriteriaBuilder builder,
      TransactionSearchFilter filter) {
    if (filter.bookingDateFrom() != null) {
      where.add(
          builder.greaterThanOrEqualTo(
              root.<LocalDate>get("bookingDate"), filter.bookingDateFrom()));
    }
    if (filter.bookingDateTo() != null) {
      where.add(
          builder.lessThanOrEqualTo(root.<LocalDate>get("bookingDate"), filter.bookingDateTo()));
    }
    if (filter.amountMin() != null) {
      where.add(
          builder.greaterThanOrEqualTo(
              root.<BigDecimal>get("amountInAccountCurrency"), filter.amountMin()));
    }
    if (filter.amountMax() != null) {
      where.add(
          builder.lessThanOrEqualTo(
              root.<BigDecimal>get("amountInAccountCurrency"), filter.amountMax()));
    }
  }

  // V114's stored search_text (folded once per write), matched against q folded and escaped by
  // search_like_pattern: folding before escaping, so nothing the fold produces is a wildcard. No
  // index can serve this under row-level security (see V114); the workspace's rows come from its
  // order indexes.
  private static Predicate matchesSearch(
      Root<Transaction> root, CriteriaBuilder builder, String q) {
    Expression<String> pattern =
        builder.function("search_like_pattern", String.class, builder.literal(q));
    return builder.like(root.get("searchText"), pattern, LIKE_ESCAPE);
  }

  String ACCOUNT_ID = "accountId";
  String CURRENCY = "currency";
  String ACCOUNT_IDS = "accountIds";
  String AS_OF = "asOf";
  String AFTER = "after";
  String FROM = "from";
  String TYPES = "types";
  String BOOKED_BETWEEN = " and t.bookingDate between :from and :to";
  String IN_LEDGER_ORDER = " order by t.bookingDate, t.createdAt, t.id";
  String HISTORY_ACCOUNT_DATE_CURRENCY_GROUP_BY =
      " group by t.account.id, t.bookingDate, t.currency";
  String PER_DATE_CURRENCY =
      " group by t.bookingDate, t.currency order by t.bookingDate, t.currency";

  // The start of every signed per-date-and-currency sum over the caller's accounts (cash flow).
  String SIGNED_SUM_ON_ACCOUNTS =
      "select t.bookingDate, t.currency, sum(t.amount) from Transaction t"
          + " where t.account.id in :accountIds";

  // Two columns of every ImportDuplicateCandidate query.
  String DUPLICATE_CURRENCY_AND_DESCRIPTION =
      " t.currency AS currency, t.merchant_description AS merchantDescription,";

  // US-07-02: neither a voided original nor its reversing row - the pair nets to zero in a
  // balance, but must not count as spending or pair with a settlement.
  String NOT_VOIDED_OR_REVERSAL = " and t.voidedAt is null and t.replacesTransactionId is null";

  // A balance's sum: in the account's own currency, a void pair counted as zero (see
  // sumAmountByAccountIdAsOf). Every ledger balance sums with it, one account's or a batch's.
  String LEDGER_SUM =
      "sum(case when t.voidedAt is null and t.replacesTransactionId is null"
          + " then t.amount * coalesce(t.fxRateToAccountCurrency, 1) else 0 end)";

  // US-10-02: not a loan payment's interest - an EXPENSE naming its loan that is not an internal
  // transfer (TransactionService#isLoanInterest). It is the cost of a loan, never a card payment,
  // so settlement matching must not take it (and, confirming it, re-point it at the card).
  String NOT_LOAN_INTEREST =
      " and not (t.transactionType = 'EXPENSE' and t.counterpartyAccountId is not null"
          + " and t.internalTransfer = false)";

  // US-25-03: not the adjusting entry of a reconciliation result (V63's owner link).
  String NOT_RECONCILIATION_ADJUSTMENT = " and t.reconciliationResultId is null";

  // The pageable's sort comes from the controller's whitelist (#373, web.Paged), never straight
  // from the request, and ends with the id as a unique tie-breaker.
  Page<Transaction> findByAccountId(UUID accountId, Pageable pageable);

  /**
   * US-07-37: scoped detail read; @SQLRestriction hides only soft-deleted rows, not voided ones.
   */
  Optional<Transaction> findByIdAndAccountId(UUID id, UUID accountId);

  // FR-CAT-013: the account's rows in one category - with UNCATEGORIZED, the actionable list.
  /**
   * US-08-02: the next page of rows an automatic re-run of one workspace's categorization considers
   * - non-voided, of the given types, after {@code (afterCreatedAt, afterId)} in creation order -
   * locked FOR UPDATE until the re-run's transaction ends. The lock is what lets the re-run check
   * for a member's override and then write without the override slipping in between: an override
   * locks the same row first ({@link #findByIdForUpdate}). Keyset paging keeps each page's id list
   * (and the override check's IN list) small, whatever the workspace's size.
   */
  @Query(
      value =
          "SELECT * FROM transaction t WHERE t.workspace_id = :workspaceId"
              + " AND t.voided_at IS NULL AND t.deleted_at IS NULL"
              + " AND t.replaces_transaction_id IS NULL"
              + " AND t.transaction_type IN (:transactionTypes)"
              + " AND (t.created_at, t.id) > (:afterCreatedAt, :afterId)"
              + " ORDER BY t.created_at, t.id LIMIT :limit FOR UPDATE",
      nativeQuery = true)
  List<Transaction> lockRecategorizationPage(
      @Param("workspaceId") UUID workspaceId,
      @Param("transactionTypes") Collection<String> transactionTypes,
      @Param("afterCreatedAt") OffsetDateTime afterCreatedAt,
      @Param("afterId") UUID afterId,
      @Param("limit") int limit);

  /**
   * One row, locked FOR UPDATE until the caller's transaction ends - for a member's category
   * override or reset (US-08-02), so it and an automatic re-run of the same row run one after the
   * other.
   */
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT t FROM Transaction t WHERE t.id = :id")
  Optional<Transaction> findByIdForUpdate(@Param("id") UUID id);

  /**
   * {@link #findByIdForUpdate} for many rows, locked in id order as every multi-row lock is taken
   * (US-07-05: the outgoing legs of a rolled-back batch's transfers).
   */
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT t FROM Transaction t WHERE t.id IN :ids ORDER BY t.id")
  List<Transaction> findAllByIdForUpdate(@Param("ids") Collection<UUID> ids);

  // FR-CAT-013: the account's rows in one category - with UNCATEGORIZED, the actionable list. A
  // voided row or a reversal is not actionable (US-07-02).
  Page<Transaction> findByAccountIdAndCategoryIdAndVoidedAtIsNullAndReplacesTransactionIdIsNull(
      UUID accountId, UUID categoryId, Pageable pageable);

  /**
   * Sets pg_trgm's threshold for the {@code %} operator in {@link #findFuzzyCandidates} for the
   * current transaction only ({@code is_local = true}): a session-wide setting would outlive the
   * request on a pooled connection.
   */
  @Query(
      value = "SELECT set_config('pg_trgm.similarity_threshold', :threshold, true)",
      nativeQuery = true)
  String setSimilarityThresholdForTransaction(@Param("threshold") String threshold);

  /**
   * US-08-01 FALLBACK_MATCH: the workspace's earlier, non-voided rows whose merchant description is
   * trigram-similar (pg_trgm, V10's GIN index) to {@code merchant} at or above {@code threshold},
   * and whose current category was assigned by a rule or a user - never by a shipped code or an
   * earlier fuzzy guess, so a guess cannot teach the next one. Most similar first, then most
   * recent. The caller still checks the brand and whether the category is assignable, hence {@code
   * limit}. Call {@link #setSimilarityThresholdForTransaction} with the same threshold first, in
   * the same transaction: the {@code %} filter reads it.
   */
  @Query(
      value =
          "SELECT t.category_id AS categoryId, t.merchant_description AS merchantDescription,"
              + " CAST(similarity(t.merchant_description, :merchant) AS NUMERIC(4, 3))"
              + " AS similarity"
              + " FROM transaction t"
              + " WHERE t.workspace_id = :workspaceId AND t.id <> :excludedId"
              + " AND t.voided_at IS NULL AND t.deleted_at IS NULL AND t.category_id IS NOT NULL"
              + " AND t.merchant_description IS NOT NULL"
              // % is what the GIN trigram index serves (similarity() alone is a full scan of the
              // workspace's history); the explicit >= keeps the exact configured threshold.
              + " AND t.merchant_description % :merchant"
              + " AND similarity(t.merchant_description, :merchant) >= :threshold"
              // The latest log row counts only while it still describes the current category: an
              // older reset to automatic that landed in UNCATEGORIZED wrote no row of its own
              // (US-08-02); a newer one writes RESET (US-07-38), which the IN list leaves out.
              + " AND (SELECT CASE WHEN l.category_id = t.category_id THEN l.assigned_by END"
              + " FROM transaction_categorization_log l WHERE l.transaction_id = t.id"
              + " ORDER BY l.assigned_at DESC, l.id DESC LIMIT 1) IN ('RULE', 'USER')"
              + " ORDER BY similarity(t.merchant_description, :merchant) DESC, t.created_at DESC,"
              + " t.id DESC LIMIT :limit",
      nativeQuery = true)
  List<FuzzyCategoryCandidate> findFuzzyCandidates(
      @Param("workspaceId") UUID workspaceId,
      @Param("excludedId") UUID excludedId,
      @Param("merchant") String merchant,
      @Param("threshold") double threshold,
      @Param("limit") int limit);

  // The idempotency lookup, backed by uq_transaction_external_id (account_id, source, external_id).
  // Native, so it also finds a soft-deleted row: its key stays taken (V39 keeps the row).
  @Query(
      value =
          "SELECT * FROM transaction WHERE account_id = :accountId AND source = :source"
              + " AND external_id = :externalId",
      nativeQuery = true)
  Optional<Transaction> findByAccountIdAndSourceAndExternalId(
      @Param(ACCOUNT_ID) UUID accountId,
      @Param("source") String source,
      @Param("externalId") String externalId);

  /**
   * US-07-02: one row whatever its state, soft-deleted included (native, so the entity's
   * restriction does not apply), locked FOR UPDATE - for restoring it.
   */
  @Query(value = "SELECT * FROM transaction WHERE id = :id FOR UPDATE", nativeQuery = true)
  Optional<Transaction> findByIdIncludingDeletedForUpdate(@Param("id") UUID id);

  // The restore list's FROM and WHERE, shared by its page and count queries.
  String RESTORABLE_WHERE =
      " FROM transaction t WHERE t.account_id = :accountId AND ("
          + " (t.deleted_at IS NOT NULL AND t.deleted_at >= :since)"
          + " OR (t.voided_at IS NOT NULL AND t.voided_at >= :since"
          + " AND NOT EXISTS (SELECT 1 FROM transaction r"
          + " WHERE r.restores_transaction_id = t.id)))"
          + " AND t.reconciliation_result_id IS NULL"
          + " AND NOT EXISTS (SELECT 1 FROM transaction c"
          + " WHERE c.corrects_transaction_id = t.id)";

  /**
   * US-07-02/07-07 (FR-LIF-006): the account's rows still restorable - soft-deleted or voided at or
   * after {@code since} - most recently removed first, then by id (#473: the fixed order of a paged
   * list, so {@code pageable} must be unsorted). A void already restored (a row restores it, V50)
   * or any row since corrected (a replacement corrects it, V49) can no longer be restored and is
   * left out, as is a withdrawn reconciliation adjustment (US-25-03): only its result decides.
   */
  @Query(
      value =
          "SELECT t.*"
              + RESTORABLE_WHERE
              + " ORDER BY COALESCE(t.deleted_at, t.voided_at) DESC, t.id DESC",
      countQuery = "SELECT COUNT(*)" + RESTORABLE_WHERE,
      nativeQuery = true)
  Page<Transaction> findRestorableByAccountIdSince(
      @Param(ACCOUNT_ID) UUID accountId, @Param("since") OffsetDateTime since, Pageable pageable);

  /**
   * US-07-07: the rows voided together with {@code headId} - a card purchase's FEE row or a
   * two-sided transfer's incoming leg, both linked by {@code related_transaction_id} - locked so
   * the group is restored atomically.
   */
  @Query(
      value =
          "SELECT * FROM transaction WHERE related_transaction_id = :headId"
              + " AND voided_at IS NOT NULL FOR UPDATE",
      nativeQuery = true)
  List<Transaction> findVoidedDependantsForUpdate(@Param("headId") UUID headId);

  /**
   * US-07-07: the other account of a removed transfer leg on {@code accountId}, read without a
   * lock, so a restore can lock that account's cards before it locks any row.
   */
  @Query(
      value =
          "SELECT counterparty_account_id FROM transaction"
              + " WHERE id = :id AND account_id = :accountId"
              + " AND transaction_type IN (:transferTypes)",
      nativeQuery = true)
  Optional<UUID> findTransferCounterpartyAccountId(
      @Param("id") UUID id,
      @Param(ACCOUNT_ID) UUID accountId,
      @Param("transferTypes") Collection<String> transferTypes);

  /** US-07-07: the row that restored {@code voidedId}'s void, if any (at most one, V50). */
  Optional<Transaction> findByRestoresTransactionId(UUID voidedId);

  /**
   * The soft-deleted rows linked to {@code ownerId} by {@code related_transaction_id}, restored
   * together with it: a card purchase's FEE row (US-07-02), a loan payment's interest and incoming
   * principal leg (US-10-02).
   */
  @Query(
      value =
          "SELECT * FROM transaction WHERE related_transaction_id = :ownerId"
              + " AND deleted_at IS NOT NULL FOR UPDATE",
      nativeQuery = true)
  List<Transaction> findDeletedLinkedRowsForUpdate(@Param("ownerId") UUID ownerId);

  // US-09-04: the FEE row (if any) a foreign-currency purchase's replay check compares feeAmount
  // against - at most one exists per purchase (TransactionService only ever creates one).
  Optional<Transaction> findByRelatedTransactionId(UUID relatedTransactionId);

  /** US-07-05: the rows linked to any of {@code ids} - a FEE row, a transfer's incoming leg. */
  List<Transaction> findByRelatedTransactionIdIn(Collection<UUID> ids);

  /**
   * The signed sum of every ledger row on {@code accountId} booked on or before {@code asOf}, in
   * the account's own currency - {@link Optional#empty()} when there is no such row at all, so a
   * caller can still tell "no history recorded" from "rows that net to exactly zero" and decide how
   * to treat it.
   *
   * <p>US-09-04: sums {@code amount * fxRateToAccountCurrency} (falling back to a bare {@code
   * amount} via {@code coalesce} for the common same-currency row, where the rate is {@code null}),
   * not a bare {@code sum(amount)} - a foreign-currency row's {@code amount} is in its own original
   * currency, never the account's, so summing it unconverted would silently mix currencies.
   *
   * <p>Leaves out <b>a voided original and its reversal together</b>, so history reads as restated.
   * Both stay in the ledger (FR-LIF-002) and net to zero, but on different dates: the original on
   * its booking date, the reversal on the void's. A correction replacement (US-07-06) or a restore
   * copy (US-07-07) re-enters the transaction on the original booking date, so summing the pair as
   * well would count it twice on every date between the booking and the void. Dropping only the
   * original would count the reversal alone; dropping both changes no current balance. The pair
   * counts as zero rather than being filtered out, so an account whose rows are all voided still
   * has history (a measured zero, not "no rows").
   */
  @Query(
      "select "
          + LEDGER_SUM
          + " from Transaction t where t.account.id = :accountId and t.bookingDate <= :asOf")
  Optional<BigDecimal> sumAmountByAccountIdAsOf(
      @Param(ACCOUNT_ID) UUID accountId, @Param(AS_OF) LocalDate asOf);

  /**
   * US-25-04: {@link #sumAmountByAccountIdAsOf} for the rows booked after {@code after} only - the
   * part of the ledger an opening balance dated {@code after} does not already contain. A
   * reconciliation adjustment (US-25-03, owned by a result) on the opening date is the one
   * exception, as long as it was booked after the opening balance was last stated ({@code
   * openingStatedAt}, {@link com.trackmywealth.backend.entity.AccountSnapshot#getStatedAt}): it
   * then corrects a provider figure observed against that opening balance, which therefore does not
   * contain it, even though it carries that date. An opening balance stated later - moved onto that
   * date, or entered again - is the member's newer figure and already contains it; counting it then
   * would count it twice. Same conversion to the account's own currency and the same void-pair
   * handling; empty when no row falls into the window.
   *
   * <p>{@code openingStatedAt} and {@code t.createdAt} both come from the database's clock (an
   * opening balance's replacement takes {@code DatabaseClockRepository#now}), so no skew between
   * the application's clock and the database's can reorder them.
   */
  @Query(
      "select "
          + LEDGER_SUM
          + " from Transaction t where t.account.id = :accountId"
          + " and (t.bookingDate > :after"
          + " or (t.bookingDate = :after and t.reconciliationResultId is not null"
          + " and t.createdAt > :openingStatedAt))"
          + " and t.bookingDate <= :asOf")
  Optional<BigDecimal> sumAmountByAccountIdBookedAfter(
      @Param(ACCOUNT_ID) UUID accountId,
      @Param(AFTER) LocalDate after,
      @Param("openingStatedAt") OffsetDateTime openingStatedAt,
      @Param(AS_OF) LocalDate asOf);

  /**
   * #380: {@link #sumAmountByAccountIdAsOf} for several accounts in one query, keyed by account. An
   * account without any row on or before {@code asOf} has no entry, as the single query is empty.
   */
  @Query(
      "select new com.trackmywealth.backend.dto.KeyedAmount(t.account.id, "
          + LEDGER_SUM
          + ") from Transaction t where t.account.id in :accountIds and t.bookingDate <= :asOf"
          + " group by t.account.id")
  List<KeyedAmount> sumAmountByAccountIdsAsOf(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds, @Param(AS_OF) LocalDate asOf);

  /**
   * #380: {@link #sumAmountByAccountIdBookedAfter} for several snapshots in one query, keyed by
   * snapshot: each sums its own account's ledger after its own date, with the same exception for a
   * reconciliation adjustment on that date booked after the snapshot was last stated ({@code
   * AccountSnapshot#getStatedAt}). A snapshot with no row in its window has no entry.
   */
  @Query(
      "select new com.trackmywealth.backend.dto.KeyedAmount(s.id, "
          + LEDGER_SUM
          + ") from AccountSnapshot s, Transaction t"
          + " where s.id in :snapshotIds and t.account.id = s.account.id"
          + " and (t.bookingDate > s.snapshotDate"
          + " or (t.bookingDate = s.snapshotDate and t.reconciliationResultId is not null"
          + " and t.createdAt > coalesce(s.updatedAt, s.createdAt)))"
          + " and t.bookingDate <= :asOf"
          + " group by s.id")
  List<KeyedAmount> sumAmountBookedAfterSnapshots(
      @Param("snapshotIds") Collection<UUID> snapshotIds, @Param(AS_OF) LocalDate asOf);

  /**
   * Dated opening-balance ledger increments for a history series. Exactly the same row eligibility
   * and currency conversion as {@link #sumAmountBookedAfterSnapshots}, but one query for the entire
   * chart instead of repeating the ledger scan for each point.
   */
  @Query(
      "select t.account.id, t.bookingDate, "
          + LEDGER_SUM
          + " from AccountSnapshot s, Transaction t"
          + " where s.account.id = t.account.id and s.openingBalance = true"
          + " and t.account.id in :accountIds"
          + " and (t.bookingDate > s.snapshotDate"
          + " or (t.bookingDate = s.snapshotDate and t.reconciliationResultId is not null"
          + " and t.createdAt > coalesce(s.updatedAt, s.createdAt)))"
          + " and t.bookingDate <= :asOf"
          + " group by t.account.id, t.bookingDate")
  List<Object[]> sumHistoryAfterOpeningByAccountAndDate(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds, @Param(AS_OF) LocalDate asOf);

  /**
   * #482: backward-compatible reconciliation for newest snapshots that predate persisted results.
   * The ledger window starts at each account's opening balance and ends at its own newest
   * observation. This is the batched counterpart of sumAmountByAccountIdBookedAfter.
   */
  @Query(
      "select new com.trackmywealth.backend.dto.KeyedAmount(observed.id, "
          + LEDGER_SUM
          + ") from AccountSnapshot observed, AccountSnapshot opening, Transaction t"
          + " where observed.id in :snapshotIds"
          + " and opening.account.id = observed.account.id and opening.openingBalance = true"
          + " and t.account.id = observed.account.id"
          + " and (t.bookingDate > opening.snapshotDate"
          + " or (t.bookingDate = opening.snapshotDate and t.reconciliationResultId is not null"
          + " and t.createdAt > coalesce(opening.updatedAt, opening.createdAt)))"
          + " and t.bookingDate <= observed.snapshotDate"
          + " group by observed.id")
  List<KeyedAmount> sumAmountAfterOpeningsForObservedSnapshots(
      @Param("snapshotIds") Collection<UUID> snapshotIds);

  /**
   * US-25-04: the earliest booking date of the account's live rows - neither voided nor a reversal
   * (soft-deleted rows are gone from every JPA query anyway). Empty for an account without one.
   */
  @Query(
      "select min(t.bookingDate) from Transaction t where t.account.id = :accountId"
          + NOT_VOIDED_OR_REVERSAL)
  Optional<LocalDate> findEarliestLiveBookingDate(@Param(ACCOUNT_ID) UUID accountId);

  /** US-25-04: how many of the account's live rows are booked before {@code before}. */
  @Query(
      "select count(t) from Transaction t where t.account.id = :accountId"
          + " and t.bookingDate < :before"
          + NOT_VOIDED_OR_REVERSAL)
  long countLiveBookedBefore(@Param(ACCOUNT_ID) UUID accountId, @Param("before") LocalDate before);

  /**
   * US-25-04: whether the account has a live row booked before its opening balance - {@code false}
   * for an account without one. Drives {@code TRANSACTIONS_BEFORE_OPENING_BALANCE}.
   *
   * <p>A reconciliation adjustment (US-25-03) does not count. One can only end up there when the
   * opening balance moves past a finalized decision's snapshot: the new starting point already
   * contains that correction, so leaving the row out is right, and the member could not act on the
   * warning anyway - the row is locked to its result. The row itself still says it is left out
   * ({@code BOOKED_BEFORE_OPENING_BALANCE}).
   */
  @Query(
      "select count(t) > 0 from Transaction t where t.account.id = :accountId"
          + NOT_VOIDED_OR_REVERSAL
          + NOT_RECONCILIATION_ADJUSTMENT
          + " and t.bookingDate < (select s.snapshotDate from AccountSnapshot s"
          + " where s.account.id = :accountId and s.openingBalance = true)")
  boolean existsLiveBookedBeforeOpeningBalance(@Param(ACCOUNT_ID) UUID accountId);

  /**
   * {@link #existsLiveBookedBeforeOpeningBalance} for a batch (#241 review): which of {@code
   * accountIds} have a live row booked before their opening balance. One query for a whole net
   * worth or institution summary.
   */
  @Query(
      "select distinct t.account.id from Transaction t, AccountSnapshot s"
          + " where s.account.id = t.account.id and s.openingBalance = true"
          + " and t.account.id in :accountIds and t.bookingDate < s.snapshotDate"
          + NOT_VOIDED_OR_REVERSAL
          + NOT_RECONCILIATION_ADJUSTMENT)
  List<UUID> findAccountIdsWithLiveRowsBeforeOpeningBalance(
      @Param("accountIds") Collection<UUID> accountIds);

  /**
   * US-10-01: the workspace's rows booked in [{@code from}, {@code to}] that could be one leg of an
   * own-account transfer still to be matched - a debit of {@code debitTypes} or a credit of {@code
   * creditTypes}, not voided or reversing, not on a card (cards settle through US-09-02's
   * matching), not already linked to a counterpart account, and not already in a confirmed match or
   * an open card settlement. A leg confirmed as a transfer to an untracked account is flagged but
   * has no counterpart account, so it stays a candidate for a later counterpart. On a loan or
   * mortgage only its incoming instalment ({@code DEBT_REPAYMENT}, US-07-21) is a leg: the interest
   * and fees charged onto it are no money moved between accounts.
   */
  @Query(
      "select t from Transaction t join fetch t.account a where t.workspace.id = :workspaceId"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and a.hasStatementCycle = false and t.counterpartyAccountId is null"
          + " and (a.hasAmortisation = false"
          + " or (t.transactionType = 'DEBT_REPAYMENT' and t.amount > 0))"
          + " and ((t.amount < 0 and t.transactionType in :debitTypes)"
          + " or (t.amount > 0 and t.transactionType in :creditTypes))"
          + " and not exists (select 1 from SettlementMatch m where (m.status = 'CONFIRMED'"
          + " or (m.status = 'PROPOSED' and m.matchKind = 'CARD_SETTLEMENT'))"
          + " and (m.paymentTransaction = t or m.cardTransaction = t))"
          + IN_LEDGER_ORDER)
  List<Transaction> findTransferCandidates(
      @Param("workspaceId") UUID workspaceId,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to,
      @Param("debitTypes") Collection<String> debitTypes,
      @Param("creditTypes") Collection<String> creditTypes);

  /**
   * Payments that can pair with a card credit of {@code -amount} (US-09-02): the non-voided rows of
   * {@code types} on the card's settlement-source account, in {@code currency}, of exactly {@code
   * amount}, booked in [{@code from}, {@code to}] and not already half of a CONFIRMED
   * <em>pair</em>. Bounded by amount and date, so its cost follows the handful of unmatched credits
   * and not the account's whole history. A payment with only a CONFIRMED one-sided match stays a
   * candidate on purpose, so the card-side leg can complete it when it is recorded later
   * (FR-CF-005).
   */
  @Query(
      "select t from Transaction t where t.account.id = :accountId and t.amount = :amount"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and t.currency = :currency and t.transactionType in :types"
          + NOT_LOAN_INTEREST
          + " and not exists (select 1 from SettlementMatch m where m.status = 'CONFIRMED'"
          + " and m.cardTransaction is not null and m.paymentTransaction = t)"
          + IN_LEDGER_ORDER)
  List<Transaction> findPairablePayments(
      @Param(ACCOUNT_ID) UUID accountId,
      @Param(CURRENCY) String currency,
      @Param(TYPES) Collection<String> types,
      @Param("amount") BigDecimal amount,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * The payment amounts and dates matching one bounded list from a card statement preview. Return
   * only two columns, to avoid hydrating thousands of transaction entities.
   */
  @Query(
      "select t.amount, t.bookingDate from Transaction t"
          + " where t.account.id = :accountId and t.amount in :amounts"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and t.currency = :currency and t.transactionType in :types"
          + NOT_LOAN_INTEREST
          + " and not exists (select 1 from SettlementMatch m where m.status = 'CONFIRMED'"
          + " and m.cardTransaction is not null and m.paymentTransaction = t)")
  List<Object[]> findPairablePaymentDatesByAmounts(
      @Param(ACCOUNT_ID) UUID accountId,
      @Param(CURRENCY) String currency,
      @Param(TYPES) Collection<String> types,
      @Param("amounts") Collection<BigDecimal> amounts,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * One-sided settlement candidates (US-09-02, FR-CF-005): payments booked on or after {@code
   * since} that equal exactly what the card owed on their booking date and have no match of any
   * status for this card yet. The balance comparison runs in the database - one query, not one per
   * payment - and a payment with any earlier match row (proposed, confirmed or rejected) is never
   * returned, so a decision already made is not revisited. {@code since} bounds the scan for a
   * write, which can only change the outcome for payments booked on or after it.
   *
   * <p>The card's balance is the signed sum of its rows to that date, converted into the card's own
   * currency (US-09-04: {@code amount * fxRateToAccountCurrency}, same as {@link
   * #sumAmountByAccountIdAsOf}) - a payment is a candidate only in the card's currency itself
   * ({@code currency = :currency} above, unchanged), so this comparison is already apples-to-apples
   * once the card side is converted. A voided row and its reversal are left out, as there.
   */
  @Query(
      "select t from Transaction t where t.account.id = :sourceAccountId and t.amount < 0"
          + NOT_VOIDED_OR_REVERSAL
          + " and t.currency = :currency and t.transactionType in :types"
          + NOT_LOAN_INTEREST
          + " and t.bookingDate >= :since"
          + " and not exists (select 1 from SettlementMatch m"
          + " where m.cardAccount.id = :cardAccountId and m.paymentTransaction = t)"
          + " and (select sum(c.amount * coalesce(c.fxRateToAccountCurrency, 1)) from Transaction c"
          + " where c.account.id = :cardAccountId and c.bookingDate <= t.bookingDate"
          + " and c.voidedAt is null and c.replacesTransactionId is null) = t.amount"
          + IN_LEDGER_ORDER)
  List<Transaction> findPaymentsEqualToCardBalance(
      @Param("sourceAccountId") UUID sourceAccountId,
      @Param("cardAccountId") UUID cardAccountId,
      @Param(CURRENCY) String currency,
      @Param(TYPES) Collection<String> types,
      @Param("since") LocalDate since);

  /**
   * Card-side credits (positive, non-voided {@code SETTLEMENT} rows) not yet in a CONFIRMED match.
   */
  @Query(
      "select t from Transaction t where t.account.id = :accountId and t.amount > 0"
          + NOT_VOIDED_OR_REVERSAL
          + " and t.currency = :currency and t.transactionType = 'SETTLEMENT'"
          + " and not exists (select 1 from SettlementMatch m where m.status = 'CONFIRMED'"
          + " and m.cardTransaction = t)"
          + IN_LEDGER_ORDER)
  List<Transaction> findUnmatchedCardCredits(
      @Param(ACCOUNT_ID) UUID accountId, @Param(CURRENCY) String currency);

  /**
   * Signed sum per booking date and currency of {@code types} rows booked in [{@code from}, {@code
   * to}] on {@code accountIds}, leaving out internal transfers and any payment awaiting a
   * settlement decision (US-09-02: that amount is reported separately as pending review, never as
   * an expense). Each element is {@code [bookingDate, currency, sum]}.
   *
   * <p>US-07-02: unlike the balance query, a voided original and its reversing row are both left
   * out (decision on issue #143): the reversal is dated to the void, so summing the pair would move
   * the expense from its own month into the void's month as a negative spend. Soft-deleted rows are
   * gone through the entity's restriction.
   *
   * <p>US-06-05: grouped by booking date as well as currency, so a converted cash flow uses each
   * day's own FX rate without loading individual ledger rows; this and the three queries below
   * serve both the original-currency and the converted view.
   */
  @Query(
      SIGNED_SUM_ON_ACCOUNTS
          + " and t.transactionType in :types and t.internalTransfer = false"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and not exists (select 1 from SettlementMatch m"
          + " where m.status = 'PROPOSED' and m.paymentTransaction = t)"
          + PER_DATE_CURRENCY)
  List<Object[]> sumSpendingByDateAndCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(TYPES) Collection<String> types,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * US-10-01/FR-CF-004/005: sum per booking date and currency, as positive magnitudes, of
   * everything in [{@code from}, {@code to}] that awaits a member's decision before it can count as
   * spending, income or a transfer: a negative {@code SETTLEMENT}, or a payment of any open
   * proposal (card settlement or transfer); an unlinked {@code TRANSFER}/{@code
   * PENSION_CONTRIBUTION} leg; and the credit leg of a proposed transfer pair (any type, so an
   * {@code INCOME} kept out of income is not lost). A credit leg is left out only while one of its
   * proposals' debits already stands for the pair in this very figure - booked in the same range,
   * on an account in {@code accountIds}, and itself unresolved - so a pair is counted once, and a
   * pair split across two months or across accounts the caller cannot all see is still counted.
   * US-10-02: also a loan payment whose interest/principal split is unknown - its {@code
   * DEBT_REPAYMENT} pair is not an internal transfer - counted once, by its incoming leg on the
   * loan, like the saving figure counts a repaid principal. US-07-21: an imported instalment on a
   * loan is such an incoming leg until it is matched with the payment from the paying account; in a
   * proposed pair it is counted once, like any proposed transfer pair. Internal transfers, voided
   * rows and reversals are resolved and left out. Each element is {@code [bookingDate, currency,
   * sum]}.
   */
  @Query(
      "select t.bookingDate, t.currency, sum(abs(t.amount)) from Transaction t"
          + " where t.account.id in :accountIds and t.internalTransfer = false"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and ((t.transactionType = 'DEBT_REPAYMENT' and t.amount < 0"
          + " and not exists (select 1 from Transaction c"
          + " where c.relatedTransactionId = t.id and c.transactionType = 'DEBT_REPAYMENT'"
          + " and c.account.id in :accountIds and c.bookingDate between :from and :to"
          + " and c.voidedAt is null and c.replacesTransactionId is null))"
          + " or (t.amount < 0 and (t.transactionType = 'SETTLEMENT' or exists (select 1 from"
          + " SettlementMatch m where m.status = 'PROPOSED' and m.paymentTransaction = t)))"
          + " or ((t.transactionType in ('TRANSFER', 'PENSION_CONTRIBUTION')"
          + " or (t.transactionType = 'DEBT_REPAYMENT' and t.amount > 0)"
          + " or exists (select 1 from SettlementMatch m where m.status = 'PROPOSED'"
          + " and m.matchKind = 'TRANSFER' and m.cardTransaction = t))"
          + " and not exists (select 1 from SettlementMatch m join m.paymentTransaction d"
          + " where m.status = 'PROPOSED' and m.matchKind = 'TRANSFER' and m.cardTransaction = t"
          + " and d.account.id in :accountIds and d.bookingDate between :from and :to"
          + " and d.internalTransfer = false)))"
          + PER_DATE_CURRENCY)
  List<Object[]> sumPendingReviewByDateAndCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * Signed per-account/date/currency external income, preserving the monthly cash-flow
   * classification and proposed-transfer exclusion for historical portfolio membership.
   */
  @Query(
      "select t.account.id, t.bookingDate, t.currency, sum(t.amount) from Transaction t"
          + " where t.account.id in :accountIds and t.transactionType in :types"
          + " and t.internalTransfer = false"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and not exists (select 1 from SettlementMatch m where m.status = 'PROPOSED'"
          + " and m.matchKind = 'TRANSFER' and m.cardTransaction = t)"
          + HISTORY_ACCOUNT_DATE_CURRENCY_GROUP_BY)
  List<Object[]> sumHistoryIncomeByAccountDateCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(TYPES) Collection<String> types,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  @Query(
      "select t.account.id, t.bookingDate, t.currency, sum(t.amount) from Transaction t"
          + " where t.account.id in :accountIds and t.transactionType in :types"
          + " and t.internalTransfer = false"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and not exists (select 1 from SettlementMatch m"
          + " where m.status = 'PROPOSED' and m.paymentTransaction = t)"
          + HISTORY_ACCOUNT_DATE_CURRENCY_GROUP_BY)
  List<Object[]> sumHistorySpendingByAccountDateCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(TYPES) Collection<String> types,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /** Signed capital entering or leaving a portfolio, including paired internal transfer legs. */
  @Query(
      "select t.account.id, t.bookingDate, t.currency, sum(t.amount) from Transaction t"
          + " where t.account.id in :accountIds and t.internalTransfer = true"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + HISTORY_ACCOUNT_DATE_CURRENCY_GROUP_BY)
  List<Object[]> sumHistoryInternalByAccountDateCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /** Pending review with the exact /cash-flow classification, grouped by account for scope. */
  @Query(
      "select t.account.id, t.bookingDate, t.currency, sum(abs(t.amount)) from Transaction t"
          + " where t.account.id in :accountIds and t.internalTransfer = false"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and ((t.transactionType = 'DEBT_REPAYMENT' and t.amount < 0"
          + " and not exists (select 1 from Transaction c"
          + " where c.relatedTransactionId = t.id and c.transactionType = 'DEBT_REPAYMENT'"
          + " and c.account.id in :accountIds and c.bookingDate between :from and :to"
          + " and c.voidedAt is null and c.replacesTransactionId is null))"
          + " or (t.amount < 0 and (t.transactionType = 'SETTLEMENT' or exists (select 1 from"
          + " SettlementMatch m where m.status = 'PROPOSED' and m.paymentTransaction = t)))"
          + " or ((t.transactionType in ('TRANSFER', 'PENSION_CONTRIBUTION')"
          + " or (t.transactionType = 'DEBT_REPAYMENT' and t.amount > 0)"
          + " or exists (select 1 from SettlementMatch m where m.status = 'PROPOSED'"
          + " and m.matchKind = 'TRANSFER' and m.cardTransaction = t))"
          + " and not exists (select 1 from SettlementMatch m join m.paymentTransaction d"
          + " where m.status = 'PROPOSED' and m.matchKind = 'TRANSFER' and m.cardTransaction = t"
          + " and d.account.id in :accountIds and d.bookingDate between :from and :to"
          + " and d.internalTransfer = false)))"
          + HISTORY_ACCOUNT_DATE_CURRENCY_GROUP_BY)
  List<Object[]> sumHistoryPendingByAccountDateCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * US-10-01: signed income per booking date and currency - {@code types} rows in [{@code from},
   * {@code to}] that are not an internal transfer and not the incoming leg of a transfer pair still
   * awaiting a decision (that pair is pending review). Each element is {@code [bookingDate,
   * currency, sum]}.
   */
  @Query(
      SIGNED_SUM_ON_ACCOUNTS
          + " and t.transactionType in :types and t.internalTransfer = false"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and not exists (select 1 from SettlementMatch m where m.status = 'PROPOSED'"
          + " and m.matchKind = 'TRANSFER' and m.cardTransaction = t)"
          + PER_DATE_CURRENCY)
  List<Object[]> sumIncomeByDateAndCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(TYPES) Collection<String> types,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * US-10-01/FR-CF-003: per booking date and currency, the incoming legs of linked internal
   * transfers in [{@code from}, {@code to}] whose own account's {@code counts_as_saving} is {@code
   * intoSaving} and whose counterparty account's is the opposite - money moved into saving ({@code
   * true}) or back out of it ({@code false}). A transfer between two alike accounts, or to an
   * untracked one, is in neither. A loan's repaid principal ({@code DEBT_REPAYMENT}) is not one of
   * these: whether it counts is the workspace's savings-rate methodology, not the loan's flag (see
   * {@link #sumRepaidPrincipalByDateAndCurrency}). Each element is {@code [bookingDate, currency,
   * sum]}.
   */
  @Query(
      SIGNED_SUM_ON_ACCOUNTS
          + " and t.internalTransfer = true and t.amount > 0 and t.counterpartyAccountId is not null"
          + " and t.transactionType <> 'DEBT_REPAYMENT'"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and t.account.countsAsSaving = :intoSaving"
          + " and exists (select 1 from Account c where c.id = t.counterpartyAccountId"
          + " and c.countsAsSaving <> :intoSaving)"
          + PER_DATE_CURRENCY)
  List<Object[]> sumSavingMovementsByDateAndCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param("intoSaving") boolean intoSaving,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * Whether a loan payment whose split is unknown (US-10-02) is booked on the loan on or before
   * {@code asOf}: its whole amount is on the loan's ledger until it is re-entered, so the loan's
   * value is unknown. Its incoming leg names its outgoing one; an imported instalment (US-07-21),
   * matched or not, names none and is exactly what the bank booked.
   */
  @Query(
      "select case when count(t) > 0 then true else false end from Transaction t"
          + " where t.account.id = :accountId and t.transactionType = 'DEBT_REPAYMENT'"
          + " and t.amount > 0 and t.internalTransfer = false and t.bookingDate <= :asOf"
          + " and t.relatedTransactionId is not null"
          + NOT_VOIDED_OR_REVERSAL)
  boolean existsUnresolvedLoanRepaymentAsOf(
      @Param(ACCOUNT_ID) UUID accountId, @Param(AS_OF) LocalDate asOf);

  /**
   * #445: keyed by <b>loan statement</b> (a snapshot on a loan or mortgage), the booking date of
   * the latest payment on that loan after the statement's date, up to {@code asOf} - in one query
   * for all of them. A payment is a live row (neither voided nor a reversal) that is either an
   * instalment's principal on the loan's own ledger ({@code DEBT_REPAYMENT}, positive: the leg of a
   * recorded payment or an imported instalment) or the interest of a loan payment on the paying
   * account, which names the loan ({@link #NOT_LOAN_INTEREST}'s shape) - so an interest-only or
   * indirectly amortised mortgage is kept current by its interest. Interest charged onto the loan,
   * a fee or a reconciliation adjustment is no payment and confirms nothing. A statement without a
   * payment after it has no entry: it is confirmed by its own date alone.
   */
  @Query(
      "select new com.trackmywealth.backend.dto.KeyedDate(s.id, max(t.bookingDate))"
          + " from AccountSnapshot s, Transaction t"
          + " where s.id in :snapshotIds"
          + " and t.bookingDate > s.snapshotDate and t.bookingDate <= :asOf"
          + " and ((t.account.id = s.account.id and t.transactionType = 'DEBT_REPAYMENT'"
          + " and t.amount > 0)"
          + " or (t.counterpartyAccountId = s.account.id and t.transactionType = 'EXPENSE'"
          + " and t.internalTransfer = false))"
          + NOT_VOIDED_OR_REVERSAL
          + " group by s.id")
  List<KeyedDate> findLatestLoanPaymentDatesAfterStatements(
      @Param("snapshotIds") Collection<UUID> snapshotIds, @Param(AS_OF) LocalDate asOf);

  /** #380: {@link #existsUnresolvedLoanRepaymentAsOf} for several accounts in one query. */
  @Query(
      "select distinct t.account.id from Transaction t"
          + " where t.account.id in :accountIds and t.transactionType = 'DEBT_REPAYMENT'"
          + " and t.amount > 0 and t.internalTransfer = false and t.bookingDate <= :asOf"
          + " and t.relatedTransactionId is not null"
          + NOT_VOIDED_OR_REVERSAL)
  List<UUID> findAccountIdsWithUnresolvedLoanRepaymentAsOf(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds, @Param(AS_OF) LocalDate asOf);

  /**
   * US-10-02/FR-CF-006: per booking date and currency, the principal repaid on the loans in {@code
   * accountIds} - the incoming {@code DEBT_REPAYMENT} legs in [{@code from}, {@code to}] of
   * payments whose split is known (an internal transfer; an unknown split is pending review
   * instead) - paid from an account whose {@code counts_as_saving} is {@code fromSaving}. {@code
   * CashFlowService} treats the loan as a saving account exactly when the methodology includes
   * mortgage principal, so, like any other move between two kinds of account, only a payment
   * between the two kinds moves the saving figure. An instalment confirmed as paid from an
   * untracked account (US-07-21) counts as paid from a non-saving one: the money came from outside
   * the accounts tracked here. Each element is {@code [bookingDate, currency, sum]}.
   */
  @Query(
      SIGNED_SUM_ON_ACCOUNTS
          + " and t.transactionType = 'DEBT_REPAYMENT' and t.internalTransfer = true"
          + " and t.amount > 0"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + " and (exists (select 1 from Account c where c.id = t.counterpartyAccountId"
          + " and c.countsAsSaving = :fromSaving)"
          + " or (t.counterpartyAccountId is null and :fromSaving = false))"
          + PER_DATE_CURRENCY)
  List<Object[]> sumRepaidPrincipalByDateAndCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param("fromSaving") boolean fromSaving,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * US-07-21: per booking date and currency, the interest and fees a loan statement charges onto
   * the loans in {@code accountIds} ({@code EXPENSE}/{@code FEE} rows on an account with {@code
   * has_amortisation}), signed - negative, as they raise what is owed. They are spending; with
   * mortgage principal in the methodology they also come off the saving figure, which counts the
   * loan's net debt reduction: instalments in less what was charged. Each element is {@code
   * [bookingDate, currency, sum]}.
   */
  @Query(
      SIGNED_SUM_ON_ACCOUNTS
          + " and t.account.hasAmortisation = true and t.transactionType in ('EXPENSE', 'FEE')"
          + " and t.internalTransfer = false"
          + BOOKED_BETWEEN
          + NOT_VOIDED_OR_REVERSAL
          + PER_DATE_CURRENCY)
  List<Object[]> sumLoanChargesByDateAndCurrency(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * US-07-06: whether any of these rows has been corrected, i.e. a replacement points at it via
   * {@code corrects_transaction_id}. Native, so a replacement deleted since still counts: restoring
   * a corrected original next to its replacement would count the transaction twice, and the
   * original's one replacement slot (uq_transaction_correction) stays taken either way.
   */
  @Query(
      value =
          "SELECT EXISTS (SELECT 1 FROM transaction"
              + " WHERE corrects_transaction_id IN (:transactionIds))",
      nativeQuery = true)
  boolean existsCorrectionOfAny(@Param("transactionIds") Collection<UUID> transactionIds);

  /**
   * US-25-02: whether the reconciliation period contains a live row converted into the account's
   * own currency. A small residual difference in such a period is classified as FX_ROUNDING.
   */
  @Query(
      value =
          "SELECT EXISTS (SELECT 1 FROM transaction t"
              + " WHERE t.account_id = :accountId AND t.booking_date > :after"
              + " AND t.booking_date <= :asOf AND t.deleted_at IS NULL"
              + " AND t.voided_at IS NULL AND t.replaces_transaction_id IS NULL"
              + " AND t.fx_rate_to_account_currency IS NOT NULL)",
      nativeQuery = true)
  boolean existsLiveConvertedBookedAfter(
      @Param(ACCOUNT_ID) UUID accountId,
      @Param(AFTER) LocalDate after,
      @Param(AS_OF) LocalDate asOf);

  /**
   * US-25-02: a duplicate-entry signature in the reconciliation period. One live row must have an
   * account-currency amount equal to {@code amount}, and another live row must match its booking
   * date and original amount/currency exactly. The description is not compared, as in the import's
   * duplicate rule (US-07-17): the same booking arrives worded differently by two export formats. A
   * reconciliation adjustment (US-25-03) is neither: it is the member's documented correction, not
   * an entry.
   */
  @Query(
      value =
          "SELECT EXISTS (SELECT 1 FROM transaction t1 JOIN transaction t2"
              + " ON t2.account_id = t1.account_id AND t2.id <> t1.id"
              + " AND t2.booking_date = t1.booking_date AND t2.amount = t1.amount"
              + " AND t2.currency = t1.currency"
              + " WHERE t1.account_id = :accountId AND t1.booking_date > :after"
              + " AND t1.booking_date <= :asOf"
              + " AND t1.amount * COALESCE(t1.fx_rate_to_account_currency, 1) = :amount"
              + " AND t1.deleted_at IS NULL AND t2.deleted_at IS NULL"
              + " AND t1.voided_at IS NULL AND t2.voided_at IS NULL"
              + " AND t1.replaces_transaction_id IS NULL AND t2.replaces_transaction_id IS NULL"
              + " AND t1.reconciliation_result_id IS NULL"
              + " AND t2.reconciliation_result_id IS NULL)",
      nativeQuery = true)
  boolean existsDuplicateEntrySignature(
      @Param(ACCOUNT_ID) UUID accountId,
      @Param(AFTER) LocalDate after,
      @Param(AS_OF) LocalDate asOf,
      @Param("amount") BigDecimal amount);

  /**
   * US-07-04 duplicate rule 1: the account's rows of {@code source} that carry one of {@code
   * externalIds}. Voided rows retain their reference as history but no longer reserve it (V69).
   * Soft-deleted rows still reserve it, matching {@code uq_transaction_external_id}.
   */
  @Query(
      value =
          "SELECT t.id AS id, t.booking_date AS bookingDate, t.amount AS amount,"
              + DUPLICATE_CURRENCY_AND_DESCRIPTION
              + " t.source AS source, t.external_id AS externalId"
              + " FROM transaction t WHERE t.account_id = :accountId AND t.source = :source"
              + " AND t.external_id IN (:externalIds) AND t.voided_at IS NULL",
      nativeQuery = true)
  List<ImportDuplicateCandidate> findByExternalIds(
      @Param(ACCOUNT_ID) UUID accountId,
      @Param("source") String source,
      @Param("externalIds") Collection<String> externalIds);

  /**
   * US-07-17: the account's rows of {@code ids} that import rows point at as their duplicates, for
   * the preview to show next to them. Soft-deleted and voided rows included: a pointer shows what
   * it points at. #337: on a loan, also the interest row of a payment recorded on it by hand, which
   * sits on the paying account (US-10-02) and is what an imported interest row duplicates.
   */
  @Query(
      value =
          "SELECT t.id AS id, t.booking_date AS bookingDate, t.amount AS amount,"
              + DUPLICATE_CURRENCY_AND_DESCRIPTION
              + " t.source AS source, t.external_id AS externalId"
              + " FROM transaction t WHERE t.id IN (:ids) AND (t.account_id = :accountId"
              + " OR t.id IN (SELECT p.interest_transaction_id FROM loan_payment p"
              + " WHERE p.loan_account_id = :accountId))",
      nativeQuery = true)
  List<ImportDuplicateCandidate> findDuplicateTargets(
      @Param(ACCOUNT_ID) UUID accountId, @Param("ids") Collection<UUID> ids);

  /**
   * US-07-04 duplicate rule 2: the account's live rows booked from {@code from} to {@code to} -
   * neither soft-deleted, voided, a reversal nor a reconciliation adjustment, of any source. Read
   * through the {@code (account_id, booking_date)} prefix of {@code
   * idx_transaction_account_date_order} (V115); the rest of the match is compared in memory.
   */
  @Query(
      value =
          "SELECT t.id AS id, t.booking_date AS bookingDate, t.amount AS amount,"
              + DUPLICATE_CURRENCY_AND_DESCRIPTION
              + " t.source AS source, t.external_id AS externalId,"
              + " t.fx_rate_to_account_currency AS fxRateToAccountCurrency,"
              + " t.fx_rate_estimated AS fxRateEstimated, a.native_currency AS accountCurrency"
              + " FROM transaction t JOIN account a ON a.id = t.account_id"
              + " WHERE t.account_id = :accountId"
              + " AND t.booking_date BETWEEN :from AND :to"
              + " AND t.deleted_at IS NULL AND t.voided_at IS NULL"
              + " AND t.replaces_transaction_id IS NULL AND t.reconciliation_result_id IS NULL"
              + " ORDER BY t.created_at, t.id",
      nativeQuery = true)
  List<ImportDuplicateCandidate> findLiveForDuplicateCheck(
      @Param(ACCOUNT_ID) UUID accountId, @Param(FROM) LocalDate from, @Param("to") LocalDate to);

  /**
   * US-07-43: the account's live rows whose import row a member corrected before the commit, and
   * whose booking date in the file was from {@code from} to {@code to}, with the file's values. A
   * row corrected or restored in the ledger since is followed to the one in effect now, as {@code
   * ImportRowRawRepository#findDuplicateHolds} does. A rollback clears {@code
   * resulting_transaction_id}.
   */
  @Query(
      value =
          "WITH RECURSIVE chain (file_data, transaction_id) AS ("
              + " SELECT r.file_canonical_data, r.resulting_transaction_id FROM import_batch b"
              + " JOIN import_row_raw r ON r.import_batch_id = b.id"
              + " WHERE b.account_id = :accountId AND r.corrected_at IS NOT NULL"
              + " AND r.resulting_transaction_id IS NOT NULL"
              + " AND CAST(r.file_canonical_data ->> 'bookingDate' AS date)"
              + " BETWEEN :from AND :to"
              + " UNION ALL"
              + " SELECT c.file_data, n.id FROM chain c"
              + " JOIN transaction p ON p.id = c.transaction_id"
              + " CROSS JOIN LATERAL ("
              + " SELECT s.id FROM transaction s"
              + " WHERE s.corrects_transaction_id = p.id AND s.account_id = p.account_id"
              + " UNION ALL"
              + " SELECT s.id FROM transaction s"
              + " WHERE s.restores_transaction_id = p.id AND s.account_id = p.account_id) n"
              + " WHERE p.voided_at IS NOT NULL OR p.deleted_at IS NOT NULL)"
              + " SELECT t.id AS id, t.booking_date AS bookingDate, t.amount AS amount,"
              + DUPLICATE_CURRENCY_AND_DESCRIPTION
              + " t.source AS source, t.external_id AS externalId,"
              + " CAST(c.file_data AS text) AS fileCanonicalData"
              + " FROM chain c JOIN transaction t ON t.id = c.transaction_id"
              + " WHERE t.deleted_at IS NULL AND t.voided_at IS NULL"
              + " ORDER BY t.created_at, t.id",
      nativeQuery = true)
  List<ImportCorrectedBooking> findLiveCorrectedImports(
      @Param(ACCOUNT_ID) UUID accountId, @Param(FROM) LocalDate from, @Param("to") LocalDate to);

  /**
   * #337: which of {@code ids} are still in effect - neither soft-deleted, voided nor a reversal: a
   * row of a removed loan payment is nothing an import could duplicate.
   */
  @Query(
      value =
          "SELECT t.id FROM transaction t WHERE t.id IN (:ids) AND t.deleted_at IS NULL"
              + " AND t.voided_at IS NULL AND t.replaces_transaction_id IS NULL",
      nativeQuery = true)
  List<UUID> findLiveIdsAmong(@Param("ids") Collection<UUID> ids);

  /**
   * US-15-15 (#714): the buys and sells of {@code securityIds} in effect on {@code accountIds} up
   * to {@code asOf} by trade date (the booking date where a row has none) - neither voided, nor a
   * reversal, nor deleted. Unordered: {@code OrderCostBasisService#costBasis} orders them itself.
   */
  @Query(
      "select new com.trackmywealth.backend.dto.TradeLeg(t.account.id, t.securityId, t.quantity,"
          + " t.unitPrice, t.currency, coalesce(t.tradeDate, t.bookingDate), t.executedAt)"
          + " from Transaction t"
          + " where t.account.id in :accountIds and t.securityId in :securityIds"
          + " and t.transactionType in ('BUY', 'SELL')"
          + " and coalesce(t.tradeDate, t.bookingDate) <= :asOf"
          + NOT_VOIDED_OR_REVERSAL)
  List<TradeLeg> findTradesAsOf(
      @Param("accountIds") Collection<UUID> accountIds,
      @Param("securityIds") Collection<UUID> securityIds,
      @Param("asOf") LocalDate asOf);

  /**
   * US-07-45: every buy and sell in effect of each security an account sold. Securities it only
   * bought are left out: their units cannot run short.
   */
  @Query(
      "select new com.trackmywealth.backend.dto.UnitMovement(t.id, t.account.id, t.securityId,"
          + " t.quantity, coalesce(t.tradeDate, t.bookingDate))"
          + " from Transaction t"
          + " where t.account.id in :accountIds and t.transactionType in ('BUY', 'SELL')"
          + " and exists (select s.id from Transaction s where s.account.id = t.account.id"
          + " and s.securityId = t.securityId and s.transactionType = 'SELL'"
          + " and s.voidedAt is null and s.replacesTransactionId is null)"
          + NOT_VOIDED_OR_REVERSAL)
  List<UnitMovement> findMovementsOfSoldSecurities(@Param(ACCOUNT_IDS) Collection<UUID> accountIds);

  /** US-07-45: how many live rows of each account are in {@code categoryId}, by account id. */
  @Query(
      "select new com.trackmywealth.backend.dto.KeyedCount(t.account.id, count(t))"
          + " from Transaction t"
          + " where t.account.id in :accountIds and t.categoryId = :categoryId"
          + NOT_VOIDED_OR_REVERSAL
          + " group by t.account.id")
  List<KeyedCount> countLiveByAccountInCategory(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds, @Param("categoryId") UUID categoryId);

  /** US-07-45: what each account's ledger moved per booking date, {@code from} to {@code to}. */
  @Query(
      "select new com.trackmywealth.backend.dto.AccountDayAmount(t.account.id, t.bookingDate, "
          + LEDGER_SUM
          + ", sum(case when t.voidedAt is null and t.replacesTransactionId is null"
          + " and t.fxRateToAccountCurrency is not null then 1 else 0 end)) from Transaction t"
          + " where t.account.id in :accountIds and t.bookingDate between :from and :to"
          + " group by t.account.id, t.bookingDate")
  List<AccountDayAmount> sumByAccountAndDay(
      @Param(ACCOUNT_IDS) Collection<UUID> accountIds,
      @Param(FROM) LocalDate from,
      @Param("to") LocalDate to);

  /**
   * US-07-45: the live bookings of each statement's closing day that its file does not list: it
   * neither booked them nor found them in the ledger, so it may have been exported before them. A
   * correction or a restored void counts as the row it goes back to. A reconciliation adjustment is
   * left out: it brings the ledger to the statement's balance, not past it. A statement without
   * such bookings has no row.
   */
  @Query(
      value =
          """
          WITH RECURSIVE closing_day AS (
            SELECT b.id AS batch_id, t.id, t.amount, t.fx_rate_to_account_currency AS rate
            FROM import_batch b
            JOIN transaction t
              ON t.account_id = b.account_id AND t.booking_date = b.statement_balance_date
            WHERE b.id IN (:batchIds)
              AND t.deleted_at IS NULL AND t.voided_at IS NULL
              AND t.replaces_transaction_id IS NULL AND t.reconciliation_result_id IS NULL
          ), chain (batch_id, id, step_id, step_batch_id, earlier_id) AS (
            SELECT d.batch_id, d.id, t.id, t.import_batch_id,
                   coalesce(t.corrects_transaction_id, t.restores_transaction_id)
            FROM closing_day d JOIN transaction t ON t.id = d.id
            UNION ALL
            SELECT c.batch_id, c.id, t.id, t.import_batch_id,
                   coalesce(t.corrects_transaction_id, t.restores_transaction_id)
            FROM chain c JOIN transaction t ON t.id = c.earlier_id
          )
          SELECT d.batch_id AS "importBatchId", sum(d.amount * coalesce(d.rate, 1)) AS "amount",
                 count(d.rate) AS "converted"
          FROM closing_day d
          WHERE NOT EXISTS (
              SELECT 1 FROM chain c
              WHERE c.batch_id = d.batch_id AND c.id = d.id
                AND (c.step_batch_id = d.batch_id
                     OR EXISTS (
                         SELECT 1 FROM import_row_raw r
                         WHERE r.duplicate_of_transaction_id = c.step_id
                           AND r.import_batch_id = d.batch_id)))
          GROUP BY d.batch_id
          """,
      nativeQuery = true)
  List<UnlistedBookings> sumUnlistedOnClosingDay(@Param("batchIds") Collection<UUID> batchIds);

  /**
   * US-07-45: bookings an account may hold twice - live rows (as {@link #findLiveForDuplicateCheck}
   * reads them) of one booking date, amount and currency that came from different places: two
   * imports, or an import and a manual entry. Equal rows of one file, or entered by hand, are taken
   * for real bookings, and a duplicate a member forced into an import is a decision, so it is left
   * out (product owner, 2026-12-25).
   *
   * <p>Two rows the import told apart are different bookings too, as in {@code
   * ImportDuplicateService}: one committed file lists both - it booked them, or found them in the
   * ledger as the duplicates of two of its rows - or one source gave them different references of
   * one scheme. A booking is reported while any two of its rows are not told apart, with all of
   * them.
   *
   * <p>A correction and a restored void do not name their import, so a row's origin is that of the
   * first row of its chain. Newest booking first.
   */
  @Query(
      value =
          """
          WITH RECURSIVE live AS (
            SELECT t.id, t.account_id, t.booking_date, t.amount, t.currency, t.created_at,
                   count(*) OVER (
                       PARTITION BY t.account_id, t.booking_date, t.amount, t.currency) AS equal
            FROM transaction t
            WHERE t.account_id IN (:accountIds)
              AND t.deleted_at IS NULL AND t.voided_at IS NULL
              AND t.replaces_transaction_id IS NULL AND t.reconciliation_result_id IS NULL
          ), chain (id, step_id, earlier_id) AS (
            SELECT l.id, t.id, coalesce(t.corrects_transaction_id, t.restores_transaction_id)
            FROM live l JOIN transaction t ON t.id = l.id
            WHERE l.equal > 1
            UNION ALL
            SELECT c.id, t.id, coalesce(t.corrects_transaction_id, t.restores_transaction_id)
            FROM chain c JOIN transaction t ON t.id = c.earlier_id
          ), listed (id, batch_id) AS (
            SELECT c.id, t.import_batch_id
            FROM chain c JOIN transaction t ON t.id = c.step_id
            WHERE t.import_batch_id IS NOT NULL
            UNION ALL
            SELECT c.id, r.import_batch_id
            FROM chain c
            JOIN import_row_raw r ON r.duplicate_of_transaction_id = c.step_id
            JOIN import_batch b ON b.id = r.import_batch_id AND b.status = 'COMMITTED'
          ), files AS (
            SELECT id, array_agg(batch_id) AS batch_ids FROM listed GROUP BY id
          ), origin AS (
            SELECT l.id, l.account_id, l.booking_date, l.amount, l.currency, l.created_at,
                   t.import_batch_id, t.source, t.external_id, f.batch_ids,
                   starts_with(t.external_id, '"""
              + ImportBatchValues.CAMT_REFERENCE_PREFIX
              + "') AS is_camt"
              + """

            FROM chain c
            JOIN transaction t ON t.id = c.step_id
            JOIN live l ON l.id = c.id
            LEFT JOIN files f ON f.id = c.id
            WHERE c.earlier_id IS NULL
              AND NOT EXISTS (
                  SELECT 1 FROM import_row_raw r
                  WHERE r.resulting_transaction_id = c.step_id
                    AND r.parse_status = 'DUPLICATE')
          ), suspected AS (
            SELECT DISTINCT o.account_id, o.booking_date, o.amount, o.currency
            FROM origin o
            JOIN origin p
              ON p.account_id = o.account_id AND p.booking_date = o.booking_date
              AND p.amount = o.amount AND p.currency = o.currency AND p.id > o.id
            WHERE o.import_batch_id IS DISTINCT FROM p.import_batch_id
              AND (o.batch_ids && p.batch_ids) IS NOT TRUE
              AND (o.source = p.source AND o.external_id <> p.external_id
                   AND o.is_camt = p.is_camt) IS NOT TRUE
          )
          SELECT o.account_id AS "accountId", o.booking_date AS "bookingDate",
                 string_agg(o.id::text, ',' ORDER BY o.created_at, o.id) AS "transactionIds"
          FROM origin o
          JOIN suspected s
            ON s.account_id = o.account_id AND s.booking_date = o.booking_date
            AND s.amount = o.amount AND s.currency = o.currency
          GROUP BY o.account_id, o.booking_date, o.amount, o.currency
          ORDER BY o.booking_date DESC, o.amount, o.currency
          """,
      nativeQuery = true)
  List<SuspectedDuplicate> findSuspectedDuplicates(@Param(ACCOUNT_IDS) Collection<UUID> accountIds);
}
