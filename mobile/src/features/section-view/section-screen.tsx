import { useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, RefreshControl, Text, useWindowDimensions, View } from 'react-native';

import {
  useDataChecks,
  useNetWorth,
  useNetWorthHistory,
  usePortfolios,
  useSectionAccounts,
  useSectionActivity,
  useWorkspace,
  type NetWorthSection,
} from '@/api/queries/resources';
import {
  ChipGroup,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  OfflineBanner,
  RefreshingIndicator,
} from '@/components/shared';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { isAccessFailure } from '@/features/account-detail/access';
import { TransactionDays } from '@/features/account-detail/transaction-days';
import { TransactionResults } from '@/features/account-detail/transaction-results';
import { DataChecksButton } from '@/features/data-checks/data-checks-button';
import type { CheckFix } from '@/features/data-checks/model';
import { InfoText, msg } from '@/features/overview/overview-text';
import { sectionLabelKey } from '@/features/overview/section-tiles';
import type { PortfolioListItem } from '@/features/portfolio-view/model';
import { layoutFor } from '@/features/shell/navigation';
import { DETAIL_PANEL_WIDTH, ShellScreen } from '@/features/shell/screen';
import { ScreenHeader } from '@/features/shell/screen-header';
import { GlobalImportAction } from '@/features/statement-import/import-action';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { SectionAccounts } from './accounts';
import { SectionChecksCard } from './checks-card';
import { orderAccounts, sectionChecks, type AccountSort } from './model';
import { AccountSortControl } from './sort-control';
import { SectionTotalCard } from './total-card';
import { useSectionRows } from './use-section-rows';

/** W15's right column, only where the five columns still fit beside it (as W16). */
const RAIL_MIN_WINDOW_WIDTH = 1340;

/** Cached figures must not stay on screen once the server refuses them. */
export function readable<T>(query: { data: T | undefined; error: unknown }): T | undefined {
  return isAccessFailure(query.error) ? undefined : query.data;
}

export type SectionScreenProps = {
  section: NetWorthSection;
  /** The Overview's currency; the workspace currency without one. */
  currency?: string;
  onBack: () => void;
  onAccount: (accountId: string) => void;
  onTransaction: (accountId: string, transactionId: string) => void;
  onAllActivity: () => void;
  /** Without an ID there is no portfolio yet: add one first. */
  onAddAccount: (portfolioId?: string) => void;
  onImport: () => void;
  onDataChecks: () => void;
  onFix: (fix: CheckFix) => void;
};

/** S9 (M26, W15): one section of the net worth across every portfolio. */
export function SectionScreen({
  section,
  currency: chosenCurrency,
  onBack,
  onAccount,
  onTransaction,
  onAllActivity,
  onAddAccount,
  onImport,
  onDataChecks,
  onFix,
}: SectionScreenProps) {
  const intl = useIntl();
  const online = useOnline();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && layoutFor(width) === 'desktop';
  const [sort, setSort] = useState<AccountSort>('value');

  const workspace = useWorkspace();
  const currency = chosenCurrency ?? workspace.data?.currency;
  const ready = { enabled: currency !== undefined };
  const netWorth = useNetWorth(currency, ready);
  // W15 draws no change, so the desktop does not ask for it.
  const history = useNetWorthHistory(currency, '1M', !desktop);
  const accounts = useSectionAccounts(section, currency, ready);
  const portfolios = usePortfolios();
  const activity = useSectionActivity(section);
  const checks = useDataChecks();

  const figures = readable(netWorth);
  const total = figures?.sections.find((item) => item.section === section);
  const rows = readable(accounts);
  const bookings = readable(activity)?.content ?? [];
  const { context, categories } = useSectionRows(bookings, rows);
  const openChecks = sectionChecks(readable(checks)?.open ?? [], section, rows ?? []);

  const results = [
    workspace,
    netWorth,
    accounts,
    portfolios,
    activity,
    checks,
    categories,
    ...(desktop ? [] : [history]),
  ];
  const refreshing = results.some(({ isRefetching }) => isRefetching);
  const refresh = () => void Promise.allSettled(results.map((result) => result.refetch()));
  // Offline, the banner dates the oldest figure shown.
  const loadedAt = [netWorth, accounts, activity]
    .map(({ dataUpdatedAt }) => dataUpdatedAt)
    .filter((at) => at > 0);

  const title = msg(intl, sectionLabelKey(section));
  const overview = msg(intl, 'nav.overview');
  const empty = rows?.length === 0;
  // A property or a pension has no bookings at all: no heading above nothing.
  const showActivity =
    !empty && (bookings.length > 0 || !rows || rows.some(({ hasTransactions }) => hasTransactions));
  const openTransaction = (id: string) => {
    const booking = bookings.find((row) => row.id === id);
    if (booking) onTransaction(booking.accountId, id);
  };

  const checksCard =
    desktop && openChecks.length > 0 ? (
      <SectionChecksCard checks={openChecks} onFix={onFix} onShowAll={onDataChecks} />
    ) : null;
  const rail = checksCard !== null && width >= RAIL_MIN_WINDOW_WIDTH;

  return (
    <ShellScreen
      wide={rail}
      refreshControl={
        Platform.OS === 'web' ? undefined : (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        )
      }
    >
      <ScreenHeader
        title={title}
        context={desktop ? title : overview}
        trail={desktop ? [{ label: workspace.data?.name ?? overview, onPress: onBack }] : undefined}
        back={desktop ? undefined : { label: msg(intl, 'ui.back'), onPress: onBack }}
        actions={
          desktop ? (
            <>
              <GlobalImportAction onImport={onImport} />
              <DataChecksButton onPress={onDataChecks} />
            </>
          ) : undefined
        }
      />
      {!online ? (
        <OfflineBanner
          lastUpdated={
            loadedAt.length > 0 ? new Date(Math.min(...loadedAt)).toISOString() : undefined
          }
        />
      ) : null}
      <RefreshingIndicator active={refreshing} />
      {[workspace, netWorth].map((query, index) =>
        query.isError ? (
          <ErrorBanner key={index} error={query.error} onRetry={() => void query.refetch()} />
        ) : null,
      )}
      <WithRail rail={rail ? checksCard : null}>
        {netWorth.isPending && !workspace.isError ? <LoadingSkeleton count={2} /> : null}
        {total && figures ? (
          <SectionTotalCard
            title={title}
            total={total}
            netWorth={figures}
            history={desktop ? undefined : readable(history)}
            accounts={rows ?? []}
            desktop={desktop}
          />
        ) : null}
        {rail ? null : checksCard}
        {desktop && checks.isError ? (
          <ErrorBanner error={checks.error} onRetry={() => void checks.refetch()} />
        ) : null}
        {empty ? (
          <NoAccounts
            portfolios={readable(portfolios)}
            online={online}
            onAddAccount={onAddAccount}
          />
        ) : (
          <View style={{ gap: Spacing.two }}>
            <BlockHeading
              action={
                !desktop && rows && rows.length > 1 ? (
                  <AccountSortControl sort={sort} onSort={setSort} />
                ) : undefined
              }
            >
              {msg(intl, 'section.accounts')}
            </BlockHeading>
            {accounts.isPending && !workspace.isError ? <LoadingSkeleton count={3} /> : null}
            {accounts.isError ? (
              <ErrorBanner error={accounts.error} onRetry={() => void accounts.refetch()} />
            ) : null}
            {rows ? (
              <SectionAccounts
                accounts={orderAccounts(rows, desktop ? 'value' : sort, intl.locale)}
                portfolios={readable(portfolios) ?? []}
                title={title}
                onAccount={onAccount}
              />
            ) : null}
          </View>
        )}
        {showActivity ? (
          <View>
            <BlockHeading
              action={
                bookings.length > 0 ? <SeeAll section={title} onPress={onAllActivity} /> : undefined
              }
            >
              {msg(intl, 'section.activity')}
            </BlockHeading>
            {activity.isPending ? <LoadingSkeleton count={3} /> : null}
            {activity.isError ? (
              <ErrorBanner error={activity.error} onRetry={() => void activity.refetch()} />
            ) : null}
            {activity.isSuccess && bookings.length === 0 ? (
              <InfoText>{msg(intl, 'account.noTransactions')}</InfoText>
            ) : null}
            {Platform.OS === 'web' ? (
              <TransactionResults
                transactions={bookings}
                context={context}
                byDate
                onOpen={openTransaction}
              />
            ) : (
              <TransactionDays transactions={bookings} context={context} onOpen={openTransaction} />
            )}
          </View>
        ) : null}
      </WithRail>
    </ShellScreen>
  );
}

