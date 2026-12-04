import type { ReactNode } from 'react';
import type { IntlShape } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Amount, SectionCard } from '@/components/shared';
import { amountTexts } from '@/components/shared/amount';
import { Spacing, TypeScale } from '@/constants/theme';
import { MainAmount } from '@/components/shared/main-amount';
import { AmountVisibilityToggle } from '@/features/privacy/amount-visibility-toggle';
import { DataNotice } from '@/features/value-history/data-notice';
import type { ValueHistory } from '@/features/value-history/value-chart';
import { useTheme } from '@/hooks/use-theme';
import { barWeights, isNegativeAmount, largestLiabilities, type NetWorth } from './overview-model';
import { InfoText, msg } from './overview-text';
import { SplitBar } from './split-bar';

const ROW = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: Spacing.compact,
} as const;

export type FinancialPart = 'netWorth' | 'assets' | 'liabilities';

type CardProps = {
  data: NetWorth;
  hidden: boolean;
  explain: (part: FinancialPart) => void;
  intl: IntlShape;
};

/** "Net worth, 478160.56 Swiss francs, estimated": label, spoken amount, status. */
function spokenTotal(
  intl: IntlShape,
  labelId: string,
  value: string,
  currency: string,
  hidden: boolean,
  estimated = false,
): string {
  return [
    msg(intl, labelId),
    amountTexts(intl, { value, currency, masked: hidden }).label,
    estimated ? msg(intl, 'valueStatus.estimated') : '',
  ]
    .filter(Boolean)
    .join(', ');
}

/**
 * S1 #6/#7: net worth with its status. A negative figure keeps its sign and the loss colour. The eye
 * sits beside the label (M03). On a desktop (W01) the card also holds the notice, the date and the
 * period switch, and shows the change beside the figure; a phone shows it below.
 */
export function NetWorthCard({
  data,
  hidden,
  explain,
  intl,
  history,
  change,
  desktop,
  children,
}: CardProps & {
  /** The displayed value history: its data quality belongs to the card's one notice. */
  history?: ValueHistory;
  change?: ReactNode;
  desktop?: { notice: ReactNode; asOf: ReactNode; periodSwitch: ReactNode };
  children?: ReactNode;
}) {
  const theme = useTheme();
  const color = isNegativeAmount(data.netWorth) ? theme.statusLoss : theme.textPrimary;
  const Figure = desktop ? Amount : MainAmount;
  const figure = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenTotal(
        intl,
        'overview.netWorth',
        data.netWorth,
        data.currency,
        hidden,
        data.approximate,
      )}
      accessibilityHint={msg(intl, 'overview.explain')}
      onPress={() => explain('netWorth')}
      style={{ minHeight: 44, justifyContent: 'center' }}
    >
      <Figure
        testID="overview-net-worth"
        value={data.netWorth}
        currency={data.currency}
        masked={hidden}
        style={desktop ? { ...TypeScale.displayLarge, color } : { color }}
      />
    </Pressable>
  );
  return (
    <SectionCard padding={desktop ? Spacing.four : 20}>
      {desktop?.notice}
      <View style={ROW}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexGrow: desktop ? 0 : 1,
            // The eye's touch area reaches into the padding around the row.
            marginVertical: -Spacing.two,
            marginRight: desktop ? 0 : -Spacing.compact,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{
              ...TypeScale.overline,
              color: theme.textSecondary,
              textTransform: 'uppercase',
            }}
          >
            {msg(intl, 'overview.netWorth')}
          </Text>
          <AmountVisibilityToggle inline />
          {desktop?.asOf}
        </View>
        {desktop?.periodSwitch}
      </View>
      {desktop ? (
        <View style={{ ...ROW, justifyContent: 'flex-start' }}>
          {figure}
          {change}
        </View>
      ) : (
        <>
          {figure}
          {change}
        </>
      )}
      <DataNotice
        status={data.approximate ? 'ESTIMATED' : undefined}
        complete={data.complete}
        history={history}
        hidden={hidden}
        onExplain={() => explain('netWorth')}
      />
      {children}
    </SectionCard>
  );
}

/** S1 #15: "Includes Mortgage (CHF 600'000.00) and DKB Visa (…)", two largest first. */
function IncludesLine({ data, hidden, intl }: Omit<CardProps, 'explain'>) {
  const theme = useTheme();
  const liabilities = largestLiabilities(data);
  if (liabilities.length === 0) return null;
  const items = liabilities.slice(0, 2).map((account) => {
    const texts = amountTexts(intl, {
      value: account.value,
      currency: account.currency,
      masked: hidden,
    });
    return {
      display: msg(intl, 'overview.liabilities.item', {
        name: account.name,
        amount: texts.display,
      }),
      spoken: msg(intl, 'overview.liabilities.item', { name: account.name, amount: texts.label }),
    };
  });
  const more = liabilities.length - items.length;
  const id =
    items.length === 1
      ? 'overview.liabilities.includesOne'
      : more > 0
        ? 'overview.liabilities.includesMore'
        : 'overview.liabilities.includes';
  const sentence = (key: 'display' | 'spoken') =>
    msg(intl, id, { first: items[0][key], second: items[1]?.[key] ?? '', count: more });
  return (
    <Text
      testID="overview-liabilities-includes"
      accessibilityLabel={sentence('spoken')}
      style={{ ...TypeScale.caption, color: theme.textSecondary }}
    >
      {sentence('display')}
    </Text>
  );
}

/** S1 #12–#15: assets and liabilities side by side, the decorative bar, "Includes …". */
export function AssetsLiabilitiesCard({
  data,
  hidden,
  explain,
  intl,
  titled = false,
}: CardProps & { titled?: boolean }) {
  const theme = useTheme();
  const weights = barWeights(data.totalAssets, data.totalLiabilities);
  const total = (part: 'assets' | 'liabilities') => {
    const value = part === 'assets' ? data.totalAssets : data.totalLiabilities;
    const labelId = part === 'assets' ? 'overview.assets' : 'overview.liabilities';
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={spokenTotal(intl, labelId, value, data.currency, hidden)}
        accessibilityHint={msg(intl, 'overview.explain')}
        onPress={() => explain(part)}
        style={{
          minHeight: 44,
          justifyContent: 'center',
          alignItems: part === 'assets' ? 'flex-start' : 'flex-end',
          // Both grow: wrapped onto its own line, Liabilities stays right-aligned.
          flexGrow: 1,
          flexShrink: 1,
          gap: 2,
        }}
      >
        <InfoText small>{msg(intl, labelId)}</InfoText>
        <Amount
          value={value}
          currency={data.currency}
          masked={hidden}
          style={{
            ...TypeScale.numberLarge,
            color: part === 'liabilities' ? theme.statusLoss : theme.textPrimary,
          }}
        />
      </Pressable>
    );
  };
  // M03 has no card heading (the two labels carry the meaning); W01 has one.
  return (
    <SectionCard
      padding={titled ? Spacing.four : undefined}
      testID="overview-assets-liabilities"
      title={titled ? msg(intl, 'overview.assetsLiabilities') : undefined}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: Spacing.two,
        }}
      >
        {total('assets')}
        {total('liabilities')}
      </View>
      {weights ? (
        <SplitBar
          testID="overview-assets-liabilities-bar"
          parts={[
            { weight: weights[0], color: theme.statusGain },
            { weight: weights[1], color: theme.statusLoss },
          ]}
        />
      ) : null}
      <IncludesLine data={data} hidden={hidden} intl={intl} />
    </SectionCard>
  );
}
