import type { DecimalString } from '@/api/decimal';
import type { components } from '@/api/schema';
import { isValidIsoDate } from '@/components/shared';

export type Account = components['schemas']['AccountSummaryResponse'];
export type AccountOption = components['schemas']['AccountListItemResponse'];
export type TransactionRequest = components['schemas']['CreateTransactionRequest'];
export type SecurityRequest = components['schemas']['CreateSecurityRequest'];

/** The types a member can record by hand (add-transaction.md, "Types"). */
export type EntryType =
  | 'EXPENSE'
  | 'INCOME'
  | 'TRANSFER'
  | 'BUY'
  | 'SELL'
  | 'DIVIDEND'
  | 'CREDIT_CARD_PURCHASE'
  | 'REFUND';

const CASH_TYPES: readonly EntryType[] = ['EXPENSE', 'INCOME', 'TRANSFER'];
export const INVESTMENT_TYPES: readonly EntryType[] = ['BUY', 'SELL', 'DIVIDEND', 'TRANSFER'];
const CARD_TYPES: readonly EntryType[] = ['CREDIT_CARD_PURCHASE', 'REFUND'];

type Capabilities = Pick<
  Account,
  | 'status'
  | 'hasTransactions'
  | 'hasAmortisation'
  | 'hasStatementCycle'
  | 'holdsPositions'
  | 'hasContributionLimit'
>;

/**
 * What can be recorded on an account, by its capability flags and never by its type (US-05-04).
 * Empty means there is no "Add transaction" button: a loan is paid with its interest split, and a
 * pension without positions, an archived account or one without a ledger takes no entry by hand.
 */
export function entryTypesFor(account: Capabilities): readonly EntryType[] {
  if (account.status !== 'ACTIVE' || !account.hasTransactions || account.hasAmortisation) return [];
  if (account.hasStatementCycle) return CARD_TYPES;
  if (account.holdsPositions) return INVESTMENT_TYPES;
  return account.hasContributionLimit ? [] : CASH_TYPES;
}

/** Accounts the form can offer. The list has no position flag, so the account itself decides. */
export function canHoldEntries(account: AccountOption): boolean {
  return !account.archived && account.hasTransactions && !account.hasAmortisation;
}

/** "To account": cards, loans and pensions are paid with transaction types of their own. */
export function canReceiveTransfer(account: AccountOption, fromAccountId: string): boolean {
  return (
    account.id !== fromAccountId &&
    canHoldEntries(account) &&
    !account.hasStatementCycle &&
    account.accountType !== 'PENSION'
  );
}

export const isTrade = (type: EntryType) => type === 'BUY' || type === 'SELL';
export const needsSecurity = (type: EntryType) => isTrade(type) || type === 'DIVIDEND';
/** Types with a description and a category of the member's choice. */
export const isSpending = (type: EntryType) => !needsSecurity(type) && type !== 'TRANSFER';

/** `held`: one of the member's positions, so it can be sold or pay a dividend. */
export type ChosenSecurity = { id: string; name: string; held: boolean };

/** What the member has entered. Amounts and units are typed without a sign. */
export type Draft = {
  type: EntryType;
  /** Null: the account's own currency. */
  currency: string | null;
  amount: DecimalString | null;
  bookingDate: string | null;
  description: string;
  categoryId: string | null;
  security: ChosenSecurity | null;
  tradeDate: string | null;
  settlementDate: string | null;
  quantity: DecimalString | null;
  unitPrice: DecimalString | null;
  fee: DecimalString | null;
  gross: DecimalString | null;
  tax: DecimalString | null;
  toAccountId: string | null;
  received: DecimalString | null;
  notes: string;
};

export type DecimalField =
  'amount' | 'quantity' | 'unitPrice' | 'fee' | 'gross' | 'tax' | 'received';
