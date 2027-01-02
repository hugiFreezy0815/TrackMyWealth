import { useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import {
  ActionButton,
  Amount,
  Banner,
  Figure,
  Icon,
  IconText,
  ValueStatusBadge,
  isValueKnown,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { formatDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';

import type { investmentFigures } from './model';

type Performance = NonNullable<ReturnType<typeof investmentFigures>['performance']>;
type MarketValue = NonNullable<ReturnType<typeof investmentFigures>['value']>;

/** The card's short notes; the sheet (M30) says what a missing cost basis means. */
function useCostBasisNotes(data: Performance, detailed = false): string[] {
  const intl = useIntl();
  const missing = data.missingCostBasisCount;
  const foreign = data.foreignCurrencyCostBasisCount;
  const missingId = detailed
    ? 'investments.performance.missingBasisDetail'
    : 'investments.performance.missingBasis';
  return [
    ...(missing ? [msg(intl, missingId, { count: missing })] : []),
    ...(foreign ? [msg(intl, 'investments.performance.foreignBasis', { count: foreign })] : []),
  ];
}

/** "+CHF 6'738.40 · +13.4 %": the amount and the percentage as sent, never computed. */
function ReturnFigures({
  data,
  currency,
  large = false,
}: {
  data: Performance;
  currency: string;
  large?: boolean;
}) {
  const theme = useTheme();
  const style = large ? TypeScale.headingLarge : TypeScale.numberMedium;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 4 }}>
      <Amount
        value={data.amount}
        currency={currency}
        signRole="change"
        tone="gainLoss"
        style={style}
      />
      {data.percent != null ? (
        <>
          <Text style={{ ...style, color: theme.textSecondary }}>{'·'}</Text>
          <Figure
            value={data.percent}
            kind="percent"
            signRole="change"
            tone="gainLoss"
            style={style}
          />
        </>
      ) : null}
    </View>
  );
}

/** M28 / W16: the card opens the breakdown (S13), on the phone as a sheet, on the web in the rail. */
export function PerformanceCard({
  data,
  currency,
  onOpen,
}: {
  data: Performance;
  currency: string;
  onOpen: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const notes = useCostBasisNotes(data);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={msg(intl, 'investments.performance.open')}
      onPress={onOpen}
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
          {msg(intl, 'investments.performance')}
        </Text>
        <Icon name="chevron-right" size={16} color={theme.textSecondary} />
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          columnGap: Spacing.three,
        }}
      >
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {msg(intl, 'investments.performance.totalReturn')}
        </Text>
        {data.amount != null ? (
          <ReturnFigures data={data} currency={currency} />
        ) : (
          <Text style={{ ...TypeScale.numberMedium, color: theme.textPrimary }}>{'–'}</Text>
        )}
      </View>
      {notes.map((note) => (
        <IconText
          key={note}
          icon="alert"
          color={theme.statusWarning}
          style={{ ...TypeScale.caption, color: theme.statusWarning }}
        >
          {note}
        </IconText>
      ))}
    </Pressable>
  );
}

const BREAKDOWN = ['invested', 'unrealised', 'realised', 'income', 'fees', 'taxes', 'mwr'] as const;
type LineName = (typeof BREAKDOWN)[number] | 'marketValue';

