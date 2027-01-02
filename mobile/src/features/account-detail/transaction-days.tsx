import { Text, View } from 'react-native';
import { useIntl } from 'react-intl';

import { Spacing, TypeScale } from '@/constants/theme';
import { formatDayHeading } from '@/format/date';
import { useLocalDay } from '@/hooks/use-local-day';
import { useTheme } from '@/hooks/use-theme';

import { groupedTransactions, type RowContext, type Transaction } from './model';
import { TransactionLine } from './transaction-line';

/** M25: the day above the card with its bookings. */
export function DayHeading({ day }: { day: string }) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{
        ...TypeScale.overline,
        color: theme.textSecondary,
        textTransform: 'uppercase',
        paddingVertical: Spacing.three,
      }}
    >
      {formatDayHeading(day, intl)}
    </Text>
  );
}

/** A few bookings inside a scrolling page, where a virtualized list must not be nested. */
export function TransactionDays({
  transactions,
  context,
  onOpen,
}: {
  transactions: Transaction[];
  context: RowContext;
  onOpen: (id: string) => void;
}) {
  // "Today" moves on at midnight.
  useLocalDay();
  return (
    <View>
      {groupedTransactions(transactions, true).map(({ day, rows }) => (
        <View key={day}>
          {day ? <DayHeading day={day} /> : null}
          {rows.map((row, index) => (
            <TransactionLine
              key={row.id}
              transaction={row}
              context={context}
              byDate
              first={index === 0}
              last={index === rows.length - 1}
              onOpen={onOpen}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
