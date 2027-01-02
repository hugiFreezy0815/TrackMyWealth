import { useState } from 'react';
import { useIntl, type IntlShape } from 'react-intl';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { labelFor } from '@/api/enum-label';
import { Amount, ValueStatusBadge } from '@/components/shared';
import { amountTexts } from '@/components/shared/amount';
import { valueStatusTexts } from '@/components/shared/value-status';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ValueHistory } from '@/features/value-history/value-chart';
import type { NetWorth } from './overview-model';
import { InfoText, msg } from './overview-text';

const SECTION_LABELS: Record<NetWorth['sections'][number]['section'], string> = {
  CASH_AND_SAVINGS: 'overview.sections.CASH_AND_SAVINGS',
  PILLAR_3A: 'overview.sections.PILLAR_3A',
  PENSION: 'overview.sections.PENSION',
  DEPOT: 'overview.sections.DEPOT',
  CRYPTO: 'overview.sections.CRYPTO',
  CARDS: 'overview.sections.CARDS',
  PROPERTY_AND_MORTGAGE: 'overview.sections.PROPERTY_AND_MORTGAGE',
  OTHER: 'overview.sections.OTHER',
};

export const sectionLabelKey = (section: string) =>
  labelFor(SECTION_LABELS, section, 'overview.unknownSection');

/** M03: 12 px between tiles, 16 px inside, 2 per row on a phone; W01: 4 per row when they fit. */
const GAP = Spacing.compact;
const PADDING = Spacing.three;
const MIN_TILE_FOR_FOUR = 160;
/** M03 tile figure: 16 px bold; it steps down only when the figure would not fit on one line. */
const FIGURE_SIZE = 16;
const MIN_FIGURE_SIZE = 11;
/** Average advance of the figure's glyphs (semibold digits, "CHF", "'") in em; errs wide. */
const GLYPH_EM = 0.62;
/** The same for the mixed text of the change line. */
const TEXT_EM = 0.56;

/** Narrower than this (at normal text size), two tiles could not hold their amounts. */
const MIN_WIDTH_FOR_TWO = 250;

export function columnsFor(width: number, fontScale = 1): 1 | 2 | 4 {
  if (width > 0 && width / fontScale < MIN_WIDTH_FOR_TWO) return 1;
  return Platform.OS === 'web' && width >= MIN_TILE_FOR_FOUR * 4 + GAP * 3 ? 4 : 2;
}

/**
 * The largest size (at most 16 px) at which `text` fits `available` px on one line: a figure is
 * never broken mid-number (UX-02 section 3) and the M03 two-column grid stays.
 */
export function figureSize(text: string, available: number): number {
  if (available <= 0) return FIGURE_SIZE;
  const fitting = Math.floor(available / (text.length * GLYPH_EM));
  return Math.max(MIN_FIGURE_SIZE, Math.min(FIGURE_SIZE, fitting));
}