/** A field that can carry a message. */
export type Field =
  | DecimalField
  | 'account'
  | 'currency'
  | 'bookingDate'
  | 'description'
  | 'security'
  | 'tradeDate'
  | 'settlementDate'
  | 'toAccountId'
  | 'notes';
export type FieldErrors = Partial<Record<Field, string>>;

export function initialDraft(
  type: EntryType,
  today: string,
  security: ChosenSecurity | null = null,
): Draft {
  return {
    type,
    currency: null,
    amount: null,
    bookingDate: today,
    description: '',
    categoryId: null,
    security,
    tradeDate: today,
    // Usually days after the trade, so it is asked for and never assumed.
    settlementDate: null,
    quantity: null,
    unitPrice: null,
    fee: null,
    gross: null,
    tax: null,
    toAccountId: null,
    received: null,
    notes: '',
  };
}

/** Only a security the member holds can be sold or pay a dividend. */
export function withType(draft: Draft, type: EntryType): Draft {
  const keep = type === 'BUY' || draft.security?.held;
  return { ...draft, type, security: keep ? draft.security : null };
}

/** A transfer leg is always in its account's own currency. */
export function entryCurrency(draft: Draft, account: Pick<Account, 'nativeCurrency'>): string {
  return draft.type === 'TRANSFER'
    ? account.nativeCurrency
    : (draft.currency ?? account.nativeCurrency);
}

const REQUIRED = 'addFlow.required';
const unsigned = (value: DecimalString) => !value.startsWith('-');
const positive = (value: DecimalString) => unsigned(value) && /[1-9]/.test(value);

type Target = Pick<AccountOption, 'currency'> | undefined;

/** The other account's currency differs, so the member enters what arrived there. */
export function needsReceived(account: Pick<Account, 'nativeCurrency'>, to: Target): boolean {
  return to !== undefined && to.currency !== account.nativeCurrency;
}

/**
 * The message id per field that keeps the entry from being sent; empty when it can be. `invalid`
 * holds the amount fields whose text is no number: they read as empty otherwise, and an optional
 * one would be dropped silently. Sums are never checked here; the server does that (FR-API-010).
 */
export function draftErrors(
  draft: Draft,
  account: Pick<Account, 'nativeCurrency'>,
  to: Target,
  invalid: ReadonlySet<DecimalField>,
): FieldErrors {
  const errors: FieldErrors = {};
  const decimal = (
    field: DecimalField,
    { optional = false, zero = false }: { optional?: boolean; zero?: boolean } = {},
  ) => {
    const value = draft[field];
    if (invalid.has(field)) errors[field] = 'ui.invalidAmount';
    else if (value === null) {
      if (!optional) errors[field] = REQUIRED;
    } else if (!(zero ? unsigned(value) : positive(value))) {
      errors[field] = zero ? 'addTransaction.error.negative' : 'addTransaction.error.positive';
    }
  };
  const date = (field: 'bookingDate' | 'tradeDate' | 'settlementDate') => {
    const value = draft[field];
    if (value === null || !isValidIsoDate(value)) errors[field] = REQUIRED;
  };

  // The costs of selling a nearly worthless rest can use up the whole proceeds.
  decimal('amount', { zero: draft.type === 'SELL' });
  if (needsSecurity(draft.type) && !draft.security) errors.security = REQUIRED;
  if (isTrade(draft.type)) {
    date('tradeDate');
    date('settlementDate');
    decimal('quantity');
    decimal('unitPrice');
    decimal('fee', { optional: true });
    if (!errors.tradeDate && !errors.settlementDate && draft.settlementDate! < draft.tradeDate!) {
      errors.settlementDate = 'addTransaction.error.settlement';
    }
    return errors;
  }
  date('bookingDate');
  if (draft.type === 'DIVIDEND') {
    decimal('gross', { optional: draft.tax === null && !invalid.has('tax') });
    decimal('tax', { optional: draft.gross === null && !invalid.has('gross'), zero: true });
  } else if (draft.type === 'TRANSFER') {
    if (!draft.toAccountId) errors.toAccountId = REQUIRED;
    if (needsReceived(account, to)) decimal('received');
  } else if (!draft.description.trim()) {
    errors.description = REQUIRED;
  }
  return errors;
}

