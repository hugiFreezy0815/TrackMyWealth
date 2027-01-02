import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import {
  Amount,
  ChangeChip,
  Dialog,
  SectionCard,
  ValueStatusBadge,
  amountTexts,
  isValueKnown,
  valueStatusTexts,
} from '@/components/shared';
import { MainAmount } from '@/components/shared/main-amount';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import type { NetWorth } from '@/features/overview/overview-model';
import { InfoText, msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { changeIsUncertain } from '@/features/value-history/warnings';
import type { ValueHistory } from '@/features/value-history/value-chart';
import { formatDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';

import type { SectionAccount } from './model';

/** M26/W15: the server's total of the section. It opens what the figure includes (NFR-UX-003). */
export function SectionTotalCard({
  title,
  total,
  netWorth,
  history,
  accounts,
  desktop,
}: {
  title: string;
  total: NetWorth['sections'][number];
  netWorth: NetWorth;
  /** The month's history, for the change chip (M26 only). */
  history?: ValueHistory;
  accounts: readonly SectionAccount[];
  desktop: boolean;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const [explaining, setExplaining] = useState(false);
  const { currency } = netWorth;
  const known = isValueKnown(total.valueStatus);
  const change = history?.sections.find(({ section }) => section === total.section)?.change;
  const label = msg(intl, 'section.total', { count: total.accountCount });
  const figure = { value: total.subtotal, currency, valueKnown: known };
  const asOf = msg(intl, 'overview.explain.asOf', {
    date: formatDate(netWorth.asOf, intl.locale),
  });
  const status = valueStatusTexts(total.valueStatus, null, intl);
  return (
    <SectionCard title={label} overline padding={20}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, amountTexts(intl, { ...figure, masked: hidden }).label].join(
          ', ',
        )}
        accessibilityHint={msg(intl, 'overview.explain')}
        onPress={() => setExplaining(true)}
        style={{ minHeight: TouchTarget, justifyContent: 'center' }}
      >
        <MainAmount
          testID="section-total"
          {...figure}
          type={desktop ? TypeScale.displayLarge : undefined}
          style={{ color: theme.textPrimary }}
        />
      </Pressable>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: Spacing.two,
        }}
      >
        <ValueStatusBadge status={total.valueStatus} />
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{asOf}</Text>
      </View>
      {change && history ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: Spacing.two,
          }}
        >
          <ChangeChip
            amount={change.amount}
            currency={history.currency}
            uncertain={changeIsUncertain(history.warningCodes)}
          />
          <InfoText small>{msg(intl, `history.chipRange.${history.period}`)}</InfoText>
        </View>
      ) : null}
      {!total.complete ? <InfoText warning>{msg(intl, 'total.incomplete')}</InfoText> : null}
      <Dialog title={title} visible={explaining} scrollable onClose={() => setExplaining(false)}>
        <Amount {...figure} style={TypeScale.headingMedium} />
        <InfoText>{asOf}</InfoText>
        <InfoText>{msg(intl, 'overview.explain.currency', { currency })}</InfoText>
        {status ? <InfoText>{`${status.label}: ${status.detail}`}</InfoText> : null}
        <InfoText warning={!total.complete}>
          {msg(intl, total.complete ? 'overview.explain.complete' : 'total.incomplete')}
        </InfoText>
        {accounts.length > 0 ? (
          <Text
            accessibilityRole="header"
            style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}
          >
            {msg(intl, 'section.explain.accounts')}
          </Text>
        ) : null}
        {accounts.map((account) => (
          <InfoText key={account.id}>
            {[
              `${account.name} (${account.portfolioName})`,
              ...(account.valueKnown ? [] : [msg(intl, 'valueStatus.unknown')]),
            ].join(' · ')}
          </InfoText>
        ))}
      </Dialog>
    </SectionCard>
  );
}
