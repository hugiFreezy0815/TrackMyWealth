package com.trackmywealth.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * US-07-45: one open data check - what is uncertain, where, and the ids a client needs to lead to
 * the fix. It carries no text: the client words each {@code kind}. A field a kind does not use is
 * {@code null} or empty.
 *
 * @param affectedSections the sections whose total, and with it net worth, is uncertain; empty for
 *     {@link DataCheckSeverity#LIMITS_DETAIL}
 * @param accountId the account; {@code null} for {@code SECURITY_INCOMPLETE}, which concerns every
 *     account holding the security
 * @param accountHasTransactions whether the account keeps a transaction ledger: only such an
 *     account takes a statement import; {@code null} without an account
 * @param securityId the one security of {@code NEGATIVE_UNITS}, {@code SELL_WITHOUT_BUY} and {@code
 *     SECURITY_INCOMPLETE}
 * @param count how many positions, transactions or duplicated bookings the check is about; 1 where
 *     it is about the account or security itself
 * @param periodStart {@code STATEMENT_GAP}: the closing date of the earlier statement
 * @param asOf the date the check refers to: the compared snapshot's, the value source's or the
 *     holdings statement's; for a gap the opening date of the later statement; for units and
 *     duplicates the newest booking concerned
 * @param differenceAmount {@code BALANCE_DIFFERS}: the reconciliation's difference; {@code
 *     STATEMENT_GAP}: the change of the balance no transaction explains. In {@code currency}
 * @param missingUnits {@code NEGATIVE_UNITS} and {@code SELL_WITHOUT_BUY}: the units sold beyond
 *     those known
 * @param probableCause {@code BALANCE_DIFFERS}: as in {@link ReconciliationResultResponse}
 * @param importBatchIds the import with unresolved positions, or a gap's earlier and later import
 * @param securityIds the positions a cost-basis check counts
 * @param transactionIds the newest transactions concerned, at most {@value #MAX_TRANSACTION_IDS};
 *     {@code count} is never cut. Bookings suspected to be the same follow each other. Empty for
 *     {@code UNCATEGORISED}, whose rows the account's uncategorized list has
 * @param missingFields {@code SECURITY_INCOMPLETE}: as in {@link SecurityCompleteness}
 */
public record DataCheckResponse(
    DataCheckKind kind,
    DataCheckSeverity severity,
    List<PortfolioSection> affectedSections,
    @Nullable UUID accountId,
    @Nullable String accountName,
    @Nullable Boolean accountHasTransactions,
    @Nullable UUID portfolioId,
    @Nullable String portfolioName,
    @Nullable UUID securityId,
    @Nullable String securityName,
    int count,
    @Nullable LocalDate periodStart,
    @Nullable LocalDate asOf,
    @Nullable BigDecimal differenceAmount,
    @Nullable String currency,
    @Nullable BigDecimal missingUnits,
    @Nullable String probableCause,
    @Nullable UUID reconciliationId,
    List<UUID> importBatchIds,
    List<UUID> securityIds,
    List<UUID> transactionIds,
    List<String> missingFields) {

  public static final int MAX_TRANSACTION_IDS = 50;

  public DataCheckResponse {
    // Defensive/immutable copies (SpotBugs EI_EXPOSE_REP).
    affectedSections = List.copyOf(affectedSections);
    importBatchIds = List.copyOf(importBatchIds);
    securityIds = List.copyOf(securityIds);
    transactionIds = List.copyOf(transactionIds);
    missingFields = List.copyOf(missingFields);
  }

  /** A check of {@code kind} that states only what it is given; everything else stays empty. */
  public static Builder of(DataCheckKind kind) {
    return new Builder(kind);
  }

  /** Collects the few fields a kind uses, so no caller spells out the ones it does not. */
  public static final class Builder {
    private final DataCheckKind kind;
    private List<PortfolioSection> affectedSections = List.of();
    private @Nullable UUID accountId;
    private @Nullable String accountName;
    private @Nullable Boolean accountHasTransactions;
    private @Nullable UUID portfolioId;
    private @Nullable String portfolioName;
    private @Nullable UUID securityId;
    private @Nullable String securityName;
    private int count = 1;
    private @Nullable LocalDate periodStart;
    private @Nullable LocalDate asOf;
    private @Nullable BigDecimal differenceAmount;
    private @Nullable String currency;
    private @Nullable BigDecimal missingUnits;
    private @Nullable String probableCause;
    private @Nullable UUID reconciliationId;
    private List<UUID> importBatchIds = List.of();
    private List<UUID> securityIds = List.of();
    private List<UUID> transactionIds = List.of();
    private List<String> missingFields = List.of();

    private Builder(DataCheckKind kind) {
      this.kind = kind;
    }

    public Builder account(UUID id, String name, UUID inPortfolioId, String inPortfolioName) {
      this.accountId = id;
      this.accountName = name;
      this.portfolioId = inPortfolioId;
      this.portfolioName = inPortfolioName;
      return this;
    }

    public Builder keepingTransactions(boolean hasTransactions) {
      this.accountHasTransactions = hasTransactions;
      return this;
    }

    public Builder affecting(PortfolioSection section) {
      this.affectedSections = List.of(section);
      return this;
    }

    public Builder security(UUID id, String name) {
      this.securityId = id;
      this.securityName = name;
      return this;
    }

    public Builder counting(int number) {
      this.count = number;
      return this;
    }

    public Builder since(LocalDate date) {
      this.periodStart = date;
      return this;
    }

    public Builder dated(@Nullable LocalDate date) {
      this.asOf = date;
      return this;
    }

    public Builder difference(@Nullable BigDecimal amount, String inCurrency) {
      this.differenceAmount = amount;
      this.currency = inCurrency;
      return this;
    }

    public Builder lackingUnits(BigDecimal units) {
      this.missingUnits = units;
      return this;
    }

    public Builder reconciliation(UUID id, @Nullable String cause) {
      this.reconciliationId = id;
      this.probableCause = cause;
      return this;
    }

    public Builder importBatches(List<UUID> ids) {
      this.importBatchIds = List.copyOf(ids);
      return this;
    }

    public Builder securities(List<UUID> ids) {
      this.securityIds = List.copyOf(ids);
      return this;
    }

    /** The first {@value #MAX_TRANSACTION_IDS} of {@code newestFirst}. */
    public Builder transactions(List<UUID> newestFirst) {
      this.transactionIds = newestFirst.stream().limit(MAX_TRANSACTION_IDS).toList();
      return this;
    }

    public Builder lackingFields(List<String> fields) {
      this.missingFields = List.copyOf(fields);
      return this;
    }

    public DataCheckResponse build() {
      return new DataCheckResponse(
          kind,
          kind.getSeverity(),
          affectedSections,
          accountId,
          accountName,
          accountHasTransactions,
          portfolioId,
          portfolioName,
          securityId,
          securityName,
          count,
          periodStart,
          asOf,
          differenceAmount,
          currency,
          missingUnits,
          probableCause,
          reconciliationId,
          importBatchIds,
          securityIds,
          transactionIds,
          missingFields);
    }
  }
}