const negative = (value: DecimalString): DecimalString => `-${value}`;

/**
 * The request for a draft without errors. The API signs amounts by cash direction and units by
 * position direction, so money going out and units sold get their minus here.
 */
export function transactionRequest(
  draft: Draft,
  account: Pick<Account, 'nativeCurrency'>,
  to: Target,
): TransactionRequest {
  const { type } = draft;
  const amount = draft.amount!;
  const outflow =
    type === 'EXPENSE' || type === 'CREDIT_CARD_PURCHASE' || type === 'BUY' || type === 'TRANSFER';
  const base = {
    transactionType: type,
    amount: outflow ? negative(amount) : amount,
    currency: entryCurrency(draft, account),
  };
  if (isTrade(type)) {
    return {
      ...base,
      securityId: draft.security!.id,
      tradeDate: draft.tradeDate!,
      settlementDate: draft.settlementDate!,
      bookingDate: draft.settlementDate!,
      quantity: type === 'SELL' ? negative(draft.quantity!) : draft.quantity!,
      unitPrice: draft.unitPrice!,
      ...(draft.fee !== null ? { feeAmount: draft.fee } : {}),
    };
  }
  const booked = { ...base, bookingDate: draft.bookingDate! };
  if (type === 'DIVIDEND') {
    return {
      ...booked,
      securityId: draft.security!.id,
      ...(draft.gross !== null && draft.tax !== null
        ? { grossAmount: draft.gross, taxWithheldAmount: draft.tax }
        : {}),
    };
  }
  if (type === 'TRANSFER') {
    const notes = draft.notes.trim();
    return {
      ...booked,
      counterpartyAccountId: draft.toAccountId!,
      ...(needsReceived(account, to) ? { counterpartyAmount: draft.received! } : {}),
      ...(notes ? { notes } : {}),
    };
  }
  return { ...booked, merchantDescription: draft.description.trim() };
}

const REQUEST_FIELDS: Readonly<Record<string, Field>> = {
  amount: 'amount',
  currency: 'currency',
  bookingDate: 'bookingDate',
  merchantDescription: 'description',
  securityId: 'security',
  tradeDate: 'tradeDate',
  settlementDate: 'settlementDate',
  quantity: 'quantity',
  unitPrice: 'unitPrice',
  feeAmount: 'fee',
  grossAmount: 'gross',
  taxWithheldAmount: 'tax',
  counterpartyAccountId: 'toAccountId',
  counterpartyAmount: 'received',
  notes: 'notes',
};

/** The form fields behind the request fields a 400 names (`validationErrors`). */
export function fieldErrorsOf(byRequestField: Record<string, string>): FieldErrors {
  const errors: FieldErrors = {};
  for (const [name, messageId] of Object.entries(byRequestField)) {
    const field = REQUEST_FIELDS[name];
    if (field) errors[field] = messageId;
  }
  return errors;
}

/** The typed text as an ISIN when it is a complete one, else null. */
export function completeIsin(text: string): string | null {
  const isin = text.replace(/\s/g, '').toUpperCase();
  return /^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin) ? isin : null;
}

export const INSTRUMENT_TYPES = [
  'EQUITY',
  'ETF',
  'FUND',
  'BOND',
  'CRYPTO',
  'DERIVATIVE',
  'OTHER',
] as const;
export const ASSET_CLASSES = [
  'EQUITY',
  'FIXED_INCOME',
  'CASH_EQUIVALENT',
  'REAL_ESTATE',
  'COMMODITY',
  'PRECIOUS_METAL',
  'CRYPTOCURRENCY',
  'ALTERNATIVES',
  'MULTI_ASSET',
  'DERIVATIVES',
  'OTHER',
] as const;
