import { useIntl } from 'react-intl';
import { Platform, Text, useWindowDimensions, View } from 'react-native';

import {
  useSectionAccounts,
  useSectionTransactions,
  useWorkspace,
  type NetWorthSection,
} from '@/api/queries/resources';
import {
  ActionButton,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  OfflineBanner,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { uniqueTransactions } from '@/features/account-detail/model';
import { TransactionResults } from '@/features/account-detail/transaction-results';
import { msg } from '@/features/overview/overview-text';
import { sectionLabelKey } from '@/features/overview/section-tiles';
import { layoutFor } from '@/features/shell/navigation';
import { ShellScreen } from '@/features/shell/screen';
import { ScreenHeader } from '@/features/shell/screen-header';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { readable } from './section-screen';
import { useSectionRows } from './use-section-rows';

/** S9 "See all": every booking of the section's accounts, newest first, in pages of 50. */
export function SectionActivityScreen({
  section,
  onBack,
  onOverview,
  onTransaction,
}: {
  section: NetWorthSection;
  /** Back to the section. */
  onBack: () => void;
  onOverview: () => void;
  onTransaction: (accountId: string, transactionId: string) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const online = useOnline();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && layoutFor(width) === 'desktop';
  const workspace = useWorkspace();
  const currency = workspace.data?.currency;
  const accounts = useSectionAccounts(section, currency, { enabled: currency !== undefined });
  const query = useSectionTransactions(section);
  const pages = readable(query)?.pages ?? [];
  const rows = uniqueTransactions(pages);
  const total = pages.at(-1)?.page.totalElements ?? 0;
  const { context } = useSectionRows(rows, readable(accounts));
  const name = msg(intl, sectionLabelKey(section));
  const title = msg(intl, 'section.activity');

  const canLoadMore = query.hasNextPage && query.fetchStatus === 'idle' && !query.isRefetchError;
  const loadMore = () => {
    if (canLoadMore) void query.fetchNextPage({ cancelRefetch: false });
  };
  const nextPageFailed = query.isFetchNextPageError;
  const open = (id: string) => {
    const row = rows.find((candidate) => candidate.id === id);
    if (row) onTransaction(row.accountId, id);
  };

  const header = (
    <View style={{ gap: Spacing.three }}>
      <ScreenHeader
        title={title}
        context={desktop ? title : name}
        trail={
          desktop
            ? [
                {
                  label: workspace.data?.name ?? msg(intl, 'nav.overview'),
                  onPress: onOverview,
                },
                { label: name, onPress: onBack },
              ]
            : undefined
        }
        back={desktop ? undefined : { label: msg(intl, 'ui.back'), onPress: onBack }}
      />
      {!online ? (
        <OfflineBanner
          lastUpdated={
            query.dataUpdatedAt ? new Date(query.dataUpdatedAt).toISOString() : undefined
          }
        />
      ) : null}
      {query.isPending ? <LoadingSkeleton count={5} /> : null}
      {query.isError && !nextPageFailed ? (
        <ErrorBanner error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && rows.length === 0 ? (
        <EmptyState title={msg(intl, 'account.noTransactions')} />
      ) : null}
    </View>
  );
  const footer =
    rows.length > 0 ? (
      <View style={{ gap: Spacing.three }}>
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}
        >
          {msg(intl, 'account.showing', { shown: rows.length, total })}
        </Text>
        {nextPageFailed ? (
          <ErrorBanner
            error={query.error}
            onRetry={() => void query.fetchNextPage({ cancelRefetch: false })}
          />
        ) : query.hasNextPage ? (
          <ActionButton
            variant="secondary"
            disabled={!canLoadMore}
            label={msg(intl, 'account.loadMore')}
            onPress={loadMore}
          />
        ) : null}
      </View>
    ) : null;
  const list = { transactions: rows, context, byDate: true, onOpen: open };

  return (
    <ShellScreen virtualizedNative>
      {Platform.OS === 'web' ? (
        <>
          {header}
          <TransactionResults {...list} />
          {footer}
        </>
      ) : (
        <TransactionResults
          {...list}
          listHeader={header}
          listFooter={footer}
          onEndReached={canLoadMore && !nextPageFailed ? loadMore : undefined}
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={() => void query.refetch()}
        />
      )}
    </ShellScreen>
  );
}
