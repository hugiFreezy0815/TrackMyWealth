import { useIntl } from 'react-intl';
import { Platform, Pressable, Text, View } from 'react-native';

import { Amount, amountTexts, Badge, Icon, IconText } from '@/components/shared';
import type { BadgeTone } from '@/components/shared/badge';
import type { IconName } from '@/components/shared/icon';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { formatDate } from '@/format/date';
import { useRowLayout } from '@/hooks/use-row-layout';
import { useTheme } from '@/hooks/use-theme';

import { presentTransaction, type RowContext, type Transaction } from './model';
import { transactionElementId } from './row-focus';

/**
 * With less room than this for the text, the amount moves below it: long categories must fit. Web
 * only, for the column beside an open transaction. `useRowLayout` covers small screens and large text.
 */
const TEXT_MIN_WIDTH = 124;

/** Extends the category badge's touch area without changing the height of the row (M25). */
const BADGE_REACH = (TouchTarget - 20) / 2;

export type TransactionLineProps = {
  transaction: Transaction;
  context: RowContext;
  byDate: boolean;
  /** The rows of one day share a card. */
  first: boolean;
  last: boolean;
  selected?: boolean;
  onOpen?: (id: string) => void;
  /** Left out where the category is only shown (S9). */
  onCategory?: (transaction: Transaction) => void;
  onActions?: (transaction: Transaction) => void;
};

