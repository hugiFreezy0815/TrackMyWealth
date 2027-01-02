import { Link, type Href } from 'expo-router';
import { useState, type CSSProperties } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import {
  Amount,
  Figure,
  Icon,
  InstitutionLogo,
  ValueStatusBadge,
  figureTexts,
} from '@/components/shared';
import { isValueKnown } from '@/components/shared/value-status';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { msg } from '@/features/overview/overview-text';
import { useTheme } from '@/hooks/use-theme';

import {
  PositionList,
  CostBasisNote,
  GainLine,
  NoGainNote,
  heldInText,
  noGainReason,
  showsGainPercent,
  statementDate,
  usePositionLabel,
  type PositionViewProps,
} from './position-list';
import {
  POSITION_TABLE_MIN_WIDTH,
  type ListedPosition,
  type Position,
  type PositionSort,
} from './model';
import { shownGain } from './position-gain';
import { ShareBar } from './share-bar';

const SR_ONLY: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

/**
 * W03: the widths the depot page's table needs, measured, because an open transaction takes 400 px
 * beside it. Below the first the price moves into the Position cell, below the second the positions
 * are a list.
 */
const PRICE_COLUMN_MIN_WIDTH = 950;
const DEPOT_TABLE_MIN_WIDTH = 680;
/** The Weight column: its bar, the percentage and the cell's padding. */
const WEIGHT_COLUMN_WIDTH = 130;
const WEIGHT_BAR_WIDTH = 48;

function PositionCell({
  position,
  currency,
  onOpen,
  href,
  asOf,
  investments,
  showGainAmount,
  logo,
  price,
}: {
  position: ListedPosition;
  currency: string;
  onOpen?: () => void;
  href?: Href;
  asOf: string | null;
  investments: boolean;
  showGainAmount: boolean;
  logo: boolean;
  price: boolean;
}) {
  const theme = useTheme();
  const intl = useIntl();
  // The Portfolio View's table links to the account and has no price (W02).
  const summary = onOpen != null;
  const label = usePositionLabel(position, currency, asOf, !summary, investments, showGainAmount);
  const heldIn = heldInText(intl, position);
  const content = (
    <>
      <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
        {position.displayName}
      </Text>
      {investments ? (
        // W16: "{ISIN} · price CHF 99.85" on one line; the depot heads its own table.
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.one }}
        >
          {position.isin ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
              {position.isin}
              {heldIn || (price && position.price != null && position.priceCurrency) ? ' ·' : ''}
            </Text>
          ) : null}
          {/* Its own text, so that a narrow cell moves it to the next line whole. */}
          {heldIn ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{heldIn}</Text>
          ) : null}
          {price && position.price != null && position.priceCurrency ? (
            <>
              <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
                {msg(intl, 'investments.pricePrefix')}
              </Text>
              <Amount
                value={position.price}
                currency={position.priceCurrency}
                style={{ ...TypeScale.caption, color: theme.textSecondary }}
              />
            </>
          ) : null}
        </View>
      ) : position.isin ? (
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{position.isin}</Text>
      ) : null}
      {/* Shown on Investments too, unlike the phone row: W16 puts "price {price}" in this cell
          because the table has no Price column (PO 2026-11-22). */}
      {!investments && price && position.price != null && position.priceCurrency ? (
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.one }}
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
    </>
  );
  const style = { minHeight: 44, justifyContent: 'center' as const, gap: Spacing.one };
  const body = logo ? (
    <>
      <View aria-hidden>
        <InstitutionLogo name={position.displayName} size={32} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>{content}</View>
    </>
  ) : (
    content
  );
  const logoStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  } as const;
  if (href) {
    return (
      <Link href={href} push asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={label}
          style={logo ? logoStyle : style}
        >
          {body}
        </Pressable>
      </Link>
    );
  }
  return onOpen ? (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint={msg(intl, 'portfolio.position.openHint')}
      onPress={onOpen}
      style={logoStyle}
    >
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={label} style={logo ? logoStyle : style}>
      {body}
    </View>
  );
}

