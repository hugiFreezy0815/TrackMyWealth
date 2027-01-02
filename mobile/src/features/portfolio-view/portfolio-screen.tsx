import { useEffect, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';

import { ApiError } from '@/api/client';
import { usePortfolioHistory, usePortfolioView, usePortfolios } from '@/api/queries/resources';
import {
  ActionButton,
  EmptyState,
  ErrorBanner,
  IconButton,
  LoadingSkeleton,
  OfflineBanner,
} from '@/components/shared';
import { Spacing } from '@/constants/theme';
import { greeting, msg } from '@/features/overview/overview-text';
import { TabStrip } from '@/features/overview/tab-strip';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { ScreenHeader } from '@/features/shell/screen-header';
import { useShellIdentity } from '@/features/shell/shell-identity';
import { GlobalImportAction } from '@/features/statement-import/import-action';
import { HistoryPanel, historyForDisplay } from '@/features/value-history/history-panel';
import { useHistoryPeriod } from '@/features/value-history/period';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { DataSourceCard, PortfolioDetails } from './portfolio-details';
import { PortfolioExplanation, type Explained } from './portfolio-explanation';
import { PortfolioHeader, headerData } from './portfolio-header';
import { PortfolioSectionCard } from './portfolio-section';

/** S2 web layout (W02): the desktop cards from 1024 px, the right column once it fits. */
const DESKTOP_BREAKPOINT = 1024;
const COLUMNS_BREAKPOINT = 1280;
const SIDE_COLUMN_WIDTH = 340;

type Props = {
  portfolioId: string;
  /** False while another screen covers this one (native stack): no redirect from below it. */
  focused?: boolean;
  overviewName: string | null;
  onOverview: () => void;
  onPortfolio: (id: string) => void;
  onAddPortfolio: () => void;
  onAddAccount: (portfolioId: string) => void;
  onImport: () => void;
  onAccount: (accountId: string, tab?: 'positions') => void;
  onInvestments?: (accountId: string) => void;
  onMissing: () => void;
};

/** S2: server-ordered sections. Header survives a failed view query via the cached S1 item. */
export function PortfolioScreen({
  portfolioId,
  focused = true,
  overviewName,
  onOverview,
  onPortfolio,
  onAddPortfolio,
  onAddAccount,
  onImport,
  onAccount,
  onInvestments,
  onMissing,
}: Props) {
  const intl = useIntl();
  const identity = useShellIdentity();
  const theme = useTheme();
  const online = useOnline();
  const { width, fontScale } = useWindowDimensions();
  // Large text needs the room of the narrower layout, as browser zoom does.
  const layoutWidth = width / Math.max(1, fontScale || 1);
  const desktop = layoutWidth >= DESKTOP_BREAKPOINT;
  const columns = layoutWidth >= COLUMNS_BREAKPOINT;
  const portfolios = usePortfolios();
  const viewQuery = usePortfolioView(portfolioId);
  const view = viewQuery.data;
  const fallback = portfolios.data?.find((item) => item.id === portfolioId);
  const data = headerData(view, fallback, msg(intl, 'portfolio.unknownName'));
  const [explained, setExplained] = useState<Explained | null>(null);
  const period = useHistoryPeriod();
  const hidden = useAmountsHidden();
  // Fetched in parallel with the view; the panel renders once the view is there.
  const history = usePortfolioHistory(portfolioId, period, true);
  const displayedHistory = view ? historyForDisplay(history, period, online) : undefined;
  const results = [viewQuery, portfolios, ...(view ? [history] : [])];
  const refreshing = results.some((result) => result.isRefetching);
  const refresh = () => {
    void Promise.allSettled(results.map((result) => result.refetch()));
  };

  // Don't redirect while data is loading/offline. 404 alone means the portfolio was removed.
  const missing = viewQuery.error instanceof ApiError && viewQuery.error.status === 404;
  const missingHandled = useRef(false);
  useEffect(() => {
    if (missing && focused && !missingHandled.current) {
      missingHandled.current = true;
      onMissing();
    }
  }, [focused, missing, onMissing]);

  // Beside the sections on a wide desktop, otherwise below them; a phone has no details card (M05).
  const side = view ? (
    <>
      {desktop ? <PortfolioDetails data={data} view={view} /> : null}
      {data.personalAssetsDefault ? null : (
        <DataSourceCard view={view} online={online} desktop={desktop} onImport={onImport} />
      )}
    </>
  ) : null;
  const main = (
    <View style={{ gap: Spacing.three, flex: columns ? 1 : undefined, minWidth: 0 }}>
      <PortfolioHeader
        data={data}
        view={view}
        history={displayedHistory}
        desktop={desktop}
        onExplain={() => setExplained('total')}
      >
        {view ? (
          <HistoryPanel
            query={history}
            data={displayedHistory}
            online={online}
            period={period}
            hidden={hidden}
            split={false}
          />
        ) : null}
      </PortfolioHeader>
      {view?.sections.length === 0 ? (
        <EmptyState
          title={msg(intl, 'portfolio.empty.title', { name: data.name })}
          description={msg(intl, 'portfolio.empty.body')}
          actionLabel={msg(intl, 'portfolio.addAccount')}
          onAction={() => onAddAccount(portfolioId)}
        />
      ) : null}
      {view?.sections.map((section) => (
        <PortfolioSectionCard
          // One card per section code: the server sends each section at most once.
          key={section.section}
          section={section}
          currency={data.currency}
          asOf={view.asOf}
          desktop={desktop}
          onExplain={() => setExplained(section)}
          onAccount={onAccount}
          onInvestments={onInvestments}
        />
      ))}
      {columns ? null : side}
    </View>
  );

  return (
    <ScrollView
      testID="portfolio-screen"
      style={{ flex: 1, backgroundColor: theme.bgCanvas }}
      refreshControl={
        Platform.OS === 'web' ? undefined : (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        )
      }
      contentContainerStyle={{ paddingBottom: Spacing.four, gap: Spacing.three }}
    >
      <ScreenHeader
        title={msg(intl, 'nav.overview')}
        context={greeting(intl, identity?.displayName)}
        actions={
          <>
            {Platform.OS === 'web' ? (
              <View>
                <IconButton
                  icon="refresh"
                  label={msg(intl, 'portfolio.refresh')}
                  onPress={refresh}
                />
                {refreshing ? (
                  // Over the icon, inside the button's border: the header measures its actions, so
                  // a spinner beside the button would move them to a second row on a narrow page.
                  <View
                    testID="portfolio-refreshing"
                    style={{
                      position: 'absolute',
                      top: 1,
                      right: 1,
                      bottom: 1,
                      left: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 11,
                      backgroundColor: theme.bgSurface,
                      pointerEvents: 'none',
                    }}
                  >
                    <ActivityIndicator
                      color={theme.brandPrimary}
                      accessibilityLabel={msg(intl, 'portfolio.refreshing')}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}
            <GlobalImportAction
              onImport={onImport}
              onAddAccount={missing ? undefined : () => onAddAccount(portfolioId)}
            />
          </>
        }
      />
      <TabStrip
        name={overviewName}
        intl={intl}
        offline={!online}
        selectedId={portfolioId}
        portfolios={portfolios.data ?? []}
        onOverview={onOverview}
        onPortfolio={onPortfolio}
        onAddPortfolio={onAddPortfolio}
      />
      {!online ? (
        <OfflineBanner
          lastUpdated={
            viewQuery.dataUpdatedAt ? new Date(viewQuery.dataUpdatedAt).toISOString() : undefined
          }
        />
      ) : null}
      {viewQuery.isPending && !fallback ? <LoadingSkeleton count={5} /> : null}
      {missing ? (
        <View style={{ gap: Spacing.two }}>
          <ErrorBanner message={msg(intl, 'portfolio.missing')} />
          <ActionButton label={msg(intl, 'portfolio.back')} onPress={onMissing} />
        </View>
      ) : viewQuery.isError ? (
        <ErrorBanner error={viewQuery.error} onRetry={() => void viewQuery.refetch()} />
      ) : null}
      {!missing && (view || fallback) ? (
        columns ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.four }}>
            {main}
            {view ? (
              <View
                testID="portfolio-side-column"
                style={{ width: SIDE_COLUMN_WIDTH, gap: Spacing.three }}
              >
                {side}
              </View>
            ) : null}
          </View>
        ) : (
          main
        )
      ) : null}
      <PortfolioExplanation
        explained={explained}
        data={data}
        view={view}
        history={displayedHistory}
        onClose={() => setExplained(null)}
      />
    </ScrollView>
  );
}
