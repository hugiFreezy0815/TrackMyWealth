package com.trackmywealth.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Maps {@code snapshot_holding} (V11, V33): one reported position of an {@link AccountSnapshot}. At
 * most one line per security per snapshot (V33). {@code reportedCostBasis} is the total cost in
 * {@code reportedCostBasisCurrency} (#527; null when unknown), and may be missing: transferred-in
 * positions often arrive without one (FR-REC-008). An imported holding (#273) also keeps the price
 * and value its statement printed, in the currency it printed them in.
 *
 * <p>Not RLS-protected itself (V20): isolation is inherited through {@code snapshot_id}, and it is
 * only ever read by the id of a snapshot already loaded under the caller's workspace. The ids are
 * plain columns rather than associations for the same reason - nothing navigates from a holding.
 */
@Entity
@Table(name = "snapshot_holding")
public class SnapshotHolding {

  private static final String UUID_COLUMN = "uuid";

  @Id
  @GeneratedValue(strategy = GenerationType.UUID)
  @Column(columnDefinition = UUID_COLUMN)
  private UUID id;

  @Column(name = "snapshot_id", columnDefinition = UUID_COLUMN, nullable = false)
  private UUID snapshotId;

  @Column(name = "security_id", columnDefinition = UUID_COLUMN, nullable = false)
  private UUID securityId;

  @Column(nullable = false)
  private BigDecimal quantity;

  @Column(name = "reported_cost_basis")
  private BigDecimal reportedCostBasis;

  @Column(name = "cost_basis_is_estimated", nullable = false)
  private boolean costBasisEstimated;

  // #527: the currency reportedCostBasis is in (null = unknown, so no gain), and the cost in the
  // account currency at the purchase-date rate(s) for a cost basis in another currency (V125).
  @JdbcTypeCode(SqlTypes.CHAR)
  @Column(name = "reported_cost_basis_currency", length = 3)
  private String reportedCostBasisCurrency;

  @Column(name = "cost_basis_in_account_currency")
  private BigDecimal costBasisInAccountCurrency;

  // V98 (#273): what an imported statement printed for the position, in its own currency; all
  // null for a holding entered by hand.
  @Column(name = "reported_price")
  private BigDecimal reportedPrice;

  @Column(name = "reported_value")
  private BigDecimal reportedValue;

  @JdbcTypeCode(SqlTypes.CHAR)
  @Column(name = "reported_currency", length = 3)
  private String reportedCurrency;

  // US-07-31 (V105): the batch whose statement contributed the holding; null for one entered by
  // hand.
  @Column(name = "import_batch_id", columnDefinition = UUID_COLUMN)
  private UUID importBatchId;

  // US-15-08 (V126): the batch that filled this held position's empty cost basis afterwards; null
  // when the cost basis came with the holding, was entered by hand, or is unknown.
  @Column(name = "cost_basis_import_batch_id", columnDefinition = UUID_COLUMN)
  private UUID costBasisImportBatchId;

  // #689 (V133): a member's correction of an imported position. The fields above then hold the
  // corrected figures and the statement's own are kept here; all null while it stands as imported.
  @Column(name = "corrected_at")
  private OffsetDateTime correctedAt;

  @Column(name = "corrected_by", columnDefinition = UUID_COLUMN)
  private UUID correctedBy;

  @Column(name = "cost_basis_entered", nullable = false)
  private boolean costBasisEntered;

  @Column(name = "statement_quantity")
  private BigDecimal statementQuantity;

  @Column(name = "statement_value")
  private BigDecimal statementValue;

  @Column(name = "statement_cost_basis")
  private BigDecimal statementCostBasis;

  @JdbcTypeCode(SqlTypes.CHAR)
  @Column(name = "statement_cost_basis_currency", length = 3)
  private String statementCostBasisCurrency;

  public UUID getId() {
    return id;
  }

  public UUID getSnapshotId() {
    return snapshotId;
  }

  public void setSnapshotId(UUID snapshotId) {
    this.snapshotId = snapshotId;
  }

  public UUID getSecurityId() {
    return securityId;
  }

  public void setSecurityId(UUID securityId) {
    this.securityId = securityId;
  }

  public BigDecimal getQuantity() {
    return quantity;
  }

  public void setQuantity(BigDecimal quantity) {
    this.quantity = quantity;
  }

  public BigDecimal getReportedCostBasis() {
    return reportedCostBasis;
  }

  public void setReportedCostBasis(BigDecimal reportedCostBasis) {
    this.reportedCostBasis = reportedCostBasis;
  }

  public String getReportedCostBasisCurrency() {
    return reportedCostBasisCurrency;
  }

  public void setReportedCostBasisCurrency(String reportedCostBasisCurrency) {
    this.reportedCostBasisCurrency = reportedCostBasisCurrency;
  }

  public BigDecimal getCostBasisInAccountCurrency() {
    return costBasisInAccountCurrency;
  }

  public void setCostBasisInAccountCurrency(BigDecimal costBasisInAccountCurrency) {
    this.costBasisInAccountCurrency = costBasisInAccountCurrency;
  }

  public boolean isCostBasisEstimated() {
    return costBasisEstimated;
  }

  public void setCostBasisEstimated(boolean costBasisEstimated) {
    this.costBasisEstimated = costBasisEstimated;
  }

  public BigDecimal getReportedPrice() {
    return reportedPrice;
  }

  public BigDecimal getReportedValue() {
    return reportedValue;
  }

  public String getReportedCurrency() {
    return reportedCurrency;
  }

  /**
   * #273: the position as the statement reports it: the value and its currency always together, the
   * price optional (V98).
   */
  public void setReported(BigDecimal price, BigDecimal value, String currency) {
    this.reportedPrice = price;
    this.reportedValue = value;
    this.reportedCurrency = currency;
  }

  public UUID getImportBatchId() {
    return importBatchId;
  }

  public void setImportBatchId(UUID importBatchId) {
    this.importBatchId = importBatchId;
  }

  public UUID getCostBasisImportBatchId() {
    return costBasisImportBatchId;
  }

  public void setCostBasisImportBatchId(UUID costBasisImportBatchId) {
    this.costBasisImportBatchId = costBasisImportBatchId;
  }

  public boolean isCorrected() {
    return correctedAt != null;
  }

  public OffsetDateTime getCorrectedAt() {
    return correctedAt;
  }

  public boolean isCostBasisEntered() {
    return costBasisEntered;
  }

  /** The units the statement lists, whether or not a member corrected them (#689). */
  public BigDecimal getStatementQuantity() {
    return isCorrected() ? statementQuantity : quantity;
  }

  public BigDecimal getStatementValue() {
    return isCorrected() ? statementValue : reportedValue;
  }

  public BigDecimal getStatementCostBasis() {
    return isCorrected() ? statementCostBasis : reportedCostBasis;
  }

  public String getStatementCostBasisCurrency() {
    return isCorrected() ? statementCostBasisCurrency : reportedCostBasisCurrency;
  }

  /**
   * #689: replaces the units and their value, keeping the statement's. The cost basis the statement
   * prints belongs to its own units, so it is set aside when they differ; {@link #enterCostBasis}
   * gives a new one.
   */
  @SuppressWarnings("PMD.NullAssignment") // The set-aside cost basis is absent.
  public void correct(BigDecimal units, BigDecimal value, OffsetDateTime at, UUID memberId) {
    removeCorrection();
    statementQuantity = quantity;
    statementValue = reportedValue;
    statementCostBasis = reportedCostBasis;
    statementCostBasisCurrency = reportedCostBasisCurrency;
    correctedAt = at;
    correctedBy = memberId;
    if (units.compareTo(quantity) != 0) {
      quantity = units;
      reportedValue = value;
      reportedCostBasis = null;
      reportedCostBasisCurrency = null;
    }
  }

  /** #689: the member's own cost basis, on a position {@link #correct corrected} just before. */
  public void enterCostBasis(
      BigDecimal costBasis, String currency, BigDecimal inAccountCurrency, boolean estimated) {
    if (!isCorrected()) {
      throw new IllegalStateException("Only a corrected position takes an entered cost basis.");
    }
    reportedCostBasis = costBasis;
    reportedCostBasisCurrency = currency;
    costBasisInAccountCurrency = inAccountCurrency;
    costBasisEstimated = estimated;
    costBasisEntered = true;
  }

  /** #689: back to what the statement says; without a correction, nothing changes. */
  @SuppressWarnings("PMD.NullAssignment") // Uncorrected is the absence of these columns.
  public void removeCorrection() {
    if (!isCorrected()) {
      return;
    }
    quantity = statementQuantity;
    reportedValue = statementValue;
    reportedCostBasis = statementCostBasis;
    reportedCostBasisCurrency = statementCostBasisCurrency;
    // A statement prints neither (ImportSnapshotCompletionService).
    costBasisInAccountCurrency = null;
    costBasisEstimated = false;
    costBasisEntered = false;
    statementQuantity = null;
    statementValue = null;
    statementCostBasis = null;
    statementCostBasisCurrency = null;
    correctedAt = null;
    correctedBy = null;
  }

  /**
   * US-15-08: the cost basis a later import of the statement prints, for a position that had none.
   * On a corrected one it joins the statement's figures; the member's stay (#689).
   */
  public void fillStatementCostBasis(BigDecimal costBasis, String currency, UUID batchId) {
    costBasisImportBatchId = batchId;
    if (isCorrected()) {
      statementCostBasis = costBasis;
      statementCostBasisCurrency = currency;
      return;
    }
    reportedCostBasis = costBasis;
    reportedCostBasisCurrency = currency;
  }

  /** US-15-08: takes the statement's cost basis out; one a member entered stays (#689). */
  @SuppressWarnings("PMD.NullAssignment") // No cost basis is the absence of these columns.
  public void clearStatementCostBasis() {
    costBasisImportBatchId = null;
    if (isCorrected()) {
      statementCostBasis = null;
      statementCostBasisCurrency = null;
      return;
    }
    reportedCostBasis = null;
    reportedCostBasisCurrency = null;
    costBasisInAccountCurrency = null;
    costBasisEstimated = false;
  }

  /** US-07-31: the same position, with its correction, for another snapshot. */
  public SnapshotHolding copyTo(UUID otherSnapshotId) {
    SnapshotHolding copy = new SnapshotHolding();
    copy.snapshotId = otherSnapshotId;
    copy.securityId = securityId;
    copy.quantity = quantity;
    copy.reportedPrice = reportedPrice;
    copy.reportedValue = reportedValue;
    copy.reportedCurrency = reportedCurrency;
    copy.reportedCostBasis = reportedCostBasis;
    copy.reportedCostBasisCurrency = reportedCostBasisCurrency;
    copy.costBasisInAccountCurrency = costBasisInAccountCurrency;
    copy.costBasisEstimated = costBasisEstimated;
    copy.importBatchId = importBatchId;
    copy.costBasisImportBatchId = costBasisImportBatchId;
    copy.correctedAt = correctedAt;
    copy.correctedBy = correctedBy;
    copy.costBasisEntered = costBasisEntered;
    copy.statementQuantity = statementQuantity;
    copy.statementValue = statementValue;
    copy.statementCostBasis = statementCostBasis;
    copy.statementCostBasisCurrency = statementCostBasisCurrency;
    return copy;
  }
}