/**
 * W02/W03 and ADR 0007 (Accepted): on web the depot positions are a semantic `<table>` with a
 * caption and `<th scope="col">` headers: Position (name + ISIN) | Units | Value | Unrealised
 * gain (amount + %). The depot page (W03) adds price, cost and the cash held. Narrow viewports fall back to the native list.
 */
export function PositionView(props: PositionViewProps) {
  const [width, setWidth] = useState<number>();
  if (!props.depotPage) return <PositionTable {...props} />;
  // The weights give way first: without room for them, the table stays as it is.
  const weighted =
    props.depotPage.weights != null && (width ?? 0) >= DEPOT_TABLE_MIN_WIDTH + WEIGHT_COLUMN_WIDTH;
  const room = (width ?? 0) - (weighted ? WEIGHT_COLUMN_WIDTH : 0);
  return (
    <View testID="depot-positions" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width !== undefined && width < DEPOT_TABLE_MIN_WIDTH ? (
        <PositionList {...props} />
      ) : (
        <PositionTable
          {...props}
          priceColumn={room >= PRICE_COLUMN_MIN_WIDTH}
          weightColumn={weighted}
        />
      )}
    </View>
  );
}

function PositionTable({
  priceColumn = false,
  weightColumn = false,
  ...props
}: PositionViewProps & { priceColumn?: boolean; weightColumn?: boolean }) {
  const { positions, currency, accountName, onOpen, positionHref, investments, depotPage } = props;
  const asOf = statementDate(props);
  const theme = useTheme();
  const intl = useIntl();
  const { width } = useWindowDimensions();
  if (width < POSITION_TABLE_MIN_WIDTH) return <PositionList {...props} />;
  const framed = onOpen != null || depotPage != null || investments != null;
  // W16: small capitals in a header row as high as its text (I7).
  const compactHeader = investments != null;
  const line = `1px solid ${theme.borderDefault}`;
  const cell: CSSProperties = {
    padding: `${Spacing.two}px ${Spacing.compact}px`,
    // W02 draws a frame around the table, so its lines only separate the rows.
    ...(framed ? { borderTop: line } : { borderBottom: line }),
    verticalAlign: framed ? 'middle' : 'top',
  };
  // Long security names may break anywhere; amounts and units must never break mid-number.
  const nameCell: CSSProperties = { ...cell, overflowWrap: 'anywhere' };
  const headerText = compactHeader
    ? ({ ...TypeScale.overline, color: theme.textSecondary, textTransform: 'uppercase' } as const)
    : ({ ...TypeScale.caption, fontWeight: '600', color: theme.textSecondary } as const);
  const numeric: CSSProperties = { textAlign: 'end' };
  function column(key: PositionSort['key'] | 'price' | 'weight', labelId: string) {
    const label = msg(intl, labelId);
    const onSort = investments?.onSort;
    const direction = investments?.sort?.key === key ? investments.sort.direction : undefined;
    return (
      <th
        key={key}
        scope="col"
        aria-sort={direction}
        style={{
          ...cell,
          ...(framed ? { borderTop: 0, backgroundColor: theme.bgSubtle } : null),
          ...(compactHeader
            ? {
                backgroundColor: undefined,
                // The button's 44 px target is the row's height: no padding above or below.
                paddingTop: 0,
                paddingBottom: 0,
                paddingInlineStart: key === 'name' ? Spacing.three : Spacing.compact,
              }
            : null),
          textAlign: key === 'name' ? 'start' : 'end',
        }}
      >
        {onSort ? (
          <button
            type="button"
            onClick={() => key !== 'price' && key !== 'weight' && onSort(key)}
            style={{
              ...headerText,
              // A plain DOM element: a unitless line height would multiply the font size.
              lineHeight: `${headerText.lineHeight}px`,
              // The app's 44 px target, as the rows and the phone's sort menu (small type only).
              minHeight: 44,
              padding: 0,
              border: 0,
              background: 'transparent',
              color: compactHeader ? theme.textSecondary : theme.brandLink,
              cursor: 'pointer',
            }}
          >
            <Text style={compactHeader ? headerText : { color: theme.brandLink }}>{label}</Text>
            {direction ? (
              <span style={{ display: 'inline-flex', verticalAlign: 'text-bottom' }}>
                <Icon
                  name={direction === 'ascending' ? 'chevron-up' : 'chevron-down'}
                  size={compactHeader ? 12 : 16}
                  color={compactHeader ? theme.textSecondary : theme.brandLink}
                />
              </span>
            ) : null}
          </button>
        ) : (
          <Text style={headerText}>{label}</Text>
        )}
      </th>
    );
  }
  const weights = weightColumn ? depotPage?.weights : undefined;
  const costCell = (position: ListedPosition) => (
    <td style={{ ...cell, ...numeric }}>
      {investments && position.costBasis == null ? (
        // W16 says it here; the gain cell then shows "–".
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {msg(intl, noGainReason(position, currency, true)?.id ?? 'investments.noBasis')}
        </Text>
      ) : (
        <Amount
          value={position.costBasis}
          currency={position.costBasisCurrency ?? currency}
          valueKnown={position.costBasisCurrency != null}
          style={investments ? { color: theme.textSecondary } : undefined}
        />
      )}
    </td>
  );
  const table = (
    <table
      data-testid="positions-table"
      style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto' }}
    >
      <caption style={SR_ONLY}>
        <Text>{msg(intl, 'portfolio.positions.caption', { account: accountName })}</Text>
      </caption>
      <thead>
        <tr>
          {column(
            'name',
            investments ? 'investments.column.security' : 'portfolio.positions.column.position',
          )}
          {column('units', 'portfolio.positions.column.units')}
          {priceColumn ? column('price', 'portfolio.positions.price') : null}
          {investments ? column('costBasis', 'investments.costBasis') : null}
          {column('value', 'portfolio.positions.column.value')}
          {depotPage ? column('costBasis', 'investments.costBasis') : null}
          {column('gain', 'portfolio.positions.column.gain')}
          {weights ? column('weight', 'portfolio.positions.column.weight') : null}
        </tr>
      </thead>
      <tbody>
        {positions.map((position) => (
          <tr key={position.securityId}>
            <td
              style={compactHeader ? { ...nameCell, paddingInlineStart: Spacing.three } : nameCell}
            >
              <PositionCell
                position={position}
                currency={currency}
                onOpen={onOpen}
                href={positionHref?.(position.securityId)}
                asOf={position.merged?.asOf ?? asOf}
                investments={investments != null}
                showGainAmount={investments != null || depotPage != null}
                logo={framed && !investments}
                price={onOpen == null && !priceColumn}
              />
            </td>
            <td style={{ ...cell, ...numeric }}>
              <Figure value={position.quantity} kind="quantity" style={TypeScale.bodyMedium} />
            </td>
            {priceColumn ? (
              <td style={{ ...cell, ...numeric }}>
                <Amount
                  value={position.price}
                  currency={position.priceCurrency ?? currency}
                  valueKnown={position.priceCurrency != null}
                />
              </td>
            ) : null}
            {investments ? costCell(position) : null}
            <td style={{ ...cell, ...numeric }}>
              <View style={{ alignItems: 'flex-end', gap: Spacing.one }}>
                <Amount
                  value={position.valueInAccountCurrency}
                  currency={currency}
                  valueKnown={isValueKnown(position.valueStatus)}
                  style={depotPage || investments ? TypeScale.labelMedium : undefined}
                />
                <ValueStatusBadge
                  status={position.valueStatus}
                  valueSourceDate={position.merged?.asOf ?? asOf}
                />
              </View>
            </td>
            {depotPage ? costCell(position) : null}
            <td style={{ ...cell, ...numeric }}>
              <View style={{ alignItems: 'flex-end', gap: Spacing.one }}>
                {investments ? (
                  <>
                    <GainLine
                      position={position}
                      currency={currency}
                      style={TypeScale.bodyMedium}
                      table
                    />
                    {/* "No cost basis" is in its own column (W16): a dash here. Other reasons stay;
                        a missing figure is never blank. */}
                    {position.costBasis == null ||
                    (shownGain(position, currency)?.percent == null &&
                      showsGainPercent(position, currency, true)) ? (
                      <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
                        {'–'}
                      </Text>
                    ) : (
                      <NoGainNote position={position} currency={currency} investments />
                    )}
                  </>
                ) : (
                  <>
                    <GainFigures
                      position={position}
                      currency={currency}
                      omitMissing={false}
                      colored={framed}
                    />
                    <NoGainNote position={position} currency={currency} />
                  </>
                )}
                <CostBasisNote position={position} />
              </View>
            </td>
            {weights ? (
              <td style={{ ...cell, ...numeric }}>
                <WeightFigure share={weights.get(position.securityId) ?? null} />
              </td>
            ) : null}
          </tr>
        ))}
        {depotPage?.cash.map((cash) => (
          <tr key={cash.currency}>
            <td style={nameCell}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Spacing.two,
                  minHeight: 44,
                }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: Radii.control,
                    backgroundColor: theme.bgSubtle,
                  }}
                >
                  <Icon name="wallet" size={16} color={theme.textSecondary} />
                </View>
                <View>
                  <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
                    {msg(intl, 'depot.cash')}
                  </Text>
                  <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
                    {cash.currency}
                  </Text>
                </View>
              </View>
            </td>
            <td style={cell} />
            {priceColumn ? <td style={cell} /> : null}
            <td style={{ ...cell, ...numeric }}>
              <Amount value={cash.amount} currency={cash.currency} />
            </td>
            <td style={cell} />
            <td style={cell} />
            {weights ? <td style={cell} /> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
  return framed ? (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.borderDefault,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: theme.bgSurface,
      }}
    >
      {/* Large amounts can make the table wider than its card: it scrolls sideways inside the
          rounded frame instead of losing its last columns (#754). */}
      <div data-testid="positions-table-scroller" style={{ overflowX: 'auto' }}>
        {table}
      </div>
    </View>
  ) : (
    table
  );
}

