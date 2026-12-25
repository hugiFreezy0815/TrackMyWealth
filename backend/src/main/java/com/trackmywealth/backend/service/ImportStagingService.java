package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CanonicalImportRow;
import com.trackmywealth.backend.dto.ImportBatchValues;
import com.trackmywealth.backend.dto.ImportRowErrorValues;
import com.trackmywealth.backend.dto.ParsedImportRow;
import com.trackmywealth.backend.dto.StagedImportRow;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.ImportBatch;
import com.trackmywealth.backend.repository.AccountRepository;
import com.trackmywealth.backend.repository.AccountSnapshotRepository;
import com.trackmywealth.backend.repository.ImportBatchRepository;
import com.trackmywealth.backend.repository.ImportRowRawBatchRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/**
 * Turns parsed rows into an import batch's preview (US-07-04): each row is stored {@code PARSED}
 * (new, included), {@code DUPLICATE} (excluded, with the ledger row it duplicates) or {@code ERROR}
 * (excluded), with its warnings, and the batch becomes {@code PARSED}. A batch parsed again loses
 * its earlier rows first.
 *
 * <p>Source-agnostic on purpose (#230 amendment, EPIC 24): it takes {@link ParsedImportRow}s and
 * the batch, never a file or a template, so a bank sync feeds the same preview, and it needs no
 * HTTP request, so a background job can call it. In order: a repeated bank reference is an error
 * from its second row on ({@code IMPORT_ROW_EXTERNAL_ID_REPEATED}); a row the ledger would refuse
 * is an error ({@link ImportRowCheckService}); then the duplicate rules ({@link
 * ImportDuplicateService}) run over the rest.
 */
@Service
public class ImportStagingService {

  private static final Logger LOG = LoggerFactory.getLogger(ImportStagingService.class);

  static final String ARG_EXTERNAL_ID = "externalId";
  static final String ARG_FIRST_ROW = "firstRow";

  private final ImportBatchRepository batchRepository;
  private final ImportRowRawBatchRepository rowBatchRepository;
  private final ImportRowCheckService rowCheckService;
  private final ImportDuplicateService duplicateService;
  private final ObjectMapper objectMapper;
  private final Clock clock;
  private final AccountRepository accountRepository;
  private final AccessControlService accessControlService;
  private final AccountSnapshotRepository accountSnapshotRepository;
  private final SavingsPocketService savingsPocketService;

  public ImportStagingService(
      ImportBatchRepository batchRepository,
      ImportRowRawBatchRepository rowBatchRepository,
      ImportRowCheckService rowCheckService,
      ImportDuplicateService duplicateService,
      ObjectMapper objectMapper,
      Clock clock,
      AccountRepository accountRepository,
      AccessControlService accessControlService,
      AccountSnapshotRepository accountSnapshotRepository,
      SavingsPocketService savingsPocketService) {
    this.batchRepository = batchRepository;
    this.rowBatchRepository = rowBatchRepository;
    this.rowCheckService = rowCheckService;
    this.duplicateService = duplicateService;
    this.objectMapper = objectMapper;
    this.clock = clock;
    this.accountRepository = accountRepository;
    this.accessControlService = accessControlService;
    this.accountSnapshotRepository = accountSnapshotRepository;
    this.savingsPocketService = savingsPocketService;
  }

  /**
   * Stores {@code rows} as the preview of {@code batch}, an import into {@code account}, replacing
   * any earlier rows, and marks the batch {@code PARSED} with its counts. The caller holds the
   * batch's lock and has checked that it may be parsed.
   *
   * @param rates the exchange rates the rows need, as {@link ImportRowCheckService#lookUpRates}
   *     found them before the caller's transaction began, so no provider call waits under the
   *     batch's lock; a pair it lacks is looked up here. Mutable: the lookups made here are added.
   */
  @Transactional
  public void stage(
      ImportBatch batch,
      Account account,
      List<ParsedImportRow> rows,
      Map<String, Boolean> rates,
      AuthenticatedUserPrincipal actor) {
    List<ParsedImportRow> checked = rejectRepeatedReferences(rows);
    List<ParsedImportRow> recordable = new ArrayList<>();
    for (int i = 0; i < checked.size(); i++) {
      ParsedImportRow row = checked.get(i);
      if (row.isParsed()) {
        row = rowCheckService.checkRecordable(account, row, rates);
        checked.set(i, row);
      }
      if (row.isParsed()) {
        recordable.add(row);
      }
    }
    Map<Integer, UUID> duplicates =
        duplicateService.findDuplicates(account.getId(), batch.getSourceKind(), recordable);
    List<StagedImportRow> staged = preview(account, checked, duplicates, actor);
    int duplicateCount = countOf(staged, ImportBatchValues.ROW_DUPLICATE);
    int errorCount = countOf(staged, ImportBatchValues.ROW_ERROR);
    int skippedCount = countOf(staged, ImportBatchValues.ROW_SKIPPED);
    rowBatchRepository.deleteByBatch(batch.getId());
    rowBatchRepository.insertAll(batch.getId(), batch.getWorkspaceId(), staged);

    batch.setStatus(ImportBatchValues.PARSED);
    // As the database keeps it, so the answer is what a later read says.
    batch.setParsedAt(OffsetDateTime.now(clock).truncatedTo(ChronoUnit.MICROS));
    batch.setRowCount(checked.size());
    batch.setDuplicateRowCount(duplicateCount);
    batch.setErrorRowCount(errorCount);
    batchRepository.saveAndFlush(batch);
    if (LOG.isInfoEnabled()) {
      LOG.info(
          "Staged import batch {}: {} rows, {} duplicates, {} errors, {} skipped",
          batch.getId(),
          checked.size(),
          duplicateCount,
          errorCount,
          skippedCount);
    }
  }

