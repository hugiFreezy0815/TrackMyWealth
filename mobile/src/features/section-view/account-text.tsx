import { useIntl, type IntlShape } from 'react-intl';

import { Badge, ValueStatusBadge, amountTexts, valueStatusTexts } from '@/components/shared';
import { accountTypeLabel } from '@/features/account-detail/model';
import { msg } from '@/features/overview/overview-text';
import { formatDate } from '@/format/date';

import { accountStatus, convertedValue, type SectionAccount } from './model';

/** Accounts valued from a statement; the others have prices or valuations instead. */
const STATEMENT_TYPES: readonly string[] = ['CASH', 'SAVINGS', 'CREDIT_CARD'];

/** "Statement from 31 Oct 2026" (M26) for a bank account; null for every other status or type. */
function statementLabel(intl: IntlShape, account: SectionAccount): string | null {
  const { status, date } = accountStatus(account);
  return status === 'STALE' && date && STATEMENT_TYPES.includes(account.accountType)
    ? msg(intl, 'section.statementFrom', { date: formatDate(date, intl.locale) })
    : null;
}

export function statusText(intl: IntlShape, account: SectionAccount): string | null {
  const { status, date } = accountStatus(account);
  return statementLabel(intl, account) ?? valueStatusTexts(status, date, intl)?.label ?? null;
}

/** The badge in a row that opens the account, so it is never a button of its own. */
export function AccountStatusBadge({ account }: { account: SectionAccount }) {
  const intl = useIntl();
  const { status, date } = accountStatus(account);
  const statement = statementLabel(intl, account);
  return statement ? (
    <Badge icon="clock" label={statement} />
  ) : (
    <ValueStatusBadge status={status} valueSourceDate={date} interactive={false} />
  );
}

/** "PostFinance · Current account · •••• 4021" */
export function accountSubtitle(intl: IntlShape, account: SectionAccount): string {
  return [
    account.portfolioName,
    accountTypeLabel(account.accountType, intl),
    account.maskedIdentifier,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "Statement 30 Nov 2026 · due 20 Dec 2026" for a credit card. */
export function cardLine(intl: IntlShape, account: SectionAccount): string | null {
  const date = account.statementDate && formatDate(account.statementDate, intl.locale);
  const dueDate = account.dueDate && formatDate(account.dueDate, intl.locale);
  if (date && dueDate) return msg(intl, 'section.card.statementDue', { date, dueDate });
  if (date) return msg(intl, 'section.card.statement', { date });
  return dueDate ? msg(intl, 'section.card.due', { dueDate }) : null;
}

/** The row's accessible name: it replaces the texts inside, so it carries every one of them. */
export function accountLabel(intl: IntlShape, account: SectionAccount, masked: boolean): string {
  const converted = convertedValue(account);
  return [
    account.name,
    accountSubtitle(intl, account),
    cardLine(intl, account),
    amountTexts(intl, {
      value: account.balance,
      currency: account.currency,
      valueKnown: account.valueKnown,
      masked,
    }).label,
    converted === null || masked
      ? null
      : amountTexts(intl, { value: converted, currency: account.requestedCurrency, approx: true })
          .label,
    statusText(intl, account),
  ]
    .filter(Boolean)
    .join(', ');
}