/** W03: a small bar and the server's share, which "Hide amounts" leaves visible; "–" without one. */
function WeightFigure({ share }: { share: string | null }) {
  const intl = useIntl();
  const theme = useTheme();
  const { display, label } = figureTexts(intl, { value: share, kind: 'percent' });
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: Spacing.two,
      }}
    >
      {share != null ? (
        <View style={{ width: WEIGHT_BAR_WIDTH }}>
          <ShareBar share={share} />
        </View>
      ) : null}
      <Text
        accessibilityLabel={label}
        style={{
          ...TypeScale.bodyMedium,
          color: theme.textSecondary,
          fontVariant: ['tabular-nums'],
        }}
      >
        {display}
      </Text>
    </View>
  );
}

/**
 * The gain amount in its own currency and its percentage (#527); "–" without a gain unless
 * Investments explains it in a note.
 */
function GainFigures({
  position,
  currency,
  omitMissing,
  colored,
}: {
  position: Position;
  currency: string;
  omitMissing: boolean;
  /** W02, W03: the amount too, not only the percentage. */
  colored: boolean;
}) {
  const gain = shownGain(position, currency);
  return (
    <>
      {gain != null ? (
        <Amount
          value={gain.amount}
          currency={gain.currency}
          signRole="change"
          tone={colored ? 'gainLoss' : undefined}
          style={TypeScale.bodyMedium}
        />
      ) : null}
      {showsGainPercent(position, currency, omitMissing) && (
        <Figure
          value={gain?.percent ?? null}
          kind="percent"
          signRole="change"
          tone="gainLoss"
          style={TypeScale.caption}
        />
      )}
    </>
  );
}
