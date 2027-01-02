import { Link, type Href } from 'expo-router';
import { useIntl, type IntlShape } from 'react-intl';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';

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
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { useTheme } from '@/hooks/use-theme';

import type { ListedPosition, NoGainReason, Position, PositionSort } from './model';
import { shownGain } from './position-gain';
import { useRowLayout } from '@/hooks/use-row-layout';

/** A 12-character ISIN in the caption type at normal text size, with a little to spare. */
const ISIN_MIN_WIDTH = 104;

export type PositionViewProps = {
  positions: readonly ListedPosition[];
  /** The depot's own currency: `valueInAccountCurrency` is in it. */
  currency: string;
  accountName: string;
  /** The statement's date, where neither depotPage nor investments carries it. */
  asOf?: string | null;
  /** Portfolio View summary rows open the depot (M05). */
  onOpen?: () => void;
  /** Full positions lists link to the security without adopting the summary layout. */
  positionHref?: (securityId: string) => Href;
  /** The depot page's table on the desktop web (W03): price, cost and the cash held. */
  depotPage?: {
    asOf: string | null;
    cash: readonly { currency: string; amount: string }[];
    /** The server's share of each security in the depot; without it there is no Weight column. */
    weights?: ReadonlyMap<string, string | null>;
  };
  investments?: {
    asOf: string | null;
    sort?: PositionSort;
    onSort?: (key: PositionSort['key']) => void;
  };
};

/** The date of the statement the positions come from: the date an outdated value names. */
export function statementDate({ asOf, depotPage, investments }: PositionViewProps): string | null {
  return investments?.asOf ?? depotPage?.asOf ?? asOf ?? null;
}

/** "in 2 depots" on a security merged across accounts; null when one account holds it. */
export function heldInText(intl: IntlShape, { merged }: ListedPosition): string | null {
  if (!merged || merged.accountCount < 2) return null;
  return msg(intl, merged.depotsOnly ? 'investments.inDepots' : 'investments.inAccounts', {
    count: merged.accountCount,
  });
}

/**
 * Why a position shows "–" as its gain (spec S2, M24), or null when it has a gain or its value is
 * unknown (the value-status badge says so): no cost basis yet, a cost basis whose currency is
 * unknown, or one in a known currency that gives no gain - a third currency, or a foreign one
 * without its cost in the depot currency (FR-PERF-018, #527).
 */