/** One M30 row: label left, figure right; a tap explains it (NFR-UX-003). */
function PerformanceLine({
  name,
  reason,
  first,
  children,
}: {
  name: LineName;
  reason?: string;
  first: boolean;
  children?: ReactNode;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const label = msg(intl, 'investments.performance.' + name);
  return (
    <View
      style={{
        borderTopWidth: first ? 0 : 1,
        borderTopColor: theme.borderDefault,
        paddingHorizontal: Spacing.three,
        paddingVertical: Spacing.one,
        gap: Spacing.one,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={msg(intl, 'investments.explain', { label })}
        aria-expanded={expanded}
        onPress={() => setExpanded((previous) => !previous)}
        style={{
          minHeight: 44,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          // A one-line row sits in the middle of its 44 px, not at the top.
          alignContent: 'center',
          justifyContent: 'space-between',
          columnGap: Spacing.three,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>{label}</Text>
          {reason ? (
            <Text style={{ ...TypeScale.caption, color: theme.textTertiary }}>{reason}</Text>
          ) : null}
        </View>
        <View
          style={{
            marginStart: 'auto',
            flexDirection: 'row',
            alignItems: 'center',
            gap: Spacing.two,
          }}
        >
          {children ?? (
            <Text style={{ ...TypeScale.numberMedium, color: theme.textPrimary }}>{'–'}</Text>
          )}
          <Icon name="info" size={16} color={theme.textSecondary} />
        </View>
      </Pressable>
      {expanded ? (
        <View style={{ paddingBottom: Spacing.two }}>
          <InfoText>{msg(intl, 'investments.explanation.' + name)}</InfoText>
        </View>
      ) : null}
    </View>
  );
}

/** S13, M30: the total return on top, the breakdown lines below, then the cost basis warning. */
export function PerformanceBreakdown({
  data,
  value,
  onAddCostBasis,
}: {
  data: Performance;
  value: MarketValue;
  onAddCostBasis?: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const notes = useCostBasisNotes(data, true);
  const [explainReturn, setExplainReturn] = useState(false);
  const unavailable = msg(intl, 'investments.performance.notYet');
  const valueKnown = value.known && isValueKnown(value.status);
  const returnReason =
    data.amount == null
      ? notes.length > 0
        ? msg(intl, 'investments.performance.requiresGain')
        : msg(intl, 'investments.performance.unavailable')
      : data.percent == null
        ? msg(intl, 'investments.performance.percentUnavailable')
        : undefined;
  const card = {
    borderWidth: 1,
    borderColor: theme.borderDefault,
    borderRadius: Radii.card,
    backgroundColor: theme.bgSurface,
  } as const;
  const totalLabel = msg(intl, 'investments.performance.totalReturn');
  return (
    <View style={{ gap: Spacing.three }}>
      {data.asOf ? (
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {msg(intl, 'overview.explain.asOf', { date: formatDate(data.asOf, intl.locale) })}
        </Text>
      ) : null}
      <View style={{ ...card, padding: Spacing.three, gap: Spacing.one }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={msg(intl, 'investments.explain', { label: totalLabel })}
          aria-expanded={explainReturn}
          onPress={() => setExplainReturn((previous) => !previous)}
          style={{ minHeight: 44, gap: Spacing.one, justifyContent: 'center' }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
            <Text
              style={{
                ...TypeScale.overline,
                color: theme.textSecondary,
                textTransform: 'uppercase',
                flex: 1,
              }}
            >
              {totalLabel}
            </Text>
            <Icon name="info" size={16} color={theme.textSecondary} />
          </View>
          {data.amount != null ? (
            <ReturnFigures data={data} currency={value.currency} large />
          ) : (
            <Text style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}>{'–'}</Text>
          )}
        </Pressable>
        {returnReason ? <InfoText>{returnReason}</InfoText> : null}
        {explainReturn ? (
          <InfoText>{msg(intl, 'investments.explanation.totalReturn')}</InfoText>
        ) : null}
      </View>
      <View style={card}>
        <PerformanceLine name="invested" reason={unavailable} first />
        <PerformanceLine
          name="marketValue"
          reason={value.amount == null || !valueKnown ? unavailable : undefined}
          first={false}
        >
          <View style={{ alignItems: 'flex-end', gap: Spacing.one }}>
            <Amount
              value={value.amount}
              currency={value.currency}
              valueKnown={valueKnown}
              style={TypeScale.numberMedium}
            />
            <ValueStatusBadge status={value.status} valueSourceDate={value.asOf} />
          </View>
        </PerformanceLine>
        {value.statusUnavailable ? (
          <View style={{ paddingHorizontal: Spacing.three, paddingBottom: Spacing.compact }}>
            <InfoText>{msg(intl, 'investments.valueStatusUnavailable')}</InfoText>
          </View>
        ) : null}
        {BREAKDOWN.filter((name) => name !== 'invested').map((name) => (
          <PerformanceLine key={name} name={name} reason={unavailable} first={false} />
        ))}
      </View>
      {notes.length > 0 ? (
        <Banner tone="warning">
          <View style={{ flex: 1, gap: Spacing.one }}>
            {notes.map((note) => (
              <Text key={note} style={{ ...TypeScale.bodyMedium, color: theme.textPrimary }}>
                {note}
              </Text>
            ))}
            {data.missingCostBasisCount && onAddCostBasis ? (
              <View style={{ alignItems: 'flex-start' }}>
                <ActionButton
                  variant="secondary"
                  label={msg(intl, 'costBasis.title')}
                  onPress={onAddCostBasis}
                />
              </View>
            ) : null}
          </View>
        </Banner>
      ) : null}
    </View>
  );
}
