import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Amount, Icon, SectionCard, amountTexts } from '@/components/shared';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { isNegativeAmount } from '@/features/overview/overview-model';
import { msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { DataNotice } from '@/features/value-history/data-notice';
import { useTheme } from '@/hooks/use-theme';

import { PortfolioAccountRow } from './account-row';
import {
  accountRows,
  sectionIcon,
  sectionMessageKey,
  soleAccount,
  type PortfolioSection,
} from './model';
import { useRowLayout } from '@/hooks/use-row-layout';
import { SoleAccount } from './sole-account';

/** M05: icon, name and subtotal on one row, then the section's accounts. */
export function PortfolioSectionCard({
  section,
  currency,
  asOf,
  desktop,
  onExplain,
  onAccount,
  onInvestments,
}: {
  section: PortfolioSection;
  currency: string;
  /** The day the view's values are for. */
  asOf: string;
  desktop: boolean;
  onExplain: () => void;
  onAccount: (accountId: string, tab?: 'positions') => void;
  onInvestments?: (accountId: string) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const { stacked } = useRowLayout();
  const title = msg(intl, sectionMessageKey(section.section));
  const known = section.valueStatus !== 'UNKNOWN';
  const subtotal = amountTexts(intl, {
    value: section.subtotal,
    currency,
    valueKnown: known,
    masked: hidden,
  });
  const sole = soleAccount(section, currency);
  return (
    <SectionCard padding={desktop ? Spacing.four : undefined}>
      <View
        style={{
          flexDirection: stacked ? 'column' : 'row',
          alignItems: stacked ? 'flex-start' : 'center',
          columnGap: Spacing.two,
          // The subtotal's touch area reaches into the space around the row.
          marginVertical: stacked ? 0 : (32 - TouchTarget) / 2,
        }}
      >
        <View
          style={{
            flex: stacked ? undefined : 1,
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <View
            style={{ padding: 7, borderRadius: Radii.control, backgroundColor: theme.bgSubtle }}
          >
            <Icon name={sectionIcon(section.section)} size={18} color={theme.textSecondary} />
          </View>
          <Text
            accessibilityRole="header"
            style={{ ...TypeScale.headingSmall, color: theme.textPrimary, flexShrink: 1 }}
          >
            {title}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={msg(intl, 'portfolio.section.explain', {
            displayAmount: subtotal.display,
            section: title,
            amount: subtotal.label,
          })}
          onPress={onExplain}
          style={{ minHeight: TouchTarget, justifyContent: 'center' }}
        >
          <Amount
            testID="portfolio-section-subtotal"
            value={section.subtotal}
            currency={currency}
            valueKnown={known}
            style={{
              ...TypeScale.numberLarge,
              color:
                !hidden && isNegativeAmount(section.subtotal)
                  ? theme.statusLoss
                  : theme.textPrimary,
            }}
          />
        </Pressable>
      </View>
      <DataNotice
        // The only account shows the same status, with its date.
        status={sole ? undefined : section.valueStatus}
        complete={section.complete}
        onExplain={onExplain}
      />
      {sole ? (
        <SoleAccount
          account={sole}
          asOf={asOf}
          section={section}
          onAccount={onAccount}
          onInvestments={onInvestments}
        />
      ) : (
        <View>
          {accountRows(section).map(({ account, nested }) => (
            <PortfolioAccountRow
              key={account.accountId}
              account={account}
              section={section}
              nested={nested}
              portfolioCurrency={currency}
              onAccount={onAccount}
              onInvestments={onInvestments}
            />
          ))}
        </View>
      )}
    </SectionCard>
  );
}
