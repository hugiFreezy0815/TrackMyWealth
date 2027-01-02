import type { CSSProperties } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';

import { Amount } from '@/components/shared';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { accountTypeLabel } from '@/features/account-detail/model';
import { msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { layoutFor } from '@/features/shell/navigation';
import { useTheme } from '@/hooks/use-theme';

import { AccountList, PortfolioLogo, type AccountsProps } from './account-list';
import { AccountStatusBadge, accountLabel, cardLine } from './account-text';
import { accountStatus, convertedValue } from './model';

/** W15: a table on a desktop, the M26 list below 1024 px. */
export function SectionAccounts(props: AccountsProps) {
  const { width } = useWindowDimensions();
  return layoutFor(width) === 'desktop' ? <AccountTable {...props} /> : <AccountList {...props} />;
}

const COLUMNS = ['account', 'type', 'identifier', 'value', 'status'] as const;

function AccountTable({ accounts, portfolios, title, onAccount }: AccountsProps) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const body = { ...TypeScale.bodyMedium, color: theme.textSecondary };
  const muted = { ...TypeScale.caption, color: theme.textSecondary };
  const cell = (index: number): CSSProperties => ({
    padding: `${Spacing.compact}px ${Spacing.two}px`,
    paddingInlineStart: index === 0 ? 20 : Spacing.two,
    paddingInlineEnd: index === COLUMNS.length - 1 ? 20 : Spacing.two,
    textAlign: COLUMNS[index] === 'value' ? 'end' : 'start',
    verticalAlign: 'middle',
  });
  const line = `1px solid ${theme.borderDefault}`;
  return (
    <div
      style={{
        overflowX: 'auto',
        background: theme.bgSurface,
        border: line,
        borderRadius: Radii.card,
      }}
    >
      <table aria-label={title} style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {COLUMNS.map((column, index) => (
              <th key={column} scope="col" style={cell(index)}>
                <Text
                  style={{
                    ...TypeScale.overline,
                    color: theme.textSecondary,
                    textTransform: 'uppercase',
                  }}
                >
                  {msg(intl, 'section.column.' + column)}
                </Text>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => {
            const converted = convertedValue(account);
            const card = cardLine(intl, account);
            return (
              <tr key={account.id} style={{ borderTop: line }}>
                <td style={{ ...cell(0), overflowWrap: 'anywhere' }}>
                  <Pressable
                    testID={'section-account-' + account.id}
                    accessibilityRole="link"
                    accessibilityLabel={accountLabel(intl, account, hidden)}
                    onPress={() => onAccount(account.id)}
                    style={{
                      minHeight: TouchTarget,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: Spacing.compact,
                    }}
                  >
                    <PortfolioLogo account={account} portfolios={portfolios} size={32} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
                        {account.name}
                      </Text>
                      <Text style={muted}>{account.portfolioName}</Text>
                      {card ? <Text style={muted}>{card}</Text> : null}
                    </View>
                  </Pressable>
                </td>
                <td style={cell(1)}>
                  <Text style={body}>{accountTypeLabel(account.accountType, intl)}</Text>
                </td>
                <td style={{ ...cell(2), whiteSpace: 'nowrap' }}>
                  <Text style={body}>{account.maskedIdentifier ?? '–'}</Text>
                </td>
                <td style={{ ...cell(3), whiteSpace: 'nowrap' }}>
                  <Amount
                    value={account.balance}
                    currency={account.currency}
                    valueKnown={account.valueKnown}
                    style={{ ...TypeScale.numberMedium, color: theme.textPrimary }}
                  />
                  {converted !== null ? (
                    <div>
                      <Amount
                        value={converted}
                        currency={account.requestedCurrency}
                        approx
                        style={muted}
                      />
                    </div>
                  ) : null}
                </td>
                <td style={cell(4)}>
                  {accountStatus(account).status === 'CURRENT' ? (
                    <Text style={body}>–</Text>
                  ) : (
                    <View style={{ alignItems: 'flex-start' }}>
                      <AccountStatusBadge account={account} />
                    </View>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
