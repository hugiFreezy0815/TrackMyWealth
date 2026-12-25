package com.trackmywealth.backend.service;

import com.trackmywealth.backend.dto.CanonicalImportRow;
import com.trackmywealth.backend.dto.CorrectedImportRowResponse;
import com.trackmywealth.backend.dto.ImportBatchValues;
import com.trackmywealth.backend.dto.ImportRateNeed;
import com.trackmywealth.backend.dto.ImportRecheck;
import com.trackmywealth.backend.dto.ImportRowCorrectionRequest;
import com.trackmywealth.backend.dto.ImportRowErrorValues;
import com.trackmywealth.backend.dto.ImportRowFileValues;
import com.trackmywealth.backend.dto.ParsedImportRow;
import com.trackmywealth.backend.dto.StagedImportRow;
import com.trackmywealth.backend.entity.Account;
import com.trackmywealth.backend.entity.ImportBatch;
import com.trackmywealth.backend.entity.ImportRowRaw;
import com.trackmywealth.backend.repository.ImportBatchRepository;
import com.trackmywealth.backend.repository.ImportRowRawBatchRepository;
import com.trackmywealth.backend.security.AuthenticatedUserPrincipal;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

/**
 * US-07-43: a member corrects one row of a {@code PARSED} preview - its type, booking date, amount
 * and description - or takes the file's values back. The corrected values become the row's own, so
 * everything after this (duplicate check, commit, reconciliation) reads them; the file's stay
 * beside them ({@link ImportRowFileValues}), and the raw cells never change.
 *
 * <ul>
 *   <li><b>Which rows.</b> New and duplicate rows, and every {@code ERROR} row (product owner,
 *       2026-12-25), which becomes importable. One the file left unreadable is in the account's
 *       currency. A {@code SKIPPED} row stays as it is.
 *   <li><b>A correction the ledger would refuse is refused</b> with the ledger's reason (422), and
 *       nothing is stored (product owner, 2026-12-25), so a corrected row is never an error.
 *   <li><b>The duplicate check always runs again</b>, over the whole batch ({@link
 *       ImportRecheckService}): the row may now match a booking, and the booking it matched before
 *       may now belong to another row. A row found duplicate is excluded, even one the member had
 *       forced in: that decision was about other values. A new row the member had left out stays
 *       out, also when it was a duplicate in between.
 *   <li><b>Bank reference.</b> It stays with the row, and with it the rule that one reference is
 *       one booking. Only a row whose reference an earlier row of the file carries ({@code
 *       IMPORT_ROW_EXTERNAL_ID_REPEATED}) loses it once corrected: the ledger takes it once.
 * </ul>
 */
@Service
public class ImportRowCorrectionService {

  private final ImportBatchService batchService;
  private final ImportStagingService stagingService;
  private final ImportRowCheckService rowCheckService;
  private final ImportRecheckService recheckService;
  private final ImportRowJsonService rowJson;
  private final ImportBatchRepository batchRepository;
  private final ImportRowRawBatchRepository rowBatchRepository;
  private final VersionPreconditionService versionPreconditionService;
  private final EntityManager entityManager;
  private final TransactionTemplate readOnlyTransaction;
  private final TransactionTemplate writeTransaction;

  public ImportRowCorrectionService(
      ImportBatchService batchService,
      ImportStagingService stagingService,
      ImportRowCheckService rowCheckService,
      ImportRecheckService recheckService,
      ImportRowJsonService rowJson,
      ImportBatchRepository batchRepository,
      ImportRowRawBatchRepository rowBatchRepository,
      VersionPreconditionService versionPreconditionService,
      EntityManager entityManager,
      PlatformTransactionManager transactionManager) {
    this.batchService = batchService;
    this.stagingService = stagingService;
    this.rowCheckService = rowCheckService;
    this.recheckService = recheckService;
    this.rowJson = rowJson;
    this.batchRepository = batchRepository;
    this.rowBatchRepository = rowBatchRepository;
    this.versionPreconditionService = versionPreconditionService;
    this.entityManager = entityManager;
    this.readOnlyTransaction = new TransactionTemplate(transactionManager);
    this.readOnlyTransaction.setReadOnly(true);
    this.writeTransaction = new TransactionTemplate(transactionManager);
  }

