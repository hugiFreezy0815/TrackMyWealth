import type { Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useIntl, type IntlShape } from 'react-intl';
import { Platform, Pressable, RefreshControl, Text, View, useWindowDimensions } from 'react-native';

import {
  ActionButton,
  BottomSheet,
  ChipGroup,
  ErrorBanner,
  Icon,
  IconButton,
  LoadingSkeleton,
  OfflineBanner,
  RefreshingIndicator,
  SectionCard,
  ValueStatusBadge,
  isValueKnown,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { DETAIL_PANEL_WIDTH, ShellScreen } from '@/features/shell/screen';
import { DataChecksButton } from '@/features/data-checks/data-checks-button';
import { GlobalImportAction } from '@/features/statement-import/import-action';
import { UnitsCheckCard } from '@/features/units-check/units-check-card';
import { formatDate } from '@/format/date';
import { useOnline } from '@/hooks/use-online';
import { MainAmount } from '@/components/shared/main-amount';
import { useTheme } from '@/hooks/use-theme';

import {
  POSITION_TABLE_MIN_WIDTH,
  sectionMessageKey,
  type PositionSort,
} from '@/features/portfolio-view/model';

import { InvestmentActivity } from './activity';
import { DEFAULT_POSITION_SORT, visiblePositionSort, type Depot } from './model';
import { PerformanceBreakdown, PerformanceCard } from './performance';
import { DepotPositions, SortControl } from './positions';
import { useInvestments } from './use-investments';

const ALL_DEPOTS = 'all-depots';
const RAIL_MIN_WINDOW_WIDTH = 1340;

export function InvestmentsScreen({
  accountId,
  currency,
  onScope,
  onAddDepot,
  onAccount,
  positionHref,
  onImport,
  onImportStatement,
  onAddCostBasis,
  onDataChecks,
}: {
  accountId?: string;
  /** The Overview scope currency the Depot tile showed; the subtotal uses it (default: workspace). */
  currency?: string;
  onScope: (accountId?: string) => void;
  onAddDepot: (portfolioId?: string) => void;
  onAccount: (accountId: string, tab: 'activity' | 'positions') => void;
  positionHref?: (securityId: string, accountId: string) => Href;
  /** The global Import (S7 v2, #702): the phone "+" menu, the web header button. */
  onImport?: () => void;
  /** "Import a newer holdings statement" of the units check (M36): for that depot. */
  onImportStatement: (accountId: string) => void;
  /** Opens the missing cost bases of a depot on S15 (M30). */
  onAddCostBasis: (accountId: string) => void;
  /** Opens S15 from the web header (W16). */
  onDataChecks?: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const online = useOnline();
  const { width } = useWindowDimensions();
  // W16's right column only where the positions table still fits beside it (sidebar, padding,
  // the 384 px column): narrower, Performance stays above the positions as on a tablet.
  const desktop = Platform.OS === 'web' && width >= RAIL_MIN_WINDOW_WIDTH;
  const webTable = Platform.OS === 'web' && width >= POSITION_TABLE_MIN_WIDTH;
  const [chosenSort, setSort] = useState<PositionSort>(DEFAULT_POSITION_SORT);
  const sort = visiblePositionSort(chosenSort, webTable);
  const selectSort = (key: PositionSort['key']) =>
    setSort({
      key,
      direction:
        sort.key === key
          ? sort.direction === 'ascending'
            ? 'descending'
            : 'ascending'
          : key === 'name'
            ? 'ascending'
            : 'descending',
    });
  const [performanceAccount, setPerformanceAccount] = useState<string>();
  const [showPortfolioPicker, setShowPortfolioPicker] = useState(false);
  const [explainedScope, setExplainedScope] = useState<string>();
  const data = useInvestments(accountId, currency);
  const selectedId = data.depot?.account.accountId;
  const scope = selectedId ?? (data.showAll ? ALL_DEPOTS : undefined);
  const results = [
    ...data.directoryQueries,
    ...data.valueQueries,
    ...data.positions,
    ...data.accountQueries,
    ...(data.activity ? [data.activity] : []),
  ];
  const refreshing = results.some(({ isRefetching }) => isRefetching);
  const refresh = () => void Promise.allSettled(results.map((result) => result.refetch()));
  // Offline, the banner dates the oldest figure shown: a newer refetch of another query (the
  // workspace, a portfolio view) must not make a day-old value or position list look fresh.
  const loadedAt = data.figureQueries
    .map(({ dataUpdatedAt }) => dataUpdatedAt)
    .filter((at) => at > 0);
  const lastUpdated = loadedAt.length > 0 ? Math.min(...loadedAt) : 0;
  const { value, performance } = data.figures;
  // The chips' label, so namesake depots stay told apart in the card titles too.
  const depotName = data.depot ? depotLabel(intl, data.depot, data.depots) : '';
  const groupLabel = (accountId: string) => {
    const depot = data.depots.find(({ account }) => account.accountId === accountId);
    return depot ? depotLabel(intl, depot, data.depots) : undefined;
  };
  const marketValueTitle = data.showAll
    ? msg(intl, 'investments.depotSubtotal')
    : msg(intl, 'investments.marketValueOf', { depot: depotName });
  const performanceOpen = selectedId != null && selectedId === performanceAccount;
  const closePerformance = () => setPerformanceAccount(undefined);
  const performanceTitle = msg(intl, 'investments.performance.title', { depot: depotName });
  const breakdown =
    performance && value && performanceOpen ? (
      <PerformanceBreakdown
        data={performance}
        value={value}
        onAddCostBasis={
          selectedId
            ? () => {
                closePerformance();
                onAddCostBasis(selectedId);
              }
            : undefined
        }
      />
    ) : null;
  const performanceCard =
    performance && value ? (
      <PerformanceCard
        data={performance}
        currency={value.currency}
        onOpen={() => setPerformanceAccount(selectedId)}
      />
    ) : null;
  // W16: Performance in a right column that starts below the chips, beside the value card.
  const rail = desktop ? (
    breakdown ? (
      <SectionCard title={performanceTitle}>
        <ActionButton
          variant="secondary"
          label={msg(intl, 'ui.close')}
          onPress={closePerformance}
        />
        {breakdown}
      </SectionCard>
    ) : (
      performanceCard
    )
  ) : null;
  // M28's menu sits on the first list that shows rows: an empty, loading or failed first
  // depot must not take it away from the depots below.
  const sortGroup = data.groups.findIndex(({ query }) => (query.data?.positions.length ?? 0) > 0);
  const noDepots = data.directoryComplete && data.depots.length === 0;
  // The subtotal leaves out Pillar 3a: say so only when such an account is in the list below.
  const listsPillar3a = data.depots.some(({ section }) => section === 'PILLAR_3A');
  const addDepot = () => {
    if (data.portfolios && data.portfolios.length > 1) setShowPortfolioPicker(true);
    else onAddDepot(data.portfolios?.[0]?.id);
  };

  return (
    <ShellScreen
      title={msg(intl, 'nav.investments')}
      actions={
        <>
          {/* W16 has no refresh: the same icon button as the Overview's (#745). Offline it
              would only fail and swap cached figures for errors, so it is left out. */}
          {Platform.OS === 'web' && online ? (
            <IconButton icon="refresh" label={msg(intl, 'investments.refresh')} onPress={refresh} />
          ) : null}
          {onImport ? <GlobalImportAction onImport={onImport} /> : null}
          {onDataChecks ? <DataChecksButton onPress={onDataChecks} /> : null}
        </>
      }
      refreshControl={
        Platform.OS === 'web' ? undefined : (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        )
      }
      wide={rail != null}
    >
      {!online ? (
        <OfflineBanner
          lastUpdated={lastUpdated ? new Date(lastUpdated).toISOString() : undefined}
        />
      ) : null}
      <RefreshingIndicator active={refreshing} />
      {data.directoryPending ? <LoadingSkeleton count={2} /> : null}
      {[...data.directoryQueries, ...data.valueQueries, ...data.accountQueries].map(
        (result, index) =>
          result.isError ? (
            <ErrorBanner key={index} error={result.error} onRetry={() => void result.refetch()} />
          ) : null,
      )}
      {data.showAll && data.directoryFailed ? (
        <InfoText warning>{msg(intl, 'investments.depotsIncomplete')}</InfoText>
      ) : null}
      {data.invalidScope ? (
        <InfoText warning>{msg(intl, 'investments.depotMissing')}</InfoText>
      ) : null}
      {data.scopeUnavailable ? (
        <InfoText warning>{msg(intl, 'investments.depotNotLoaded')}</InfoText>
      ) : null}
      {noDepots ? (
        <SectionCard title={msg(intl, 'investments.empty')}>
          {!showPortfolioPicker ? (
            <ActionButton
              label={msg(intl, 'investments.add')}
              onPress={addDepot}
              disabled={!online}
            />
          ) : (
            <>
              <ChipGroup
                label={msg(intl, 'overview.portfolios')}
                options={data.portfolios?.map(({ id, name }) => ({ value: id, label: name })) ?? []}
                selected={[]}
                onSelect={onAddDepot}
                disabled={!online}
              />
              <ActionButton
                variant="secondary"
                label={msg(intl, 'investments.addCancel')}
                onPress={() => setShowPortfolioPicker(false)}
              />
            </>
          )}
          <InfoText>{msg(intl, 'investments.holdingsUnavailable')}</InfoText>
        </SectionCard>
      ) : null}
      {data.depots.length > 0 ? (
        <ChipGroup
          label={msg(intl, 'investments.scope')}
          options={[
            { value: ALL_DEPOTS, label: msg(intl, 'investments.all') },
            ...data.depots.map((depot) => ({
              value: depot.account.accountId,
              label: depotLabel(intl, depot, data.depots),
            })),
          ]}
          selected={scope ? [scope] : []}
          onSelect={(id) => {
            closePerformance();
            onScope(id === ALL_DEPOTS ? undefined : id);
          }}
        />
      ) : null}
      <WithRail rail={rail}>
        {(data.showAll &&
          data.depots.length > 0 &&
          data.valueQueries.some(({ isPending }) => isPending)) ||
        value?.pending ? (
          <LoadingSkeleton count={2} />
        ) : null}
        {value && !value.pending && !noDepots ? (
          <View
            style={{
              padding: Spacing.three,
              gap: Spacing.compact,
              borderWidth: 1,
              borderColor: theme.borderDefault,
              borderRadius: Radii.card,
              backgroundColor: theme.bgSurface,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
              <Text
                accessibilityRole="header"
                style={{
                  ...TypeScale.overline,
                  color: theme.textSecondary,
                  textTransform: 'uppercase',
                  flex: 1,
                }}
              >
                {marketValueTitle}
              </Text>
              {/* M28 draws no explanation link: an ⓘ opens the same text (NFR-UX-003). */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={msg(intl, 'investments.explain', { label: marketValueTitle })}
                aria-expanded={scope === explainedScope}
                onPress={() => setExplainedScope(scope === explainedScope ? undefined : scope)}
                style={{
                  minWidth: 44,
                  minHeight: 44,
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  margin: -Spacing.compact,
                }}
              >
                <Icon name="info" size={16} color={theme.textSecondary} />
              </Pressable>
            </View>
            <MainAmount
              value={value.amount}
              currency={value.currency}
              valueKnown={value.known && isValueKnown(value.status)}
            />
            <ValueStatusBadge
              status={value.status}
              valueSourceDate={data.showAll ? undefined : value.asOf}
            />
            {value.asOf ? (
              <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
                {msg(intl, 'overview.explain.asOf', { date: formatDate(value.asOf, intl.locale) })}
              </Text>
            ) : null}
            {value.statusUnavailable ? (
              <InfoText>{msg(intl, 'investments.valueStatusUnavailable')}</InfoText>
            ) : null}
            {data.showAll ? (
              <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
                {msg(
                  intl,
                  listsPillar3a
                    ? 'investments.depotSubtotalScopePillar3a'
                    : 'investments.depotSubtotalScope',
                )}
              </Text>
            ) : null}
            {!value.complete ? <InfoText warning>{msg(intl, 'total.incomplete')}</InfoText> : null}
            {scope === explainedScope ? (
              <InfoText>
                {msg(
                  intl,
                  data.showAll
                    ? 'investments.explanation.depotSubtotal'
                    : 'investments.explanation.marketValue',
                  { currency: value.currency },
                )}
              </InfoText>
            ) : null}
          </View>
        ) : null}
        {data.showAll &&
        !value &&
        data.depots.length > 0 &&
        !data.directoryPending &&
        !data.directoryFailed &&
        data.valueQueries.every(({ isSuccess }) => isSuccess) ? (
          <InfoText>
            {msg(
              intl,
              listsPillar3a
                ? 'investments.depotSubtotalAbsentPillar3a'
                : 'investments.depotSubtotalAbsent',
            )}
          </InfoText>
        ) : null}
        <UnitsCheckCard
          // Another scope starts without the earlier error or open sheet.
          key={scope}
          depots={data.groups.flatMap(({ account }) =>
            account.positionsAsOf
              ? [
                  {
                    accountId: account.accountId,
                    name: groupLabel(account.accountId) ?? account.name,
                    asOf: account.positionsAsOf,
                  },
                ]
              : [],
          )}
          named={data.showAll}
          onImport={onImportStatement}
        />
        {!desktop ? performanceCard : null}
        {data.groups.map((group, index) => (
          <DepotPositions
            key={group.account.accountId}
            group={group}
            showDepotName={data.showAll}
            depotName={groupLabel(group.account.accountId)}
            sort={sort}
            onSort={selectSort}
            // The web table sorts by its headers; the list has the M28 menu, once for all depots.
            sortControl={
              !webTable && index === sortGroup ? (
                <SortControl sort={sort} onSort={setSort} />
              ) : undefined
            }
            onAccount={() => onAccount(group.account.accountId, 'positions')}
            positionHref={
              positionHref && ((securityId) => positionHref(securityId, group.account.accountId))
            }
          />
        ))}
        {selectedId && data.activity ? (
          <InvestmentActivity
            activity={data.activity}
            onOpen={() => onAccount(selectedId, 'activity')}
          />
        ) : null}
      </WithRail>
      {!desktop && breakdown ? (
        <BottomSheet
          title={performanceTitle}
          visible
          scrollable
          contentStyle={{ height: '100%' }}
          onClose={closePerformance}
        >
          {breakdown}
        </BottomSheet>
      ) : null}
    </ShellScreen>
  );
}

/** W16: the content and, when there is one, the right column beside it. */
function WithRail({ rail, children }: { rail: ReactNode; children: ReactNode }) {
  if (rail == null) return <>{children}</>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 24 }}>
      <View style={{ flex: 1, minWidth: 0, gap: 20 }}>{children}</View>
      <View
        role="complementary"
        testID="investments-rail"
        style={{ width: DETAIL_PANEL_WIDTH, flexShrink: 0, gap: 20 }}
      >
        {rail}
      </View>
    </View>
  );
}

/**
 * A depot named like another one (in another portfolio) also names its portfolio. Namesakes in
 * the same portfolio add their section, else their masked identifier, else their position.
 */
function depotLabel(intl: IntlShape, depot: Depot, depots: readonly Depot[]) {
  const namesakes = depots.filter(({ account }) => account.name === depot.account.name);
  if (namesakes.length <= 1) return depot.account.name;
  const twins = namesakes.filter(({ portfolioName }) => portfolioName === depot.portfolioName);
  if (twins.length <= 1)
    return msg(intl, 'investments.scopeInPortfolio', {
      depot: depot.account.name,
      portfolio: depot.portfolioName,
    });
  return msg(intl, 'investments.scopeInPortfolioDetail', {
    depot: depot.account.name,
    portfolio: depot.portfolioName,
    detail: twinDetail(intl, depot, twins),
  });
}

function twinDetail(intl: IntlShape, depot: Depot, twins: readonly Depot[]) {
  if (twins.filter(({ section }) => section === depot.section).length === 1)
    return msg(intl, sectionMessageKey(depot.section));
  const masked = depot.account.maskedIdentifier;
  if (masked && twins.filter(({ account }) => account.maskedIdentifier === masked).length === 1)
    return masked;
  return String(twins.indexOf(depot) + 1);
}
