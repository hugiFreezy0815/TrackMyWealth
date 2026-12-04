import { useIntl } from 'react-intl';
import { Text } from 'react-native';

import { Amount } from '@/components/shared';
import { TypeScale } from '@/constants/theme';
import { msg } from '@/features/overview/overview-text';
import { useTheme } from '@/hooks/use-theme';

import { presentTransaction, type RowPresentation, type Transaction } from './model';

/** A booking in a short list beside the Activity tab, worded as that tab words it. */
export function useRecentBooking(): (row: Transaction) => RowPresentation {
  const intl = useIntl();
  return (row) =>
    presentTransaction(
      row,
      {
        categories: [],
        reversalDates: new Map(),
        accountCurrency: row.currency,
        archived: false,
        includeParent: false,
      },
      intl,
    );
}

/** "Voided", "Reversal" or "Corrected": such a booking must not look like any other. */
export function BookingNotes({ view }: { view: RowPresentation }) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <>
      {view.voided ? (
        <Text style={{ ...TypeScale.caption, color: theme.statusWarning }}>
          {msg(intl, 'account.voided')}
        </Text>
      ) : null}
      {view.lifecycle.map((note) => (
        <Text key={note} style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {note}
        </Text>
      ))}
    </>
  );
}

/** A voided amount does not count: struck through, and not coloured as income. */
export function BookingAmount({
  row,
  voided,
  tone,
}: {
  row: Transaction;
  voided: boolean;
  tone?: 'income';
}) {
  return (
    <Amount
      value={row.amount}
      currency={row.currency}
      signRole="change"
      tone={voided ? undefined : tone}
      style={voided ? { textDecorationLine: 'line-through' } : undefined}
    />
  );
}
