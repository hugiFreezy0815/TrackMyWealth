import type { CSSProperties } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import { Amount, Figure, InstitutionLogo, ValueStatusBadge } from '@/components/shared';
import { linkKeyProps } from '@/components/shared/link-key';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { typeMessageKey } from '@/features/portfolio-view/model';
import { layoutFor } from '@/features/shell/navigation';
import { useTheme } from '@/hooks/use-theme';
import { InfoText, msg } from './overview-text';
import { PortfolioList } from './portfolio-list';
import type { PortfoliosViewProps } from './portfolios-view-props';

/** W01: the table's outer edges have more room than the space between its columns. */
const EDGE_PADDING = 20;

/**
 * S1 #18–#22 on a desktop browser (W01, ADR 0007): a semantic table. The last column is the return
 * over the selected period, and its header names that period. Narrow windows get the phone list.
 */
export function PortfoliosView(props: PortfoliosViewProps) {
  const { items, hidden, intl, period, returns, onPortfolio } = props;
  const theme = useTheme();
  const { width } = useWindowDimensions();
  if (layoutFor(width) !== 'desktop' || items.length === 0) return <PortfolioList {...props} />;

  const cell: CSSProperties = {
    paddingBlock: Spacing.one,
    paddingInlineStart: Spacing.two,
    paddingInlineEnd: Spacing.two,
    borderTop: `1px solid ${theme.borderDefault}`,
  };
  const start: CSSProperties = { ...cell, textAlign: 'start', overflowWrap: 'anywhere' };
  const first: CSSProperties = { ...start, paddingInlineStart: EDGE_PADDING };
  // Amounts never break inside the number.
  const end: CSSProperties = { ...cell, textAlign: 'end', whiteSpace: 'nowrap' };
  const last: CSSProperties = { ...end, paddingInlineEnd: EDGE_PADDING };
  const header = (id: string, style: CSSProperties, label?: string) => (
    <th scope="col" aria-label={label} style={{ ...style, borderTop: 0, paddingBlock: 10 }}>
      <Text style={{ ...TypeScale.labelSmall, color: theme.textSecondary }}>{msg(intl, id)}</Text>
    </th>
  );
  return (
    <div
      style={{
        border: `1px solid ${theme.borderDefault}`,
        borderRadius: Radii.card,
        backgroundColor: theme.bgSurface,
        overflow: 'hidden',
      }}
    >
      <table
        data-testid="portfolios-table"
        aria-label={msg(intl, 'overview.portfolios')}
        style={{ width: '100%', borderCollapse: 'collapse' }}
      >
        <thead style={{ backgroundColor: theme.bgSubtle }}>
          <tr>
            {header('overview.portfolios.column.portfolio', first)}
            {header('overview.portfolios.column.type', start)}
            {header('overview.portfolios.column.accounts', end)}
            {header('overview.portfolios.column.value', end)}
            {header(
              `history.period.${period}`,
              last,
              msg(intl, 'history.return', { percent: msg(intl, `history.chipRange.${period}`) }),
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const known = item.valueStatus !== 'UNKNOWN';
            const typeKey = typeMessageKey(item.portfolioType);
            const open = onPortfolio ? () => onPortfolio(item.id) : undefined;
            return (
              <tr key={item.id}>
                <td style={first}>
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      columnGap: Spacing.two,
                    }}
                  >
                    <Pressable
                      accessibilityRole={open ? 'link' : undefined}
                      accessibilityLabel={item.name}
                      onPress={open}
                      {...(open ? linkKeyProps(open) : {})}
                      style={{
                        minHeight: TouchTarget,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: Spacing.two,
                      }}
                    >
                      <InstitutionLogo
                        name={item.name}
                        logoUrl={item.logoUrl}
                        personalAssetsDefault={item.personalAssetsDefault}
                        size={32}
                      />
                      <Text
                        style={{
                          ...TypeScale.labelMedium,
                          color: theme.textPrimary,
                          flexShrink: 1,
                        }}
                      >
                        {item.name}
                      </Text>
                    </Pressable>
                    <ValueStatusBadge status={item.valueStatus} />
                    {!item.complete ? (
                      <InfoText small warning>
                        {msg(intl, 'total.incomplete')}
                      </InfoText>
                    ) : null}
                  </View>
                </td>
                <td style={start}>
                  <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary }}>
                    {[typeKey ? msg(intl, typeKey) : null, item.country]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </td>
                <td style={end}>
                  <Text style={{ ...TypeScale.numberMedium, color: theme.textPrimary }}>
                    {item.activeAccountCount}
                  </Text>
                </td>
                <td style={end}>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Amount
                      value={item.total}
                      currency={item.portfolioCurrency}
                      masked={hidden}
                      valueKnown={known}
                      style={TypeScale.numberMedium}
                    />
                    {item.portfolioCurrency !== item.workspaceCurrency ? (
                      <Amount
                        value={item.totalInWorkspaceCurrency}
                        currency={item.workspaceCurrency}
                        masked={hidden}
                        approx
                        valueKnown={known}
                        style={{ ...TypeScale.caption, color: theme.textSecondary }}
                      />
                    ) : null}
                  </View>
                </td>
                <td style={last}>
                  <Figure
                    value={returns[item.id] ?? null}
                    kind="percent"
                    signRole="change"
                    tone="gainLoss"
                    masked={hidden}
                    style={TypeScale.numberMedium}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
