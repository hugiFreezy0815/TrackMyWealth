import {
  type ComponentRef,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useIntl } from 'react-intl';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';

import { ApiError, NetworkError, SessionRefreshUnavailableError } from '@/api/client';
import { typedApi } from '@/api/typed-api';
import { problemReaction } from '@/api/problems';
import { retryVersionRequired, useConflict } from '@/api/queries/conflict';
import { invalidateFinancialData, invalidateFromFirstPage } from '@/api/queries/invalidation';
import { queryKeys, queryRoots } from '@/api/queries/keys';
import {
  type TransactionSort,
  useAccount,
  useAccountArchiveAction,
  useAccountPositions,
  useAccountTransactions,
  useAccounts,
  useArchivedAccounts,
  useCategories,
  useChangeTransactionCategory,
  useHoldingsSnapshot,
  usePortfolioView,
  usePositionAllocation,
  useRecentAccountActivity,
  useSecurityPositions,
  useUncategorizedCount,
  useUpdateAccountOpeningDate,
} from '@/api/queries/resources';
import {
  ActionButton,
  Amount,
  ChipGroup,
  ConflictDialog,
  DateField,
  Dialog,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  OfflineBanner,
  ValueStatusBadge,
  localDateToIso,
  Banner,
  Icon,
  IconButton,
} from '@/components/shared';
import { moveAccessibilityFocus } from '@/components/shared/accessibility-focus';
import { Spacing, TypeScale } from '@/constants/theme';
import { formatDate } from '@/format/date';
import { validationErrors } from '@/features/add-flow/model';
import { LiabilityDetail } from '@/features/liability-detail/liability-detail';
import type { OpenRepaymentTransaction } from '@/features/liability-detail/repayments';
import { InfoText } from '@/features/overview/overview-text';
import type { PositionViewProps } from '@/features/portfolio-view/position-list';
import { AllocationCard, showsAllocation } from '@/features/investments/allocation-card';
import { PositionView } from '@/features/portfolio-view/position-view';
import { useSavingsPocketLink } from '@/features/savings-pocket/link-pocket';
import { showToast } from '@/features/shell/toast';
import { useOnline } from '@/hooks/use-online';
import { ScreenHeader } from '@/features/shell/screen-header';
import { useTheme } from '@/hooks/use-theme';

import {
  ActionsDialog,
  ArchiveDialog,
  CategoryPickerDialog,
  SortDialog,
  TransactionActionsDialog,
  ValueExplanationSheet,
  sortMessageId,
} from './account-dialogs';
import { AccountHeaderCard, ArchivedBanner, ReconciliationBanner } from './account-header';
import {
  DepotPositionsTable,
  DepotRecentActivity,
  DepotTabs,
  DepotValueCard,
  depotCash,
} from './depot-page';
import {
  accountTypeLabel,
  accountValuation,
  valueBasisExplanation,
  hasUnknownCategory,
  uniqueTransactions,
  presentTransaction,
  transactionPurpose,
  type AccountListItem,
  type AccountSummary,
  type Transaction,
} from './model';
import { copyTransactionPurpose } from './copy-purpose';
import { isAccessFailure, isNotFound } from './access';
import { useReversalDates } from './reversal-dates';
import { useRowFocus } from './row-focus';
import { useOwedValue } from './use-owed-value';
import { TransactionResults } from './transaction-results';

export type AccountDetailProps = {
  accountId: string;
  onBack: () => void;
  initialTab?: 'positions' | 'activity';
  /** Starts with the "Uncategorised" filter (S15). */
  initialUncategorized?: boolean;
  /** The screen heading, where focus returns when the row it came from is gone. */
  titleRef?: RefObject<ComponentRef<typeof Text> | null>;
  onTransaction?: (id: string) => void;
  onRepaymentTransaction?: OpenRepaymentTransaction;
  liabilityInAside?: boolean;
  /** Desktop web: a depot shows the W03 page. */
  desktop?: boolean;
  onPortfolio?: (portfolioId: string) => void;
  positionHref?: PositionViewProps['positionHref'];
  /** The selected transaction in a desktop S4 panel, if any. */
  selectedTransactionId?: string | null;
  onImport: () => void;
  onReconcile?: () => void;
  /** Native pull-to-refresh shares the same single SectionList scroll owner. */
  refreshing?: boolean;
  onRefresh?: () => void;
};

type OpenDialog = 'actions' | 'sort' | 'archive' | 'value' | 'openingDate' | null;

/** A stale S1/S2 value is only safe as a fallback while the server is unreachable or failing. */
const isRecoverableAccountFailure = (error: unknown) =>
  error instanceof NetworkError ||
  (error instanceof ApiError && error.status >= 500 && error.status < 600);

/** Keep resource-specific API problems inline, even when they use a 5xx status. */
function isSharedReadFailure(error: unknown) {
  if (error instanceof NetworkError || error instanceof SessionRefreshUnavailableError) return true;
  if (!(error instanceof ApiError) || !isRecoverableAccountFailure(error)) return false;
  const problem = problemReaction(error);
  return (
    problem.reaction === 'REPORT' && (problem.code === undefined || problem.code === 'INTERNAL')
  );
}

