import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, TextInput, View } from 'react-native';

import type { useHoldingsSnapshot, useRecentAccountActivity } from '@/api/queries/resources';
import {
  Amount,
  Banner,
  ErrorBanner,
  LoadingSkeleton,
  SectionCard,
  ValueStatusBadge,
} from '@/components/shared';
import { MainAmount } from '@/components/shared/main-amount';
import { tabKeyProps } from '@/components/shared/tab-key';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { HoldingsReturn } from '@/features/portfolio-view/account-parts';
import type { PortfolioAccount, PositionsResponse } from '@/features/portfolio-view/model';
import type { PositionViewProps } from '@/features/portfolio-view/position-list';
import { PositionView } from '@/features/portfolio-view/position-view';
import { formatDate, formatDayMonth } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';

import { ReconciliationText } from './account-header';
import { reconciliationLine, type AccountListItem, type AccountSummary } from './model';
import { BookingAmount, BookingNotes, useRecentBooking } from './recent-booking';

const RECENT_ROWS = 3;

export type DepotCash = { currency: string; amount: string };

/**
 * The cash in the statement the positions come from, in the account currency first. A depot's
 * snapshot balance is its cash; without one, the statement says nothing about cash.
 */
export function depotCash(snapshot: ReturnType<typeof useHoldingsSnapshot>['data']): DepotCash[] {
  if (!snapshot) return [];
  return [
    ...(snapshot.balance != null
      ? [{ currency: snapshot.currency, amount: snapshot.balance }]
      : []),
    ...snapshot.foreignCashBalances,
  ];
}

/** W03 value card: market value with its gain, the cash, and the reconciliation as one banner. */
export function DepotValueCard({
  summary,
  value,
  row,
  cash,
  gainFeedback,
  cashFeedback,
  valuePending,
  valueFeedback,
  onExplainValue,
}: {
  summary: AccountSummary;
  value: AccountListItem | undefined;
  /** The depot's row in the Portfolio View, which has its gain. */
  row: PortfolioAccount | undefined;
  cash: readonly DepotCash[];
  /** Why the gain or the cash could not be read; without it, they would look like none. */
  gainFeedback: ReactNode;
  cashFeedback: ReactNode;
  valuePending: boolean;
  valueFeedback: ReactNode;
  onExplainValue: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const reconciliation = reconciliationLine(summary.reconciliation);
  const [room, setRoom] = useState(0);
  return (
    <SectionCard padding={Spacing.four}>
      <View
        testID="depot-figures"
        onLayout={(event) => setRoom(event.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.wide }}
      >
        <View style={{ gap: Spacing.one, flexShrink: 1 }}>
          <Text
            style={{
              ...TypeScale.overline,
              color: theme.textSecondary,
              textTransform: 'uppercase',
            }}
          >
            {msg(intl, 'account.marketValue')}
          </Text>
          {value ? (
            <Pressable
              testID="account-value"
              onPress={onExplainValue}
              accessibilityRole="button"
              accessibilityHint={msg(intl, 'account.explain')}
              style={{ minHeight: TouchTarget, justifyContent: 'center', gap: Spacing.one }}
            >
              <MainAmount
                value={value.balance}
                currency={value.currency}
                valueKnown={value.valueKnown}
                type={TypeScale.displayLarge}
                room={room}
              />
              {value.currency !== value.workspaceCurrency &&
              value.balanceInWorkspaceCurrency !== null ? (
                <Amount
                  value={value.balanceInWorkspaceCurrency}
                  currency={value.workspaceCurrency}
                  approx
                  style={{ color: theme.textSecondary }}
                />
              ) : null}
              <ValueStatusBadge
                status={value.valueStatus}
                valueSourceDate={value.valueSourceDate}
                interactive={false}
              />
              <InfoText small>
                {msg(intl, 'account.asOf', { date: formatDate(value.asOf, intl.locale) })}
              </InfoText>
            </Pressable>
          ) : valuePending ? (
            <LoadingSkeleton count={2} />
          ) : (
            valueFeedback
          )}
          {row ? <HoldingsReturn account={row} /> : null}
          {gainFeedback}
        </View>
        {cash.length > 0 || cashFeedback ? (
          <View testID="depot-cash" style={{ gap: Spacing.one, flexShrink: 1 }}>
            <InfoText small>{msg(intl, 'depot.cashInDepot')}</InfoText>
            {cash.map(({ currency, amount }) => (
              <Amount
                key={currency}
                value={amount}
                currency={currency}
                style={TypeScale.headingSmall}
              />
            ))}
            {cashFeedback}
          </View>
        ) : null}
      </View>
      {reconciliation ? (
        reconciliation.tone === 'neutral' ? (
          <ReconciliationText summary={summary} />
        ) : (
          <Banner tone={reconciliation.tone}>
            <ReconciliationText summary={summary} icon={false} />
          </Banner>
        )
      ) : null}
    </SectionCard>
  );
}

/** W03: underlined tabs, with the positions filter at the end of the row. */
export function DepotTabs({
  selected,
  onSelect,
  activityRef,
  filter,
  onFilter,
}: {
  activityRef: Ref<ComponentRef<typeof Pressable>>;
  selected: 'positions' | 'activity';
  onSelect: (tab: 'positions' | 'activity') => void;
  filter: string;
  onFilter: (text: string) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: Spacing.three,
      }}
    >
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four }}
      >
        {(['positions', 'activity'] as const).map((tab) => (
          <Pressable
            key={tab}
            ref={tab === 'activity' ? activityRef : undefined}
            accessibilityRole="tab"
            aria-selected={tab === selected}
            onPress={() => onSelect(tab)}
            {...tabKeyProps()}
            style={{
              minHeight: TouchTarget,
              justifyContent: 'center',
              borderTopWidth: 2,
              borderTopColor: 'transparent',
              borderBottomWidth: 2,
              borderBottomColor: tab === selected ? theme.brandPrimary : 'transparent',
            }}
          >
            <Text
              style={{
                ...TypeScale.labelMedium,
                color: tab === selected ? theme.textPrimary : theme.textSecondary,
              }}
            >
              {msg(intl, `account.${tab}`)}
            </Text>
          </Pressable>
        ))}
      </View>
      {selected === 'positions' ? (
        <TextInput
          accessibilityLabel={msg(intl, 'depot.filter')}
          placeholder={msg(intl, 'depot.filter')}
          placeholderTextColor={theme.textSecondary}
          value={filter}
          onChangeText={onFilter}
          style={{
            ...TypeScale.bodyMedium,
            width: 240,
            maxWidth: '100%',
            minHeight: TouchTarget,
            paddingHorizontal: Spacing.compact,
            color: theme.textPrimary,
            backgroundColor: theme.bgSurface,
            borderWidth: 1,
            borderColor: theme.borderInteractive,
            borderRadius: Radii.control,
          }}
        />
      ) : null}
    </View>
  );
}

