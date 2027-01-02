import { useMemo, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { View, useWindowDimensions } from 'react-native';

import type { components } from '@/api/schema';
import { AmountField, DateField, SelectField, TextField } from '@/components/shared';
import { Spacing } from '@/constants/theme';
import { categoryName } from '@/features/account-detail/model';
import { currencyOptions } from '@/i18n/iso';

import {
  entryCurrency,
  isTrade,
  needsReceived,
  type Account,
  type AccountOption,
  type DecimalField,
  type Draft,
  type Field,
  type FieldErrors,
} from './model';

const MAX_DESCRIPTION_LENGTH = 255;
const MAX_NOTE_LENGTH = 2000;
/** The narrowest half of a pair: two fit at 390 px, not at 320 px or with large text. */
const MIN_PAIR_WIDTH = 150;

/** Two fields side by side where there is room for both. */
function Pair({ children }: { children: ReactNode[] }) {
  const { fontScale } = useWindowDimensions();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
      {children.map((child, index) => (
        <View
          key={index}
          style={{
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: MIN_PAIR_WIDTH * Math.max(1, fontScale || 1),
            minWidth: 0,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

/** The fields of the chosen type, in the order of the spec's "Fields" table. */
export function TransactionFields({
  draft,
  account,
  toAccounts,
  categories,
  errors,
  disabled,
  securityField,
  onChange,
  onInvalid,
}: {
  draft: Draft;
  account: Account;
  toAccounts: readonly AccountOption[];
  categories: components['schemas']['CategoryResponse'][];
  errors: FieldErrors;
  disabled: boolean;
  securityField: ReactNode;
  onChange: (patch: Partial<Draft>) => void;
  /** An amount field's text is, or no longer is, something other than a number. */
  onInvalid: (field: DecimalField, invalid: boolean) => void;
}) {
  const intl = useIntl();
  const msg = (id: string) => intl.formatMessage({ id });
  const message = (field: Field) => (errors[field] ? msg(errors[field]) : undefined);
  const currency = entryCurrency(draft, account);
  const currencies = useMemo(
    () => currencyOptions(intl.locale, [account.nativeCurrency, 'CHF', 'EUR', 'USD', 'GBP']),
    [account.nativeCurrency, intl.locale],
  );
  const to = toAccounts.find((option) => option.id === draft.toAccountId);

  const decimal = (field: DecimalField, labelId: string, unit = currency) => (
    <AmountField
      // A type change empties nothing, but text that is no number must not linger unseen.
      key={`${draft.type}-${field}`}
      label={msg(labelId)}
      currency={unit}
      value={draft[field]}
      editable={!disabled}
      error={message(field)}
      onChangeValue={(value, { invalid }) => {
        onChange({ [field]: value });
        onInvalid(field, invalid);
      }}
    />
  );
  const date = (
    field: 'bookingDate' | 'tradeDate' | 'settlementDate',
    labelId: string,
    minimumDate?: string,
  ) => (
    <DateField
      label={msg(labelId)}
      value={draft[field]}
      minimumDate={minimumDate}
      error={message(field)}
      disabled={disabled}
      onChange={(value) => onChange({ [field]: value })}
      onClear={() => onChange({ [field]: null })}
    />
  );
  const currencyField = (
    <SelectField
      label={msg('addTransaction.currency')}
      value={currency}
      options={currencies}
      disabled={disabled}
      error={message('currency')}
      hint={
        currency === account.nativeCurrency ? undefined : msg('addTransaction.currency.converted')
      }
      onChange={(value) => onChange({ currency: value === account.nativeCurrency ? null : value })}
    />
  );

  if (isTrade(draft.type)) {
    return (
      <>
        {securityField}
        <Pair>
          {date('tradeDate', 'addTransaction.tradeDate')}
          {date('settlementDate', 'addTransaction.settlementDate', draft.tradeDate ?? undefined)}
        </Pair>
        <Pair>
          {decimal('quantity', 'addTransaction.units', '')}
          {decimal('unitPrice', 'addTransaction.unitPrice')}
        </Pair>
        <Pair>
          {decimal('fee', 'addTransaction.fee')}
          {decimal(
            'amount',
            draft.type === 'BUY' ? 'addTransaction.total' : 'addTransaction.totalReceived',
          )}
        </Pair>
        {currencyField}
      </>
    );
  }
  if (draft.type === 'DIVIDEND') {
    return (
      <>
        {securityField}
        <Pair>
          {date('bookingDate', 'addTransaction.date')}
          {decimal('amount', 'addTransaction.received')}
        </Pair>
        <Pair>
          {decimal('gross', 'addTransaction.gross')}
          {decimal('tax', 'addTransaction.tax')}
        </Pair>
        {currencyField}
      </>
    );
  }
  if (draft.type === 'TRANSFER') {
    return (
      <>
        <SelectField
          label={msg('addTransaction.toAccount')}
          value={draft.toAccountId}
          options={toAccounts.map(({ id, name, portfolioName }) => ({
            value: id,
            label: `${name} · ${portfolioName}`,
          }))}
          disabled={disabled}
          error={message('toAccountId')}
          onChange={(toAccountId) => onChange({ toAccountId })}
        />
        <Pair>
          {date('bookingDate', 'addTransaction.date')}
          {decimal('amount', 'addTransaction.amount')}
        </Pair>
        {to && needsReceived(account, to)
          ? decimal('received', 'addTransaction.amountReceived', to.currency)
          : null}
        <TextField
          label={msg('addTransaction.note')}
          value={draft.notes}
          editable={!disabled}
          maxLength={MAX_NOTE_LENGTH}
          error={message('notes')}
          onChangeText={(notes) => onChange({ notes })}
        />
      </>
    );
  }
  const german = intl.locale.startsWith('de');
  return (
    <>
      <Pair>
        {decimal('amount', 'addTransaction.amount')}
        {date('bookingDate', 'addTransaction.date')}
      </Pair>
      {currencyField}
      <TextField
        label={msg('addTransaction.description')}
        value={draft.description}
        editable={!disabled}
        maxLength={MAX_DESCRIPTION_LENGTH}
        error={message('description')}
        onChangeText={(description) => onChange({ description })}
      />
      <SelectField
        label={msg('addTransaction.category')}
        value={draft.categoryId ?? ''}
        options={[
          { value: '', label: msg('addTransaction.category.automatic') },
          ...categories
            .filter((category) => category.active && category.code !== 'UNCATEGORIZED')
            .map((category) => ({
              value: category.id,
              label: categoryName(category, categories, german, true),
            })),
        ]}
        disabled={disabled}
        onChange={(categoryId) => onChange({ categoryId: categoryId || null })}
      />
    </>
  );
}
