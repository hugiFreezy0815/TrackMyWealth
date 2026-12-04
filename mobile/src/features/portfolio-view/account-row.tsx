import { useId } from 'react';
import { useIntl, type IntlShape } from 'react-intl';
import { Platform, Pressable, Text, View } from 'react-native';

import {
  Amount,
  Badge,
  Icon,
  ValueStatusBadge,
  amountTexts,
  isValueKnown,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { isNegativeAmount } from '@/features/overview/overview-model';
import { msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { formatDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';

import { HoldingsReturn, InvestmentsLink, ReconciledBadge, dueText } from './account-parts';
import { DepotPositions } from './depot-positions';
import {
  accountTypeMessageKey,
  hasPositions,
  type PortfolioAccount,
  type PortfolioSection,
} from './model';
import { useRowLayout } from '@/hooks/use-row-layout';

const date = (intl: IntlShape, value: string) => formatDate(value, intl.locale);
/** Test hook only, never shown or announced. */
export const accountTestId = (accountId: string) => `account-row-${accountId}`;

/** Row line 2 per section type (spec S2, "Row display per section"). */
export function rowDetail(
  intl: IntlShape,
  account: PortfolioAccount,
  section: PortfolioSection,
): string {
  const parts: string[] = [];
  const holdsPositions = section.section === 'DEPOT' || section.section === 'CRYPTO';
  if (holdsPositions && account.positionsCount != null) {
    parts.push(msg(intl, 'portfolio.depot.positions', { count: account.positionsCount }));
    if (account.positionsAsOf) {
      parts.push(msg(intl, 'portfolio.asOf', { date: date(intl, account.positionsAsOf) }));
    }
    return parts.join(' · ');
  }
  if (section.section === 'PROPERTY_AND_MORTGAGE' && account.accountType === 'CUSTOM_ASSET') {
    return account.valueSourceDate
      ? msg(intl, 'portfolio.account.manual', { date: date(intl, account.valueSourceDate) })
      : msg(intl, 'portfolio.account.manualUndated');
  }
  parts.push(msg(intl, accountTypeMessageKey(account.accountType)));
  if (account.maskedIdentifier) parts.push(account.maskedIdentifier);
  if (section.section === 'PILLAR_3A' || section.section === 'PENSION') {
    if (account.valueSourceDate) {
      parts.push(msg(intl, 'portfolio.asOf', { date: date(intl, account.valueSourceDate) }));
    }
  }
  if (account.statementDate) {
    parts.push(msg(intl, 'portfolio.card.statement', { date: date(intl, account.statementDate) }));
  }
  return parts.join(' · ');
}

export function PortfolioAccountRow({
  account,
  section,
  nested,
  portfolioCurrency,
  onAccount,
  onInvestments,
}: {
  account: PortfolioAccount;
  section: PortfolioSection;
  /** A mortgage indented under its property (only when that property is in the section). */
  nested: boolean;
  portfolioCurrency: string;
  onAccount: (accountId: string, tab?: 'positions') => void;
  onInvestments?: (accountId: string) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const descriptionId = useId();
  const { stacked, wide } = useRowLayout();
  const web = Platform.OS === 'web';
  const known = account.valueKnown && isValueKnown(account.valueStatus);
  const detail = rowDetail(intl, account, section);
  const balance = {
    value: account.balance,
    currency: account.currency,
    valueKnown: known,
    masked: hidden,
  };
  const conversion =
    known && account.currency !== portfolioCurrency && account.valueInPortfolioCurrency !== null
      ? {
          ...balance,
          value: account.valueInPortfolioCurrency,
          currency: portfolioCurrency,
          approx: true,
        }
      : null;
  const balanceText = amountTexts(intl, balance);
  const conversionText = conversion ? amountTexts(intl, conversion) : null;
  const spokenAmounts = [balanceText.label, hidden ? null : conversionText?.label]
    .filter(Boolean)
    .join(', ');
  const reconciled = account.reconciliationStatus === 'RECONCILED';
  const due = section.section === 'CARDS' ? dueText(intl, account.dueDate) : null;
  const holdings = section.section === 'DEPOT' || section.section === 'CRYPTO';
  return (
    <View
      testID={accountTestId(account.accountId)}
      style={{
        paddingStart: nested ? Spacing.three : 0,
        borderTopWidth: 1,
        borderTopColor: theme.borderDefault,
      }}
    >
      <Pressable
        accessibilityRole="button"
        // On web, the button name comes from the visible row content in reading order (WCAG 2.5.3)
        // and the spoken amounts become its description.
        accessibilityLabel={
          web
            ? undefined
            : [account.name, spokenAmounts, detail, reconciled && msg(intl, 'portfolio.reconciled')]
                .filter(Boolean)
                .join(', ')
        }
        aria-describedby={web ? descriptionId : undefined}
        onPress={() =>
          account.positionsCount != null
            ? onAccount(account.accountId, 'positions')
            : onAccount(account.accountId)
        }
        style={{
          minHeight: 56,
          paddingVertical: Spacing.compact,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.compact,
        }}
      >
        <View
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: stacked ? 'column' : 'row',
            alignItems: stacked ? 'flex-start' : 'center',
            gap: stacked ? Spacing.one : Spacing.compact,
          }}
        >
          <View style={{ flex: stacked ? undefined : 1, minWidth: 0 }}>
            <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
              {account.name}
            </Text>
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{detail}</Text>
            {reconciled && !wide ? (
              <View style={{ marginTop: Spacing.one }}>
                <ReconciledBadge />
              </View>
            ) : null}
          </View>
          {reconciled && wide ? (
            <View style={{ alignSelf: 'center' }}>
              <ReconciledBadge />
            </View>
          ) : null}
          <View style={{ alignItems: stacked ? 'flex-start' : 'flex-end' }}>
            <Amount
              {...balance}
              aria-label={web ? balanceText.display : undefined}
              style={{
                ...TypeScale.numberMedium,
                // With "Hide amounts" a red figure would reveal the sign (as ChangeChip).
                color:
                  known && !hidden && isNegativeAmount(account.balance)
                    ? theme.statusLoss
                    : theme.textPrimary,
              }}
            />
            {conversion ? (
              <Amount
                {...conversion}
                aria-label={web ? conversionText?.display : undefined}
                style={{ ...TypeScale.caption, color: theme.textSecondary }}
              />
            ) : null}
          </View>
        </View>
        <Icon name="chevron-right" size={16} color={theme.textTertiary} />
      </Pressable>
      {web ? (
        <Text nativeID={descriptionId} style={{ display: 'none' }}>
          {spokenAmounts}
        </Text>
      ) : null}
      {account.valueStatus !== 'CURRENT' || due || holdings ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: Spacing.two,
            marginTop: -Spacing.two,
            paddingBottom: Spacing.compact,
          }}
        >
          <ValueStatusBadge
            status={account.valueStatus}
            valueSourceDate={account.valueSourceDate}
          />
          {due ? <Badge tone="warning" icon="clock" label={due} /> : null}
          {holdings ? <HoldingsReturn account={account} /> : null}
        </View>
      ) : null}
      <InvestmentsLink account={account} section={section} onInvestments={onInvestments} />
      {hasPositions(account, section) ? (
        <DepotPositions account={account} onAccount={onAccount} />
      ) : null}
    </View>
  );
}