/** W15: the content with the right column beside it, when there is one. */
function WithRail({ rail, children }: { rail: ReactNode; children: ReactNode }) {
  if (rail === null) return <>{children}</>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.four }}>
      <View style={{ flex: 1, minWidth: 0, gap: 20 }}>{children}</View>
      <View
        role="complementary"
        testID="section-rail"
        style={{ width: DETAIL_PANEL_WIDTH, flexShrink: 0 }}
      >
        {rail}
      </View>
    </View>
  );
}

/** "ACCOUNTS" above its card, with the sort menu or "See all" on the right. */
function BlockHeading({ children, action }: { children: string; action?: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={{
        // Only an action needs the touch height; alone, the label stays close to its card.
        ...(action ? { minHeight: TouchTarget } : { paddingVertical: Spacing.two }),
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        columnGap: Spacing.two,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{
          ...TypeScale.overline,
          color: theme.textSecondary,
          textTransform: 'uppercase',
          flexShrink: 1,
        }}
      >
        {children}
      </Text>
      {action}
    </View>
  );
}

function SeeAll({ section, onPress }: { section: string; onPress: () => void }) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={msg(intl, 'section.activity.allOf', { section })}
      onPress={onPress}
      style={{ minHeight: TouchTarget, justifyContent: 'center' }}
    >
      <Text style={{ ...TypeScale.labelSmall, color: theme.brandLink }}>
        {msg(intl, 'section.activity.all')}
      </Text>
    </Pressable>
  );
}

/** A deep link to a section whose last account is gone. An account needs a portfolio to go to. */
function NoAccounts({
  portfolios,
  online,
  onAddAccount,
}: {
  portfolios: readonly PortfolioListItem[] | undefined;
  online: boolean;
  onAddAccount: (portfolioId?: string) => void;
}) {
  const intl = useIntl();
  const [choosing, setChoosing] = useState(false);
  const add = () => {
    if (portfolios && portfolios.length > 1) setChoosing(true);
    else onAddAccount(portfolios?.[0]?.id);
  };
  return (
    <View style={{ gap: Spacing.three }}>
      <EmptyState
        title={msg(intl, 'section.empty')}
        actionLabel={msg(intl, 'section.addAccount')}
        onAction={online && portfolios && !choosing ? add : undefined}
      />
      {choosing ? (
        <>
          <InfoText>{msg(intl, 'section.empty.portfolio')}</InfoText>
          <ChipGroup
            label={msg(intl, 'section.empty.portfolio')}
            options={(portfolios ?? []).map(({ id, name }) => ({ value: id, label: name }))}
            selected={[]}
            onSelect={onAddAccount}
            disabled={!online}
          />
        </>
      ) : null}
    </View>
  );
}
