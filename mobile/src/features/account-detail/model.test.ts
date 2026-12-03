import { createIntl, createIntlCache } from 'react-intl';

import { formatBookingDay, formatBookingMonth } from '@/format/date';
import de from '@/i18n/de.json';
import en from '@/i18n/en.json';

import type { AccountListItem, AccountSummary, Category, RowContext, Transaction } from './model';
import {
  accountTypeLabel,
  accountValuation,
  categoryFor,
  categoryName,
  convertedAmount,
  groupedTransactions,
  hasUnknownCategory,
  isUncategorized,
  presentTransaction,
  reconciliationLine,
  reversalOf,
  transactionDirection,
  transactionTypeLabel,
  uniqueTransactions,
  valueBasisExplanation,
} from './model';

const enIntl = createIntl({ locale: 'en', messages: en }, createIntlCache());
const deIntl = createIntl({ locale: 'de-CH', messages: { ...en, ...de } }, createIntlCache());

const row = (
  id: string,
  bookingDate = '2026-11-09',
  other: Partial<Transaction> = {},
): Transaction =>
  ({
    id,
    bookingDate,
    transactionType: 'EXPENSE',
    amount: '-10.00',
    currency: 'EUR',
    merchantDescription: `Shop ${id}`,
    counterpartyName: null,
    categoryId: null,
    internalTransfer: false,
    voidedAt: null,
    replacesTransactionId: null,
    correctsTransactionId: null,
    reconciliationAdjustment: null,
    amountInAccountCurrency: null,
    fxRateEstimated: false,
    warnings: [],
    version: 0,
    ...other,
  }) as Transaction;

const categories: Category[] = [
  {
    id: 'uncategorized',
    code: 'UNCATEGORIZED',
    nameEn: 'Uncategorised',
    nameDe: 'Nicht kategorisiert',
    parentId: null,
  },
  { id: 'food', code: 'FOOD', nameEn: 'Food', nameDe: 'Essen', parentId: null },
  {
    id: 'groceries',
    code: 'GROCERIES',
    nameEn: 'Groceries',
    nameDe: 'Lebensmittel',
    parentId: 'food',
  },
] as Category[];

const context = (other: Partial<RowContext> = {}): RowContext => ({
  categories,
  reversalDates: new Map(),
  accountCurrency: 'EUR',
  archived: false,
  includeParent: false,
  ...other,
});

