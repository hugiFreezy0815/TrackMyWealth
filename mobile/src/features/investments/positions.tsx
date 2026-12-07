import { useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, Text, View } from 'react-native';

import {
  ActionButton,
  Dialog,
  ErrorBanner,
  Icon,
  LoadingSkeleton,
  SectionCard,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import type { PositionSort } from '@/features/portfolio-view/model';
import type { PositionViewProps } from '@/features/portfolio-view/position-list';
import { PositionView } from '@/features/portfolio-view/position-view';
import { useTheme } from '@/hooks/use-theme';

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

export function DepotPositions({
  group,
  showDepotName,
  depotName,
  sort,
  onSort,
  sortControl,
  onAccount,
  positionHref,
}: {
  group: ReturnType<typeof useInvestments>['groups'][number];
  showDepotName: boolean;
  /** The scope chips' label, which tells namesake depots apart; else the account name. */
  depotName?: string;
  sort: PositionSort;
  onSort: (key: PositionSort['key']) => void;
  /** The phone's sort menu: on the heading of the first list that shows rows only. */
  sortControl?: ReactNode;
  onAccount: () => void;
  positionHref?: PositionViewProps['positionHref'];
}) {
  const intl = useIntl();
  const [expanded, setExpanded] = useState(false);
  const { account, query } = group;
  const data = query.data;
  const sorted = data ? orderPositions(data, sort, intl.locale) : [];
  const collapsed = Platform.OS !== 'web' && !expanded && sorted.length > COLLAPSED_ROWS;
  const name = showDepotName ? (depotName ?? account.name) : msg(intl, 'investments.positions');
  const heading = data ? `${name} · ${data.positions.length}` : name;

  return (
    <View style={{ gap: Spacing.two }}>
      <ListHeading text={heading} action={sorted.length > 0 ? sortControl : undefined} />
      {query.isPending ? <LoadingSkeleton count={3} /> : null}
      {query.isError ? (
        <ErrorBanner error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {showDepotName && data?.complete === false ? (
        <InfoText warning>{msg(intl, 'total.incomplete')}</InfoText>
      ) : null}
      {data && sorted.length > 0 ? (
        <View style={{ gap: Spacing.two }}>
          <PositionView
            positions={collapsed ? sorted.slice(0, COLLAPSED_ROWS) : sorted}
            currency={data.currency}
            accountName={account.name}
            positionHref={positionHref}
            investments={{ asOf: data.asOf, showDepotName, sort, onSort }}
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
          <InfoText>{msg(intl, 'investments.noPositions')}</InfoText>
          <InfoText>{msg(intl, 'investments.holdingsUnavailable')}</InfoText>
          <ActionButton
            variant="secondary"
            label={msg(intl, 'investments.openAccount')}
            onPress={onAccount}
          />
        </SectionCard>
      ) : null}
    </View>
  );
}

const SORT_OPTIONS: readonly PositionSort[] = CHIP_SORT_KEYS.flatMap((key): PositionSort[] => {
  // Name starts A–Z; the figures start with the highest.
  const first = key === 'name' ? 'ascending' : 'descending';
  const second = key === 'name' ? 'descending' : 'ascending';
  return [
    { key, direction: first },
    { key, direction: second },
  ];
});

const sortOptionId = ({ key, direction }: PositionSort) =>
  `investments.sortOption.${key}.${direction}`;

/** M28 "Value ⌄": opens a dialog with the orders, as the account's transaction sort does (#753). */
export function SortControl({
  sort,
  onSort,
}: {
  sort: PositionSort;
  onSort: (sort: PositionSort) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = msg(intl, sortOptionId(sort));
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={msg(intl, 'investments.sortCurrent', { order: current })}
        onPress={() => setOpen(true)}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}
      >
        <Text style={{ ...TypeScale.labelSmall, color: theme.brandLink }}>
          {msg(intl, 'investments.sort.' + sort.key)}
        </Text>
        <Icon
          name={sort.direction === 'ascending' ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={theme.brandLink}
        />
      </Pressable>
      <Dialog visible={open} title={msg(intl, 'investments.sort')} onClose={() => setOpen(false)}>
        {SORT_OPTIONS.map((option) => {
          const checked = option.key === sort.key && option.direction === sort.direction;
          return (
            <Pressable
              key={sortOptionId(option)}
              accessibilityRole="radio"
              aria-checked={checked}
              onPress={() => {
                onSort(option);
                setOpen(false);
              }}
              style={{
                minHeight: 44,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: Spacing.two,
              }}
            >
              <Text style={{ color: theme.textPrimary, flexShrink: 1 }}>
                {msg(intl, sortOptionId(option))}
              </Text>
              {checked ? <Icon name="check" color={theme.brandLink} /> : null}
            </Pressable>
          );
        })}
      </Dialog>
    </>
  );
}
