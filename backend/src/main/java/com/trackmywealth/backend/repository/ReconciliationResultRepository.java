package com.trackmywealth.backend.repository;

import com.trackmywealth.backend.entity.ReconciliationResult;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ReconciliationResultRepository extends JpaRepository<ReconciliationResult, UUID> {

  Optional<ReconciliationResult> findBySnapshotIdAndAffectedSecurityIdIsNull(UUID snapshotId);

  /** Cash-scope results of several newest snapshots, for a portfolio's batched status read. */
  List<ReconciliationResult> findBySnapshotIdInAndAffectedSecurityIdIsNull(
      Collection<UUID> snapshotIds);

  /** Every result compared against the snapshot, any scope (US-07-12, a batch's rollback). */
  List<ReconciliationResult> findBySnapshotId(UUID snapshotId);

  /**
   * Whether any transaction, soft-deleted ones included, is the adjusting entry of one of {@code
   * resultIds} (V63): such a result can never be deleted, as the ledger is append-only. Native SQL,
   * because the transaction entity's restriction hides a withdrawn (soft-deleted) adjustment.
   */
  @Query(
      value =
          "SELECT EXISTS (SELECT 1 FROM transaction"
              + " WHERE reconciliation_result_id IN (:resultIds))",
      nativeQuery = true)
  boolean existsAdjustmentOf(@Param("resultIds") Collection<UUID> resultIds);

  List<ReconciliationResult> findByAccountIdAndStatusAndAffectedSecurityIdIsNull(
      UUID accountId, String status);

  /** US-07-45: the accounts' open balance differences. */
  @Query(
      "SELECT r FROM ReconciliationResult r JOIN FETCH r.snapshot"
          + " WHERE r.account.id IN :accountIds AND r.status = 'OPEN'"
          + " AND r.affectedSecurityId IS NULL ORDER BY r.snapshot.snapshotDate DESC, r.id")
  List<ReconciliationResult> findOpenBalanceDifferences(
      @Param("accountIds") Collection<UUID> accountIds);

  /**
   * US-07-45: the accounts' balance differences settled since {@code since}, newest first. A
   * superseded one was overtaken by a newer comparison, not settled.
   */
  @Query(
      "SELECT r FROM ReconciliationResult r JOIN FETCH r.snapshot"
          + " WHERE r.account.id IN :accountIds"
          + " AND r.status IN ('RESOLVED', 'ACCEPTED', 'DISMISSED')"
          + " AND r.affectedSecurityId IS NULL AND r.resolvedAt >= :since"
          + " ORDER BY r.resolvedAt DESC, r.id")
  List<ReconciliationResult> findBalanceDifferencesSettledSince(
      @Param("accountIds") Collection<UUID> accountIds, @Param("since") OffsetDateTime since);

  boolean existsByAccountIdAndStatusAndAffectedSecurityIdIsNull(UUID accountId, String status);

  /** Whether the account has the cash-scope result {@code id}, without loading it (US-25-03). */
  boolean existsByIdAndAccountIdAndAffectedSecurityIdIsNull(UUID id, UUID accountId);

  // #373: the order is the pageable's, from the controller's sort whitelist and tie-breaker.
  Page<ReconciliationResult> findByAccountIdAndAffectedSecurityIdIsNull(
      UUID accountId, Pageable pageable);

  /** Account ids carrying a cash-scope result in {@code status}, for batched headline warnings. */
  @Query(
      "select distinct r.account.id from ReconciliationResult r"
          + " where r.account.id in :accountIds"
          + " and r.affectedSecurityId is null and r.status = :status")
  List<UUID> findAccountIdsWithCashResultInStatus(
      @Param("accountIds") Collection<UUID> accountIds, @Param("status") String status);
}