// Keep the financial grouping and filter logic independent of the UI renderer.
describe('S3 account detail view model', () => {
  it('deduplicates overlapping pages while preserving server order', () => {
    expect(
      uniqueTransactions([
        { content: [row('a'), row('b')] },
        { content: [row('b'), row('c')] },
      ]).map((transaction) => transaction.id),
    ).toEqual(['a', 'b', 'c']);
  });

  it('groups different days and overlapping pages by month in server order', () => {
    const input = uniqueTransactions([
      { content: [row('a', '2026-12-02'), row('b', '2026-12-01')] },
      { content: [row('b', '2026-12-01'), row('c', '2026-11-30'), row('d', '2025-12-01')] },
    ]);
    expect(groupedTransactions(input, true).map(({ month, rows }) => [month, rows.length])).toEqual(
      [
        ['2026-12', 2],
        ['2026-11', 1],
        ['2025-12', 1],
      ],
    );
    expect(groupedTransactions(input.toReversed(), true).map(({ month }) => month)).toEqual([
      '2025-12',
      '2026-11',
      '2026-12',
    ]);
    expect(groupedTransactions(input, false)).toEqual([{ month: null, rows: input }]);
  });

  it('formats the month and localized row days across a month boundary', () => {
    const today = new Date(2026, 10, 1, 12);
    expect(formatBookingMonth('2026-11', 'en')).toBe('November 2026');
    expect(formatBookingMonth('2026-10', 'de-CH')).toBe('Oktober 2026');
    expect(formatBookingDay('2026-11-01', enIntl, true, today)).toBe('Today');
    expect(formatBookingDay('2026-10-31', deIntl, true, today)).toBe('Gestern');
    expect(formatBookingDay('2026-10-19', enIntl, true, today)).toBe('19 Oct');
    expect(formatBookingDay('2026-10-19', deIntl, true, today)).toBe('19.10.');
    expect(formatBookingDay('2026-10-19', enIntl, false, today)).toBe('19 Oct 2026');
  });

  it('reads the exact decimal sign and omits direction for zero or invalid values', () => {
    expect(transactionDirection('0.0000001')?.messageId).toBe('account.incoming');
    expect(transactionDirection('-0.0000001')?.messageId).toBe('account.outgoing');
    expect(transactionDirection('-0.000')).toBeNull();
    expect(transactionDirection('unknown')).toBeNull();
  });

  it('only treats the shipped default as uncategorized, not null or a transfer', () => {
    expect(
      isUncategorized(row('a', '2026-11-09', { categoryId: 'uncategorized' }), categories),
    ).toBe(true);
    expect(isUncategorized(row('b'), categories)).toBe(false);
    expect(
      isUncategorized(
        row('c', '2026-11-09', { categoryId: 'uncategorized', internalTransfer: true }),
        categories,
      ),
    ).toBe(false);
    expect(categoryFor(row('d', '2026-11-09', { categoryId: 'groceries' }), categories)?.code).toBe(
      'GROCERIES',
    );
  });

  it('uses the category hierarchy and locale supplied by the server', () => {
    expect(categoryName(categories[2], categories, false, true)).toBe('Food › Groceries');
    expect(categoryName(categories[2], categories, true, true)).toBe('Essen › Lebensmittel');
  });

  it('detects a category id missing from the cached list, ignoring null and transfers', () => {
    expect(hasUnknownCategory([row('a', '2026-11-09', { categoryId: 'new' })], categories)).toBe(
      true,
    );
    expect(
      hasUnknownCategory(
        [row('b'), row('c', '2026-11-09', { categoryId: 'new', internalTransfer: true })],
        categories,
      ),
    ).toBe(false);
  });

  it('never uses an active valuation for an archived account', () => {
    const summary = { id: 'a', status: 'ARCHIVED' } as AccountSummary;
    const active = [{ id: 'a', balance: '20.00' }] as AccountListItem[];
    const archived = [{ id: 'a', balance: '10.00' }] as AccountListItem[];
    expect(accountValuation(summary, active, archived)?.balance).toBe('10.00');
    expect(accountValuation(summary, active, undefined)).toBeUndefined();
  });

  it('labels API codes from the catalogue and an unknown code as "Other"', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(transactionTypeLabel('CREDIT_CARD_PURCHASE', enIntl)).toBe('Card purchase');
    expect(transactionTypeLabel('CREDIT_CARD_PURCHASE', deIntl)).toBe('Kartenzahlung');
    expect(transactionTypeLabel('SOMETHING_NEW', enIntl)).toBe('Other');
    expect(accountTypeLabel('SAVINGS', deIntl)).toBe('Sparkonto');
    expect(accountTypeLabel('toString', enIntl)).toBe('Other');
  });

  it('explains only authoritative value bases, including estimated and unavailable origins', () => {
    expect(valueBasisExplanation('LEDGER', enIntl)).toBe(
      'The value of this account comes from its transactions',
    );
    expect(valueBasisExplanation('LATEST_SNAPSHOT', enIntl)).toBe(
      'The value of this account comes from the latest statement',
    );
    expect(valueBasisExplanation('MANUAL_VALUATION', enIntl)).toBe(
      'The value of this account comes from a manual valuation',
    );
    expect(valueBasisExplanation('ORIGINAL_PRINCIPAL', enIntl)).toContain(
      'estimated outstanding amount',
    );
    expect(valueBasisExplanation('LEDGER_EMPTY', deIntl)).toContain('angenommener Nullwert');
    expect(valueBasisExplanation(null, enIntl)).toBe('Value source not available');
    expect(valueBasisExplanation('AN_UNKNOWN_NEW_BASIS', enIntl)).toBe(
      'Value source not available',
    );
  });

  describe('reconciliation line (FR-REC)', () => {
    const base = { reason: null, asOf: '2026-09-30', openDifference: null, currency: null };

    it('pairs a warning colour with an icon and carries the difference', () => {
      expect(
        reconciliationLine({
          ...base,
          status: 'OPEN_DIFFERENCE',
          openDifference: '12.50',
          currency: 'EUR',
        }),
      ).toEqual({
        messageId: 'account.difference',
        tone: 'warning',
        icon: 'alert',
        date: '2026-09-30',
        difference: { value: '12.50', currency: 'EUR' },
      });
    });

    it('shows the accepted difference with its amount and date', () => {
      expect(
        reconciliationLine({
          ...base,
          status: 'DISMISSED_DIFFERENCE',
          openDifference: '3.00',
          currency: 'CHF',
        }),
      ).toMatchObject({
        messageId: 'account.dismissedDifference',
        difference: { value: '3.00', currency: 'CHF' },
      });
    });

    it('marks a reconciled account with an icon and never carries an amount', () => {
      expect(reconciliationLine({ ...base, status: 'RECONCILED' })).toMatchObject({
        icon: 'check',
        tone: 'success',
        difference: null,
      });
    });

    it.each(['NOT_RECONCILABLE', 'CASH_SCOPE_NOT_APPLICABLE', 'SOMETHING_NEW', 'toString'])(
      'hides the line for %s',
      (status) => {
        expect(reconciliationLine({ ...base, status })).toBeNull();
      },
    );
  });

  it('uses the original booking date by ID', () => {
    const original = row('orig', '2026-10-01');
    const reversal = row('rev', '2026-10-05', { replacesTransactionId: 'orig' });
    const dates = new Map([[original.id, original.bookingDate]]);
    expect(reversalOf(reversal, dates)).toBe('2026-10-01');
    expect(reversalOf(reversal, new Map())).toBeNull();
    expect(reversalOf(original, dates)).toBeNull();
  });

  it('converts only a booking in another currency', () => {
    expect(
      convertedAmount(
        row('a', '2026-11-09', {
          currency: 'USD',
          amountInAccountCurrency: '-39.99',
          fxRateEstimated: true,
        }),
        'EUR',
      ),
    ).toEqual({ value: '-39.99', currency: 'EUR', estimated: true });
    expect(convertedAmount(row('b', '2026-11-09', { amountInAccountCurrency: '-10' }), 'EUR')).toBe(
      null,
    );
  });

  describe('row presentation', () => {
    it('shows an internal transfer as excluded, never as uncategorised', () => {
      const view = presentTransaction(
        row('t', '2026-11-09', {
          transactionType: 'TRANSFER',
          internalTransfer: true,
          categoryId: 'uncategorized',
        }),
        context(),
        enIntl,
      );
      expect(view.categoryLabel).toBe('Internal transfer · excluded');
      expect(view.uncategorized).toBe(false);
      expect(view.canCategorize).toBe(false);
    });

    it('labels the shipped default with the app word, whatever the server calls it', () => {
      const server = categories.map((category) =>
        category.code === 'UNCATEGORIZED' ? { ...category, nameEn: 'Uncategorized' } : category,
      );
      const row0 = row('u', '2026-11-09', { categoryId: 'uncategorized' });
      expect(presentTransaction(row0, context({ categories: server }), enIntl)).toMatchObject({
        categoryLabel: 'Uncategorised',
        uncategorized: true,
        canCategorize: true,
      });
      expect(presentTransaction(row0, context(), deIntl).categoryLabel).toBe('Nicht kategorisiert');
    });

    it('gives a dividend (categoryId null) no chip', () => {
      const view = presentTransaction(
        row('d', '2026-11-09', { transactionType: 'DIVIDEND', merchantDescription: null }),
        context(),
        enIntl,
      );
      expect(view.categoryLabel).toBeNull();
      expect(view.canCategorize).toBe(false);
      expect(view.title).toBe('Dividend');
    });

    it('marks a voided original and dates its reversal from the loaded rows', () => {
      const original = row('o', '2026-10-01', { voidedAt: '2026-10-05T08:00:00Z' });
      const reversal = row('r', '2026-10-05', { replacesTransactionId: 'o' });
      const loaded = context({ reversalDates: new Map([[original.id, original.bookingDate]]) });
      expect(presentTransaction(original, loaded, enIntl)).toMatchObject({
        voided: true,
        canCategorize: false,
      });
      expect(presentTransaction(reversal, loaded, enIntl).lifecycle).toEqual([
        'Reversal of 1 Oct 2026',
      ]);
      expect(presentTransaction(reversal, context(), enIntl).lifecycle).toEqual(['Reversal']);
    });

    it('titles a reconciliation adjustment "Statement adjustment" and locks its category', () => {
      const view = presentTransaction(
        row('a', '2026-11-09', {
          transactionType: 'VALUATION_ADJUSTMENT',
          merchantDescription: null,
          reconciliationAdjustment: 'STATEMENT',
          categoryId: 'food',
        }),
        context(),
        enIntl,
      );
      expect(view.title).toBe('Statement adjustment');
      expect(view.canCategorize).toBe(false);
    });

    it('falls back to "Category" for an id the list lacks, and keeps it changeable', () => {
      const view = presentTransaction(
        row('x', '2026-11-09', { categoryId: 'new' }),
        context(),
        enIntl,
      );
      expect(view.categoryLabel).toBe('Category');
      expect(view.canCategorize).toBe(true);
    });

    it('names the opening-balance warning and collapses unknown codes', () => {
      const view = presentTransaction(
        row('w', '2026-11-09', {
          warnings: ['BOOKED_BEFORE_OPENING_BALANCE', 'NEW_CODE', 'OTHER_NEW'],
        }),
        context(),
        enIntl,
      );
      expect(view.warnings).toEqual([
        'Before the opening balance: not counted in the balance',
        'Check this transaction',
      ]);
    });

    it('prioritizes counterparty and displays a distinct bank purpose as the subtitle', () => {
      const party = { counterpartyName: 'Anna' };
      expect(presentTransaction(row('c', undefined, party), context(), enIntl)).toMatchObject({
        title: 'Anna',
        purpose: 'Shop c',
      });
      for (const merchantDescription of [null, '   ', 'Anna']) {
        expect(
          presentTransaction(
            row('c', undefined, { ...party, merchantDescription }),
            context(),
            enIntl,
          ),
        ).toMatchObject({ title: 'Anna', purpose: null });
      }
      expect(presentTransaction(row('c'), context(), enIntl)).toMatchObject({
        title: 'Shop c',
        purpose: null,
      });
    });

    it('disables category changes on an archived account', () => {
      expect(
        presentTransaction(
          row('a', '2026-11-09', { categoryId: 'food' }),
          context({ archived: true }),
          enIntl,
        ).canCategorize,
      ).toBe(false);
    });
  });
});
