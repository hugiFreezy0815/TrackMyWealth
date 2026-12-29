import type { DecimalString } from '@/api/decimal';
import type { components } from '@/api/schema';

import type { Account, ImportRow } from './model';

export type CorrectionRequest = components['schemas']['ImportRowCorrectionRequest'];
export type MoneyDirection = 'out' | 'in';

/** What the sheet holds. The amount is unsigned: a phone's number keyboard has no minus key. */
export type CorrectionDraft = {
  transactionType: string | null;
  bookingDate: string | null;
  direction: MoneyDirection | null;
  amount: DecimalString | null;
  description: string;
};

export const DESCRIPTION_MAX_LENGTH = 500;

/** The types the server takes for a cash booking (`ImportTemplateValues.CASH_TRANSACTION_TYPES`). */
const CASH_TYPES = [
  'EXPENSE',
  'INCOME',
  'TRANSFER',
  'DEPOSIT',
  'WITHDRAWAL',
  'INTEREST',
  'FEE',
  'TAX',
  'REFUND',
  'PENSION_CONTRIBUTION',
  'SETTLEMENT',
] as const;

/**
 * The types offered for a row. Two depend on the account; whether any other one fits it is the
 * server's to say (422). The row's own type is always there.
 */
export function correctionTypes(row: ImportRow, account: Account | undefined): string[] {
  const types: string[] = [...CASH_TYPES];
  if (account?.hasStatementCycle) types.push('CREDIT_CARD_PURCHASE');
  if (account?.hasAmortisation) types.push('DEBT_REPAYMENT');
  const own = row.canonical?.transactionType;
  return own && !types.includes(own) ? [own, ...types] : types;
}

/** ⋯ is on every row that can be corrected: new, duplicate and error rows, not skipped ones. */
export function canCorrectRow(row: ImportRow): boolean {
  return row.status === 'PARSED' || row.status === 'DUPLICATE' || row.status === 'ERROR';
}

export const unsigned = (amount: DecimalString): DecimalString =>
  amount.replace(/^-/, '') as DecimalString;

export function draftOf({ canonical }: ImportRow): CorrectionDraft {
  return {
    transactionType: canonical?.transactionType ?? null,
    bookingDate: canonical?.bookingDate ?? null,
    direction: canonical ? (canonical.amount.startsWith('-') ? 'out' : 'in') : null,
    amount: canonical ? unsigned(canonical.amount) : null,
    description: canonical?.description ?? '',
  };
}

/**
 * The draft after the row was reloaded: what the member edited stays, everything else takes the
 * row's new value. Amount and direction are one value to the server, so they stay or go together.
 */
export function rebaseDraft(
  draft: CorrectionDraft,
  before: ImportRow,
  now: ImportRow,
): CorrectionDraft {
  const base = draftOf(before);
  const fresh = draftOf(now);
  const amountEdited = draft.amount !== base.amount || draft.direction !== base.direction;
  const { amount, direction } = amountEdited ? draft : fresh;
  return {
    transactionType:
      draft.transactionType === base.transactionType
        ? fresh.transactionType
        : draft.transactionType,
    bookingDate: draft.bookingDate === base.bookingDate ? fresh.bookingDate : draft.bookingDate,
    amount,
    direction,
    description: draft.description === base.description ? fresh.description : draft.description,
  };
}

/** The file's own description may be longer than a typed one, as long as it stays unchanged. */
export function descriptionTooLong(row: ImportRow, description: string): boolean {
  const text = description.trim();
  const own = row.correction ? row.correction.fileValues?.description : row.canonical?.description;
  return text.length > DESCRIPTION_MAX_LENGTH && text !== own?.trim();
}

/** The request, or null while a value is missing or the server could not store the amount. */
export function correctionRequest(
  row: ImportRow,
  draft: CorrectionDraft,
): CorrectionRequest | null {
  const { transactionType, bookingDate, direction, amount } = draft;
  if (!transactionType || !bookingDate || !direction || !amount) return null;
  if (!isStorableAmount(amount) || descriptionTooLong(row, draft.description)) return null;
  const description = draft.description.trim();
  return {
    transactionType,
    bookingDate,
    amount: ((direction === 'out' ? '-' : '') + amount) as DecimalString,
    ...(description ? { description } : {}),
  };
}

/** Not zero, and within the ledger's 16 digits before and 4 after the decimal point. */
export function isStorableAmount(amount: DecimalString): boolean {
  return /^\d{1,16}(\.\d{1,4})?$/.test(amount) && /[1-9]/.test(amount);
}
