import type { IntlShape } from 'react-intl';
import { Text, View } from 'react-native';

import { Amount, SectionCard, Banner } from '@/components/shared';
import { amountTexts } from '@/components/shared/amount';
import { Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  barWeights,
  currencyAmount,
  hasNonZeroAmount,
  isNegativeAmount,
  type CashFlow,
} from './overview-model';
import { InfoText, SectionHeading, msg } from './overview-text';
import { SplitBar } from './split-bar';

const ENTRY_LABELS = [
  ['income', 'overview.cashFlow.income'],
  ['spending', 'overview.cashFlow.spending'],
  ['saving', 'overview.cashFlow.saving'],
] as const;

/**
 * S1 #23–#26: the server's entries for the scope currency; a missing one shows "–". Three columns
 * under a heading on a phone (M03), rows inside a titled card on a desktop (W01). The savings rate
 * of the frames is not shown: the API does not send one.
 */
export function CashFlowCard({
  data,
  currency,
  hidden,
  intl,
  desktop = false,
}: {
  data: CashFlow;
  currency: string;
  hidden: boolean;
  intl: IntlShape;
  desktop?: boolean;
}) {
  const theme = useTheme();
  const month = intl.formatDate(new Date(data.month + '-01T12:00:00Z'), {
    month: 'long',
    timeZone: 'UTC',
  });
  const title = msg(intl, 'overview.cashFlow.title', { month });
  const pending = currencyAmount(data.pendingReview, currency);
  const spending = currencyAmount(data.spending, currency);
  const saving = currencyAmount(data.saving, currency);
  // Spending plus savings make up the income, so there is no split to draw in a month that overspent.
  // Hidden amounts hide the bar too: it would show the savings rate, and its absence the sign.
  const weights =
    !hidden &&
    spending?.valueKnown &&
    saving?.valueKnown &&
    !isNegativeAmount(spending.amount) &&
    !isNegativeAmount(saving.amount)
      ? barWeights(spending.amount ?? '0', saving.amount ?? '0')
      : null;
  const colors = {
    income: theme.statusGain,
    spending: theme.textPrimary,
    saving: isNegativeAmount(saving?.amount) ? theme.statusLoss : theme.brandLink,
  };
  const card = (
    <SectionCard padding={desktop ? Spacing.four : undefined} title={desktop ? title : undefined}>
      <View
        style={
          desktop
            ? { gap: Spacing.compact }
            : { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }
        }
      >
        {ENTRY_LABELS.map(([field, label]) => {
          const entry = currencyAmount(data[field], currency);
          return (
            <View
              key={field}
              style={
                desktop
                  ? {
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: Spacing.two,
                    }
                  : { flexGrow: 1, gap: Spacing.half }
              }
            >
              <InfoText small={!desktop}>{msg(intl, label)}</InfoText>
              <Amount
                value={entry?.amount ?? null}
                valueKnown={entry?.valueKnown ?? false}
                currency={currency}
                masked={hidden}
                style={{
                  ...TypeScale.numberMedium,
                  // A red or green figure would reveal the sign of a hidden amount.
                  color: hidden || !entry?.valueKnown ? theme.textPrimary : colors[field],
                }}
              />
            </View>
          );
        })}
      </View>
      {weights ? (
        <SplitBar
          testID="overview-cash-flow-bar"
          parts={[
            { weight: weights[0], color: theme.chart4 },
            { weight: weights[1], color: theme.chart2 },
          ]}
        />
      ) : null}
      {pending?.valueKnown && hasNonZeroAmount(pending.amount) ? (
        <Banner tone="warning">
          <Text style={{ ...TypeScale.bodyMedium, color: theme.statusWarning }}>
            {msg(intl, 'overview.cashFlow.pendingReview', {
              amount: amountTexts(intl, { value: pending.amount, currency, masked: hidden })
                .display,
            })}
          </Text>
        </Banner>
      ) : null}
      {!data.complete ? <InfoText warning>{msg(intl, 'total.incomplete')}</InfoText> : null}
      {desktop ? null : <InfoText small>{msg(intl, 'overview.cashFlow.excludes')}</InfoText>}
    </SectionCard>
  );
  if (desktop) return card;
  return (
    <View style={{ gap: Spacing.compact }}>
      <SectionHeading>{title}</SectionHeading>
      {card}
    </View>
  );
}
