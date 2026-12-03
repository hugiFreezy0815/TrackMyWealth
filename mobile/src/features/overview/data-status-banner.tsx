import { useState } from 'react';
import type { IntlShape } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Dialog } from '@/components/shared';
import { TouchTarget, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Account } from './overview-model';
import { msg } from './overview-text';
import { StatusPill } from './status-pill';

/** The pill is 20 px high; its touch area reaches into the space around it. */
const OVERLAP = (TouchTarget - 20) / 2 - 4;

/**
 * S1 #5: count of unreconciled accounts + "Review" in one pill (M03, W01). One account opens it directly (S3); more
 * open a sheet that lists them, each opening its account.
 */
export function DataStatusBanner({
  accounts,
  intl,
  onReviewAccount,
}: {
  accounts: readonly Account[];
  intl: IntlShape;
  onReviewAccount: (accountId: string) => void;
}) {
  const theme = useTheme();
  const [listOpen, setListOpen] = useState(false);
  if (accounts.length === 0) return null;
  const review = () => {
    if (accounts.length === 1) onReviewAccount(accounts[0].id);
    else setListOpen(true);
  };
  const link = { ...TypeScale.labelMedium, color: theme.brandLink };
  return (
    <View accessibilityRole="alert" style={{ marginVertical: -OVERLAP }}>
      <Pressable
        accessibilityRole="button"
        onPress={review}
        style={{ minHeight: TouchTarget, justifyContent: 'center', alignSelf: 'flex-start' }}
      >
        <StatusPill
          tone="warning"
          label={[
            msg(intl, 'overview.dataStatus.unreconciled', { count: accounts.length }),
            msg(intl, 'overview.warning.review'),
          ].join(' · ')}
        />
      </Pressable>
      <Dialog
        title={msg(intl, 'overview.dataStatus.listTitle')}
        visible={listOpen}
        onClose={() => setListOpen(false)}
      >
        {accounts.map((account) => (
          <Pressable
            key={account.id}
            accessibilityRole="button"
            accessibilityHint={msg(intl, 'overview.dataStatus.openAccount')}
            onPress={() => {
              setListOpen(false);
              onReviewAccount(account.id);
            }}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={link}>
              {msg(intl, 'overview.dataStatus.accountRow', {
                name: account.name,
                portfolio: account.portfolioName,
              })}
            </Text>
          </Pressable>
        ))}
      </Dialog>
    </View>
  );
}