/** S1 #16 (#481), Figma M03/W01: the server's sections in server order as compact tiles. */
export function SectionTiles({
  data,
  hidden,
  intl,
  changes,
  changePeriod,
  changeUncertain = false,
  onInvestments,
  onSection,
}: {
  data: NetWorth;
  hidden: boolean;
  intl: IntlShape;
  changes?: ValueHistory['sections'];
  /** The period of `changes`, and whether the server flags that change as possibly distorted. */
  changePeriod?: ValueHistory['period'];
  changeUncertain?: boolean;
  /** Gets the currency the tiles show, so Investments shows the same subtotal. */
  onInvestments?: (currency: string) => void;
  /** Opens S9 for every other section, in the currency the tiles show. */
  onSection?: (section: NetWorth['sections'][number]['section'], currency: string) => void;
}) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  if (!data.sections.length) return null;
  const columns = columnsFor(width, fontScale || 1);
  // Whole pixels: a rounded-up tile would push the last one of a row onto the next line (Android).
  const tileWidth = width > 0 ? Math.floor((width - GAP * (columns - 1)) / columns) : undefined;
  return (
    <View
      testID="overview-section-tiles"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}
    >
      {data.sections.map((section) => {
        const title = msg(intl, sectionLabelKey(section.section));
        const open =
          section.section === 'DEPOT' && onInvestments
            ? () => onInvestments(data.currency)
            : // A section only a newer server knows has no page here.
              onSection && Object.hasOwn(SECTION_LABELS, section.section)
              ? () => onSection(section.section, data.currency)
              : undefined;
        const TileHeading = open ? Pressable : View;
        const change = changes?.find((item) => item.section === section.section)?.change;
        const valueKnown = section.valueStatus !== 'UNKNOWN';
        const texts = amountTexts(intl, {
          value: section.subtotal,
          currency: data.currency,
          masked: hidden,
          valueKnown,
        });
        const size = figureSize(texts.display, ((tileWidth ?? 0) - PADDING * 2) / (fontScale || 1));
        const status = valueStatusTexts(section.valueStatus, null, intl)?.label;
        return (
          <View
            key={section.section}
            testID={'overview-section-' + section.section}
            style={{
              width: tileWidth ?? '47%',
              padding: PADDING,
              gap: Spacing.one,
              borderRadius: Radii.card,
              borderWidth: 1,
              borderColor: theme.borderDefault,
              backgroundColor: theme.bgSurface,
            }}
          >
            <TileHeading
              accessible
              accessibilityRole={open ? 'link' : undefined}
              accessibilityLabel={[title, texts.label, status].filter(Boolean).join(', ')}
              accessibilityHint={
                open ? msg(intl, 'overview.sections.open', { section: title }) : undefined
              }
              onPress={open}
              style={{ gap: Spacing.one, minHeight: open ? 44 : undefined }}
            >
              <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{title}</Text>
              <Amount
                testID={'overview-section-' + section.section + '-amount'}
                value={section.subtotal}
                currency={data.currency}
                masked={hidden}
                valueKnown={valueKnown}
                numberOfLines={1}
                style={{
                  fontSize: size,
                  lineHeight: Math.round(size * 1.5),
                  fontWeight: '600',
                  color: theme.textPrimary,
                }}
              />
            </TileHeading>
            {change && changePeriod ? (
              <SectionChangeLine
                amount={change.amount}
                currency={data.currency}
                period={changePeriod}
                hidden={hidden}
                uncertain={changeUncertain}
                available={tileWidth ? tileWidth - PADDING * 2 : undefined}
              />
            ) : null}
            <ValueStatusBadge status={section.valueStatus} />
            {!section.complete ? (
              <InfoText warning>{msg(intl, 'total.incomplete')}</InfoText>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/**
 * M03 tile line "+CHF 1'240 this month": gain/loss colour unless hidden or possibly distorted. It
 * stays on one line: when "past month" does not fit, the switch's own label "1M" replaces it.
 */
function SectionChangeLine({
  amount,
  currency,
  period,
  hidden,
  uncertain,
  available,
}: {
  amount: string;
  currency: string;
  period: ValueHistory['period'];
  hidden: boolean;
  uncertain: boolean;
  /** Width for the line; unknown before the first layout. */
  available?: number;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const { display } = amountTexts(intl, {
    value: amount,
    currency,
    signRole: 'change',
    masked: hidden,
  });
  const color =
    hidden || uncertain
      ? theme.textSecondary
      : display.startsWith('−')
        ? theme.statusLoss
        : display.startsWith('+')
          ? theme.statusGain
          : theme.textSecondary;
  const range = msg(intl, `history.chipRange.${period}`);
  const lineWidth = (display.length + 1 + range.length) * TypeScale.labelSmall.fontSize * TEXT_EM;
  const fits = available === undefined || lineWidth * (fontScale || 1) <= available;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 4 }}>
      <Amount
        value={amount}
        currency={currency}
        masked={hidden}
        signRole="change"
        style={{ ...TypeScale.labelSmall, color }}
      />
      <Text accessibilityLabel={range} style={{ ...TypeScale.labelSmall, color }}>
        {fits ? range : msg(intl, `history.period.${period}`)}
      </Text>
    </View>
  );
}
