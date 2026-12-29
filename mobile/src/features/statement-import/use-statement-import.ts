import { useEffect, useRef, useState } from 'react';

import { useAccount } from '@/api/queries/resources';
import { useOnline } from '@/hooks/use-online';

import {
  commitStatement,
  confirmStatementAccount,
  correctStatementRow,
  discardStatement,
  downloadErrorsCsv,
  fetchStatementRow,
  parseStatement,
  resetStatementRow,
  routeStatement,
  setStatementRowIncluded,
  uploadStatement,
  useImportBatch,
  useImportCache,
  useOpenBatches,
} from './api';
import type { CorrectionRequest } from './correction';
import { deletePickedCopy, shareErrorsCsv } from './device-files';
import { pickStatementFiles } from './pick-files';
import { keyForUploadAttempt } from './upload-key';
import {
  canCommit,
  importProblemCode,
  isOpenBatch,
  isRetryableUploadError,
  retryAllowedAt,
  statementFileError,
  type Batch,
  type ImportRow,
  type Routing,
  type RowFilter,
  type StatementFile,
} from './model';

/** S7 "Uploading / parsing": after this long, a scanned PDF's OCR is the likely reason. */
export const SLOW_UPLOAD_MS = 10_000;

export const ERRORS_FILE_NAME = 'import-errors.csv';

type Options = {
  fixedAccountId?: string;
  initialBatchId?: string;
  onExit: () => void;
  otherFileBusy?: boolean;
};

/** A row and the batch version it was read at: a change of it is only valid on that version. */
export type RowAtVersion = { row: ImportRow; version: number };

/** How a correction or its reset ended; `reloaded` is the row as it is now after a 412. */
export type RowChange = { saved: boolean; error: unknown; reloaded: RowAtVersion | null };

type Recovery = (failure: unknown) => Promise<void>;

/**
 * Where a file goes: to the server's routing (S7 v2, #702; `templateId` after the member chose the
 * format), or to one account (sprint 7, and v2 once the member picked the account).
 */
type UploadTarget =
  | { kind: 'route'; templateId?: string }
  | { kind: 'account'; accountId: string; templateId?: string };

type UploadFailure = {
  accountId: string;
  target: UploadTarget;
  file: StatementFile;
  key: string;
  error: unknown;
};

/**
 * S7 v2: a kept file whose account is open again (a cancelled Change): "Needs account" with
 * "Choose the account", not "Account not recognised" (PO 2026-12-02).
 */
const UNASSIGNED: Routing = {
  outcome: 'NO_ACCOUNT',
  batch: null,
  accountCandidates: [],
  accountProposal: null,
  templateCandidates: [],
};

/** S7 v2 panels under the file card: pick another account, or S6 for a new one. */
export type CardPanel = 'change' | 'create' | null;

/**
 * S7's state and its writes. One batch, held in its query cache entry (the authoritative copy,
 * with the version every If-Match sends), and one write at a time: a second tap while a write
 * runs is ignored, and the controls show busy.
 *
 * Without a fixed account (the global Import, S7 v2, #702) the file goes to `POST /imports` first,
 * and the file stays on the device until the import ends: "Change account" discards the batch and
 * uploads the same file again to the chosen account (PO 2026-11-23, until #364).
 */