  /**
   * Gives the row {@code request}'s values. Values equal to the file's own are no correction: the
   * row is as if {@link #reset}. An exchange rate the corrected row needs is looked up between two
   * transactions, as for an upload: the provider can take seconds (#223), and the batch's lock must
   * not be held meanwhile.
   *
   * @throws ResponseStatusException 422 for a {@code SKIPPED} row, a changed description that is
   *     too long, or values the ledger refuses
   */
  public CorrectedImportRowResponse correct(
      UUID accountId,
      UUID batchId,
      int rowNumber,
      ImportRowCorrectionRequest request,
      Integer expectedVersion,
      AuthenticatedUserPrincipal actor) {
    if (request.amount().signum() == 0) {
      throw unprocessable("A zero amount moves no money and cannot be imported.");
    }
    Set<ImportRateNeed> needed =
        readOnlyTransaction.execute(
            status -> {
              Account account = batchService.requireImportableAccount(accountId, actor);
              ImportBatch batch = batchService.requireBatch(account, batchId, actor);
              ImportRowRaw row = requireCorrectable(batch, rowNumber, expectedVersion);
              return rowCheckService.ratesNeeded(
                  account, List.of(correctedRow(account, row, request)));
            });
    Map<String, Boolean> rates = rowCheckService.lookUpRates(needed);

    return writeTransaction.execute(
        status -> {
          Account account = batchService.requireImportableAccount(accountId, actor);
          ImportBatch batch = batchService.lockBatch(account, batchId, actor);
          // Checked again under the lock: a commit or another change may have come first.
          ImportRowRaw row = requireCorrectable(batch, rowNumber, expectedVersion);
          ImportRowFileValues file = rowJson.fileValues(row);
          if (!file.isError() && sameValues(file.canonical(), request)) {
            return resetRow(batch, account, row, actor);
          }
          if (row.isCorrected() && sameValues(rowJson.canonical(row), request)) {
            return response(batch, account, rowNumber, actor);
          }
          ParsedImportRow corrected =
              rowCheckService.checkRecordable(account, correctedRow(account, row, request), rates);
          if (corrected.isError()) {
            throw unprocessable(refusal(corrected));
          }
          return store(batch, account, row, corrected, true, actor);
        });
  }

  /**
   * Takes the file's own values and, for a row that was not importable, its error back. A row that
   * is not corrected is answered as it is.
   */
  @Transactional
  public CorrectedImportRowResponse reset(
      UUID accountId,
      UUID batchId,
      int rowNumber,
      Integer expectedVersion,
      AuthenticatedUserPrincipal actor) {
    Account account = batchService.requireImportableAccount(accountId, actor);
    ImportBatch batch = batchService.lockBatch(account, batchId, actor);
    ImportRowRaw row = requireCorrectable(batch, rowNumber, expectedVersion);
    return resetRow(batch, account, row, actor);
  }

  private ImportRowRaw requireCorrectable(
      ImportBatch batch, int rowNumber, Integer expectedVersion) {
    ImportBatchService.requireStatus(batch, ImportBatchValues.PARSED);
    versionPreconditionService.requireCurrent(
        expectedVersion, batch.getVersion(), ImportBatchService.VERSIONED_RESOURCE);
    ImportRowRaw row = batchService.requireRow(batch, rowNumber);
    if (ImportBatchValues.ROW_SKIPPED.equals(row.getParseStatus())) {
      throw unprocessable("Row " + rowNumber + " is never imported and cannot be corrected.");
    }
    return row;
  }

  private CorrectedImportRowResponse resetRow(
      ImportBatch batch, Account account, ImportRowRaw row, AuthenticatedUserPrincipal actor) {
    if (!row.isCorrected()) {
      return response(batch, account, row.getRowNumber(), actor);
    }
    ImportRowFileValues file = rowJson.fileValues(row);
    Map<String, String> rawData = rowJson.stringMap(row.getRawData());
    ParsedImportRow original =
        file.isError()
            ? new ParsedImportRow(
                row.getRowNumber(),
                rawData,
                ImportRowErrorValues.STATUS_ERROR,
                file.errorCode(),
                file.errorArgs(),
                file.canonical())
            : ParsedImportRow.parsed(row.getRowNumber(), rawData, file.canonical());
    return store(batch, account, row, original, false, actor);
  }

  // Writes the row's new values as a new row's, then lets the re-check decide what it and the
  // batch's other rows duplicate now.
  private CorrectedImportRowResponse store(
      ImportBatch batch,
      Account account,
      ImportRowRaw row,
      ParsedImportRow values,
      boolean correction,
      AuthenticatedUserPrincipal actor) {
    // Remembered on the row: once it is a duplicate, its exclusion no longer tells.
    boolean leftOut =
        row.isLeftOut()
            || ImportBatchValues.ROW_PARSED.equals(row.getParseStatus()) && !row.isIncluded();
    StagedImportRow staged =
        stagingService.preview(account, List.of(values), Map.of(), actor).get(0);
    if (correction) {
      rowBatchRepository.storeCorrection(row.getId(), staged, leftOut, actor.userId());
    } else {
      rowBatchRepository.storeFileValues(row.getId(), staged, leftOut);
    }
    // Written by JDBC: the managed row is stale, and the re-check must read the new values.
    entityManager.detach(row);
    moveCounts(batch, row.getParseStatus(), staged.status());

    List<ImportRowRaw> readable = recheckService.readableRows(batch);
    ImportRecheck recheck =
        leftOut
            ? recheckService.recheckForInclusion(batch, readable, row.getId())
            : recheckService.recheck(batch, readable);
    recheckService.apply(batch, recheck);
    readable.forEach(entityManager::detach);

    // The rows are part of what a commit confirms: changing one is a change of the batch.
    batchRepository.saveAndFlush(batch);
    batchRepository.touch(batch.getId());
    entityManager.refresh(batch);
    return response(batch, account, row.getRowNumber(), actor);
  }