/** Pull-to-refresh: every financial query reloads, paged lists from page 0, filter and sort kept. */
export function useAccountRefresh() {
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await invalidateFinancialData(client);
    } finally {
      setRefreshing(false);
    }
  }, [client]);
  return { refreshing, refresh };
}

export function AccountDetail({
  titleRef,
  accountId,
  onBack,
  onTransaction,
  onRepaymentTransaction,
  liabilityInAside = false,
  desktop = false,
  onPortfolio,
  positionHref,
  selectedTransactionId,
  initialTab = 'activity',
  initialUncategorized = false,
  onImport,
  onReconcile,
  refreshing = false,
  onRefresh,
}: AccountDetailProps) {
  const intl = useIntl();
  const theme = useTheme();
  const online = useOnline();
  const client = useQueryClient();
  const [uncategorized, setUncategorized] = useState(initialUncategorized);
  const [sort, setSort] = useState<TransactionSort>('bookingDate,desc');
  const [tab, setTab] = useState(initialTab);
  const [positionFilter, setPositionFilter] = useState('');
  const [actionRowId, setActionRowId] = useState<string | null>(null);
  const deferredRowAction = useRef<(() => void) | null>(null);
  const [categoryTarget, setCategoryTarget] = useState<Transaction | null>(null);
  const [pendingCategoryId, setPendingCategoryId] = useState<string | null>(null);
  const [reloadingConflict, setReloadingConflict] = useState(false);
  const [openingDateReloadError, setOpeningDateReloadError] = useState<{ error: unknown } | null>(
    null,
  );
  const openingDateReloadInFlight = useRef(false);
  const writeInFlight = useRef(false);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [openingDateDraft, setOpeningDateDraft] = useState<{
    account: AccountSummary;
    openedAt: string | null;
  } | null>(null);
  const [writeError, setWriteError] = useState<unknown>(null);
  const retryWrite = useRef<(() => void) | null>(null);
  const conflict = useConflict();

  const account = useAccount(accountId);
  const summary = account.data;
  const archived = summary?.status === 'ARCHIVED';
  // PO 2026-11-23: S3 loads the S2 view itself when it is not cached (cold start, deep link).
  const portfolioView = usePortfolioView(summary?.portfolioId ?? '', { enabled: !archived });
  const portfolioRow =
    !archived && !isAccessFailure(portfolioView.error)
      ? portfolioView.data?.sections
          .flatMap((section) => section.accounts)
          .find((row) => row.accountId === accountId)
      : undefined;
  const maskedIdentifier = portfolioRow?.maskedIdentifier;
  const depotPage = desktop && !!summary?.holdsPositions;
  const hasLedger = !!summary?.hasTransactions;
  const showingPositions = !!summary?.holdsPositions && tab === 'positions';
  const showingTransactions = hasLedger && !showingPositions;
  const activeAccounts = useAccounts(summary?.portfolioId, {
    enabled: !!summary?.portfolioId,
  });
  const archivedAccounts = useArchivedAccounts(summary?.portfolioId ?? '', archived);
  // The overview's account list may have loaded before the detail deep link. Its server-provided
  // value remains useful when the detail fetch or its scoped value query fails offline.
  const cachedValue = client
    .getQueriesData<AccountListItem[]>({ queryKey: [queryRoots.accounts] })
    .flatMap(([, rows]) => (Array.isArray(rows) ? rows : []))
    .find((row) => row?.id === accountId && (!summary || row.archived === archived));
  const value =
    accountValuation(summary, activeAccounts.data, archivedAccounts.data) ?? cachedValue;
  const shown = useOwedValue(summary, value);
  const categories = useCategories();
  const count = useUncategorizedCount(accountId, hasLedger);
  const transactions = useAccountTransactions(accountId, uncategorized, sort, hasLedger);
  const positions = useAccountPositions(accountId, !!summary?.holdsPositions);
  const holdingsSnapshot = useHoldingsSnapshot(accountId, depotPage ? positions.data?.asOf : null);
  const cash = depotCash(holdingsSnapshot.data);
  const recentActivity = useRecentAccountActivity(
    accountId,
    depotPage && hasLedger && showingPositions,
  );
  // The server merges and weighs the positions of active accounts only (#696).
  const weighed = depotPage && showingPositions && !archived;
  const weightScope = { accountId, currency: summary?.nativeCurrency };
  const weighedPositions = useSecurityPositions(weightScope, { enabled: weighed });
  const allocation = usePositionAllocation(weightScope, { enabled: weighed });
  const weights = useMemo(
    () =>
      weighed && weighedPositions.data && !isAccessFailure(weighedPositions.error)
        ? new Map(
            weighedPositions.data.positions.map(({ securityId, share }) => [securityId, share]),
          )
        : undefined,
    [weighed, weighedPositions.data, weighedPositions.error],
  );
  const categoryWrite = useChangeTransactionCategory(accountId);
  const archiveWrite = useAccountArchiveAction(accountId);
  const openingDateWrite = useUpdateAccountOpeningDate(accountId);
  const today = localDateToIso(new Date());
  const openingDateInFuture = !!openingDateDraft?.openedAt && openingDateDraft.openedAt > today;
  const openingDateRejected = !!validationErrors(writeError).openedAt;
  const openingDateNeedsReload = reloadingConflict || openingDateReloadError !== null;
  const openingDateInvalid = openingDateInFuture || openingDateRejected;
  // #466: offered in the actions menu; the account lists it needs are read when the menu opens.
  const pocket = useSavingsPocketLink({
    account: summary,
    disabled: !online || archiveWrite.isPending,
    context: 'account',
    load: dialog === 'actions',
  });
  const records = uniqueTransactions(transactions.data?.pages ?? []);
  const reversalDates = useReversalDates(
    accountId,
    records,
    showingTransactions && !isAccessFailure(account.error) && !isAccessFailure(transactions.error),
  );
  const readableTransactions = showingTransactions && !isAccessFailure(transactions.error);
  const actionRow =
    readableTransactions && actionRowId ? records.find((row) => row.id === actionRowId) : undefined;
  const recordIds = records.map((record) => record.id);
  const activityTab = useRef<ComponentRef<typeof Pressable>>(null);
  const ownHeadingRef = useRef<ComponentRef<typeof Text>>(null);
  const headingRef = titleRef ?? ownHeadingRef;
  const rowFocus = useRowFocus(recordIds, !transactions.isFetching, headingRef);
  const total = transactions.data?.pages[0]?.page.totalElements ?? 0;
  const countValue = count.data ?? 0;
  const locked =
    !online || archived || reloadingConflict || categoryWrite.isPending || archiveWrite.isPending;

  const restartActivityQuery = useCallback(
    (nextFilter: boolean, nextSort: TransactionSort) => {
      const filters = {
        queryKey: queryKeys.accountTransactions(accountId, {
          uncategorized: nextFilter,
          sort: nextSort,
        }),
        exact: true,
      };
      // A request for the previous visit must not repopulate pages after they are trimmed.
      void client.cancelQueries(filters);
      // Refetch when the new selection becomes active, keeping page 0 available offline.
      return invalidateFromFirstPage(client, { ...filters, refetchType: 'none' });
    },
    [accountId, client],
  );

  function changeActivityView(nextFilter: boolean, nextSort: TransactionSort) {
    if (nextFilter === uncategorized && nextSort === sort) return;
    rowFocus.reset();
    void restartActivityQuery(nextFilter, nextSort);
    setUncategorized(nextFilter);
    setSort(nextSort);
  }

  // Spec S3: fall back to All at page 0 once the server count reaches zero. A cached zero that is
  // still being read again, or could not be, says nothing: an import may have added some since.
  const noneUncategorized =
    hasLedger && count.data === 0 && count.fetchStatus === 'idle' && !count.isError;
  useEffect(() => {
    if (!uncategorized || !noneUncategorized) return;
    let active = true;
    void restartActivityQuery(false, sort).then(() => {
      if (active) setUncategorized(false);
    });
    return () => {
      active = false;
    };
  }, [noneUncategorized, restartActivityQuery, sort, uncategorized]);

  // Spec S3 row 4: a category id the cached list lacks triggers one reload of /categories.
  const reloadedCategories = useRef(false);
  const unknownCategory =
    categories.isSuccess && hasUnknownCategory(records, categories.data ?? []);
  const reloadCategories = categories.refetch;
  useEffect(() => {
    if (!unknownCategory || reloadedCategories.current) return;
    reloadedCategories.current = true;
    void reloadCategories();
  }, [unknownCategory, reloadCategories]);

  // A targeted transaction read must not rely on a paged list: the row may move
  // outside the current filter, or past the loaded page.
  async function reloadTransactionVersion(transactionId: string) {
    const latest = await typedApi.get('/api/v1/accounts/{accountId}/transactions/{transactionId}', {
      params: { accountId, transactionId },
    });
    client.setQueryData(queryKeys.transaction(accountId, transactionId), latest);
    setCategoryTarget((current) =>
      current?.id === transactionId
        ? { ...current, version: latest.version, categoryId: latest.categoryId }
        : current,
    );
    return latest;
  }

  async function reloadAccountVersion() {
    const latest = await typedApi.get('/api/v1/accounts/{accountId}', {
      params: { accountId },
    });
    client.setQueryData(queryKeys.account(accountId), latest);
    return latest;
  }

  async function runWrite(write: () => Promise<unknown>, conflictKey: QueryKey) {
    // Guard the event-handler gap before mutation.isPending updates.
    if (writeInFlight.current) return;
    writeInFlight.current = true;
    setWriteError(null);
    retryWrite.current = null;
    try {
      await write();
    } catch (error) {
      if (await conflict.handle(error, conflictKey)) {
        setReloadingConflict(true);
        return;
      }
      if (isNotFound(error)) {
        showToast('account.notFound');
        onBack();
        return;
      }
      retryWrite.current = () => void runWrite(write, conflictKey);
      setWriteError(error);
    } finally {
      writeInFlight.current = false;
    }
  }

  function changeCategory(categoryId: string) {
    const target = categoryTarget;
    if (!target || locked) return;
    setPendingCategoryId(categoryId);
    const shown = recordIds;
    void runWrite(async () => {
      const cached = client.getQueryData<{ version: number }>(
        queryKeys.transaction(accountId, target.id),
      );
      await retryVersionRequired(
        (version) => categoryWrite.mutateAsync({ transactionId: target.id, categoryId, version }),
        cached?.version ?? target.version,
        () => reloadTransactionVersion(target.id),
      );
      setCategoryTarget(null);
      setPendingCategoryId(null);
      // The save resolves after the list reloaded; the row may have left it.
      rowFocus.afterCategorySave(target.id, shown);
    }, queryKeys.accountTransactionScope(accountId));
  }

  function archiveOrRestore(restore: boolean) {
    if (!summary || !online || archiveWrite.isPending) return;
    void runWrite(async () => {
      const cached = client.getQueryData<{ version: number }>(queryKeys.account(accountId));
      await retryVersionRequired(
        (version) => archiveWrite.mutateAsync({ version, restore }),
        cached?.version ?? summary.version,
        reloadAccountVersion,
      );
      setDialog(null);
    }, queryKeys.account(accountId));
  }

  async function reviewOpeningDateConflict() {
    if (openingDateReloadInFlight.current) return;
    openingDateReloadInFlight.current = true;
    conflict.dismiss();
    setReloadingConflict(true);
    setOpeningDateReloadError(null);
    try {
      const latest = await reloadAccountVersion();
      setOpeningDateDraft((draft) => (draft ? { ...draft, account: latest } : null));
      await invalidateFinancialData(client);
    } catch (error) {
      if (isNotFound(error)) {
        showToast('account.notFound');
        onBack();
      } else {
        setOpeningDateReloadError({ error });
      }
    } finally {
      openingDateReloadInFlight.current = false;
      setReloadingConflict(false);
    }
  }

  function changeOpeningDate(openedAt: string | null) {
    setOpeningDateDraft((draft) => (draft ? { ...draft, openedAt } : null));
    setWriteError(null);
  }

  function saveOpeningDate() {
    if (
      !openingDateDraft ||
      !online ||
      openingDateWrite.isPending ||
      openingDateNeedsReload ||
      openingDateInFuture
    )
      return;
    void runWrite(async () => {
      await openingDateWrite.mutateAsync(openingDateDraft);
      setDialog(null);
      setOpeningDateDraft(null);
    }, queryKeys.account(accountId));
  }

  // Native returns to the screen that opened the account; web always goes to the overview.
  const backLabel = intl.formatMessage({ id: Platform.OS === 'web' ? 'account.back' : 'ui.back' });
  const back = { label: backLabel, onPress: onBack };
  /** Until the account's name is known, the header names the screen. */
  const withHeader = (content: ReactNode, canGoBack = true) => (
    <View style={{ gap: Spacing.three }}>
      <ScreenHeader
        title={intl.formatMessage({ id: 'account.heading' })}
        titleRef={headingRef}
        back={canGoBack ? back : undefined}
      />
      {content}
    </View>
  );

  if (account.isError && isAccessFailure(account.error)) {
    // This guard takes precedence even when TanStack Query retains a cached account summary.
    // Never present cached identity, balances, positions or transactions after 401/403/404.
    return isNotFound(account.error)
      ? withHeader(
          <EmptyState
            title={intl.formatMessage({ id: 'account.notFound' })}
            actionLabel={backLabel}
            onAction={onBack}
          />,
          false,
        )
      : withHeader(<ErrorBanner error={account.error} />);
  }
  if (account.isPending && !summary) {
    return withHeader(<LoadingSkeleton count={8} height={24} />);
  }
  if (account.isError && !summary) {
    // Render only the bounded S1/S2 list item already owned by this signed-in session.
    // No synthetic account capabilities or reconciliation are invented for the fallback.
    if (cachedValue && isRecoverableAccountFailure(account.error)) {
      return (
        <View testID="account-cached-fallback" style={{ gap: Spacing.three }}>
          <ScreenHeader title={cachedValue.name} titleRef={headingRef} back={back} />
          <ErrorBanner error={account.error} onRetry={() => void account.refetch()} />
          <Amount
            value={cachedValue.balance}
            currency={cachedValue.currency}
            valueKnown={cachedValue.valueKnown}
            style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}
          />
          <ValueStatusBadge
            status={cachedValue.valueStatus}
            valueSourceDate={cachedValue.valueSourceDate}
            interactive={false}
          />
          <Text style={{ color: theme.textSecondary }}>
            {intl.formatMessage(
              { id: 'account.asOf' },
              { date: formatDate(cachedValue.asOf, intl.locale) },
            )}
          </Text>
        </View>
      );
    }
    return withHeader(<ErrorBanner error={account.error} onRetry={() => void account.refetch()} />);
  }
  if (!summary) return null;

  const valueQueries = archived ? [archivedAccounts, activeAccounts] : [activeAccounts];
  const firstPageFailed = transactions.isError && !transactions.isFetchNextPageError;
  // Refresh also runs the enabled reads for the inactive depot tab.
  const sharedFailures = [
    account,
    ...valueQueries,
    positions,
    // Elsewhere the view only adds the masked identifier.
    ...(depotPage ? [portfolioView] : []),
    holdingsSnapshot,
    weighedPositions,
    allocation,
    recentActivity,
    count,
    categories,
    ...(firstPageFailed ? [transactions] : []),
  ].filter((query) => query.isEnabled && isSharedReadFailure(query.error));
  const renewalFailure = sharedFailures.find(
    (query) => query.error instanceof SessionRefreshUnavailableError,
  );
  const sharedError =
    sharedFailures.length > 1 ? (renewalFailure ?? sharedFailures[0]).error : null;
  const inlineError = (error: unknown) =>
    sharedError && isSharedReadFailure(error) ? null : error;
  /** Why a figure of the depot's value card is missing, or null while nothing is wrong. */
  const readFeedback = (
    query: typeof portfolioView | typeof positions | typeof holdingsSnapshot,
    offlineId: 'depot.gainOffline' | 'depot.cashOffline',
  ) =>
    inlineError(query.error) ? (
      <ErrorBanner error={query.error} onRetry={() => void query.refetch()} />
    ) : query.isPending && query.isPaused ? (
      <InfoText small>{intl.formatMessage({ id: offlineId })}</InfoText>
    ) : null;
  // The cash is looked up by the positions' date, so without positions it is never requested. The
  // Positions tab reports their failure itself.
  const cashFeedback = positions.data
    ? readFeedback(holdingsSnapshot, 'depot.cashOffline')
    : showingPositions && positions.isError
      ? null
      : readFeedback(positions, 'depot.cashOffline');
  const valueError = valueQueries.map((query) => inlineError(query.error)).find(Boolean);
  const valuePending = (archived ? archivedAccounts : activeAccounts).isPending;
  const valueFeedback =
    valueError || (!value && !valuePending && valueQueries.every((query) => !query.isError)) ? (
      <ErrorBanner
        error={valueError}
        onRetry={() => {
          const failed = valueQueries.filter((query) => inlineError(query.error));
          for (const query of failed.length
            ? failed
            : [archived ? archivedAccounts : activeAccounts]) {
            void query.refetch({ cancelRefetch: false });
          }
        }}
      />
    ) : null;

  const context = {
    categories: categories.data ?? [],
    reversalDates,
    accountCurrency: summary.nativeCurrency,
    archived,
    includeParent: false,
  };

  function openCategoryPicker(target: Transaction) {
    setPendingCategoryId(null);
    setCategoryTarget(target);
  }

  function afterRowActions(action: () => void) {
    setActionRowId(null);
    // Let iOS finish dismissing its modal and web return focus to the opener.
    if (Platform.OS === 'ios' || Platform.OS === 'web') deferredRowAction.current = action;
    else action();
  }

  const actionView = actionRow ? presentTransaction(actionRow, context, intl) : null;
  const purpose = actionRow ? transactionPurpose(actionRow) : null;

  // The header and controls scroll WITH the transactions on native. This keeps one
  // virtualized scroll owner (SectionList) rather than nesting a list in ShellScreen's ScrollView.
  const accountHeader = (
    <View style={{ gap: Spacing.three }}>
      <ScreenHeader
        title={summary.name}
        titleRef={headingRef}
        context={
          depotPage
            ? [accountTypeLabel(summary.accountType, intl), maskedIdentifier]
                .filter(Boolean)
                .join(' · ')
            : intl.formatMessage(
                { id: maskedIdentifier ? 'account.contextMasked' : 'account.context' },
                {
                  portfolio: value?.portfolioName ?? '–',
                  type: accountTypeLabel(summary.accountType, intl),
                  identifier: maskedIdentifier ?? '',
                },
              )
        }
        back={depotPage ? undefined : back}
        trail={
          depotPage
            ? [
                { label: intl.formatMessage({ id: 'nav.overview' }), onPress: onBack },
                ...(value && onPortfolio
                  ? [
                      {
                        label: value.portfolioName,
                        onPress: () => onPortfolio(summary.portfolioId),
                      },
                    ]
                  : []),
              ]
            : undefined
        }
        actions={
          <>
            {depotPage ? (
              <ActionButton
                variant="secondary"
                icon="upload"
                label={intl.formatMessage({ id: 'import.entry.statement' })}
                disabledReason={
                  archived
                    ? intl.formatMessage({ id: 'account.archivedReason' })
                    : !online
                      ? intl.formatMessage({ id: 'account.offlineImportDisabled' })
                      : undefined
                }
                onPress={onImport}
              />
            ) : null}
            <IconButton
              icon="more"
              label={intl.formatMessage({ id: 'account.actions' })}
              onPress={() => setDialog('actions')}
            />
          </>
        }
      />
      {!online ? (
        <OfflineBanner
          lastUpdated={
            account.dataUpdatedAt ? new Date(account.dataUpdatedAt).toISOString() : undefined
          }
        />
      ) : null}
      {sharedError ? (
        <ErrorBanner
          error={sharedError}
          onRetry={() => {
            for (const query of sharedFailures) void query.refetch({ cancelRefetch: false });
          }}
        />
      ) : null}
      {inlineError(account.error) ? (
        <ErrorBanner error={account.error} onRetry={() => void account.refetch()} />
      ) : null}
      {writeError && dialog !== 'openingDate' ? (
        <ErrorBanner error={writeError} onRetry={() => retryWrite.current?.()} />
      ) : null}
      {depotPage ? (
        <DepotValueCard
          summary={summary}
          value={value}
          row={portfolioRow}
          cash={cash}
          gainFeedback={readFeedback(portfolioView, 'depot.gainOffline')}
          cashFeedback={cashFeedback}
          valuePending={valuePending}
          valueFeedback={valueFeedback}
          onExplainValue={() => setDialog('value')}
        />
      ) : (
        <>
          <AccountHeaderCard
            summary={summary}
            value={shown.value}
            valuePending={valuePending || shown.loading}
            valueFeedback={valueFeedback}
            onExplainValue={() => setDialog('value')}
          />
          <ReconciliationBanner summary={summary} onReview={archived ? undefined : onReconcile} />
        </>
      )}
      {summary.openedAt ? (
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {intl.formatMessage(
            { id: 'account.openedAt.display' },
            { date: formatDate(summary.openedAt, intl.locale) },
          )}
        </Text>
      ) : null}
      {pocket.currentLine}
      {value ? valueFeedback : null}
      {archived ? (
        <ArchivedBanner
          archivedAt={summary.archivedAt}
          disabled={!online || archiveWrite.isPending}
          onRestore={() => archiveOrRestore(true)}
        />
      ) : null}
      {!liabilityInAside ? (
        <LiabilityDetail account={summary} onTransaction={onRepaymentTransaction} />
      ) : null}
      {depotPage ? (
        <DepotTabs
          selected={tab}
          onSelect={setTab}
          activityRef={activityTab}
          filter={positionFilter}
          onFilter={setPositionFilter}
        />
      ) : summary.holdsPositions ? (
        <ChipGroup
          options={[
            { value: 'positions', label: intl.formatMessage({ id: 'account.positions' }) },
            { value: 'activity', label: intl.formatMessage({ id: 'account.activity' }) },
          ]}
          selected={[tab]}
          onSelect={(next) => setTab(next === 'positions' ? 'positions' : 'activity')}
        />
      ) : null}
      {showingPositions ? (
        positions.isPending ? (
          <LoadingSkeleton count={3} />
        ) : inlineError(positions.error) ? (
          <ErrorBanner error={positions.error} onRetry={() => void positions.refetch()} />
        ) : positions.data?.positions.length && depotPage ? (
          <>
            {weighed && inlineError(weighedPositions.error) ? (
              <ErrorBanner
                error={weighedPositions.error}
                message={intl.formatMessage({
                  id: weights ? 'positionDetail.refreshFailed' : 'depot.weightFailed',
                })}
                onRetry={() => void weighedPositions.refetch()}
              />
            ) : null}
            <DepotPositionsTable
              data={positions.data}
              accountName={summary.name}
              cash={cash}
              weights={weights}
              filter={positionFilter}
              positionHref={archived ? undefined : positionHref}
            />
          </>
        ) : positions.data?.positions.length ? (
          <PositionView
            positions={positions.data.positions}
            currency={positions.data.currency}
            accountName={summary.name}
            asOf={positions.data.asOf}
            positionHref={archived ? undefined : positionHref}
          />
        ) : positions.data ? (
          <EmptyState title={intl.formatMessage({ id: 'account.noPositions' })} />
        ) : null
      ) : !hasLedger ? (
        <EmptyState
          title={valueBasisExplanation(value?.valueBasis, intl)}
          description={
            value
              ? intl.formatMessage(
                  { id: 'account.asOf' },
                  { date: formatDate(value.asOf, intl.locale) },
                )
              : undefined
          }
        />
      ) : (
        <>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: Spacing.two,
            }}
          >
            <ChipGroup
              label={intl.formatMessage({ id: 'account.filter' })}
              options={[
                { value: 'all', label: intl.formatMessage({ id: 'account.all' }) },
                ...(countValue > 0
                  ? [
                      {
                        value: 'uncategorized',
                        label: intl.formatMessage(
                          { id: 'account.uncategorized' },
                          { count: countValue },
                        ),
                      },
                    ]
                  : []),
              ]}
              selected={[uncategorized ? 'uncategorized' : 'all']}
              onSelect={(next) => changeActivityView(next === 'uncategorized', sort)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityHint={intl.formatMessage({ id: 'account.sort' })}
              onPress={() => setDialog('sort')}
              style={{
                minHeight: 44,
                flexDirection: 'row',
                alignItems: 'center',
                gap: Spacing.one,
                marginLeft: 'auto',
              }}
            >
              <Text style={{ ...TypeScale.labelSmall, color: theme.brandLink }}>
                {intl.formatMessage({ id: sortMessageId(sort) })}
              </Text>
              <Icon name="chevron-down" size={16} color={theme.brandLink} />
            </Pressable>
          </View>
          {countValue > 0 ? (
            <Banner tone="warning" testID="account-needs-category" style={{ alignItems: 'center' }}>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: Spacing.two,
                }}
              >
                <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 160 }}>
                  <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
                    {intl.formatMessage({ id: 'account.needsCategory' }, { count: countValue })}
                  </Text>
                  <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
                    {intl.formatMessage({ id: 'account.needsCategoryNote' })}
                  </Text>
                </View>
                <ActionButton
                  variant="secondary"
                  label={intl.formatMessage({ id: 'account.review' })}
                  onPress={() => changeActivityView(true, sort)}
                />
              </View>
            </Banner>
          ) : null}
          {inlineError(count.error) ? (
            <ErrorBanner error={count.error} onRetry={() => void count.refetch()} />
          ) : null}
          {inlineError(categories.error) ? (
            <ErrorBanner error={categories.error} onRetry={() => void categories.refetch()} />
          ) : null}
          {transactions.isPending && !transactions.data ? <LoadingSkeleton count={5} /> : null}
          {firstPageFailed && inlineError(transactions.error) ? (
            // Keep previously loaded rows visible, but do not silently hide a failed refresh.
            <ErrorBanner error={transactions.error} onRetry={() => void transactions.refetch()} />
          ) : null}
          {records.length === 0 && transactions.isSuccess ? (
            uncategorized ? (
              <EmptyState
                title={intl.formatMessage({ id: 'account.noUncategorized' })}
                actionLabel={intl.formatMessage({ id: 'account.showAll' })}
                onAction={() => changeActivityView(false, sort)}
              />
            ) : (
              <EmptyState
                title={intl.formatMessage({ id: 'account.noTransactions' })}
                description={intl.formatMessage({ id: 'account.importHint' })}
                actionLabel={
                  archived || !online ? undefined : intl.formatMessage({ id: 'account.import' })
                }
                onAction={archived || !online ? undefined : onImport}
              />
            )
          ) : null}
        </>
      )}
      {depotPage && showingPositions ? (
        // W03: side by side, and below each other beside an open transaction.
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            gap: 20,
          }}
        >
          {hasLedger ? (
            <View style={{ flexGrow: 3, flexShrink: 1, flexBasis: 420, minWidth: 0 }}>
              <DepotRecentActivity
                activity={recentActivity}
                error={inlineError(recentActivity.error)}
                onAll={() => {
                  setTab('activity');
                  // The pressed button goes away with the positions.
                  moveAccessibilityFocus(activityTab.current);
                }}
              />
            </View>
          ) : null}
          {weighed && showsAllocation(allocation, inlineError(allocation.error)) ? (
            <View style={{ flexGrow: 2, flexShrink: 1, flexBasis: 320, minWidth: 0 }}>
              <AllocationCard query={allocation} error={inlineError(allocation.error)} />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
  // A cached first page can remain visible after a paused or failed refresh.
  const canFetchNextPage =
    transactions.hasNextPage && transactions.fetchStatus === 'idle' && !transactions.isRefetchError;
  const fetchNextPage = () => {
    if (canFetchNextPage) void transactions.fetchNextPage({ cancelRefetch: false });
  };
  const onEndReached =
    showingTransactions && canFetchNextPage && !transactions.isFetchNextPageError
      ? fetchNextPage
      : undefined;
  const accountFooter = showingTransactions ? (
    <View style={{ gap: Spacing.three }}>
      {records.length ? (
        <Text accessibilityLiveRegion="polite" style={{ color: theme.textSecondary }}>
          {intl.formatMessage({ id: 'account.showing' }, { shown: records.length, total })}
        </Text>
      ) : null}
      {transactions.isFetchNextPageError ? (
        <ErrorBanner error={transactions.error} onRetry={fetchNextPage} />
      ) : null}
      {transactions.hasNextPage && !transactions.isFetchNextPageError ? (
        <ActionButton
          variant="secondary"
          disabled={!canFetchNextPage}
          label={intl.formatMessage({ id: 'account.loadMore' })}
          onPress={() => {
            if (canFetchNextPage) rowFocus.beforeLoadMore(recordIds);
            fetchNextPage();
          }}
        />
      ) : null}
      {transactions.isFetchingNextPage ? <ActivityIndicator /> : null}
    </View>
  ) : null;

  return (
    <View testID="account-detail" style={{ flex: 1, gap: Spacing.three }}>
      {Platform.OS === 'web' ? (
        <>
          {accountHeader}
          {showingTransactions ? (
            <TransactionResults
              transactions={readableTransactions ? records : []}
              selectedTransactionId={selectedTransactionId}
              context={context}
              byDate={sort.startsWith('bookingDate')}
              onOpen={onTransaction}
              onCategory={openCategoryPicker}
              onActions={(target) => setActionRowId(target.id)}
              onEndReached={onEndReached}
            />
          ) : null}
          {accountFooter}
        </>
      ) : (
        <TransactionResults
          transactions={readableTransactions ? records : []}
          selectedTransactionId={selectedTransactionId}
          context={context}
          byDate={sort.startsWith('bookingDate')}
          onOpen={onTransaction}
          onCategory={openCategoryPicker}
          onActions={(target) => setActionRowId(target.id)}
          onEndReached={onEndReached}
          listHeader={accountHeader}
          listFooter={accountFooter}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      )}
      <ActionsDialog
        visible={dialog === 'actions'}
        archived={archived}
        online={online}
        onClose={() => setDialog(null)}
        onImport={() => {
          if (!online || archived) return;
          setDialog(null);
          onImport();
        }}
        onArchive={() => setDialog('archive')}
        onEditOpeningDate={() => {
          setWriteError(null);
          openingDateWrite.reset();
          setOpeningDateDraft({ account: summary, openedAt: summary.openedAt ?? null });
          setDialog('openingDate');
        }}
        pocketAction={pocket.trigger(() => setDialog(null))}
      />
      {pocket.dialog}
      <SortDialog
        visible={dialog === 'sort'}
        sort={sort}
        onClose={() => setDialog(null)}
        onSort={(next) => {
          changeActivityView(uncategorized, next);
          setDialog(null);
        }}
      />
      <TransactionActionsDialog
        visible={!!actionRow}
        onClose={() => setActionRowId(null)}
        onDismiss={() => {
          const action = deferredRowAction.current;
          deferredRowAction.current = null;
          if (readableTransactions) action?.();
        }}
        onDetails={
          actionRow && onTransaction
            ? () => afterRowActions(() => onTransaction(actionRow.id))
            : undefined
        }
        onCategory={
          actionRow && actionView?.canCategorize
            ? () => afterRowActions(() => openCategoryPicker(actionRow))
            : undefined
        }
        categoryDisabled={locked}
        onCopy={
          purpose
            ? () => {
                setActionRowId(null);
                void copyTransactionPurpose(purpose);
              }
            : undefined
        }
      />
      <CategoryPickerDialog
        visible={categoryTarget !== null}
        categories={categories.data ?? []}
        disabled={locked}
        selectedCategoryId={pendingCategoryId}
        onClose={() => {
          setPendingCategoryId(null);
          setCategoryTarget(null);
        }}
        onPick={changeCategory}
        onDismiss={rowFocus.dialogDismissed}
      />
      <ArchiveDialog
        visible={dialog === 'archive'}
        name={summary.name}
        disabled={!online || archiveWrite.isPending}
        onClose={() => setDialog(null)}
        onConfirm={() => archiveOrRestore(false)}
      />
      <ValueExplanationSheet
        visible={dialog === 'value'}
        summary={summary}
        value={value}
        onClose={() => setDialog(null)}
      />
      {openingDateDraft && (
        <Dialog
          visible={dialog === 'openingDate' && !conflict.conflicted}
          title={intl.formatMessage({ id: 'account.openedAt.edit' })}
          closeDisabled={openingDateWrite.isPending || reloadingConflict}
          onClose={() => {
            setDialog(null);
            setOpeningDateDraft(null);
            setWriteError(null);
            retryWrite.current = null;
            setOpeningDateReloadError(null);
          }}
        >
          <DateField
            label={intl.formatMessage({ id: 'account.openedAt.optional' })}
            value={openingDateDraft.openedAt}
            onChange={changeOpeningDate}
            onClear={() => changeOpeningDate(null)}
            hint={intl.formatMessage({ id: 'account.openedAt.hint' })}
            maximumDate={today}
            disabled={openingDateWrite.isPending || reloadingConflict}
            error={
              openingDateInvalid
                ? intl.formatMessage({ id: 'account.openedAt.invalid' })
                : undefined
            }
          />
          {openingDateReloadError ? (
            <ErrorBanner
              error={openingDateReloadError.error}
              onRetry={online ? () => void reviewOpeningDateConflict() : undefined}
            />
          ) : null}
          {writeError && !openingDateRejected ? <ErrorBanner error={writeError} /> : null}
          {!online ? (
            <Text accessibilityRole="alert" style={{ color: theme.statusWarning }}>
              {intl.formatMessage({ id: 'addFlow.offline' })}
            </Text>
          ) : null}
          <ActionButton
            label={intl.formatMessage({ id: 'account.openedAt.save' })}
            disabled={
              !online ||
              openingDateWrite.isPending ||
              openingDateNeedsReload ||
              openingDateDraft.openedAt === (openingDateDraft.account.openedAt ?? null) ||
              openingDateInFuture
            }
            onPress={saveOpeningDate}
          />
        </Dialog>
      )}
      <ConflictDialog
        visible={conflict.conflicted}
        onClose={() => {
          conflict.dismiss();
          setCategoryTarget(null);
          setPendingCategoryId(null);
          setReloadingConflict(false);
          if (dialog === 'openingDate') {
            setDialog(null);
            setOpeningDateDraft(null);
          }
        }}
        onDiscard={() => {
          conflict.dismiss();
          setCategoryTarget(null);
          setPendingCategoryId(null);
          setReloadingConflict(false);
          setDialog(null);
          setOpeningDateDraft(null);
        }}
        onReview={() => {
          if (dialog === 'openingDate') {
            void reviewOpeningDateConflict();
            return;
          }
          conflict.dismiss();
          setReloadingConflict(true);
          void (async () => {
            try {
              if (categoryTarget) await reloadTransactionVersion(categoryTarget.id);
              else await reloadAccountVersion();
              await invalidateFinancialData(client);
            } catch (error) {
              if (isNotFound(error)) {
                showToast('account.notFound');
                onBack();
              } else {
                setWriteError(error);
              }
            } finally {
              setReloadingConflict(false);
            }
          })();
        }}
      />
    </View>
  );
}
