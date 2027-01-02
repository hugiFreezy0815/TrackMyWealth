import {
  completeIsin,
  canReceiveTransfer,
  draftErrors,
  entryTypesFor,
  fieldErrorsOf,
  initialDraft,
  transactionRequest,
  withType,
  type AccountOption,
  type Draft,
  type EntryType,
} from './model';

jest.mock('@/global.css', () => ({}));

const capabilities = {
  status: 'ACTIVE',
  hasTransactions: true,
  hasAmortisation: false,
  hasStatementCycle: false,
  holdsPositions: false,
  hasContributionLimit: false,
};
const chf = { nativeCurrency: 'CHF' };
const fund = { id: 'fund', name: 'World ETF', held: true };
const none = new Set<never>();
const draft = (type: EntryType, other: Partial<Draft> = {}): Draft => ({
  ...initialDraft(type, '2026-12-30'),
  ...other,
});
const trade = (type: 'BUY' | 'SELL', other: Partial<Draft> = {}) =>
  draft(type, {
    security: fund,
    settlementDate: '2027-01-02',
    quantity: '12.5',
    unitPrice: '97.10',
    fee: '9.00',
    amount: '1222.75',
    ...other,
  });

describe('entryTypesFor: only what the account accepts', () => {
  it.each([
    ['a current account', {}, ['EXPENSE', 'INCOME', 'TRANSFER']],
    ['a depot', { holdsPositions: true }, ['BUY', 'SELL', 'DIVIDEND', 'TRANSFER']],
    [
      'a pension that holds positions',
      { holdsPositions: true, hasContributionLimit: true },
      ['BUY', 'SELL', 'DIVIDEND', 'TRANSFER'],
    ],
    ['a credit card', { hasStatementCycle: true }, ['CREDIT_CARD_PURCHASE', 'REFUND']],
    ['a pension without positions', { hasContributionLimit: true }, []],
    ['a loan', { hasAmortisation: true }, []],
    ['a property', { hasTransactions: false }, []],
    ['an archived account', { status: 'ARCHIVED' }, []],
  ])('%s', (_name, flags, types) => {
    expect(entryTypesFor({ ...capabilities, ...flags })).toEqual(types);
  });
});

it('leaves out accounts that cannot receive a transfer', () => {
  const option = {
    id: 'b',
    accountType: 'SAVINGS',
    archived: false,
    hasTransactions: true,
    hasAmortisation: false,
    hasStatementCycle: false,
  } as AccountOption;
  expect(canReceiveTransfer(option, 'a')).toBe(true);
  expect(canReceiveTransfer(option, 'b')).toBe(false);
  for (const other of [
    { accountType: 'PENSION' },
    { hasStatementCycle: true },
    { hasAmortisation: true },
    { hasTransactions: false },
    { archived: true },
  ]) {
    expect(canReceiveTransfer({ ...option, ...other }, 'a')).toBe(false);
  }
});

describe('transactionRequest: signs and fields', () => {
  it.each([
    ['EXPENSE', '-84.35'],
    ['CREDIT_CARD_PURCHASE', '-84.35'],
    ['INCOME', '84.35'],
    ['REFUND', '84.35'],
  ] as const)('%s sends %s', (type, amount) => {
    expect(
      transactionRequest(draft(type, { amount: '84.35', description: ' Coop ' }), chf, undefined),
    ).toEqual({
      transactionType: type,
      amount,
      currency: 'CHF',
      bookingDate: '2026-12-30',
      merchantDescription: 'Coop',
    });
  });

  it('books a purchase on its settlement date and never computes the total', () => {
    expect(transactionRequest(trade('BUY', { currency: 'USD' }), chf, undefined)).toEqual({
      transactionType: 'BUY',
      amount: '-1222.75',
      currency: 'USD',
      securityId: 'fund',
      tradeDate: '2026-12-30',
      settlementDate: '2027-01-02',
      bookingDate: '2027-01-02',
      quantity: '12.5',
      unitPrice: '97.10',
      feeAmount: '9.00',
    });
  });

  it('sends the units of a sale with a minus and leaves out an empty fee', () => {
    const request = transactionRequest(trade('SELL', { fee: null }), chf, undefined);
    expect(request).toMatchObject({ amount: '1222.75', quantity: '-12.5' });
    expect(request).not.toHaveProperty('feeAmount');
  });

  it('sends gross and tax of a dividend only together', () => {
    const dividend = draft('DIVIDEND', { security: fund, amount: '65.00' });
    expect(transactionRequest(dividend, chf, undefined)).toEqual({
      transactionType: 'DIVIDEND',
      amount: '65.00',
      currency: 'CHF',
      bookingDate: '2026-12-30',
      securityId: 'fund',
    });
    expect(
      transactionRequest({ ...dividend, gross: '100.00', tax: '35.00' }, chf, undefined),
    ).toMatchObject({ grossAmount: '100.00', taxWithheldAmount: '35.00' });
  });

  it('keeps a transfer in the account currency and names what the other account received', () => {
    const transfer = draft('TRANSFER', {
      amount: '500',
      currency: 'USD',
      toAccountId: 'b',
      received: '530.10',
      notes: ' Rent ',
    });
    expect(transactionRequest(transfer, chf, { currency: 'EUR' })).toEqual({
      transactionType: 'TRANSFER',
      amount: '-500',
      currency: 'CHF',
      bookingDate: '2026-12-30',
      counterpartyAccountId: 'b',
      counterpartyAmount: '530.10',
      notes: 'Rent',
    });
    expect(transactionRequest(transfer, chf, { currency: 'CHF' })).not.toHaveProperty(
      'counterpartyAmount',
    );
  });
});