  // The batch's stored counts follow the row; the re-check adds the duplicates it finds itself.
  private static void moveCounts(ImportBatch batch, String from, String to) {
    if (ImportBatchValues.ROW_DUPLICATE.equals(from)) {
      batch.setDuplicateRowCount(batch.getDuplicateRowCount() - 1);
    } else if (ImportBatchValues.ROW_ERROR.equals(from)) {
      batch.setErrorRowCount(batch.getErrorRowCount() - 1);
    }
    if (ImportBatchValues.ROW_ERROR.equals(to)) {
      batch.setErrorRowCount(batch.getErrorRowCount() + 1);
    }
  }

  private CorrectedImportRowResponse response(
      ImportBatch batch, Account account, int rowNumber, AuthenticatedUserPrincipal actor) {
    return new CorrectedImportRowResponse(
        batchService.recheckedSummary(batch, account, actor),
        batchService.row(batch, account, rowNumber));
  }

  private ParsedImportRow correctedRow(
      Account account, ImportRowRaw row, ImportRowCorrectionRequest request) {
    ImportRowFileValues file = rowJson.fileValues(row);
    requireDescriptionFits(file.canonical(), request);
    return ParsedImportRow.parsed(
        row.getRowNumber(),
        rowJson.stringMap(row.getRawData()),
        corrected(file, request, account.getNativeCurrency()));
  }

  // A CSV or PDF row's own text can be longer than what a member may write: it stays correctable
  // in its other values, without losing the bank's text.
  static void requireDescriptionFits(CanonicalImportRow file, ImportRowCorrectionRequest request) {
    String description = request.description();
    if (description != null
        && description.length() > ImportRowCorrectionRequest.DESCRIPTION_MAX_LENGTH
        && (file == null || !description.equals(file.description()))) {
      throw unprocessable(
          "A changed description can have at most "
              + ImportRowCorrectionRequest.DESCRIPTION_MAX_LENGTH
              + " characters.");
    }
  }

  /**
   * The file's values with {@code request}'s in their place, always from the file's own row, never
   * from an earlier correction. A row read as a savings pocket move, or typed by its sign because
   * it could not be one, is neither once the member gives it another type.
   */
  static CanonicalImportRow corrected(
      ImportRowFileValues file, ImportRowCorrectionRequest request, String accountCurrency) {
    CanonicalImportRow row = file.canonical();
    if (row == null) {
      return new CanonicalImportRow(
          request.bookingDate(),
          null,
          request.amount(),
          accountCurrency,
          request.transactionType(),
          request.description(),
          null,
          null,
          null,
          null,
          null);
    }
    boolean sameType = request.transactionType().equals(row.transactionType());
    CanonicalImportRow corrected =
        new CanonicalImportRow(
            request.bookingDate(),
            row.valueDate(),
            request.amount(),
            row.currency(),
            request.transactionType(),
            request.description(),
            row.counterpartyName(),
            row.externalId(),
            row.mcc(),
            row.iso20022BankTransactionCode(),
            row.notes(),
            row.originalAmount(),
            row.originalCurrency(),
            row.bankExchangeRate(),
            row.valueDateAdjusted(),
            row.groupReference(),
            sameType && row.savingsPocket(),
            sameType && row.savingsPocketOtherCurrency());
    return ImportRowErrorValues.EXTERNAL_ID_REPEATED.equals(file.errorCode())
        ? ImportLedgerRowService.withoutReference(corrected)
        : corrected;
  }

  private static boolean sameValues(CanonicalImportRow row, ImportRowCorrectionRequest request) {
    return row != null
        && row.transactionType().equals(request.transactionType())
        && row.bookingDate().equals(request.bookingDate())
        && row.amount().compareTo(request.amount()) == 0
        && Objects.equals(row.description(), request.description());
  }

  // Like a manual entry's refusals, in English until EPIC-21.
  private static String refusal(ParsedImportRow refused) {
    Map<String, String> args = refused.errorArgs();
    if (ImportRowErrorValues.FX_RATE_UNAVAILABLE.equals(refused.errorCode())) {
      return "No exchange rate from "
          + args.get(ImportRowCheckService.ARG_CURRENCY)
          + " to "
          + args.get(ImportRowCheckService.ARG_ACCOUNT_CURRENCY)
          + " is available for "
          + args.get(ImportRowCheckService.ARG_DATE)
          + ".";
    }
    return args.get(ImportRowCheckService.ARG_REASON);
  }

  private static ResponseStatusException unprocessable(String reason) {
    return new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, reason);
  }
}
