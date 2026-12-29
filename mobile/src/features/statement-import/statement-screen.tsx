import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import {
  Alert,
  Keyboard,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  ActionButton,
  ConflictDialog,
  Dialog,
  ErrorBanner,
  LoadingSkeleton,
  OfflineBanner,
  SectionCard,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { useFormClose, useFormUnfinished } from '@/features/shell/modal-form-screen';
import { layoutFor } from '@/features/shell/navigation';
import type { DraftState } from '@/features/shell/use-draft-guard';
import { useTheme } from '@/hooks/use-theme';

import { useImportRows } from './api';
import { DoneStep } from './done-step';
import {
  CreateAccountPanel,
  DropZone,
  FileCard,
  HowItWorks,
  PrivacyLine,
  WaitingFile,
} from './file-card';
import { usePageDropGuard } from './file-drop';
import { AccountLine, FileStep } from './file-step';
import { FlowError } from './flow-error';
import {
  isKnownBatchStatus,
  isKnownRoutingOutcome,
  isKnownRowStatus,
  isUnsupportedHoldings,
  reviewableBatch,
  type StatementFile,
} from './model';
import { mappableStatement } from './column-mapping';
import { MappingPanel } from './mapping-panel';
import { NativeImportBackGuard } from './native-import-back-guard';
import { OpenBatches } from './open-batches';
import { QueueDetail } from './queue-detail';
import { ReviewStep } from './review-step';
import { useText } from './statement-text';
import { useStatementImport } from './use-statement-import';

type Props = {
  /** Sprint 7 (S3): the account the file goes to. Without it, S7 v2: the file finds its account. */
  accountId?: string;
  initialBatchId?: string;
  onShowAccount: (id: string) => void;
  onExit: () => void;
  guardNativeBack?: boolean;
  /** S7 v2 "Create account from this statement" when no portfolio fits yet. */
  onAddPortfolio?: () => void;
  queued?: {
    file: StatementFile;
    waiting: boolean;
    start: boolean;
    otherFileBusy: boolean;
    hideCard: boolean;
    showDetails: boolean;
    separated: boolean;
    outlet: unknown;
    openDetails: (mapping: boolean) => void;
    closeDetails: () => void;
    onStart: () => void;
    onSettled: () => void;
    onBusy: (busy: boolean) => void;
    onDone: (done: boolean) => void;
    onBatch: (accountId: string, batchId: string) => void;
    onCreatePanel: (open: boolean) => void;
  };
};

/**
 * S7: one account, one authoritative server batch and serial If-Match writes. Without a fixed
 * account, S7 v2 (M32/W17, #702): the file card first, then the same review and done steps.
 */
export function StatementImportScreen({
  accountId: fixedAccountId,
  initialBatchId,
  onShowAccount,
  onExit,
  guardNativeBack = false,
  onAddPortfolio,
  queued,
}: Props) {
  const t = useText();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const desktop = layoutFor(width) === 'desktop';
  const guarded = guardNativeBack && Platform.OS !== 'web';
  const [exitRequested, setExitRequested] = useState(false);
  // What the inline "Create account from this statement" form would lose (#751).
  const [accountDraft, setAccountDraft] = useState<DraftState>('clean');
  const intl = useIntl();
  const exit = guarded ? () => setExitRequested(true) : onExit;
  const flow = useStatementImport({
    fixedAccountId,
    initialBatchId,
    onExit: exit,
    otherFileBusy: queued?.otherFileBusy,
  });
  const [mapping, setMapping] = useState(false);
  const [mappingBusy, setMappingBusy] = useState(false);
  const busy = flow.writing || accountDraft === 'saving' || mappingBusy;
  const started = useRef(false);
  const queuedWork = useRef({ queued, dropFile: flow.dropFile, busy });
  useEffect(() => {
    queuedWork.current = { queued, dropFile: flow.dropFile, busy };
  });
  const shouldStart = queued?.start === true;
  // A file the flow does not take yet stays waiting with the queue's copy; it starts again once
  // the flow can upload.
  const canStart = flow.canUpload;
  useEffect(() => {
    if (!shouldStart || !canStart || started.current) return;
    let canceled = false;
    void Promise.resolve().then(async () => {
      const current = queuedWork.current;
      if (canceled || !current.queued?.start) return;
      started.current = true;
      const entry = current.queued;
      let accepted = false;
      try {
        await current.dropFile(entry.file, () => {
          accepted = true;
          entry.onStart();
        });
      } finally {
        if (accepted) entry.onSettled();
        else started.current = false;
      }
    });
    return () => {
      canceled = true;
    };
  }, [shouldStart, canStart]);
  const isQueued = queued !== undefined;
  const creating = flow.panel === 'create';
  useEffect(() => {
    queuedWork.current.queued?.onCreatePanel(creating);
  }, [creating]);
  useEffect(() => {
    queuedWork.current.queued?.onBusy(busy);
  }, [busy, isQueued]);
  // A tap reaches a button with the keyboard open (the account panel's Add account, #804). When it
  // opens a question or moves to the next step, the keyboard closes, so it covers neither (#808).
  const batchStatus = flow.batch?.status;
  useEffect(() => {
    if (Platform.OS !== 'web') Keyboard.dismiss();
  }, [flow.dialog, flow.reviewing, batchStatus]);
  // Discarding needs the server. Without it, the member may leave and continue the open import later.
  const askExit =
    guarded && (!flow.online || flow.error !== null)
      ? () =>
          Alert.alert(
            t('statement.leave.title'),
            t('statement.leave.body'),
            [
              { text: t('statement.leave.stay'), style: 'cancel' },
              ...(flow.online
                ? [
                    {
                      text: t('statement.discard'),
                      style: 'destructive' as const,
                      onPress: () => void flow.discard(),
                    },
                  ]
                : []),
              { text: t('statement.leave.confirm'), onPress: () => setExitRequested(true) },
            ],
            { cancelable: true },
          )
      : flow.askDiscard;
  // Before the file holds a batch, only the member's account entries can be lost.
  const askDiscardEntries = () =>
    Alert.alert(
      intl.formatMessage({ id: 'addFlow.discard.title' }),
      intl.formatMessage({ id: 'addFlow.discard.body' }),
      [
        { text: intl.formatMessage({ id: 'addFlow.discard.keep' }), style: 'cancel' },
        {
          text: intl.formatMessage({ id: 'addFlow.discard.confirm' }),
          style: 'destructive',
          onPress: () => setExitRequested(true),
        },
      ],
      { cancelable: true },
    );
  usePageDropGuard(flow.routed && !queued);
  const { batch } = flow;
  const reviewable = reviewableBatch(batch);
  const rows = useImportRows(
    flow.accountId,
    reviewable && (!queued || (queued.showDetails && flow.reviewing)) ? flow.batchId : '',
    flow.filter,
  );
  const loadedRows = rows.data?.pages.flatMap((page) => page.content) ?? [];
  const unknownRow = loadedRows.some((row) => !isKnownRowStatus(row.status));
  const unknownOutcome = flow.routing != null && !isKnownRoutingOutcome(flow.routing);
  const unknown = (batch != null && !isKnownBatchStatus(batch.status)) || unknownOutcome;
  const { accountId, batchId } = flow;
  useEffect(() => {
    queuedWork.current.queued?.onBatch(accountId, batchId);
  }, [accountId, batchId]);
  // Every step of the details needs a batch. A change of account discards it and reads the file
  // again: the file list shows the card then, with "Cancel upload" and, if the new upload fails or
  // is cancelled, the account choice.
  const emptyDetails = queued?.showDetails === true && !mapping && batch == null;
  useEffect(() => {
    if (emptyDetails) queuedWork.current.queued?.closeDetails();
  }, [emptyDetails]);
  const holdings = batch != null && isUnsupportedHoldings(batch);
  const isDone = batch?.status === 'COMMITTED';
  useEffect(() => {
    queuedWork.current.queued?.onDone(isDone);
  }, [isDone]);
  const openBatch = batch != null && !isDone && batch.status !== 'DISCARDED';
  const unsavedAccount = guarded && batch == null && accountDraft !== 'clean';
  // M32/M34: the header × does what the bottom Cancel did: ask before an open import or a typed
  // account is lost. Leaving while the new account is saved would create it without the import.
  const saving = flow.busy || accountDraft === 'saving';
  useFormClose(
    isDone
      ? null
      : () => {
          if (saving) return;
          if (batch) askExit();
          else if (unsavedAccount) askDiscardEntries();
          else exit();
        },
    // Greyed out like the old bottom Cancel while a save runs.
    !isDone && saving,
    !queued,
  );
  useFormUnfinished(!queued && !isDone && (saving || batch != null || unsavedAccount));

  // The review's own heading names the account (M34), so the line above it would repeat it.
  const accountLine = batch && reviewable ? null : <AccountLine flow={flow} />;
  const batchSteps = (
    <>
      {holdings ? (
        <SectionCard title={t('statement.holdings.title')}>
          <Text style={{ color: theme.textPrimary }}>{t('statement.holdings.soon')}</Text>
          <ActionButton
            variant="destructive"
            label={t('statement.discard')}
            disabled={!flow.online || flow.busy}
            onPress={flow.askDiscard}
          />
        </SectionCard>
      ) : null}
      {(flow.routed ? batch?.status === 'UPLOADED' : !batch || batch.status === 'UPLOADED') &&
      !unknown &&
      !holdings ? (
        <FileStep flow={flow} />
      ) : null}
      {batch && reviewable ? (
        <ReviewStep
          flow={flow}
          batch={batch}
          rows={rows}
          unknownRow={unknownRow}
          blockCommit={
            isQueued &&
            (flow.loaded.isFetching ||
              flow.loaded.isError ||
              rows.isPending ||
              rows.isError ||
              (rows.isFetching && !rows.isFetchingNextPage))
          }
        />
      ) : null}
      {batch && isDone ? (
        <DoneStep
          flow={flow}
          batch={batch}
          onShowAccount={onShowAccount}
          onBackToQueue={queued?.closeDetails}
        />
      ) : null}
    </>
  );

  const createPanel = (
    <CreateAccountPanel
      flow={flow}
      portfolioId={flow.proposalPortfolioId}
      onPortfolio={flow.chooseProposalPortfolio}
      onAddPortfolio={() => onAddPortfolio?.()}
      onDraft={setAccountDraft}
    />
  );

  const files = (
    <View style={{ gap: Spacing.three }}>
      <DropZone flow={flow} />
      {desktop ? null : <HowItWorks />}
      <FileCard flow={flow} />
      <PrivacyLine />
    </View>
  );

  const statusBanners = (
    <>
      {flow.account.isPending && flow.accountId ? <LoadingSkeleton count={1} /> : null}
      {flow.account.isError ? (
        <ErrorBanner error={flow.account.error} onRetry={() => void flow.account.refetch()} />
      ) : null}
      {flow.account.data && !flow.account.data.hasTransactions ? (
        <ErrorBanner message={t('statement.account.notSupported')} />
      ) : null}
      {flow.loaded.isError && (!batch || isQueued) ? (
        <ErrorBanner error={flow.loaded.error} onRetry={() => void flow.loaded.refetch()} />
      ) : null}
      {!queued?.showDetails && !flow.fileFailed ? <FlowError flow={flow} /> : null}
      {unknown || unknownRow ? <ErrorBanner message={t('statement.updateRequired')} /> : null}
    </>
  );

  let content: ReactNode;
  if (queued) {
    const goBack = () => {
      setMapping(false);
      flow.backToFiles();
      queued.closeDetails();
    };
    const matched = flow.file && mappableStatement(flow.file);
    const card = flow.fileError ? (
      <SectionCard title={queued.file.name}>
        <ErrorBanner message={t(`statement.file.${flow.fileError}`)} />
        <ActionButton variant="secondary" label={t('import.card.remove')} onPress={onExit} />
      </SectionCard>
    ) : flow.file || batch ? (
      <FileCard
        flow={{
          ...flow,
          busy: flow.busy || busy,
          // A dry run or save in the mapping panel: the card's own reads and changes wait.
          canUpload: flow.canUpload && !mappingBusy,
          reviewing: queued.showDetails && flow.reviewing,
        }}
        queued
        highlighted={queued.showDetails}
        mapping={queued.showDetails && mapping}
        onReview={() => {
          if (queued.showDetails && flow.reviewing) {
            goBack();
            return;
          }
          setMapping(false);
          flow.review();
          queued.openDetails(false);
        }}
        onRemove={onExit}
        onMap={
          matched && !mappingBusy
            ? () => {
                setMapping(true);
                flow.backToFiles();
                queued.openDetails(true);
              }
            : undefined
        }
      />
    ) : (
      <WaitingFile file={queued.file} queued={queued.waiting} onRemove={onExit} />
    );
    const details = queued.showDetails ? (
      <>
        {/* M33: the phone's mapping page goes back with ×; W17/W17b sit beside the files. */}
        {isDone || mapping || (desktop && Platform.OS === 'web') ? null : (
          <ActionButton
            variant="secondary"
            label={t('import.queue.back')}
            disabled={busy}
            onPress={goBack}
          />
        )}
        {mapping && flow.file ? (
          <MappingPanel
            file={flow.file}
            showHeading={desktop}
            disabled={!flow.canUpload}
            readRetryAt={flow.retryAt}
            readError={<FlowError flow={flow} showUploadRetry={false} />}
            onBusy={setMappingBusy}
            onCancel={goBack}
            onRead={async (id) => {
              const read = await flow.chooseFormat(id);
              if (read) goBack();
              return read;
            }}
          />
        ) : (
          <>
            {accountLine}
            {batchSteps}
            {/* A refused file shows its error on its card, when the card is on screen beside this. */}
            {flow.fileFailed && !queued.hideCard ? null : <FlowError flow={flow} />}
            {/* No "Discard" here (#833 item 16): Remove on the card and × discard the batch. */}
          </>
        )}
      </>
    ) : null;
    content = (
      <>
        {!queued.hideCard ? (
          <View
            style={{ borderTopWidth: queued.separated ? 1 : 0, borderColor: theme.borderDefault }}
          >
            {card}
            {createPanel}
          </View>
        ) : null}
        {details ? (
          <QueueDetail outlet={queued.outlet}>
            <View style={{ gap: Spacing.three }}>
              {statusBanners}
              {details}
            </View>
          </QueueDetail>
        ) : null}
      </>
    );
  } else if (!flow.routed) {
    content = (
      <>
        {accountLine}
        {batchSteps}
      </>
    );
  } else if (desktop) {
    // W17: the files on the left, the review (or S6) beside them.
    content = (
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.four }}>
        <View style={{ width: 400, flexShrink: 0 }}>{files}</View>
        <View style={{ flex: 1, minWidth: 0, gap: Spacing.three }}>
          {flow.reviewing ? accountLine : null}
          {flow.reviewing ? batchSteps : null}
          {createPanel}
        </View>
      </View>
    );
  } else if (flow.reviewing) {
    // M32 → review: the card's step replaces the file list on a phone.
    content = (
      <>
        <Pressable
          accessibilityRole="button"
          onPress={flow.backToFiles}
          style={{ minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' }}
        >
          <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>
            {t('import.backToFile')}
          </Text>
        </Pressable>
        {accountLine}
        {batchSteps}
      </>
    );
  } else {
    content = (
      <>
        {files}
        {createPanel}
      </>
    );
  }

  return (
    <View
      style={{
        display: queued?.hideCard && !queued.showDetails ? 'none' : 'flex',
        gap: Spacing.three,
        width: '100%',
        maxWidth: flow.routed && desktop ? 1200 : 900,
        alignSelf: 'center',
      }}
    >
      {!queued && !flow.online ? <OfflineBanner /> : null}
      {queued?.showDetails ? null : statusBanners}
      {content}
      {!flow.routed && flow.accountId && !batch && !flow.uploading ? (
        <ActionButton
          variant="secondary"
          label={t('statement.open.continue')}
          onPress={flow.toggleOpenBatches}
        />
      ) : null}
      {flow.showOpen && flow.accountId ? <OpenBatches flow={flow} /> : null}
      {guarded ? (
        <NativeImportBackGuard
          blocked={flow.busy || openBatch || unsavedAccount}
          busy={flow.busy || accountDraft === 'saving'}
          confirming={flow.dialog === 'discard'}
          exitRequested={exitRequested}
          onConfirmNeeded={openBatch ? askExit : askDiscardEntries}
          onExit={onExit}
        />
      ) : null}
      <Dialog
        title={t('statement.cancel.confirmTitle')}
        visible={flow.dialog === 'discard'}
        onClose={flow.closeDialog}
      >
        <Text style={{ color: theme.textPrimary }}>{t('statement.cancel.confirmBody')}</Text>
        <ActionButton
          variant="destructive"
          label={t('statement.discard')}
          disabled={!flow.online || flow.busy}
          onPress={() => void flow.discard()}
        />
      </Dialog>
      <ConflictDialog
        visible={flow.dialog === 'conflict'}
        onClose={flow.closeDialog}
        onReview={flow.reviewConflict}
        onDiscard={flow.askDiscard}
      />
    </View>
  );
}