/** W03: the positions whose name or ISIN matches the filter, and the cash the depot holds. */
export function DepotPositionsTable({
  data,
  accountName,
  cash,
  filter,
  weights,
  positionHref,
}: {
  data: PositionsResponse;
  accountName: string;
  filter: string;
  cash: readonly DepotCash[];
  /** The server's share of each security; the Weight column waits for it. */
  weights?: ReadonlyMap<string, string | null>;
  positionHref?: PositionViewProps['positionHref'];
}) {
  const intl = useIntl();
  const text = filter.trim().toLocaleLowerCase(intl.locale);
  const shown = data.positions.filter(({ displayName, isin }) =>
    `${displayName} ${isin ?? ''}`.toLocaleLowerCase(intl.locale).includes(text),
  );
  return (
    <>
      {shown.length > 0 ? (
        <PositionView
          positions={shown}
          currency={data.currency}
          accountName={accountName}
          positionHref={positionHref}
          depotPage={{ asOf: data.asOf, cash: text ? [] : cash, weights }}
        />
      ) : (
        <View role="status">
          <InfoText>{msg(intl, 'depot.filter.empty')}</InfoText>
        </View>
      )}
    </>
  );
}

/** W03: the newest bookings below the positions. */
export function DepotRecentActivity({
  activity,
  error,
  onAll,
}: {
  activity: ReturnType<typeof useRecentAccountActivity>;
  /** Null while the page's shared banner reports the failure. */
  error: unknown;
  onAll: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const present = useRecentBooking();
  const rows = activity.data?.content.slice(0, RECENT_ROWS);
  return (
    <SectionCard padding={Spacing.four}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: Spacing.three,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{ ...TypeScale.headingSmall, color: theme.textPrimary }}
        >
          {msg(intl, 'depot.recentActivity')}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onAll}
          style={{ minHeight: TouchTarget, justifyContent: 'center' }}
        >
          <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>
            {msg(intl, 'depot.allActivity')}
          </Text>
        </Pressable>
      </View>
      {activity.isPending ? <LoadingSkeleton count={RECENT_ROWS} /> : null}
      {error ? <ErrorBanner error={error} onRetry={() => void activity.refetch()} /> : null}
      {rows?.length === 0 ? <InfoText>{msg(intl, 'investments.activity.empty')}</InfoText> : null}
      {rows?.map((row) => {
        const view = present(row);
        return (
          <View
            key={row.id}
            style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three }}
          >
            <Text style={{ ...TypeScale.caption, width: 52, color: theme.textSecondary }}>
              {formatDayMonth(row.bookingDate, intl.locale)}
            </Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
                {view.title}
              </Text>
              {view.purpose ? (
                <Text
                  numberOfLines={1}
                  style={{ ...TypeScale.caption, color: theme.textSecondary }}
                >
                  {view.purpose}
                </Text>
              ) : null}
              <BookingNotes view={view} />
            </View>
            <BookingAmount row={row} voided={view.voided} tone="income" />
          </View>
        );
      })}
    </SectionCard>
  );
}
