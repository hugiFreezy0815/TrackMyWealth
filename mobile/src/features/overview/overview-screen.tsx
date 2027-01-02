import { useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  useAccounts,
  useCashFlow,
  useDataChecks,
  useNetWorth,
  useNetWorthHistory,
  usePortfolioHistories,
  usePortfolios,
  useWorkspace,
  type NetWorthSection,
} from '@/api/queries/resources';
import {
  Banner,
  ErrorBanner,
  IconButton,
  LoadingSkeleton,
  OfflineBanner,
} from '@/components/shared';
import { Spacing } from '@/constants/theme';
import { formatDate } from '@/format/date';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';
import { affectingTotal } from '@/features/data-checks/model';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { ScreenHeader } from '@/features/shell/screen-header';
import {
  HistoryChange,
  HistoryPanel,
  PeriodSwitch,
  historyForDisplay,
} from '@/features/value-history/history-panel';
import { useHistoryPeriod } from '@/features/value-history/period';
import { changeIsUncertain } from '@/features/value-history/warnings';
import { CashFlowCard } from './cash-flow-card';
import { CompositionCard } from './composition-card';
import { CurrencyScope } from './currency-scope';
import { DataStatusBanner } from './data-status-banner';
import { ExplanationSheet } from './explanation-sheet';
import { FirstRun } from './first-run';
import {
  PORTFOLIO_LIST_PERIOD,
  isFirstRunEmpty,
  monthKey,
  portfolioReturn,
  scopeCurrencies,
} from './overview-model';
import { InfoText, SectionHeading, greeting, msg } from './overview-text';
import { PortfoliosView } from './portfolios-view';
import { SectionTiles } from './section-tiles';
import { StatusPill } from './status-pill';
import { TabStrip } from './tab-strip';
import { AssetsLiabilitiesCard, NetWorthCard, type FinancialPart } from './totals-cards';

export type OverviewScreenProps = {
  onAddPortfolio: () => void;
  onReviewChecks: () => void;
  onPortfolio?: (portfolioId: string) => void;
  missingPortfolioNotice?: boolean;
  /** Opens Investments for the Depot tile, in the scope currency the tile shows. */
  onInvestments?: (currency: string) => void;
  /** Opens the Section view (S9) of any other tile. */
  onSection?: (section: NetWorthSection, currency: string) => void;
  /** Global header actions, e.g. Import. */
  actions?: ReactNode;
};

/** S1 web layout (W01): the desktop cards from 1024 px, the 360 px right column once it fits. */
export const DESKTOP_BREAKPOINT = 1024;
const COLUMNS_BREAKPOINT = 1280;
const RIGHT_COLUMN_WIDTH = 360;

function Columns({ main, side, testID }: { main: ReactNode; side: ReactNode; testID: string }) {
  return (
    <View
      testID={testID}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.four }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.compact }}>{main}</View>
      <View testID={testID + '-side'} style={{ width: RIGHT_COLUMN_WIDTH, gap: Spacing.three }}>
        {side}
      </View>
    </View>
  );
}

