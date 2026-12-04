import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Badge, Icon, ValueStatusBadge } from '@/components/shared';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { msg } from '@/features/overview/overview-text';
import { formatShortDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';

import { HoldingsReturn, InvestmentsLink, ReconciledBadge, dueText } from './account-parts';
import { accountTestId, rowDetail } from './account-row';
import { DepotPositions } from './depot-positions';
import type { PortfolioAccount, PortfolioSection } from './model';

type Props = {
  account: PortfolioAccount;
  section: PortfolioSection;
  asOf: string;
  onAccount: (accountId: string, tab?: 'positions') => void;
  onInvestments?: (accountId: string) => void;
};

/** M05 "Credit card": one line, because the section header already shows the amount. */
function SoleCard({ account, asOf, onAccount }: Props) {
  const intl = useIntl();
  const theme = useTheme();
  const due = dueText(intl, account.dueDate);
  const reconciled = account.reconciliationStatus === 'RECONCILED';
  const detail = [
    account.name,
    account.maskedIdentifier,
    account.statementDate &&
      msg(intl, 'portfolio.card.statement', {
        date: formatShortDate(account.statementDate, asOf, intl.locale),
      }),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View testID={accountTestId(account.accountId)}>
      <Pressable
        accessibilityRole="button"
        onPress={() => onAccount(account.accountId)}
        style={{
          minHeight: TouchTarget,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.two,
          paddingVertical: Spacing.two,
          // The line is shorter than its touch area.
          marginTop: -6,
          marginBottom: -Spacing.two,
        }}
      >
        <View
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: Spacing.one,
          }}
        >
          <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary, flexShrink: 1 }}>
            {detail}
          </Text>
          {reconciled || due ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one }}>
              {reconciled ? <ReconciledBadge /> : null}
              {due ? <Badge tone="warning" icon="clock" label={due} /> : null}
            </View>
          ) : null}
        </View>
        <Icon name="chevron-right" size={16} color={theme.textTertiary} />
      </Pressable>
      <ValueStatusBadge status={account.valueStatus} valueSourceDate={account.valueSourceDate} />
    </View>
  );
}

/** M05 "Depot": its figures and positions, then the way to the account. */
function SoleDepot({ account, section, onAccount, onInvestments }: Props) {
  const intl = useIntl();
  const theme = useTheme();
  const open = msg(
    intl,
    section.section === 'CRYPTO' ? 'portfolio.crypto.open' : 'portfolio.depot.open',
  );
  return (
    <View testID={accountTestId(account.accountId)} style={{ gap: Spacing.two }}>
      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two }}
      >
        <HoldingsReturn account={account} />
        {account.reconciliationStatus === 'RECONCILED' ? <ReconciledBadge /> : null}
        <ValueStatusBadge status={account.valueStatus} valueSourceDate={account.valueSourceDate} />
      </View>
      <DepotPositions account={account} onAccount={onAccount} />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: Spacing.three,
        }}
      >
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {rowDetail(intl, account, section)}
        </Text>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: Spacing.four,
          }}
        >
          <InvestmentsLink account={account} section={section} onInvestments={onInvestments} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={open + ', ' + account.name}
            onPress={() => onAccount(account.accountId, 'positions')}
            style={{
              minHeight: TouchTarget,
              flexDirection: 'row',
              alignItems: 'center',
              gap: Spacing.one,
            }}
          >
            <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>{open}</Text>
            <Icon name="chevron-right" size={16} color={theme.brandLink} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** The only depot or card of a section (`soleAccount`): no row that repeats the subtotal. */
export function SoleAccount(props: Props) {
  return props.section.section === 'CARDS' ? <SoleCard {...props} /> : <SoleDepot {...props} />;
}