describe('draftErrors', () => {
  it('asks for every required field, and for nothing else', () => {
    expect(Object.keys(draftErrors(draft('EXPENSE'), chf, undefined, none)).sort()).toEqual([
      'amount',
      'description',
    ]);
    expect(Object.keys(draftErrors(draft('BUY'), chf, undefined, none)).sort()).toEqual([
      'amount',
      'quantity',
      'security',
      'settlementDate',
      'unitPrice',
    ]);
    expect(draftErrors(trade('BUY', { fee: null }), chf, undefined, none)).toEqual({});
  });

  it('refuses signs and zero, except a sale whose costs took the proceeds', () => {
    for (const amount of ['-5', '0', '0.00']) {
      expect(draftErrors(trade('BUY', { amount }), chf, undefined, none).amount).toBe(
        'addTransaction.error.positive',
      );
    }
    expect(draftErrors(trade('SELL', { amount: '0' }), chf, undefined, none)).toEqual({});
    expect(draftErrors(trade('SELL', { amount: '-1' }), chf, undefined, none).amount).toBe(
      'addTransaction.error.negative',
    );
  });

  it('never drops an optional amount that is no number', () => {
    expect(draftErrors(trade('BUY', { fee: null }), chf, undefined, new Set(['fee']))).toEqual({
      fee: 'ui.invalidAmount',
    });
  });

  it('refuses a settlement before the trade', () => {
    expect(
      draftErrors(trade('BUY', { settlementDate: '2026-12-29' }), chf, undefined, none),
    ).toEqual({ settlementDate: 'addTransaction.error.settlement' });
  });

  it('wants both of gross and tax, and accepts a tax of zero', () => {
    const dividend = draft('DIVIDEND', { security: fund, amount: '65' });
    expect(draftErrors(dividend, chf, undefined, none)).toEqual({});
    expect(draftErrors({ ...dividend, gross: '100' }, chf, undefined, none)).toEqual({
      tax: 'addFlow.required',
    });
    expect(draftErrors({ ...dividend, tax: '35' }, chf, undefined, none)).toEqual({
      gross: 'addFlow.required',
    });
    expect(draftErrors({ ...dividend, gross: '65', tax: '0' }, chf, undefined, none)).toEqual({});
  });

  it('asks for the amount received only between different currencies', () => {
    const transfer = draft('TRANSFER', { amount: '500', toAccountId: 'b' });
    expect(draftErrors(transfer, chf, { currency: 'CHF' }, none)).toEqual({});
    expect(draftErrors(transfer, chf, { currency: 'EUR' }, none)).toEqual({
      received: 'addFlow.required',
    });
  });
});

it('keeps only a held security when a purchase becomes a sale', () => {
  const found = { ...fund, held: false };
  expect(withType(draft('BUY', { security: fund }), 'SELL').security).toEqual(fund);
  expect(withType(draft('BUY', { security: found }), 'SELL').security).toBeNull();
  expect(withType(draft('SELL', { security: fund }), 'BUY').security).toEqual(fund);
});

it('recognises a complete ISIN, however it is typed', () => {
  expect(completeIsin(' ie00 b3rb wm25 ')).toBe('IE00B3RBWM25');
  expect(completeIsin('IE00B3RBWM2')).toBeNull();
  expect(completeIsin('World ETF')).toBeNull();
});

it('puts a rejected request field at its form field', () => {
  expect(fieldErrorsOf({ merchantDescription: 'x', feeAmount: 'y', unknown: 'z' })).toEqual({
    description: 'x',
    fee: 'y',
  });
});