export function useStatementImport({
  fixedAccountId,
  initialBatchId,
  onExit,
  otherFileBusy = false,
}: Options) {
  const online = useOnline();
  const routed = fixedAccountId === undefined;
  const [routing, setRouting] = useState<Routing | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [panel, setPanel] = useState<CardPanel>(null);
  const [selectedAccountId, setSelectedAccountId] = useState(fixedAccountId ?? '');
  const accountId = fixedAccountId ?? selectedAccountId;
  const [batchId, setBatchId] = useState(initialBatchId ?? '');
  const [file, setFile] = useState<StatementFile | null>(null);
  const [fileError, setFileError] = useState<ReturnType<typeof statementFileError>>(null);
  const [error, setError] = useState<unknown>(null);
  const [writing, setBusy] = useState(false);
  const busy = writing;
  const [uploading, setUploading] = useState(false);
  const [slowUpload, setSlowUpload] = useState(false);
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [uploadFailure, setUploadFailure] = useState<UploadFailure | null>(null);
  const [filter, setFilter] = useState<RowFilter>('ALL');
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [dialog, setDialog] = useState<'discard' | 'conflict' | null>(null);
  const [showOpen, setShowOpen] = useState(false);
  // S6 "Create account": the portfolio the member picked for this file's proposal.
  const [proposalPortfolioId, setProposalPortfolioId] = useState('');
  const lock = useRef(false);
  const uploadAbort = useRef<AbortController | null>(null);
  // Retain the key only while the same selected file can be retried.
  const uploadKey = useRef<string | null>(null);
  // The picker's cache copy of a statement, kept only while a Retry may still need it.
  const pickedCopy = useRef<string | null>(null);
  // S7 v2: the format the member chose for this file, applied again once the account is known.
  const chosenTemplate = useRef('');

  const account = useAccount(accountId);
  const loaded = useImportBatch(accountId, batchId);
  const batch = batchId ? (loaded.data ?? null) : null;
  const openBatches = useOpenBatches(accountId, showOpen);
  const cache = useImportCache(accountId);
  // A batch on screen that may still be open (also while it loads): no new file replaces it.
  const holdsOpenBatch = batchId !== '' && (batch ? isOpenBatch(batch) : !loaded.isError);
  const canUpload =
    online && !busy && !otherFileBusy && (routed || account.data?.hasTransactions === true);
  const canRetryUpload =
    canUpload &&
    !batchId &&
    uploadFailure !== null &&
    error === uploadFailure.error &&
    (routed || accountId === uploadFailure.accountId) &&
    file === uploadFailure.file;

  useEffect(() => {
    if (!uploading) return;
    const timer = setTimeout(() => setSlowUpload(true), SLOW_UPLOAD_MS);
    return () => {
      clearTimeout(timer);
      setSlowUpload(false);
    };
  }, [uploading]);

  // Leaving the screen mid-upload abandons the request and never leaves the statement behind.
  useEffect(
    () => () => {
      uploadAbort.current?.abort();
      if (pickedCopy.current) deletePickedCopy(pickedCopy.current);
    },
    [],
  );

  function releasePickedCopy() {
    if (pickedCopy.current) deletePickedCopy(pickedCopy.current);
    pickedCopy.current = null;
  }

  function clearUploadRetry() {
    uploadKey.current = null;
    setUploadFailure(null);
    setFile(null);
    setFileError(null);
    setRetryAt(null);
    setRouting(null);
    setReviewing(false);
    setPanel(null);
    setProposalPortfolioId('');
    chosenTemplate.current = '';
    releasePickedCopy();
  }

  function show(next: Batch) {
    // v2: the batch may sit on another account than the one on screen (routing, Change account).
    cache.store(next, routed && next.accountId ? next.accountId : accountId);
    if (next.id !== batchId) {
      setBatchId(next.id);
      setFilter('ALL');
      const chosen = next.templateCandidates.find(
        (candidate) => candidate.template.id === chosenTemplate.current,
      );
      setSelectedTemplate((chosen ?? next.templateCandidates[0])?.template.id ?? '');
    }
  }

  /** The reactions of S7 to a failed write on the batch on screen. */
  const recoverBatch: Recovery = (failure) => recoverOn(failure, batchId, accountId);

  /** `recoverBatch` for a batch this render does not show yet (the parse after an upload). */
  async function recoverOn(failure: unknown, id: string, onAccount: string): Promise<void> {
    const code = importProblemCode(failure);
    if (code === 'VERSION_CONFLICT' && id) {
      setDialog('conflict');
      await cache.reload(id, onAccount).catch(() => undefined);
    } else if (code === 'IMPORT_BATCH_STATE' && id) {
      // Already committed or discarded elsewhere: a commit that went through shows step 3.
      const current = await cache.reload(id, onAccount).catch(() => null);
      if (current?.status === 'COMMITTED') {
        setError(null);
        await cache.committed(current.id);
      }
    } else if (code === 'IMPORT_TOO_MANY_OPEN_BATCHES') {
      setShowOpen(true);
    }
  }

  /** Runs one write; true when it went through. */
  async function write<T>(
    action: () => Promise<T>,
    after: (next: T) => Promise<void> | void,
    recover: Recovery = recoverBatch,
  ): Promise<boolean> {
    if (lock.current || !online) return false;
    lock.current = true;
    setBusy(true);
    setError(null);
    setUploadFailure(null);
    try {
      await after(await action());
      return true;
    } catch (failure) {
      setError(failure);
      await recover(failure);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  /** S7 v2: the routing's answer. A created batch opens on the account the file names. */
  function applyRouting(answer: Routing) {
    if (answer.outcome === 'BATCH_CREATED' && answer.batch) {
      setRouting(null);
      setSelectedAccountId(answer.batch.accountId);
      show(answer.batch);
    } else {
      setRouting(answer);
      setProposalPortfolioId('');
    }
  }

  async function upload(
    chosen: StatementFile,
    retrying = false,
    target: UploadTarget = routed
      ? { kind: 'route' }
      : { kind: 'account', accountId: fixedAccountId ?? selectedAccountId },
  ) {
    if (lock.current) return;
    setUploadFailure(null);
    if (pickedCopy.current !== chosen.uri) releasePickedCopy();
    pickedCopy.current = chosen.webFile ? null : chosen.uri;
    setFile(chosen);
    setRetryAt(null);
    setError(null);
    const problem = statementFileError(chosen);
    setFileError(problem);
    const targetAccount = target.kind === 'account' ? target.accountId : '';
    if (problem || (target.kind === 'account' && !targetAccount) || !canUpload) {
      uploadKey.current = null;
      releasePickedCopy();
      return;
    }
    if (routed && targetAccount) setSelectedAccountId(targetAccount);
    const key = keyForUploadAttempt(uploadKey.current, retrying);
    uploadKey.current = key;
    const abort = new AbortController();
    uploadAbort.current = abort;
    setUploading(true);
    let keepForRetry = false;
    // v2 keeps the file for "Change account" and "Create account" until the import ends.
    let keepFile = false;
    let created: Batch | null = null;
    // A routing that still asks for a format has not read the file.
    let needsFormat = false;
    // v2: a cancelled read of a new file ends it; a cancelled choice of format or account keeps it.
    const freshFile = target.kind === 'route' && !target.templateId;
    const uploaded = await write<Batch | Routing>(
      () =>
        target.kind === 'route'
          ? routeStatement(chosen, abort.signal, key, target.templateId)
          : uploadStatement(targetAccount, chosen, abort.signal, key, target.templateId),
      (next) => {
        if (target.kind === 'route') {
          needsFormat = (next as Routing).outcome === 'NO_TEMPLATE';
          applyRouting(next as Routing);
        } else {
          created = next as Batch;
          setRouting(null);
          show(created);
        }
        keepFile = routed;
        if (!routed) setFile(null);
      },
      async (failure) => {
        if (abort.signal.aborted) {
          // Cancelled by the member: nothing to report.
          setError(null);
          if (!routed) setFile(null);
          else if (freshFile) clearUploadRetry();
          else {
            keepFile = true;
            if (target.kind === 'account') {
              setSelectedAccountId('');
              // After Change the batch is already discarded: the file waits for an account.
              if (routing === null) setRouting(UNASSIGNED);
            }
          }
          return;
        }
        keepForRetry =
          isRetryableUploadError(failure) ||
          (routed && importProblemCode(failure) === 'IMPORT_TOO_MANY_OPEN_BATCHES');
        // A v2 file the server refused stays on the card for another choice or Remove.
        keepFile = routed;
        setUploadFailure(
          keepForRetry
            ? { accountId: targetAccount, target, file: chosen, key, error: failure }
            : null,
        );
        setRetryAt(retryAllowedAt(failure));
        await recoverBatch(failure);
      },
    );
    uploadAbort.current = null;
    setUploading(false);
    if (!keepForRetry) {
      uploadKey.current = null;
      if (!keepFile) releasePickedCopy();
    }
    // The format chosen before the account was known: read the new batch with it.
    const batchToParse = created as Batch | null;
    const templateId = chosenTemplate.current;
    let read = uploaded && !needsFormat;
    if (
      read &&
      routed &&
      batchToParse?.status === 'UPLOADED' &&
      batchToParse.templateCandidates.some((candidate) => candidate.template.id === templateId)
    ) {
      read = await write(
        () => parseStatement(batchToParse.accountId, batchToParse, templateId),
        show,
        (failure) => recoverOn(failure, batchToParse.id, batchToParse.accountId),
      );
    }
    // True only when the file was read, including the parse with the chosen format.
    return read;
  }

  async function chooseFile() {
    if (!canUpload || (!routed && !accountId) || (routed && holdsOpenBatch)) return;
    try {
      const [chosen] = await pickStatementFiles(false);
      if (!chosen) return;
      if (routed) startAgain();
      await upload(chosen);
    } catch (failure) {
      setError(failure);
    }
  }

  function retryUpload() {
    if (
      canRetryUpload &&
      uploadFailure &&
      uploadKey.current === uploadFailure.key &&
      file &&
      (retryAt === null || Date.now() >= retryAt)
    ) {
      // A known capacity rejection never opened a batch. A new attempt can use the freed slot.
      const replay = importProblemCode(uploadFailure.error) !== 'IMPORT_TOO_MANY_OPEN_BATCHES';
      return upload(file, replay, uploadFailure.target);
    }
  }

  /**
   * A file dropped on the web drop zone (S7 v2): as if it had been chosen. False when the file was
   * not taken; `onAccepted` runs once it is, before its upload starts (the queue hands over its copy).
   */
  async function dropFile(dropped: StatementFile, onAccepted?: () => void): Promise<boolean> {
    if (!canUpload || !routed || lock.current || holdsOpenBatch) return false;
    onAccepted?.();
    // A finished import (committed or discarded) gives way to the new file.
    startAgain();
    await upload(dropped);
    return true;
  }

  /**
   * S7 v2 "Needs account" or "Change": the member picks the account. A batch already created on
   * another account is discarded first; the file then goes to the chosen account, where the
   * identification and the duplicate check run again.
   */
  async function chooseAccount(id: string) {
    if (!routed || !file || lock.current || !canUpload) return;
    setPanel(null);
    if (batch && isOpenBatch(batch)) {
      if (batch.accountId === id) return;
      const previousAccount = accountId;
      const discarded = await write(
        () => discardStatement(previousAccount, batch),
        async (next) => {
          cache.store(next);
          await cache.discarded();
        },
      );
      if (!discarded) return;
      setBatchId('');
      setReviewing(false);
    }
    await upload(file, false, {
      kind: 'account',
      accountId: id,
      templateId: chosenTemplate.current,
    });
  }

  /** S7 v2 "Needs format": the file goes to the routing again, read with the chosen format. */
  async function chooseFormat(templateId: string) {
    if (!routed || !file || !templateId || !canUpload || lock.current) return;
    if (
      uploadFailure?.file === file &&
      uploadFailure.target.kind === 'route' &&
      uploadFailure.target.templateId === templateId
    )
      return retryUpload();
    chosenTemplate.current = templateId;
    return upload(file, false, { kind: 'route', templateId });
  }

  /** S6 created the account from the statement's proposal: the file is imported into it. */
  function accountCreated(id: string) {
    setPanel(null);
    if (file)
      void upload(file, false, {
        kind: 'account',
        accountId: id,
        templateId: chosenTemplate.current,
      });
  }

  /** S7 v2 "Remove": a file that holds no batch leaves the card list. */
  function removeFile() {
    if (batch || lock.current) return;
    uploadAbort.current?.abort();
    clearUploadRetry();
    setSelectedAccountId('');
    setError(null);
  }

  function cancelUpload() {
    uploadAbort.current?.abort();
  }

  function parse() {
    if (!batch) return;
    const templateId = selectedTemplate || batch.templateCandidates[0]?.template.id;
    if (!templateId) return;
    void write(() => parseStatement(accountId, batch, templateId), show);
  }

  function confirmAccount() {
    if (!batch) return;
    void write(
      () => confirmStatementAccount(accountId, batch),
      (next) => cache.afterWrite(batch, next),
    );
  }

  function switchRow(row: ImportRow, included: boolean) {
    if (!batch) return;
    void write(
      () => setStatementRowIncluded(accountId, batch, row.rowNumber, included),
      (next) => cache.afterWrite(batch, next, { rowNumber: row.rowNumber, included }),
    );
  }

  /**
   * #854: a correction or its reset. The sheet it comes from stays open and shows the failure
   * itself, with the member's input, so it does not go to the page's error line. It is sent with
   * the version the sheet's row was read at, not the newest one: a row the member has not seen is
   * never overwritten, also when the reload after a 412 fails.
   */
  async function changeRow(
    { row, version }: RowAtVersion,
    change: (batchThen: Batch) => ReturnType<typeof correctStatementRow>,
  ): Promise<RowChange> {
    if (!batch) return { saved: false, error: null, reloaded: null };
    const batchNow = batch;
    let error: unknown = null;
    let reloaded: RowAtVersion | null = null;
    const saved = await write(
      () => change({ ...batchNow, version }),
      (next) => cache.afterWrite(batchNow, next.batch, next.row),
      async (failure) => {
        error = failure;
        const code = importProblemCode(failure);
        if (code === 'IMPORT_BATCH_STATE') return recoverBatch(failure);
        setError(null);
        if (code === 'VERSION_CONFLICT') {
          // The row is read after the batch, so it is never older than the version it goes with.
          reloaded = await cache
            .reload(batchNow.id)
            .then(async (next) => {
              const fresh = await fetchStatementRow(accountId, next.id, row.rowNumber);
              return fresh && { row: fresh, version: next.version };
            })
            .catch(() => null);
        }
      },
    );
    return { saved, error, reloaded };
  }

  function correctRow(at: RowAtVersion, request: CorrectionRequest): Promise<RowChange> {
    return changeRow(at, (batchThen) =>
      correctStatementRow(accountId, batchThen, at.row.rowNumber, request),
    );
  }

  function resetRow(at: RowAtVersion): Promise<RowChange> {
    return changeRow(at, (batchThen) => resetStatementRow(accountId, batchThen, at.row.rowNumber));
  }

  function commit(unknownRow: boolean) {
    if (!batch || unknownRow || !canCommit(batch, busy, online)) return;
    void write(
      () => commitStatement(accountId, batch),
      async (next) => {
        cache.store(next);
        if (next.status === 'COMMITTED') {
          releasePickedCopy();
          await cache.committed(next.id);
        }
      },
    );
  }

  function startAgain() {
    clearUploadRetry();
    if (routed) setSelectedAccountId('');
    setBatchId('');
    setError(null);
    setFilter('ALL');
  }

  async function discard() {
    setDialog(null);
    if (!batch || !isOpenBatch(batch)) {
      onExit();
      return;
    }
    await write(
      () => discardStatement(accountId, batch),
      async (next) => {
        cache.store(next);
        await cache.discarded();
        if (next.status === 'DISCARDED') {
          startAgain();
          onExit();
        }
      },
    );
  }

  /** A batch from the open-batches list, which is not the one on screen. */
  function discardOpen(item: Batch) {
    void write(
      () => discardStatement(accountId, item),
      () => cache.discarded(),
      async (failure) => {
        if (importProblemCode(failure) === 'IMPORT_TOO_MANY_OPEN_BATCHES') setShowOpen(true);
        await openBatches.refetch();
      },
    );
  }

  function resume(item: Batch) {
    clearUploadRetry();
    show(item);
    setShowOpen(false);
    setError(null);
  }

  async function downloadErrors(title: string) {
    if (!batch) return;
    try {
      await shareErrorsCsv(await downloadErrorsCsv(accountId, batch.id), ERRORS_FILE_NAME, title);
    } catch (failure) {
      setError(failure);
    }
  }

  return {
    online,
    accountId,
    fixedAccount: fixedAccountId !== undefined,
    routed,
    routing,
    /** S7 v2: the file waits for an account after a cancelled Change. */
    reassigning: routing === UNASSIGNED,
    /** S7 v2 `Error` card: the file was refused before any batch or routing answer. */
    fileFailed: routed && !uploading && error !== null && !batch && !routing && file !== null,
    reviewing,
    panel,
    account,
    batchId,
    batch,
    loaded,
    openBatches,
    file,
    fileError,
    error,
    busy,
    writing,
    uploading,
    slowUpload,
    retryAt,
    canUpload,
    canRetryUpload,
    holdsOpenBatch,
    filter,
    selectedTemplate,
    dialog,
    showOpen,
    setFilter,
    selectTemplate: setSelectedTemplate,
    proposalPortfolioId,
    chooseProposalPortfolio: setProposalPortfolioId,
    toggleOpenBatches: () => setShowOpen((value) => !value),
    askDiscard: () => setDialog('discard'),
    closeDialog: () => setDialog(null),
    reviewConflict() {
      setDialog(null);
      if (batchId) void cache.reload(batchId).catch(() => undefined);
    },
    chooseFile,
    dropFile,
    chooseAccount,
    chooseFormat,
    accountCreated,
    removeFile,
    review: () => setReviewing(true),
    backToFiles: () => setReviewing(false),
    openPanel: (next: CardPanel) => setPanel((current) => (current === next ? null : next)),
    retryUpload,
    cancelUpload,
    parse,
    confirmAccount,
    switchRow,
    correctRow,
    resetRow,
    commit,
    discard,
    discardOpen,
    resume,
    startAgain,
    downloadErrors,
  };
}

export type StatementImport = ReturnType<typeof useStatementImport>;
