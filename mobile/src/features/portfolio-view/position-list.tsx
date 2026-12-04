import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import {
  Amount,
  Figure,
  Icon,
  InstitutionLogo,
  ValueStatusBadge,
  amountTexts,
  figureTexts,
} from '@/components/shared';
import { isValueKnown, valueStatusTexts } from '@/components/shared/value-status';
import { Spacing, TypeScale } from '@/constants/theme';
import { msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { useTheme } from '@/hooks/use-theme';

import type { Position, PositionSort } from './model';
import { shownGain } from './position-gain';
import { useRowLayout } from '@/hooks/use-row-layout';

export type PositionViewProps = {
  positions: readonly Position[];
  /** The depot's own currency: `valueInAccountCurrency` is in it. */
  currency: string;
  accountName: string;
  /**
   * Set by the Portfolio View, whose rows follow M05 (avatar, chevron, no price). S3 and Investments
   * show positions read-only until a position-detail route exists.
   */
  onOpen?: () => void;
  /** The depot page's table on the desktop web (W03): price, cost and the cash held. */
  depotPage?: { asOf: string | null; cash: readonly { currency: string; amount: string }[] };
  investments?: {
    asOf: string | null;
    showDepotName: boolean;
    sort?: PositionSort;
    onSort?: (key: PositionSort['key']) => void;
  };
};

/** A message id and its values. */
export type NoGainReason = { id: string; values?: Record<string, string> };

/**
 * Why a position shows "–" as its gain (spec S2, M24), or null when it has a gain or its value is
 * unknown (the value-status badge says so): no cost basis yet, a cost basis whose currency is
 * unknown, or one in a known currency that gives no gain - a third currency, or a foreign one
 * without its cost in the depot currency (FR-PERF-018, #527).
 */
export function noGainReason(
  position: Position,
  currency: string,
  investments = false,
): NoGainReason | null {
  if (shownGain(position, currency)) return null;
  if (position.costBasis == null) {
    return { id: investments ? 'investments.noBasis' : 'portfolio.position.noBasis' };
  }
  if (!isValueKnown(position.valueStatus)) return null;
  return position.costBasisCurrency
    ? {
        id: 'portfolio.position.noGainInBasisCurrency',
        values: { currency: position.costBasisCurrency },
      }
    : { id: 'portfolio.position.unknownBasisCurrency' };
}

/**
 * The note on where a position's cost basis comes from, or null for a printed or entered one: an
 * estimate, or one calculated from the account's orders (US-15-15, #714).
 */
export function costBasisNoteId(position: Position): string | null {
  if (position.costBasisEstimated) return 'portfolio.position.estimated';
  return position.costBasisSource === 'ORDERS' ? 'portfolio.position.fromOrders' : null;
}

/**
 * Whether the gain's percent figure shows. S2/S3 always show it ("–" without a gain). Investments
 * leaves it out when a note explains the missing gain, but still shows "–" when nothing else
 * would fill the cell (a cost basis but an unknown value): a missing figure is never blank.
 */
export function showsGainPercent(position: Position, currency: string, investments: boolean) {
  if (!investments) return true;
  const gain = shownGain(position, currency);
  if (gain) return gain.percent != null;
  return noGainReason(position, currency, true) == null;
}

/** The explanation line under a position without a gain; nothing when there is no reason. */
export function NoGainNote({
  position,
  currency,
  investments = false,
}: {
  position: Position;
  currency: string;
  investments?: boolean;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const reason = noGainReason(position, currency, investments);
  if (!reason) return null;
  return (
    <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
      {msg(intl, reason.id, reason.values)}
    </Text>
  );
}

/** The note on where the cost basis comes from (costBasisNoteId); nothing for none. */
export function CostBasisNote({ position }: { position: Position }) {
  const intl = useIntl();
  const theme = useTheme();
  const id = costBasisNoteId(position);
  if (!id) return null;
  return <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{msg(intl, id)}</Text>;
}

/** The row's spoken summary: name, value, units and gain, masked like the visible text. */
export function usePositionLabel(
  position: Position,
  currency: string,
  asOf?: string | null,
  depotName?: string,
  showPrice = true,
  /** Investments words a missing gain differently (noGainReason). */
  investments = false,
): string {
  const intl = useIntl();
  const hidden = useAmountsHidden();
  const value = amountTexts(intl, {
    value: position.valueInAccountCurrency,
    currency,
    valueKnown: isValueKnown(position.valueStatus),
    masked: hidden,
  }).label;
  const units = figureTexts(intl, { value: position.quantity, kind: 'quantity', masked: hidden });
  const reason = noGainReason(position, currency, investments);
  const shown = shownGain(position, currency);
  const gain = reason
    ? msg(intl, reason.id, reason.values)
    : msg(intl, 'portfolio.position.gainLabel', {
        percent: figureTexts(intl, {
          value: shown?.percent ?? null,
          kind: 'percent',
          signRole: 'change',
          masked: hidden,
        }).label,
      });
  const gainAmount =
    asOf !== undefined && shown && !hidden
      ? amountTexts(intl, { value: shown.amount, currency: shown.currency, signRole: 'change' })
          .label
      : null;
  const price =
    showPrice && position.price != null && position.priceCurrency
      ? amountTexts(intl, {
          value: position.price,
          currency: position.priceCurrency,
          masked: hidden,
        }).label
      : null;
  return [
    position.displayName,
    depotName,
    value,
    asOf !== undefined ? valueStatusTexts(position.valueStatus, asOf, intl)?.label : undefined,
    msg(intl, 'portfolio.positions.units', { units: units.label }),
    ...(price ? [msg(intl, 'portfolio.positions.price') + ': ' + price] : []),
    gain,
    gainAmount,
  ]
    .filter(Boolean)
    .join(', ');
}

function PositionRow({
  position,
  currency,
  onOpen,
  investments,
  accountName,
  first,
}: {
  position: Position;
  currency: string;
  onOpen?: () => void;
  investments?: PositionViewProps['investments'];
  accountName: string;
  first: boolean;
}) {
  const theme = useTheme();
  const intl = useIntl();
  const hidden = useAmountsHidden();
  const units = figureTexts(intl, { value: position.quantity, kind: 'quantity', masked: hidden });
  const depotName = investments?.showDepotName ? accountName : undefined;
  const summary = onOpen != null;
  // The whole name, then the figures on their own line, instead of a cut-off name.
  const stacked = useRowLayout().stacked && summary;
  const label = usePositionLabel(
    position,
    currency,
    investments?.asOf,
    depotName,
    !investments && !summary,
    investments != null,
  );
  const gain = shownGain(position, currency);
  const rowStyle = {
    minHeight: 44,
    borderColor: theme.borderDefault,
    // M05: lines between the rows only.
    borderTopWidth: summary && !first ? 1 : 0,
    borderBottomWidth: summary ? 0 : 1,
    paddingVertical: Spacing.two,
    gap: Spacing.one,
  };
  const content = (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
        {investments || summary ? (
          <View aria-hidden importantForAccessibility="no-hide-descendants">
            <InstitutionLogo name={position.displayName} size={summary ? 40 : undefined} />
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 120, gap: Spacing.one }}>
          <Text
            numberOfLines={investments || (summary && !stacked) ? 1 : undefined}
            style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}
          >
            {position.displayName}
          </Text>
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
            {msg(
              intl,
              position.isin ? 'portfolio.positions.unitsIsin' : 'portfolio.positions.units',
              {
                units: units.display,
                isin: position.isin ?? '',
              },
            )}
          </Text>
          {depotName ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{depotName}</Text>
          ) : null}
          {!investments && !summary && position.price != null && position.priceCurrency ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: Spacing.one,
              }}
            >
              <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
                {msg(intl, 'portfolio.positions.price')}
              </Text>
              <Amount
                value={position.price}
                currency={position.priceCurrency}
                style={TypeScale.caption}
              />
            </View>
          ) : null}
        </View>
        <View
          style={{
            alignItems: 'flex-end',
            gap: Spacing.one,
            // Stays on the right when it needs its own line.
            marginStart: summary ? 'auto' : undefined,
            width: stacked ? '100%' : undefined,
          }}
        >
          <Amount
            value={position.valueInAccountCurrency}
            currency={currency}
            valueKnown={isValueKnown(position.valueStatus)}
          />
          {gain != null ? (
            <Amount
              value={gain.amount}
              currency={gain.currency}
              signRole="change"
              style={TypeScale.caption}
            />
          ) : null}
          {showsGainPercent(position, currency, Boolean(investments)) && (
            <Figure
              value={gain?.percent ?? null}
              kind="percent"
              signRole="change"
              tone="gainLoss"
              style={TypeScale.caption}
            />
          )}
        </View>
      </View>
      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two }}
      >
        <ValueStatusBadge
          status={position.valueStatus}
          valueSourceDate={investments?.asOf}
          interactive={false}
        />
        <NoGainNote position={position} currency={currency} investments={Boolean(investments)} />
        <CostBasisNote position={position} />
      </View>
    </>
  );
  return onOpen ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={msg(intl, 'portfolio.position.openHint')}
      onPress={onOpen}
      style={[rowStyle, { flexDirection: 'row', alignItems: 'center', gap: Spacing.compact }]}
    >
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.one }}>{content}</View>
      <Icon name="chevron-right" size={16} color={theme.textTertiary} />
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={label} style={rowStyle}>
      {content}
    </View>
  );
}

/** Native (and narrow web) `PositionRow` list, M06; the web table is in position-view.web.tsx. */
export function PositionList({
  positions,
  currency,
  onOpen,
  investments,
  accountName,
}: PositionViewProps) {
  return (
    <View style={{ gap: Spacing.one }}>
      {positions.map((position, index) => (
        <PositionRow
          key={position.securityId}
          position={position}
          currency={currency}
          onOpen={onOpen}
          investments={investments}
          accountName={accountName}
          first={index === 0}
        />
      ))}
    </View>
  );
}
