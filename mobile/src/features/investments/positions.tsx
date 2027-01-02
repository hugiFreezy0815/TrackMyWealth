import { useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Text, View } from 'react-native';

import { ActionButton, ErrorBanner, LoadingSkeleton, SectionCard } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import type { PositionSort } from '@/features/portfolio-view/model';
import type { PositionViewProps } from '@/features/portfolio-view/position-list';
import { PositionView } from '@/features/portfolio-view/position-view';
import { useTheme } from '@/hooks/use-theme';

import { ChoiceMenu } from './choice-menu';
import { CHIP_SORT_KEYS, orderPositions } from './model';
import type { useInvestments } from './use-investments';

const COLLAPSED_ROWS = 20;

/** M28: "POSITIONS · 4" above the card, with room for the sort control on the right. */
function ListHeading({ text, action }: { text: string; action?: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        columnGap: Spacing.two,
        minHeight: 44,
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
        {text}
      </Text>
      {action}
    </View>
  );
}

/** The positions of one depot, or of all depots with one row per security. */
export function InvestmentPositions({
  list,
  sort,
  onSort,
  sortControl,
  onAccount,
  positionHref,
}: {
  list: NonNullable<ReturnType<typeof useInvestments>['list']>;
  sort: PositionSort;
  onSort: (key: PositionSort['key']) => void;
  /** The phone's sort menu; the web table sorts by its headers. */
  sortControl?: ReactNode;
  /** One depot only: opens its account when it lists no positions. */
  onAccount?: () => void;
  positionHref?: PositionViewProps['positionHref'];
}) {
  const intl = useIntl();
  const [expanded, setExpanded] = useState(false);
  const { account, query, data } = list;
  const sorted = data ? orderPositions(data, sort, intl.locale) : [];
  const collapsed = Platform.OS !== 'web' && !expanded && sorted.length > COLLAPSED_ROWS;
  const title = msg(intl, 'investments.positions');

  return (
    <View style={{ gap: Spacing.two }}>
      <ListHeading
        text={data ? `${title} · ${data.positions.length}` : title}
        action={sorted.length > 0 ? sortControl : undefined}
      />
      {query.isPending ? <LoadingSkeleton count={3} /> : null}
      {query.isError ? (
        <ErrorBanner
          error={query.error}
          message={data ? msg(intl, 'positionDetail.refreshFailed') : undefined}
          onRetry={() => void query.refetch()}
        />
      ) : null}
      {/* One depot's value card says it already. */}
      {!account && data?.complete === false ? (
        <InfoText warning>{msg(intl, 'total.incomplete')}</InfoText>
      ) : null}
      {data && sorted.length > 0 ? (
        <View style={{ gap: Spacing.two }}>
          <PositionView
            positions={collapsed ? sorted.slice(0, COLLAPSED_ROWS) : sorted}
            currency={data.currency}
            accountName={account?.name ?? msg(intl, 'investments.all')}
            positionHref={positionHref}
            investments={{ asOf: data.asOf, sort, onSort }}
          />
          {collapsed ? (
            <ActionButton
              variant="secondary"
              label={msg(intl, 'portfolio.positions.all', { count: sorted.length })}
              onPress={() => setExpanded(true)}
            />
          ) : null}
        </View>
      ) : null}
      {data && sorted.length === 0 ? (
        <SectionCard>
          <InfoText>
            {msg(intl, account ? 'investments.noPositions' : 'investments.noPositionsAll')}
          </InfoText>
          <InfoText>{msg(intl, 'investments.holdingsUnavailable')}</InfoText>
          {onAccount ? (
            <ActionButton
              variant="secondary"
              label={msg(intl, 'investments.openAccount')}
              onPress={onAccount}
            />
          ) : null}
        </SectionCard>
      ) : null}
    </View>
  );
}

type SortOption = `${PositionSort['key']}.${PositionSort['direction']}`;

const SORT_OPTIONS: readonly PositionSort[] = CHIP_SORT_KEYS.flatMap((key): PositionSort[] => {
  // Name starts A–Z; the figures start with the highest.
  const first = key === 'name' ? 'ascending' : 'descending';
  const second = key === 'name' ? 'descending' : 'ascending';
  return [
    { key, direction: first },
    { key, direction: second },
  ];
});

const sortOption = ({ key, direction }: PositionSort): SortOption => `${key}.${direction}`;

/** M28 "Value ⌄": opens a dialog with the orders, as the account's transaction sort does (#753). */
export function SortControl({
  sort,
  onSort,
}: {
  sort: PositionSort;
  onSort: (sort: PositionSort) => void;
}) {
  const intl = useIntl();
  const label = (option: SortOption) => msg(intl, `investments.sortOption.${option}`);
  return (
    <ChoiceMenu
      title={msg(intl, 'investments.sort')}
      text={msg(intl, 'investments.sort.' + sort.key)}
      accessibilityLabel={msg(intl, 'investments.sortCurrent', { order: label(sortOption(sort)) })}
      icon={sort.direction === 'ascending' ? 'chevron-up' : 'chevron-down'}
      options={SORT_OPTIONS.map((option) => ({
        value: sortOption(option),
        label: label(sortOption(option)),
      }))}
      selected={sortOption(sort)}
      onSelect={(value) => {
        const chosen = SORT_OPTIONS.find((option) => sortOption(option) === value);
        if (chosen) onSort(chosen);
      }}
    />
  );
}
