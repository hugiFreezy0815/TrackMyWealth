import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Amount, Icon, InstitutionLogo, SectionCard } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import type { PortfolioListItem } from '@/features/portfolio-view/model';
import { useRowLayout } from '@/hooks/use-row-layout';
import { useTheme } from '@/hooks/use-theme';

import { AccountStatusBadge, accountLabel, accountSubtitle, cardLine } from './account-text';
import { accountStatus, convertedValue, type SectionAccount } from './model';

export type AccountsProps = {
  accounts: readonly SectionAccount[];
  /** For the logos, by `portfolioId`. */
  portfolios: readonly PortfolioListItem[];
  /** Names the table for screen readers. */
  title: string;
  onAccount: (accountId: string) => void;
};

export function PortfolioLogo({
  account,
  portfolios,
  size,
}: {
  account: SectionAccount;
  portfolios: readonly PortfolioListItem[];
  size: number;
}) {
  const portfolio = portfolios.find(({ id }) => id === account.portfolioId);
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexShrink: 0 }}
    >
      <InstitutionLogo
        name={account.portfolioName}
        logoUrl={portfolio?.logoUrl}
        personalAssetsDefault={portfolio?.personalAssetsDefault}
        size={size}
      />
    </View>
  );
}

/** M26: one card with a row per account. */
export function AccountList({ accounts, portfolios, onAccount }: AccountsProps) {
  return (
    <SectionCard padding={0}>
      <View>
        {accounts.map((account, index) => (
          <AccountListRow
            key={account.id}
            account={account}
            portfolios={portfolios}
            first={index === 0}
            onPress={() => onAccount(account.id)}
          />
        ))}
      </View>
    </SectionCard>
  );
}

function AccountListRow({
  account,
  portfolios,
  first,
  onPress,
}: {
  account: SectionAccount;
  portfolios: readonly PortfolioListItem[];
  first: boolean;
  onPress: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const { stacked } = useRowLayout();
  const converted = convertedValue(account);
  const card = cardLine(intl, account);
  const muted = { ...TypeScale.caption, color: theme.textSecondary };
  return (
    <Pressable
      testID={'section-account-' + account.id}
      accessibilityRole="button"
      accessibilityLabel={accountLabel(intl, account, hidden)}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.compact,
        paddingHorizontal: Spacing.three,
        paddingVertical: Spacing.compact,
        borderTopWidth: first ? 0 : 1,
        borderColor: theme.borderDefault,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <PortfolioLogo account={account} portfolios={portfolios} size={40} />
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'flex-start' : 'center',
          gap: stacked ? Spacing.one : Spacing.two,
        }}
      >
        <View style={{ flex: stacked ? undefined : 1, minWidth: 0, maxWidth: '100%', gap: 2 }}>
          <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{account.name}</Text>
          <Text style={muted}>{accountSubtitle(intl, account)}</Text>
          {card ? <Text style={muted}>{card}</Text> : null}
          {accountStatus(account).status === 'CURRENT' ? null : (
            <AccountStatusBadge account={account} />
          )}
        </View>
        <View style={{ alignItems: stacked ? 'flex-start' : 'flex-end' }}>
          <Amount
            value={account.balance}
            currency={account.currency}
            valueKnown={account.valueKnown}
            style={{ ...TypeScale.numberMedium, color: theme.textPrimary }}
          />
          {converted !== null ? (
            <Amount value={converted} currency={account.requestedCurrency} approx style={muted} />
          ) : null}
        </View>
      </View>
      <Icon name="chevron-right" size={16} color={theme.textSecondary} />
    </Pressable>
  );
}
