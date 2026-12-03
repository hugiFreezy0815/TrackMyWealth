import { useIntl, type IntlShape } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Badge, ChangeChip, directionOf, figureTexts } from '@/components/shared';
import { linkKeyProps } from '@/components/shared/link-key';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { msg } from '@/features/overview/overview-text';
import { formatDate, formatDayMonth } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';

import {
  daysUntil,
  isInvestmentDepot,
  needsHoldsPositions,
  type PortfolioAccount,
  type PortfolioSection,
} from './model';
import { usePositionAccounts } from './use-position-accounts';

/** "28 Oct", or with the year when that is not the year of the view (M05). */
export function shortDate(date: string, asOf: string, locale: string): string {
  return date.slice(0, 4) === asOf.slice(0, 4)
    ? formatDayMonth(date, locale)
    : formatDate(date, locale);
}

/** The card's due date (M05); null without one. Date arithmetic, never a money figure. */
export function dueText(intl: IntlShape, dueDate: string | null): string | null {
  const days = dueDate ? daysUntil(dueDate, new Date()) : null;
  if (dueDate === null || days === null) return null;
  return days < 0
    ? msg(intl, 'portfolio.card.overdue', { date: formatDate(dueDate, intl.locale) })
    : msg(intl, 'portfolio.card.due', { count: days });
}

export function ReconciledBadge() {
  const intl = useIntl();
  return <Badge tone="gain" icon="check" label={msg(intl, 'portfolio.reconciled')} />;
}

/** The unrealised gain of a depot or crypto account, or why there is none. */
export function HoldingsReturn({ account }: { account: PortfolioAccount }) {
  const intl = useIntl();
  const theme = useTheme();
  if (account.totalReturn != null) {
    const percent =
      account.totalReturnPercent != null
        ? figureTexts(intl, {
            value: account.totalReturnPercent,
            kind: 'percent',
            signRole: 'change',
          })
        : null;
    return (
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: Spacing.one,
          maxWidth: '100%',
        }}
      >
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {msg(intl, 'portfolio.unrealisedGain')}
        </Text>
        <ChangeChip
          amount={account.totalReturn}
          currency={account.currency}
          figure={
            percent
              ? {
                  text: percent.display,
                  label: percent.label,
                  direction: directionOf(percent.display),
                }
              : null
          }
        />
      </View>
    );
  }

  const reasons: string[] = [];
  if (account.balance == null) {
    reasons.push(
      msg(
        intl,
        account.positionsAsOf == null ? 'portfolio.gain.noHoldings' : 'portfolio.gain.missingValue',
      ),
    );
  }
  if (account.missingCostBasisCount != null) {
    reasons.push(
      msg(intl, 'portfolio.gain.missingBasis', { count: account.missingCostBasisCount }),
    );
  }
  if (account.foreignCurrencyCostBasisCount != null) {
    reasons.push(
      msg(intl, 'portfolio.gain.foreignBasis', {
        count: account.foreignCurrencyCostBasisCount,
        currency: account.currency,
      }),
    );
  }
  if (reasons.length === 0) return null;
  return (
    <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
      {msg(intl, 'portfolio.gain.unavailable', { reason: reasons.join(' · ') })}
    </Text>
  );
}

/** "View investments" for an account the Investments scope includes. */
export function InvestmentsLink({
  account,
  section,
  onInvestments,
}: {
  account: PortfolioAccount;
  section: PortfolioSection;
  onInvestments?: (accountId: string) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  // Only a depot without a snapshot needs its account summary to decide on the link.
  const positionAccounts = usePositionAccounts(
    onInvestments && needsHoldsPositions(account, section) ? [account.accountId] : [],
  );
  if (!onInvestments || !isInvestmentDepot(account, section, positionAccounts.ids)) return null;
  const open = () => onInvestments(account.accountId);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={msg(intl, 'investments.openDepot', { depot: account.name })}
      onPress={open}
      {...linkKeyProps(open)}
      style={{ minHeight: TouchTarget, justifyContent: 'center', alignSelf: 'flex-start' }}
    >
      <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>
        {msg(intl, 'investments.open')}
      </Text>
    </Pressable>
  );
}
