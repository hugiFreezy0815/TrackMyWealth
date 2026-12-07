import { Fragment } from 'react';
import { useIntl } from 'react-intl';
import { Text, View } from 'react-native';

import {
  Amount,
  ChangeChip,
  ChipGroup,
  directionOf,
  ErrorBanner,
  LoadingSkeleton,
  type ChangeFigure,
} from '@/components/shared';
import { figureTexts } from '@/components/shared/figure';
import { Spacing, TypeScale } from '@/constants/theme';
import { formatDate } from '@/format/date';
import { InfoText, msg } from '@/features/overview/overview-text';
import { useTheme } from '@/hooks/use-theme';
import { historyPeriods, isHistoryPeriod, selectHistoryPeriod, type HistoryPeriod } from './period';
import { changeIsUncertain } from './warnings';
import { ValueChart, type ValueHistory } from './value-chart';

const attribution = [
  ['contributions', 'history.saving'],
  ['capitalMovements', 'history.capitalMovements'],
  ['marketAndFx', 'history.marketAndFx'],
] as const;

export function historyForDisplay(
  query: { data?: ValueHistory; isPlaceholderData: boolean },
  period: HistoryPeriod,
  online: boolean,
  includeFiveYears = false,
) {
  const data = query.data;
  if (data?.period === period) return data;
  if (!online && query.isPlaceholderData && isHistoryPeriod(data?.period)) {
    if (includeFiveYears || data.period !== '5Y') return data;
  }
}

/**
 * #607: "Return +0.7%" for the chip, from the server's period return. Never derived here; absent
 * when the server sends none or amounts are hidden (a percentage would hint at the amounts).
 */
function returnFigure(
  intl: ReturnType<typeof useIntl>,
  data: ValueHistory | undefined,
  hidden: boolean,
): ChangeFigure | null {
  const value = data?.change.returnPercent;
  if (value == null || hidden) return null;
  const percent = figureTexts(intl, { value, kind: 'percent', signRole: 'change' });
  return {
    text: msg(intl, 'history.return', { percent: percent.display }),
    label: msg(intl, 'history.return', { percent: percent.label }),
    direction: directionOf(percent.display),
  };
}

function requestedStart(data: ValueHistory) {
  if (data.period !== '5Y') return data.from;

  const date = new Date(data.to + 'T00:00:00Z');
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() - 5);
  // Java's minusYears clamps February 29 to February 28 in a non-leap year.
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}

/**
 * The chip's period. When the return starts after the period does, the "since" date belongs to the
 * return only: "past year · return since 17 Oct 2026" (PO 2026-11-21, every figure next to the
 * period it covers).
 */
function chipRange(
  intl: ReturnType<typeof useIntl>,
  data: ValueHistory,
  figure: ChangeFigure | null,
) {
  const returnFrom = data.change.returnFrom;
  return figure && returnFrom && returnFrom > requestedStart(data)
    ? msg(intl, 'history.chipSince', {
        range: msg(intl, `history.chipRange.${data.period}`),
        date: formatDate(returnFrom, intl.locale),
      })
    : msg(intl, `history.chipRange.${data.period}`);
}

/** "Net saving +CHF 3'635.70 · Market & FX +CHF 3'206.40" on one wrapping line (M03). */
export function ChangeSplit({
  data,
  hidden,
  named = false,
}: {
  data: ValueHistory;
  hidden: boolean;
  /** Starts with the period, where no chip above says it (the Portfolio View's sheet). */
  named?: boolean;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const parts = attribution.flatMap(([field, label]) => {
    const value = data.change[field];
    return value == null ? [] : [{ field, label, value }];
  });
  if (parts.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 4 }}>
      {named ? <InfoText small>{msg(intl, `history.range.${data.period}`) + ':'}</InfoText> : null}
      {parts.map(({ field, label, value }, index) => (
        <Fragment key={field}>
          {index > 0 ? (
            <Text
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ ...TypeScale.caption, color: theme.textSecondary }}
            >
              ·
            </Text>
          ) : null}
          <InfoText small>{msg(intl, label)}</InfoText>
          <Amount
            value={value}
            currency={data.currency}
            masked={hidden}
            signRole="change"
            style={{ ...TypeScale.caption, color: theme.textSecondary }}
          />
        </Fragment>
      ))}
    </View>
  );
}

