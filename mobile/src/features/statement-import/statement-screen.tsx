import { useEffect, useState, type ReactNode } from 'react';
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
import { useFormClose } from '@/features/shell/modal-form-screen';
import { layoutFor } from '@/features/shell/navigation';
import type { DraftState } from '@/features/shell/use-draft-guard';
import { useTheme } from '@/hooks/use-theme';

import { useImportRows } from './api';
import { DoneStep } from './done-step';
import { CreateAccountPanel, DropZone, FileCard, HowItWorks, PrivacyLine } from './file-card';
import { usePageDropGuard } from './file-drop';
import { AccountLine, FileStep } from './file-step';
import { FlowError } from './flow-error';
import {
  isKnownBatchStatus,
  isKnownRoutingOutcome,
  isKnownRowStatus,
  isUnsupportedHoldings,
  reviewableBatch,
} from './model';
import { NativeImportBackGuard } from './native-import-back-guard';
import { OpenBatches } from './open-batches';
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
  const flow = useStatementImport({ fixedAccountId, initialBatchId, onExit: exit });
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
  usePageDropGuard(flow.routed);
  const { batch } = flow;
  const reviewable = reviewableBatch(batch);
  const rows = useImportRows(flow.accountId, reviewable ? flow.batchId : '', flow.filter);
  const loadedRows = rows.data?.pages.flatMap((page) => page.content) ?? [];
  const unknownRow = loadedRows.some((row) => !isKnownRowStatus(row.status));
  const unknownOutcome = flow.routing != null && !isKnownRoutingOutcome(flow.routing);
  const unknown = (batch != null && !isKnownBatchStatus(batch.status)) || unknownOutcome;
  const holdings = batch != null && isUnsupportedHoldings(batch);
  const isDone = batch?.status === 'COMMITTED';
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
  );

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
        <ReviewStep flow={flow} batch={batch} rows={rows} unknownRow={unknownRow} />
      ) : null}
      {batch && isDone ? (
        <DoneStep flow={flow} batch={batch} onShowAccount={onShowAccount} />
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

  let content: ReactNode;
  if (!flow.routed) {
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
        gap: Spacing.three,
        width: '100%',
        maxWidth: flow.routed && desktop ? 1200 : 900,
        alignSelf: 'center',
      }}
    >
      {!flow.online ? <OfflineBanner /> : null}
      {flow.account.isPending && flow.accountId ? <LoadingSkeleton count={1} /> : null}
      {flow.account.isError ? (
        <ErrorBanner error={flow.account.error} onRetry={() => void flow.account.refetch()} />
      ) : null}
      {flow.account.data && !flow.account.data.hasTransactions ? (
        <ErrorBanner message={t('statement.account.notSupported')} />
      ) : null}
      {flow.loaded.isError && !batch ? (
        <ErrorBanner error={flow.loaded.error} onRetry={() => void flow.loaded.refetch()} />
      ) : null}
      {flow.fileFailed ? null : <FlowError flow={flow} />}
      {unknown || unknownRow ? <ErrorBanner message={t('statement.updateRequired')} /> : null}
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