  /**
   * {@code checked} as the preview stores them, each with its status and warnings: rows the ledger
   * accepts or that carry their error, and the ledger row each of {@code duplicates} (by row
   * number) holds. Writes nothing. Also what a corrected row (US-07-43) is stored as.
   */
  @Transactional(readOnly = true)
  public List<StagedImportRow> preview(
      Account account,
      List<ParsedImportRow> checked,
      Map<Integer, UUID> duplicates,
      AuthenticatedUserPrincipal actor) {
    LocalDate today = LocalDate.now(clock);
    LocalDate openingDate =
        accountSnapshotRepository
            .findByAccountIdAndOpeningBalanceTrue(account.getId())
            .map(snapshot -> snapshot.getSnapshotDate())
            .orElse(null);
    UUID settlementSource = rowCheckService.settlementSourceOf(account).orElse(null);
    // Only a source the member has access to influences the preview: whether the warning shows
    // tells whether a payment of that amount exists there. A missing source never reaches the
    // payment query.
    UUID visibleSource =
        settlementSource == null
            ? null
            : accountRepository
                .findById(settlementSource)
                .filter(
                    source ->
                        !accessControlService
                            .accountsWithAccess(
                                accessControlService.requireActingMember(actor), List.of(source))
                            .isEmpty())
                .map(Account::getId)
                .orElse(null);
    Set<Integer> matched =
        rowCheckService.matchedSettlementRows(visibleSource, account.getNativeCurrency(), checked);
    // US-07-22: what the commit will do with the batch's savings pocket moves, the same for each.
    String pocketWarning =
        checked.stream().anyMatch(row -> row.isParsed() && row.canonical().savingsPocket())
            ? savingsPocketService.previewWarning(account).orElse(null)
            : null;
    List<StagedImportRow> staged = new ArrayList<>(checked.size());
    for (ParsedImportRow row : checked) {
      staged.add(
          staged(
              row,
              duplicates.get(row.rowNumber()),
              account,
              today,
              openingDate,
              matched.contains(row.rowNumber()),
              pocketWarning));
    }
    return staged;
  }

  private static int countOf(List<StagedImportRow> rows, String status) {
    return (int) rows.stream().filter(row -> status.equals(row.status())).count();
  }

  // One bank reference is one booking: from the second row carrying it on, a row is an error.
  private static List<ParsedImportRow> rejectRepeatedReferences(List<ParsedImportRow> rows) {
    Map<String, Integer> firstRowByReference = new HashMap<>();
    List<ParsedImportRow> checked = new ArrayList<>(rows.size());
    for (ParsedImportRow row : rows) {
      String reference = row.isParsed() ? row.canonical().externalId() : null;
      Integer first = reference == null ? null : firstRowByReference.get(reference);
      if (reference != null && first == null) {
        firstRowByReference.put(reference, row.rowNumber());
      }
      if (first == null) {
        checked.add(row);
      } else {
        Map<String, String> args = new LinkedHashMap<>();
        args.put(ARG_EXTERNAL_ID, reference);
        args.put(ARG_FIRST_ROW, Integer.toString(first));
        checked.add(
            new ParsedImportRow(
                row.rowNumber(),
                row.rawData(),
                ImportRowErrorValues.STATUS_ERROR,
                ImportRowErrorValues.EXTERNAL_ID_REPEATED,
                args,
                row.canonical()));
      }
    }
    return checked;
  }

  private StagedImportRow staged(
      ParsedImportRow row,
      UUID duplicateOf,
      Account account,
      LocalDate today,
      LocalDate openingDate,
      boolean matchingPayment,
      String pocketWarning) {
    CanonicalImportRow canonical = row.canonical();
    String status;
    if (row.isSkipped()) {
      status = ImportBatchValues.ROW_SKIPPED;
    } else if (row.isError()) {
      status = ImportBatchValues.ROW_ERROR;
    } else if (duplicateOf != null) {
      status = ImportBatchValues.ROW_DUPLICATE;
    } else {
      status = ImportBatchValues.ROW_PARSED;
    }
    List<String> warnings = new ArrayList<>();
    if (row.isParsed()) {
      warnings.addAll(
          rowCheckService.warnings(account, canonical, today, openingDate, matchingPayment));
      if (canonical.savingsPocket() && pocketWarning != null) {
        warnings.add(pocketWarning);
      }
    }
    return new StagedImportRow(
        UUID.randomUUID(),
        row.rowNumber(),
        objectMapper.writeValueAsString(row.rawData()),
        status,
        ImportBatchValues.ROW_PARSED.equals(status),
        duplicateOf,
        warnings,
        row.errorCode(),
        row.isParsed() ? null : objectMapper.writeValueAsString(row.errorArgs()),
        canonical == null ? null : objectMapper.writeValueAsString(canonical),
        canonical == null ? null : canonical.bookingDate(),
        canonical == null ? null : canonical.amount(),
        canonical == null ? null : canonical.currency());
  }
}
