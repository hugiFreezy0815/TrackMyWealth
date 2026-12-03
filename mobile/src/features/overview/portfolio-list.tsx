import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import {
  Amount,
  Figure,
  Icon,
  InstitutionLogo,
  SectionCard,
  ValueStatusBadge,
} from '@/components/shared';
import { figureTexts } from '@/components/shared/figure';
import { Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { InfoText, msg } from './overview-text';
import type { PortfoliosViewProps } from './portfolios-view-props';

/** Below this width (at normal text size) the amounts go under the name, so no word breaks. */
const SIDE_BY_SIDE_WIDTH = 350;

/**
 * S1 #18–#22 as rows (M03). A row shows its portfolio's period return (#645), never the wealth
 * change; a status that needs attention takes its place. The "≈" line shows only when the portfolio
 * and overview currencies differ.
 */
export function PortfolioList({ items, hidden, intl, returns, onPortfolio }: PortfoliosViewProps) {
  const theme = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / (fontScale || 1) < SIDE_BY_SIDE_WIDTH;
  return (
    <SectionCard padding={0}>
      <View>
        {items.length === 0 ? (
          <View style={{ padding: Spacing.three }}>
            <InfoText>{msg(intl, 'overview.portfolio.empty')}</InfoText>
          </View>
        ) : null}
        {items.map((item, index) => {
          const percent = item.valueStatus === 'CURRENT' ? (returns[item.id] ?? null) : null;
          const hint =
            onPortfolio && !hidden && percent != null
              ? msg(intl, 'history.return', {
                  percent: figureTexts(intl, {
                    value: percent,
                    kind: 'percent',
                    signRole: 'change',
                  }).label,
                })
              : undefined;
          return (
            <Pressable
              key={item.id}
              accessibilityRole={onPortfolio ? 'button' : undefined}
              accessibilityLabel={onPortfolio ? item.name : undefined}
              accessibilityHint={hint}
              onPress={onPortfolio ? () => onPortfolio(item.id) : undefined}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Spacing.compact,
                paddingHorizontal: Spacing.three,
                paddingVertical: Spacing.compact,
                borderTopWidth: index > 0 ? 1 : 0,
                borderTopColor: theme.borderDefault,
              }}
            >
              <InstitutionLogo
                name={item.name}
                logoUrl={item.logoUrl}
                personalAssetsDefault={item.personalAssetsDefault}
                size={40}
              />
              <View
                style={{
                  flex: 1,
                  minWidth: 0,
                  flexDirection: stacked ? 'column' : 'row',
                  alignItems: stacked ? 'stretch' : 'center',
                  gap: stacked ? Spacing.one : Spacing.compact,
                }}
              >
                <View style={{ flex: stacked ? undefined : 1, minWidth: 0, gap: Spacing.half }}>
                  <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
                    {item.name}
                  </Text>
                  <InfoText small>
                    {item.personalAssetsDefault
                      ? msg(intl, 'overview.portfolio.personalAssets')
                      : msg(intl, 'overview.portfolio.subtitle', {
                          count: item.activeAccountCount,
                          currency: item.portfolioCurrency,
                        })}
                  </InfoText>
                  <ValueStatusBadge status={item.valueStatus} interactive={!onPortfolio} />
                  {!item.complete ? (
                    <InfoText small warning>
                      {msg(intl, 'total.incomplete')}
                    </InfoText>
                  ) : null}
                </View>
                {/* M03: right of the name; the amounts never shrink. */}
                <View
                  style={{
                    alignItems: 'flex-end',
                    flexShrink: 0,
                    gap: Spacing.half,
                  }}
                >
                  <Amount
                    value={item.total}
                    currency={item.portfolioCurrency}
                    masked={hidden}
                    valueKnown={item.valueStatus !== 'UNKNOWN'}
                    style={TypeScale.numberMedium}
                  />
                  {percent != null ? (
                    <Figure
                      value={percent}
                      kind="percent"
                      signRole="change"
                      tone="gainLoss"
                      masked={hidden}
                      style={TypeScale.labelSmall}
                    />
                  ) : null}
                  {item.portfolioCurrency !== item.workspaceCurrency ? (
                    <Amount
                      value={item.totalInWorkspaceCurrency}
                      currency={item.workspaceCurrency}
                      masked={hidden}
                      approx
                      valueKnown={item.valueStatus !== 'UNKNOWN'}
                      style={{ ...TypeScale.caption, color: theme.textSecondary }}
                    />
                  ) : null}
                </View>
              </View>
              {onPortfolio ? (
                <Icon name="chevron-right" size={18} color={theme.textTertiary} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </SectionCard>
  );
}
