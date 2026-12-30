package com.trackmywealth.backend.repository;

import com.trackmywealth.backend.dto.StatementUnits;
import com.trackmywealth.backend.entity.SnapshotHolding;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface SnapshotHoldingRepository extends JpaRepository<SnapshotHolding, UUID> {

  List<SnapshotHolding> findBySnapshotIdIn(Collection<UUID> snapshotIds);

  // A bulk DELETE rather than deleteAll(entities): the replacement rows are inserted in the same
  // transaction, and uq_snapshot_holding_security (V33) needs the old rows gone first - Hibernate
  // would otherwise flush the inserts before the entity deletes.
  @Modifying(flushAutomatically = true)
  @Query("DELETE FROM SnapshotHolding h WHERE h.snapshotId = :snapshotId")
  void deleteBySnapshotId(@Param("snapshotId") UUID snapshotId);

  List<SnapshotHolding> findBySnapshotId(UUID snapshotId);

  // At most one: uq_snapshot_holding_security (V33).
  Optional<SnapshotHolding> findBySnapshotIdAndSecurityId(UUID snapshotId, UUID securityId);

  /**
   * US-07-45: the units of {@code securityIds} each holdings statement in effect lists, by date
   * and, within one, in the order the account's value reads them (the last one counts).
   */
  @Query(
      "select new com.trackmywealth.backend.dto.StatementUnits(s.account.id, h.securityId,"
          + " s.snapshotDate, h.quantity)"
          + " from SnapshotHolding h, AccountSnapshot s"
          + " where s.id = h.snapshotId and s.withdrawnAt is null"
          + " and s.account.id in :accountIds and h.securityId in :securityIds"
          + " order by s.snapshotDate, s.createdAt, s.id")
  List<StatementUnits> findStatementUnits(
      @Param("accountIds") Collection<UUID> accountIds,
      @Param("securityIds") Collection<UUID> securityIds);

  // US-07-31: a rollback takes out only its own batch's holdings of a completed snapshot.
  @Modifying(flushAutomatically = true)
  @Query(
      "DELETE FROM SnapshotHolding h WHERE h.snapshotId = :snapshotId AND h.importBatchId ="
          + " :batchId")
  void deleteBySnapshotIdAndImportBatchId(
      @Param("snapshotId") UUID snapshotId, @Param("batchId") UUID batchId);
}