/** M25 "Transaction row": icon, name with one line and the category below it, and the amount. */
export function TransactionLine({
  transaction: row,
  context,
  byDate,
  first,
  last,
  selected = false,
  onOpen,
  onCategory,
  onActions,
}: TransactionLineProps) {
  const { stacked } = useRowLayout();
  const theme = useTheme();
  const intl = useIntl();
  const hidden = useAmountsHidden();
  const view = presentTransaction(row, context, intl);
  const nativeActions = Platform.OS !== 'web' && onActions ? () => onActions(row) : undefined;
  const open = onOpen ? () => onOpen(row.id) : undefined;
  const inactive = !open && !nativeActions;
  const actionsLabel = intl.formatMessage({ id: 'account.rowActions' }, { title: view.title });
  const amount = amountTexts(intl, {
    value: row.amount,
    currency: row.currency,
    signRole: 'change',
    masked: hidden,
  });
  const converted = view.converted
    ? amountTexts(intl, {
        value: view.converted.value,
        currency: view.converted.currency,
        approx: true,
        masked: hidden,
      })
    : null;
  const muted = { color: theme.textSecondary, ...TypeScale.caption };
  const date = formatDate(row.bookingDate, intl.locale);
  // The row's accessible name replaces its children's text, so it carries every visible fact.
  const label = [
    view.title,
    date,
    context.accountCurrencies ? row.accountName : null,
    view.purpose,
    view.typeLabel,
    amount.label,
    converted?.label,
    view.converted?.estimated ? intl.formatMessage({ id: 'account.estimatedFx' }) : null,
    view.voided ? intl.formatMessage({ id: 'account.voidedA11y' }) : null,
    ...view.lifecycle,
    view.categoryLabel,
    ...view.warnings,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    // The whole row can be tapped. The button inside it is what keyboards and screen readers use.
    <Pressable
      accessible={false}
      tabIndex={-1}
      disabled={inactive}
      onPress={open}
      onLongPress={nativeActions}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.compact,
        paddingHorizontal: Spacing.three,
        paddingTop: Spacing.compact + (first ? Spacing.one : 0),
        paddingBottom: Spacing.compact + (last ? Spacing.one : 0),
        backgroundColor: theme.bgSurface,
        // A bar, not a fill: a fill would hide the badge and the icon of the same colour.
        boxShadow: selected ? `inset 3px 0 0 ${theme.brandPrimary}` : undefined,
        borderColor: theme.borderDefault,
        borderWidth: 1,
        borderTopWidth: first ? 1 : 0,
        borderTopLeftRadius: first ? Radii.card : 0,
        borderTopRightRadius: first ? Radii.card : 0,
        borderBottomLeftRadius: last ? Radii.card : 0,
        borderBottomRightRadius: last ? Radii.card : 0,
      }}
    >
      <RowIcon icon={view.icon} tone={view.tone} />
      <View
        style={{
          flex: 1,
          columnGap: Spacing.compact,
          rowGap: Spacing.one,
          ...(!stacked && { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }),
        }}
      >
        <View
          style={{
            minWidth: 0,
            gap: 3,
            ...(!stacked && { flexGrow: 1, flexShrink: 1, flexBasis: TEXT_MIN_WIDTH }),
          }}
        >
          <Pressable
            nativeID={transactionElementId(row.id)}
            accessibilityRole={inactive ? undefined : 'button'}
            accessibilityLabel={label}
            aria-current={selected ? true : undefined}
            disabled={inactive}
            onLongPress={nativeActions}
            accessibilityActions={
              nativeActions ? [{ name: 'rowActions', label: actionsLabel }] : undefined
            }
            onAccessibilityAction={(event) => {
              if (event.nativeEvent.actionName === 'rowActions') nativeActions?.();
            }}
            onPress={open}
            style={{ gap: 3 }}
          >
            <Text
              numberOfLines={stacked ? 2 : 1}
              style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}
            >
              {view.title}
            </Text>
            <Text numberOfLines={1} style={muted}>
              {byDate ? view.subtitle : `${date} · ${view.subtitle}`}
            </Text>
            {view.voided ? (
              <Text style={{ ...muted, color: theme.statusWarning }}>
                {intl.formatMessage({ id: 'account.voided' })}
              </Text>
            ) : null}
            {view.lifecycle.map((note) => (
              <Text key={note} style={muted}>
                {note}
              </Text>
            ))}
            {view.warnings.map((warning) => (
              <IconText key={warning} icon="alert" color={theme.statusWarning} style={muted}>
                {warning}
              </IconText>
            ))}
          </Pressable>
          {view.categoryLabel && !onCategory ? (
            <Badge label={view.categoryLabel} tone={view.categoryTone} />
          ) : view.categoryLabel ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={intl.formatMessage(
                { id: 'account.changeCategoryOf' },
                { category: view.categoryLabel },
              )}
              aria-disabled={!view.canCategorize}
              disabled={!view.canCategorize}
              onPress={() => onCategory?.(row)}
              style={{
                alignSelf: 'flex-start',
                maxWidth: '100%',
                minWidth: TouchTarget,
                paddingVertical: BADGE_REACH,
                marginVertical: -BADGE_REACH,
              }}
            >
              <Badge label={view.categoryLabel} tone={view.categoryTone} />
            </Pressable>
          ) : null}
        </View>
        <View style={{ marginLeft: 'auto', alignItems: 'flex-end', gap: Spacing.half }}>
          <Amount
            value={row.amount}
            currency={row.currency}
            signRole="change"
            tone={view.voided ? 'neutral' : 'income'}
            style={[
              TypeScale.numberMedium,
              view.excluded && { color: theme.textSecondary },
              view.voided && { textDecorationLine: 'line-through' },
            ]}
          />
          {view.converted ? (
            <Amount
              value={view.converted.value}
              currency={view.converted.currency}
              approx
              style={muted}
            />
          ) : null}
          {view.converted?.estimated ? (
            <Text style={muted}>{intl.formatMessage({ id: 'account.estimated' })}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

function RowIcon({ icon, tone }: { icon: IconName; tone: BadgeTone }) {
  const theme = useTheme();
  const { background, color } = {
    neutral: { background: theme.bgSubtle, color: theme.textSecondary },
    gain: { background: theme.statusGainSubtle, color: theme.statusGain },
    warning: { background: theme.statusWarningSubtle, color: theme.statusWarning },
    brand: { background: theme.brandSubtle, color: theme.brandLink },
    info: { background: theme.statusInfoSubtle, color: theme.statusInfo },
  }[tone];
  return (
    <View style={{ padding: 9, borderRadius: 12, backgroundColor: background }}>
      <Icon name={icon} color={color} />
    </View>
  );
}
