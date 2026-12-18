import type { IntlShape } from 'react-intl';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { labelFor } from '@/api/enum-label';
import type { components } from '@/api/schema';
import { Amount, SectionCard } from '@/components/shared';
import { figureTexts } from '@/components/shared/figure';
import { Spacing, TypeScale } from '@/constants/theme';
import { SECTION_LABELS } from '@/features/portfolio-view/model';
import { useTheme } from '@/hooks/use-theme';

import { InfoText, msg } from './overview-text';

const LABELS = {
  ...SECTION_LABELS,
  CARDS: 'overview.composition.cardCredit',
  CASH_AND_SAVINGS: 'overview.composition.cash',
  DEPOT: 'overview.composition.investments',
  PROPERTY_AND_MORTGAGE: 'overview.composition.property',
};

const DIAMETER = 120;
// W01 legend rows: 20 px text, 26 px apart.
const LEGEND_ROW_GAP = 6;
const CENTER = DIAMETER / 2;
const RADIUS = 51;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type Composition = components['schemas']['NetWorthResponse']['composition'];

export function CompositionCard({
  data,
  currency,
  hidden,
  intl,
}: {
  data: Composition;
  currency: string;
  hidden: boolean;
  intl: IntlShape;
}) {
  const theme = useTheme();
  const colors: Record<Composition['assets'][number]['section'], string> = {
    PROPERTY_AND_MORTGAGE: theme.chart3,
    DEPOT: theme.chart1,
    PILLAR_3A: theme.chart5,
    PENSION: theme.chart6,
    CASH_AND_SAVINGS: theme.chart2,
    CRYPTO: theme.chart4,
    CARDS: theme.chartOther,
    OTHER: theme.chartOther,
  };
  const slices = [];
  let offset = 0;
  for (const asset of data.assets) {
    const color = Object.hasOwn(colors, asset.section) ? colors[asset.section] : theme.chartOther;
    // This conversion is only for SVG geometry. The legend formats the server's exact decimal.
    const length = (Number(asset.share) / 100) * CIRCUMFERENCE;
    const gap = length < CIRCUMFERENCE ? Math.min(1, length / 2) : 0;
    slices.push({ ...asset, color, length: length - gap, offset });
    offset += length;
  }

  return (
    <SectionCard testID="overview-composition" padding={Spacing.four}>
      {/* W01: 16 px between header, chart, notice and footer (SectionCard's own gap is 12). */}
      <View style={{ gap: Spacing.three }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Text
            accessibilityRole="header"
            style={{ ...TypeScale.headingSmall, color: theme.textPrimary }}
          >
            {msg(intl, 'overview.composition.title')}
          </Text>
          {/* W01's brand/primary: 4.53:1 on the white card, unlike on the canvas (02-visual-foundations). */}
          <Text style={{ ...TypeScale.bodyMedium, color: theme.brandPrimary }}>
            {msg(intl, 'overview.composition.byType')}
          </Text>
        </View>
        {slices.length > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three }}>
            <View aria-hidden importantForAccessibility="no-hide-descendants">
              <Svg width={DIAMETER} height={DIAMETER} viewBox="0 0 120 120">
                {slices.map(({ section, color, length, offset }) =>
                  length > 0 ? (
                    <Circle
                      key={section}
                      cx={CENTER}
                      cy={CENTER}
                      r={RADIUS}
                      fill="none"
                      stroke={color}
                      strokeWidth={18}
                      strokeDasharray={[length, CIRCUMFERENCE]}
                      strokeDashoffset={-offset}
                      rotation={-90}
                      originX={CENTER}
                      originY={CENTER}
                    />
                  ) : null,
                )}
              </Svg>
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: LEGEND_ROW_GAP }}>
              {slices.map(({ section, color, share }) => {
                const label = msg(intl, labelFor(LABELS, section, 'portfolio.section.other'));
                // W01 shares are visible in privacy mode. Only the amount below is masked.
                const percent = figureTexts(intl, { value: share, kind: 'percent' });
                return (
                  <View
                    key={section}
                    accessible
                    accessibilityLabel={msg(intl, 'overview.composition.legendItem', {
                      label,
                      share: percent.label,
                    })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}
                  >
                    <View
                      aria-hidden
                      style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }}
                    />
                    <Text style={{ ...TypeScale.bodyMedium, flex: 1, color: theme.textSecondary }}>
                      {label}
                    </Text>
                    <Text
                      style={{
                        ...TypeScale.bodyMedium,
                        color: theme.textPrimary,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {percent.display}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          <InfoText>{msg(intl, 'overview.composition.empty')}</InfoText>
        )}
        {!data.complete ? <InfoText warning>{msg(intl, 'total.incomplete')}</InfoText> : null}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTopWidth: 1,
            borderTopColor: theme.borderDefault,
            paddingTop: Spacing.three,
            gap: Spacing.two,
          }}
        >
          <InfoText>{msg(intl, 'overview.liabilities')}</InfoText>
          <Amount
            testID="overview-composition-liabilities"
            value={data.liabilities}
            currency={currency}
            masked={hidden}
            style={{
              ...TypeScale.bodyMedium,
              color: hidden ? theme.textSecondary : theme.statusLoss,
            }}
          />
        </View>
      </View>
    </SectionCard>
  );
}
