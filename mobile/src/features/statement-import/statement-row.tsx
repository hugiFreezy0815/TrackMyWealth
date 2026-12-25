import { useIntl } from 'react-intl';
import { Switch, Text, View, useWindowDimensions } from 'react-native';

import type { components } from '@/api/schema';
import { Amount, amountTexts, Badge, IconText } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { LinkPocket } from '@/features/savings-pocket/link-pocket';
import { layoutFor } from '@/features/shell/navigation';
import { formatDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';

import { canToggleRow, type ImportRow } from './model';
import { transactionTypeLabel, useText } from './statement-text';

type Props = {
  row: ImportRow;
  account?: components['schemas']['AccountSummaryResponse'];
  /** Switches are off while a write runs or the device is offline. */
  disabled: boolean;
  onSwitch: (row: ImportRow, included: boolean) => void;
  /** A line above the row: every row but the first in its card. */
  divider?: boolean;
};

/**
 * One `ImportRowResponse` of the review (M34, W17): what it is on the left, the amount and the
 * switch on the right. A skipped row is dimmed: one the server skipped or the member switched off.
 */
export function StatementRow({ row, disabled, onSwitch, account, divider = false }: Props) {
  const intl = useIntl();
  const t = useText();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const canonical = row.canonical;
  const description =
    canonical?.description ?? canonical?.counterpartyName ?? t('statement.row.unknown');
  // Text of an amount for a sentence or a label; "Hide amounts" masks it there too.
  const amountText = (value: string, currency: string) =>
    amountTexts(intl, { value, currency, masked: hidden }).display;
  const type = canonical ? transactionTypeLabel(intl, canonical.transactionType) : null;
  const desktop = layoutFor(useWindowDimensions().width) === 'desktop';
  const date = canonical?.bookingDate ? formatDate(canonical.bookingDate, intl.locale) : null;
  // M34/W17: the date has its own column on a desktop; a duplicate shows its badge instead.
  const subtitle = [
    type,
    desktop ? null : date,
    row.status === 'SKIPPED' ? t('statement.filter.SKIPPED') : null,
  ].filter(Boolean);
  const dimmed = row.status === 'SKIPPED' || (canToggleRow(row) && !row.included);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: desktop ? 'center' : 'flex-start',
        gap: Spacing.three,
        paddingVertical: Spacing.compact,
        borderTopWidth: divider ? 1 : 0,
        borderTopColor: theme.borderDefault,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.one }}>
        <Text
          style={{
            ...TypeScale.labelMedium,
            color: dimmed ? theme.textSecondary : theme.textPrimary,
          }}
        >
          {description}
        </Text>
        {subtitle.length ? (
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
            {subtitle.join(' · ')}
          </Text>
        ) : null}
        {row.status === 'DUPLICATE' ? (
          <Badge tone="info" icon="copy" label={t('statement.row.possibleDuplicate')} />
        ) : null}
        {row.duplicateOf ? (
          <Text style={{ ...TypeScale.caption, color: theme.statusInfo }}>
            {t('statement.row.duplicate', {
              date: formatDate(row.duplicateOf.bookingDate, intl.locale),
              name: row.duplicateOf.merchantDescription ?? '',
              amount: amountText(row.duplicateOf.amount, row.duplicateOf.currency),
            })}
          </Text>
        ) : null}
        {row.recheck ? (
          <IconText icon="alert" color={theme.statusWarning}>
            {t(`statement.row.recheck.${row.recheck}`)}
          </IconText>
        ) : null}
        {row.warnings.map((warning, index) => (
          <IconText key={`${warning.code}-${index}`} icon="alert" color={theme.statusWarning}>
            {warning.message}
          </IconText>
        ))}
        {row.warnings.some(({ code }) => code === 'IMPORT_ROW_SAVINGS_POCKET_UNAVAILABLE') ? (
          <LinkPocket account={account} disabled={disabled} />
        ) : null}
        {row.error ? (
          <IconText icon="x" color={theme.statusLoss}>
            {row.error.message}
          </IconText>
        ) : null}
      </View>
      {desktop ? (
        <Text
          style={{ ...TypeScale.bodyMedium, color: theme.textSecondary, width: 96, flexShrink: 0 }}
        >
          {date}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: desktop ? 'row' : 'column',
          alignItems: desktop ? 'center' : 'flex-end',
          justifyContent: 'flex-end',
          gap: desktop ? Spacing.compact : Spacing.one,
          flexShrink: 0,
          maxWidth: '50%',
          // W17: a fixed amount column keeps the dates aligned, with or without a switch.
          ...(desktop ? { width: 200 } : null),
        }}
      >
        {canonical ? <Amount value={canonical.amount} currency={canonical.currency} /> : null}
        {canToggleRow(row) ? (
          <Switch
            value={row.included}
            disabled={disabled}
            accessibilityLabel={t('statement.row.toggle', {
              name: description,
              amount: canonical ? amountText(canonical.amount, canonical.currency) : '',
            })}
            onValueChange={(included) => onSwitch(row, included)}
          />
        ) : null}
      </View>
    </View>
  );
}