type ChangeProps = { data?: ValueHistory; hidden: boolean };

/** S1 #8: the change chip; W02 sets its period apart (`HistoryRange`). */
export function HistoryChip({ data, hidden }: ChangeProps) {
  const intl = useIntl();
  if (!data?.points.length) return null;
  return (
    <ChangeChip
      amount={data.change.amount}
      currency={data.currency}
      figure={returnFigure(intl, data, hidden)}
      uncertain={changeIsUncertain(data.warningCodes ?? [])}
    />
  );
}

/** The period the chip covers, e.g. "past month · return since 17 Oct 2026". */
export function HistoryRange({ data, hidden }: ChangeProps) {
  const intl = useIntl();
  if (!data?.points.length) return null;
  return <InfoText small>{chipRange(intl, data, returnFigure(intl, data, hidden))}</InfoText>;
}

/** The change chip with its period beside it. */
export function HistoryChange({ data, hidden }: ChangeProps) {
  if (!data?.points.length) return null;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: Spacing.two,
        rowGap: Spacing.one,
        flexShrink: 1,
      }}
    >
      <HistoryChip data={data} hidden={hidden} />
      <HistoryRange data={data} hidden={hidden} />
    </View>
  );
}

/** S1 #11: one period for every change on the screen. */
export function PeriodSwitch({
  period,
  includeFiveYears = false,
}: {
  period: HistoryPeriod;
  includeFiveYears?: boolean;
}) {
  const intl = useIntl();
  return (
    <ChipGroup
      label={msg(intl, 'history.period')}
      options={historyPeriods(includeFiveYears).map((value) => {
        const label = msg(intl, `history.period.${value}`);
        return {
          value,
          label,
          accessibilityLabel: msg(intl, 'history.periodOption', {
            label,
            range: msg(intl, `history.range.${value}`),
          }),
        };
      })}
      selected={[period]}
      onSelect={(value) => {
        if (isHistoryPeriod(value)) selectHistoryPeriod(value);
      }}
    />
  );
}

/**
 * S1 #9–#11 / S2 #9: the split, the chart and the period switch, with the offline and loading
 * states. The card shows the change and the data notice above it.
 */
export function HistoryPanel({
  query,
  data,
  online,
  period,
  hidden,
  split = true,
  axes = false,
  periodSwitch = true,
}: {
  query: {
    isPending: boolean;
    isPlaceholderData: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  data?: ValueHistory;
  online: boolean;
  period: HistoryPeriod;
  hidden: boolean;
  /** M05 and W02 have no split; the Portfolio View's explanation sheet shows it. */
  split?: boolean;
  /** W01: value and date labels along the chart. */
  axes?: boolean;
  /** False when the card places the switch itself (W01). */
  periodSwitch?: boolean;
}) {
  const intl = useIntl();
  const unavailableOffline = !online && data?.period !== period;
  return (
    <>
      {unavailableOffline ? (
        <View role="status" accessibilityLiveRegion="polite">
          <InfoText>
            {data
              ? msg(intl, 'history.offlineShowing', {
                  requested: msg(intl, `history.period.${period}`),
                  shown: msg(intl, `history.period.${data.period}`),
                })
              : msg(intl, 'history.offlineUnavailable', {
                  requested: msg(intl, `history.period.${period}`),
                })}
          </InfoText>
        </View>
      ) : null}
      {query.isError ? (
        <ErrorBanner error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {online && (query.isPending || query.isPlaceholderData) ? (
        <LoadingSkeleton count={1} height={120} />
      ) : null}
      {data ? (
        <>
          {split && data.points.length > 0 ? <ChangeSplit data={data} hidden={hidden} /> : null}
          <ValueChart data={data} hidden={hidden} axes={axes} />
        </>
      ) : null}
      {periodSwitch ? <PeriodSwitch period={period} /> : null}
    </>
  );
}