export function noGainReason(
  position: ListedPosition,
  currency: string,
  investments = false,
): NoGainReason | null {
  if (shownGain(position, currency)) return null;
  // The server says why a merged position has no gain.
  if (position.merged) return position.merged.noGain;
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

/**
 * M28: "↗ +CHF 4'120.30 · +15.2 %", both in the gain's colour (W16: no arrow). The arrow repeats
 * the sign, so it is left out while amounts are hidden.
 */
export function GainLine({
  position,
  currency,
  style = TypeScale.caption,
  table = false,
}: {
  position: Position;
  currency: string;
  style?: typeof TypeScale.caption | typeof TypeScale.bodyMedium;
  /** W16's gain column: one line, without the arrow. */
  table?: boolean;
}) {
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const gain = shownGain(position, currency);
  if (!gain) return null;
  const negative = gain.amount.startsWith('-');
  const zero = /^[-+]?0*(\.0*)?$/.test(gain.amount);
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: table ? 'nowrap' : 'wrap',
        alignItems: 'center',
        justifyContent: 'flex-end',
        columnGap: Spacing.one,
      }}
    >
      {!table && !hidden && !zero ? (
        <Icon
          name={negative ? 'arrow-down-right' : 'arrow-up-right'}
          size={12}
          color={negative ? theme.statusLoss : theme.statusGain}
        />
      ) : null}
      <Amount
        value={gain.amount}
        currency={gain.currency}
        signRole="change"
        tone="gainLoss"
        style={style}
      />
      {gain.percent != null ? (
        <>
          <Text style={{ ...style, color: theme.textSecondary }}>{'·'}</Text>
          <Figure
            value={gain.percent}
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

/** The note on where the cost basis comes from (costBasisNoteId); nothing for none. */
export function CostBasisNote({ position }: { position: Position }) {
  const intl = useIntl();
  const theme = useTheme();
  const id = costBasisNoteId(position);
  if (!id) return null;
  return <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{msg(intl, id)}</Text>;
}

/** The row's spoken summary: name, value, its status, units and gain, masked like the visible text. */
export function usePositionLabel(
  position: ListedPosition,
  currency: string,
  asOf: string | null,
  showPrice = true,
  /** Investments words a missing gain differently (noGainReason). */
  investments = false,
  /** Says the gain's amount too, not only its percentage. */
  showGainAmount = investments,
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
    showGainAmount && shown && !hidden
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
    value,
    // An unknown value already says so in place of its amount.
    isValueKnown(position.valueStatus)
      ? valueStatusTexts(position.valueStatus, asOf, intl)?.label
      : null,
    msg(intl, 'portfolio.positions.units', { units: units.label }),
    heldInText(intl, position),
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
  positionHref,
  investments,
  asOf,
  first,
}: {
  position: ListedPosition;
  currency: string;
  onOpen?: () => void;
  positionHref?: PositionViewProps['positionHref'];
  investments?: PositionViewProps['investments'];
  asOf: string | null;
  first: boolean;
}) {
  const theme = useTheme();
  const intl = useIntl();
  const hidden = useAmountsHidden();
  const units = figureTexts(intl, { value: position.quantity, kind: 'quantity', masked: hidden });
  const summary = onOpen != null;
  // The whole name, then the figures on their own line, instead of a cut-off name.
  const rowLayout = useRowLayout();
  // With large text, Investments rows stack too: else a short value leaves the name 120 px and
  // the ISIN breaks mid-word (#754, Android 200 %).
  const stacked = rowLayout.stacked && (summary || investments != null);
  // M28: the name takes up to two lines beside the figures; only large text stacks them.
  const sideBySide = investments != null && !rowLayout.stacked;
  // Beside the figures, the name keeps room for a whole ISIN: long amounts and a gain line
  // move the figures to their own line instead of breaking the ISIN mid-word.
  const { fontScale } = useWindowDimensions();
  const nameMinWidth = Math.ceil(ISIN_MIN_WIDTH * Math.max(1, fontScale || 1));
  const label = usePositionLabel(
    position,
    currency,
    asOf,
    !investments && !summary,
    investments != null,
  );
  const gain = shownGain(position, currency);
  const rowStyle = {
    minHeight: positionHref ? TouchTarget : 44,
    borderColor: theme.borderDefault,
    // M05, M28: lines between the rows only.
    borderTopWidth: (summary || investments) && !first ? 1 : 0,
    borderBottomWidth: summary || investments ? 0 : 1,
    paddingVertical: investments ? Spacing.compact : Spacing.two,
    paddingHorizontal: investments ? Spacing.three : 0,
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
        <View
          style={{
            flex: 1,
            // Grows from nothing, so a long name wraps to two lines before the figures wrap.
            flexBasis: sideBySide ? 0 : undefined,
            minWidth: sideBySide ? nameMinWidth : 120,
            gap: Spacing.one,
          }}
        >
          <Text
            // M28: up to two lines beside the figures, the whole name in the row's label; a
            // stacked row has the full width for the whole name.
            numberOfLines={!stacked && investments ? 2 : summary && !stacked ? 1 : undefined}
            style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}
          >
            {position.displayName}
          </Text>
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
            {[
              msg(
                intl,
                position.isin ? 'portfolio.positions.unitsIsin' : 'portfolio.positions.units',
                {
                  units: units.display,
                  isin: position.isin ?? '',
                },
              ),
              heldInText(intl, position),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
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
          testID="position-figures"
          style={{
            alignItems: 'flex-end',
            gap: Spacing.one,
            flexShrink: sideBySide ? 0 : undefined,
            // Stays on the right when it needs its own line.
            marginStart: summary || investments ? 'auto' : undefined,
            width: stacked ? '100%' : undefined,
          }}
        >
          <Amount
            value={position.valueInAccountCurrency}
            currency={currency}
            valueKnown={isValueKnown(position.valueStatus)}
            style={investments ? TypeScale.numberMedium : undefined}
          />
          {investments ? (
            <>
              <GainLine position={position} currency={currency} />
              {gain?.percent == null && showsGainPercent(position, currency, true) ? (
                <Figure value={null} kind="percent" style={TypeScale.caption} />
              ) : null}
              <NoGainNote position={position} currency={currency} investments />
            </>
          ) : null}
          {!investments && gain != null ? (
            <Amount
              value={gain.amount}
              currency={gain.currency}
              signRole="change"
              style={TypeScale.caption}
            />
          ) : null}
          {!investments && (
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
          valueSourceDate={asOf}
          interactive={false}
        />
        {!investments ? <NoGainNote position={position} currency={currency} /> : null}
        <CostBasisNote position={position} />
      </View>
    </>
  );
  if (positionHref) {
    return (
      <Link href={positionHref(position.securityId)} push asChild>
        <Pressable accessibilityRole="link" accessibilityLabel={label} style={rowStyle}>
          {content}
        </Pressable>
      </Link>
    );
  }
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
export function PositionList(props: PositionViewProps) {
  const { positions, currency, onOpen, positionHref, investments } = props;
  const theme = useTheme();
  return (
    <View
      style={
        investments
          ? {
              // M28: the rows in one card.
              borderWidth: 1,
              borderColor: theme.borderDefault,
              borderRadius: Radii.card,
              backgroundColor: theme.bgSurface,
              overflow: 'hidden',
            }
          : { gap: Spacing.one }
      }
    >
      {positions.map((position, index) => (
        <PositionRow
          key={position.securityId}
          position={position}
          currency={currency}
          onOpen={onOpen}
          positionHref={positionHref}
          investments={investments}
          asOf={position.merged?.asOf ?? statementDate(props)}
          first={index === 0}
        />
      ))}
    </View>
  );
}
