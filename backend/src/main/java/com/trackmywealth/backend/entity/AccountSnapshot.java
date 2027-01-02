package com.trackmywealth.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.hibernate.annotations.Generated;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.generator.EventType;
import org.hibernate.type.SqlTypes;

/**
 * Maps {@code account_snapshot} (V11, V33, V74): an institution-reported <em>observation</em> of an
 * account's state on a date, never derived from the ledger (RULE-025, FR-REC-001). One row per
 * {@code (account, snapshotDate, source)}.
 *
 * <p>{@code balance} follows the same convention as the account's ledger-derived balance ({@code
 * GET /accounts/{id}/balance}): a liability's balance is the positive amount owed. It is {@code
 * null} for a depot snapshot that reports positions only. {@code currency} is always the account's
 * own currency - {@code native_currency}, or a credit card's {@code billing_currency} (V58's guard
 * trigger). {@code openingBalance} marks the account's one opening balance (US-25-04, V58).
 *
 * <p>V48 adds an optimistic-lock revision for FR-CNC-001/002. The existing row lock still keeps
 * replacement of the holdings set atomic; the client-facing revision additionally protects the
 * longer read-edit-write interval.
 */
@Entity
@Table(name = "account_snapshot")
public class AccountSnapshot {

  private static final String UUID_COLUMN = "uuid";

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  @Column(columnDefinition = UUID_COLUMN)
  private UUID id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "workspace_id", nullable = false)
  private Workspace workspace;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "account_id", nullable = false)
  private Account account;

  @Column(name = "snapshot_date", nullable = false)
  private LocalDate snapshotDate;

  private BigDecimal balance;

  @JdbcTypeCode(SqlTypes.CHAR)
  @Column(nullable = false, length = 3)
  private String currency;

  @Column(nullable = false)
  private String source;

  @Column(name = "is_opening_balance", nullable = false)
  private boolean openingBalance;

  @Generated(event = EventType.INSERT)
  @Column(name = "created_at", insertable = false, updatable = false)
  private OffsetDateTime createdAt;

  @Column(name = "created_by", columnDefinition = UUID_COLUMN, updatable = false)
  private UUID createdBy;

  @Column(name = "updated_at")
  private OffsetDateTime updatedAt;

  @Column(name = "updated_by", columnDefinition = UUID_COLUMN)
  private UUID updatedBy;

  // US-07-12: the import batch whose commit recorded this DOCUMENT snapshot; a rollback removes it.
  // US-07-31 (V105): updatable, since a rollback of the creating batch passes the snapshot to the
  // batch whose part remains.
  @Column(name = "import_batch_id", columnDefinition = UUID_COLUMN)
  private UUID importBatchId;

  // US-07-31 (V105): the batch whose statement contributed the balance; null for a balance
  // recorded by hand, or no balance.
  @Column(name = "balance_import_batch_id", columnDefinition = UUID_COLUMN)
  private UUID balanceImportBatchId;

  // US-07-12: set when a rollback could not delete the snapshot (see V74). A withdrawn snapshot is
  // history only: every lookup of an observed balance leaves it out.
  @Column(name = "withdrawn_at")
  private OffsetDateTime withdrawnAt;

  @Column(name = "withdrawn_by", columnDefinition = UUID_COLUMN)
  private UUID withdrawnBy;

  // US-07-45 (V130): a member's "the units match the broker"; both set or both null.
  @Column(name = "units_confirmed_at")
  private OffsetDateTime unitsConfirmedAt;

  @Column(name = "units_confirmed_by", columnDefinition = UUID_COLUMN)
  private UUID unitsConfirmedBy;

  @Version
  @Generated(event = {EventType.INSERT, EventType.UPDATE})
  @Column(name = "version", insertable = false, updatable = false)
  private Integer version;

  public UUID getId() {
    return id;
  }

  public Workspace getWorkspace() {
    return workspace;
  }

  public void setWorkspace(Workspace workspace) {
    this.workspace = workspace;
  }

  public Account getAccount() {
    return account;
  }

  public void setAccount(Account account) {
    this.account = account;
  }

  public LocalDate getSnapshotDate() {
    return snapshotDate;
  }

  public void setSnapshotDate(LocalDate snapshotDate) {
    this.snapshotDate = snapshotDate;
  }

  public BigDecimal getBalance() {
    return balance;
  }

  public void setBalance(BigDecimal balance) {
    this.balance = balance;
  }

  public String getCurrency() {
    return currency;
  }

  public void setCurrency(String currency) {
    this.currency = currency;
  }

  public String getSource() {
    return source;
  }

  public void setSource(String source) {
    this.source = source;
  }

  public boolean isOpeningBalance() {
    return openingBalance;
  }

  public void setOpeningBalance(boolean openingBalance) {
    this.openingBalance = openingBalance;
  }

  public OffsetDateTime getCreatedAt() {
    return createdAt;
  }

  public UUID getCreatedBy() {
    return createdBy;
  }

  public void setCreatedBy(UUID createdBy) {
    this.createdBy = createdBy;
  }

  public OffsetDateTime getUpdatedAt() {
    return updatedAt;
  }

  public void setUpdatedAt(OffsetDateTime updatedAt) {
    this.updatedAt = updatedAt;
  }

  /**
   * When the figure was last stated: its replacement, else its creation. An opening balance stated
   * after a reconciliation adjustment on its own date already contains it (US-25-03). For an
   * opening balance both come from the database's clock, as the adjustment's {@code created_at}
   * does, so the two compare without skew.
   */
  public OffsetDateTime getStatedAt() {
    return updatedAt != null ? updatedAt : createdAt;
  }

  public UUID getImportBatchId() {
    return importBatchId;
  }

  public void setImportBatchId(UUID importBatchId) {
    this.importBatchId = importBatchId;
  }

  public UUID getBalanceImportBatchId() {
    return balanceImportBatchId;
  }

  /**
   * US-07-31: the balance and the batch whose statement contributed it, set or cleared together.
   */
  public void setImportedBalance(BigDecimal balance, UUID importBatchId) {
    this.balance = balance;
    this.balanceImportBatchId = importBatchId;
  }

  public OffsetDateTime getWithdrawnAt() {
    return withdrawnAt;
  }

  public UUID getWithdrawnBy() {
    return withdrawnBy;
  }

  /** US-07-12: retires the snapshot as history (see {@code withdrawnAt}). */
  public void withdraw(OffsetDateTime at, UUID by) {
    this.withdrawnAt = at;
    this.withdrawnBy = by;
  }

  public OffsetDateTime getUnitsConfirmedAt() {
    return unitsConfirmedAt;
  }

  public UUID getUnitsConfirmedBy() {
    return unitsConfirmedBy;
  }

  /**
   * #689: an import or a rollback changed a part of the snapshot, possibly only its holdings. Those
   * are rows of their own, so without this its version, and the ETag a member corrects it with,
   * would stay the same.
   */
  public void markChanged(OffsetDateTime at, UUID by) {
    this.updatedAt = at;
    this.updatedBy = by;
  }

  /** US-07-45: a member confirms that the snapshot's units match the broker. */
  public void confirmUnits(OffsetDateTime at, UUID by) {
    this.unitsConfirmedAt = at;
    this.unitsConfirmedBy = by;
  }

  /** US-07-45: the confirmation no longer holds: the member took it back, or the units changed. */
  @SuppressWarnings("PMD.NullAssignment") // Unconfirmed is the absence of both columns.
  public void withdrawUnitsConfirmation() {
    this.unitsConfirmedAt = null;
    this.unitsConfirmedBy = null;
  }

  public Integer getVersion() {
    return version;
  }

  public UUID getUpdatedBy() {
    return updatedBy;
  }

  public void setUpdatedBy(UUID updatedBy) {
    this.updatedBy = updatedBy;
  }
}