/** US-01-15 / S1: independent TanStack queries, no financial arithmetic in the UI. */
export function OverviewScreen({
  onAddPortfolio,
  onReviewChecks,
  onPortfolio,
  missingPortfolioNotice = false,
  onInvestments,
  onSection,
  actions,
}: OverviewScreenProps) {
  const intl = useIntl();
  const theme = useTheme();
  const { width, fontScale } = useWindowDimensions();
  // Large text needs the room of the narrower layout, as browser zoom does.
  const layoutWidth = width / Math.max(1, fontScale || 1);
  const desktop = layoutWidth >= DESKTOP_BREAKPOINT;
  const columns = layoutWidth >= COLUMNS_BREAKPOINT;
  const online = useOnline();
  const [selectedCurrency, selectCurrency] = useState<string | null>(null);
  const [dismissMissing, setDismissMissing] = useState(false);
  const [explanation, setExplanation] = useState<FinancialPart | null>(null);
  const hidden = useAmountsHidden();
  // Recomputed on every render, so a session that crosses a month boundary asks for the new month.
  const month = monthKey(new Date());
  const workspace = useWorkspace();
  const portfolios = usePortfolios();
  // The scope currency defaults to the workspace currency: wait for it instead of firing a
  // currency-less request that would be refetched (under another key) a moment later.
  const currency = selectedCurrency ?? workspace.data?.currency;
  const netWorth = useNetWorth(currency, { enabled: currency !== undefined });
  const checks = useDataChecks();
  // Nothing here shows it: S3 falls back to this list while its own request fails (offline).
  const accounts = useAccounts();
  const cashFlow = useCashFlow(month, currency, { enabled: currency !== undefined });
  const portfolioItems = portfolios.data ?? [];
  const affecting = affectingTotal(checks.data?.open ?? []).length;
  const firstRun = Boolean(
    portfolios.isSuccess &&
    netWorth.isSuccess &&
    netWorth.data &&
    isFirstRunEmpty(portfolioItems, netWorth.data),
  );
  const includeFiveYears = Platform.OS === 'web' && desktop;
  const period = useHistoryPeriod(includeFiveYears);
  const showHistory =
    !firstRun &&
    Boolean(currency && netWorth.data && (netWorth.data.accounts.length || !portfolios.isPending));
  const history = useNetWorthHistory(currency, period, showHistory);
  const displayedHistory = historyForDisplay(history, period, online, includeFiveYears);
  const historyInScope = displayedHistory?.currency === currency ? displayedHistory : undefined;
  const shownPeriod = historyInScope?.period ?? period;
  // The list carries the one-month return; other periods come from each portfolio's own history.
  const historyIds =
    firstRun || shownPeriod === PORTFOLIO_LIST_PERIOD ? [] : portfolioItems.map(({ id }) => id);
  const portfolioHistories = usePortfolioHistories(historyIds, shownPeriod);
  const returns = Object.fromEntries(
    portfolioItems.map((item, index) => [
      item.id,
      portfolioReturn(item, shownPeriod, portfolioHistories[index]?.data),
    ]),
  );
  const results = [
    workspace,
    portfolios,
    netWorth,
    checks,
    accounts,
    cashFlow,
    ...(showHistory ? [history] : []),
    ...portfolioHistories,
  ];
  const refreshing = results.some((result) => result.isRefetching);
  const refresh = () => {
    void Promise.allSettled(results.map((result) => result.refetch()));
  };
  const noAccounts =
    portfolioItems.length > 0 &&
    portfolioItems.every((portfolio) => portfolio.activeAccountCount === 0);
  // A disabled query stays pending; with the workspace failed, its own banner offers the retry.
  const waitingFor = (query: { isPending: boolean }) => query.isPending && !workspace.isError;

  const asOf = netWorth.data ? (
    <StatusPill
      tone="date"
      label={msg(intl, 'overview.asOf', { date: formatDate(netWorth.data.asOf, intl.locale) })}
    />
  ) : null;
  const scope = workspace.data ? (
    <CurrencyScope
      currency={currency ?? workspace.data.currency}
      choices={scopeCurrencies(workspace.data.currency)}
      choose={selectCurrency}
      intl={intl}
    />
  ) : null;
  const notice = affecting ? (
    <DataStatusBanner count={affecting} intl={intl} onReview={onReviewChecks} />
  ) : null;
  // W01 draws the notice inside the net-worth card; without that card it stays on its own.
  const noticeInCard = desktop && !firstRun && netWorth.data !== undefined;

  const netWorthPart = (
    <>
      {waitingFor(netWorth) ? <LoadingSkeleton count={4} height={28} /> : null}
      {netWorth.isError ? (
        <ErrorBanner error={netWorth.error} onRetry={() => void netWorth.refetch()} />
      ) : null}
      {netWorth.data ? (
        <NetWorthCard
          data={netWorth.data}
          hidden={hidden}
          explain={setExplanation}
          intl={intl}
          history={showHistory ? historyInScope : undefined}
          change={showHistory ? <HistoryChange data={historyInScope} hidden={hidden} /> : undefined}
          desktop={
            desktop
              ? {
                  notice,
                  asOf,
                  periodSwitch: showHistory ? (
                    <PeriodSwitch period={period} includeFiveYears={includeFiveYears} />
                  ) : null,
                }
              : undefined
          }
        >
          {showHistory ? (
            <HistoryPanel
              query={history}
              data={historyInScope}
              online={online}
              period={period}
              hidden={hidden}
              axes={desktop}
              periodSwitch={!desktop}
            />
          ) : null}
        </NetWorthCard>
      ) : null}
      {netWorth.data && noAccounts ? <InfoText>{msg(intl, 'overview.noAccounts')}</InfoText> : null}
    </>
  );
  const assetsPart = netWorth.data ? (
    <AssetsLiabilitiesCard
      data={netWorth.data}
      hidden={hidden}
      explain={setExplanation}
      intl={intl}
      titled={desktop}
    />
  ) : null;
  const composition = netWorth.data?.composition;
  const compositionPart =
    Platform.OS === 'web' && desktop && composition && netWorth.data ? (
      <CompositionCard
        data={composition}
        currency={netWorth.data.currency}
        hidden={hidden}
        intl={intl}
      />
    ) : null;
  const tilesPart = netWorth.data ? (
    <SectionTiles
      onInvestments={onInvestments}
      onSection={onSection}
      data={netWorth.data}
      hidden={hidden}
      intl={intl}
      changes={historyInScope?.sections}
      changePeriod={historyInScope?.period}
      changeUncertain={changeIsUncertain(historyInScope?.warningCodes ?? [])}
    />
  ) : null;
  const portfoliosPart = (
    <View style={{ gap: Spacing.compact }}>
      <SectionHeading>{msg(intl, 'overview.portfolios')}</SectionHeading>
      {portfolios.isPending ? <LoadingSkeleton count={3} /> : null}
      {portfolios.isError ? (
        <ErrorBanner error={portfolios.error} onRetry={() => void portfolios.refetch()} />
      ) : null}
      {portfolios.data ? (
        <PortfoliosView
          items={portfolioItems}
          period={shownPeriod}
          returns={returns}
          hidden={hidden}
          intl={intl}
          onPortfolio={onPortfolio}
        />
      ) : null}
    </View>
  );
  const cashFlowPart = (
    <>
      {waitingFor(cashFlow) ? <LoadingSkeleton count={3} /> : null}
      {cashFlow.isError ? (
        <ErrorBanner error={cashFlow.error} onRetry={() => void cashFlow.refetch()} />
      ) : null}
      {cashFlow.data && currency ? (
        <CashFlowCard
          data={cashFlow.data}
          intl={intl}
          currency={currency}
          hidden={hidden}
          desktop={desktop}
        />
      ) : null}
    </>
  );

  return (
    <ScrollView
      testID="overview-screen"
      style={{ flex: 1, backgroundColor: theme.bgCanvas }}
      contentContainerStyle={{
        paddingBottom: Spacing.three,
        gap: desktop ? Spacing.four : Spacing.three,
      }}
      refreshControl={
        Platform.OS === 'web' ? undefined : (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        )
      }
    >
      <ScreenHeader
        title={msg(intl, 'nav.overview')}
        context={greeting(intl)}
        // The eye is in the net-worth card (M03); the header keeps it while that card is missing.
        privacyToggle={!netWorth.data}
        actions={
          <>
            {desktop ? scope : null}
            {Platform.OS === 'web' ? (
              <IconButton icon="refresh" label={msg(intl, 'overview.refresh')} onPress={refresh} />
            ) : null}
            {actions}
          </>
        }
      />
      {missingPortfolioNotice && !dismissMissing ? (
        <Banner tone="warning" accessibilityRole="alert">
          <Text style={{ color: theme.textPrimary }}>{msg(intl, 'portfolio.missing')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDismissMissing(true)}
            style={{ minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' }}
          >
            <Text style={{ color: theme.brandLink }}>{msg(intl, 'ui.close')}</Text>
          </Pressable>
        </Banner>
      ) : null}
      {!online ? (
        <OfflineBanner
          lastUpdated={
            netWorth.dataUpdatedAt ? new Date(netWorth.dataUpdatedAt).toISOString() : undefined
          }
        />
      ) : null}
      {workspace.isPending ? <LoadingSkeleton count={1} /> : null}
      {workspace.isError ? (
        <ErrorBanner error={workspace.error} onRetry={() => void workspace.refetch()} />
      ) : null}
      {workspace.data ? (
        <TabStrip
          name={workspace.data.name}
          intl={intl}
          offline={!online}
          onAddPortfolio={onAddPortfolio}
          portfolios={portfolioItems}
          onPortfolio={onPortfolio}
        />
      ) : null}
      {!desktop && (scope || asOf) ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: Spacing.two,
          }}
        >
          {scope}
          {asOf}
        </View>
      ) : null}
      {checks.isError ? (
        <ErrorBanner error={checks.error} onRetry={() => void checks.refetch()} />
      ) : null}
      {noticeInCard ? null : notice}
      {firstRun ? (
        <FirstRun intl={intl} offline={!online} onAddPortfolio={onAddPortfolio} />
      ) : columns ? (
        <>
          <Columns
            testID="overview-columns"
            main={netWorthPart}
            side={
              <>
                {assetsPart}
                {compositionPart}
              </>
            }
          />
          {tilesPart}
          <Columns testID="overview-lists" main={portfoliosPart} side={cashFlowPart} />
        </>
      ) : (
        <>
          {netWorthPart}
          {assetsPart}
          {compositionPart}
          {tilesPart}
          {portfoliosPart}
          {cashFlowPart}
        </>
      )}
      <ExplanationSheet
        part={explanation}
        data={netWorth.data}
        history={showHistory ? historyInScope : undefined}
        hidden={hidden}
        close={() => setExplanation(null)}
        intl={intl}
      />
    </ScrollView>
  );
}
