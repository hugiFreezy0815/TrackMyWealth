import type { DataCheck } from '@/features/data-checks/model';

import {
  accountStatus,
  convertedValue,
  orderAccounts,
  sectionChecks,
  sectionFromSlug,
  sectionHref,
} from './model';
import { sectionAccount } from './section-account.fixture';

jest.mock('@/global.css', () => ({}));

const check = (extra: Partial<DataCheck>) =>
  ({ affectedSections: [], accountId: null, ...extra }) as DataCheck;

describe('section routes', () => {
  it('names a section by its lower-case API value and keeps the currency', () => {
    expect(sectionHref('CASH_AND_SAVINGS', 'EUR')).toEqual({
      pathname: '/overview/sections/[section]',
      params: { section: 'cash-and-savings', currency: 'EUR' },
    });
    expect(sectionFromSlug('property-and-mortgage')).toBe('PROPERTY_AND_MORTGAGE');
    expect(sectionFromSlug('CASH_AND_SAVINGS')).toBeUndefined();
    expect(sectionFromSlug(['cards'])).toBeUndefined();
  });
});

describe('the order of the accounts', () => {
  const names = (sort: 'value' | 'name' | 'portfolio', amounts: (string | null)[]) =>
    orderAccounts(
      amounts.map((balanceInRequestedCurrency, index) =>
        sectionAccount({
          name: 'CABD'[index],
          portfolioName: index % 2 ? 'DKB' : 'Yuh',
          balanceInRequestedCurrency,
        }),
      ),
      sort,
      'en',
    )
      .map(({ name }) => name)
      .join('');

  it('compares decimal strings of any length: highest first, unknown last', () => {
    expect(names('value', ['900.5', null, '12480.30', '900.49'])).toBe('BCDA');
  });

  it('puts the smaller of two debts first and keeps equal rows as sent', () => {
    expect(names('value', ['-486.20', '-20.00', '5.00', '-486.20'])).toBe('BACD');
  });

  it('sorts by name, and by portfolio with its accounts by value', () => {
    expect(names('name', ['1', '2', '3', '4'])).toBe('ABCD');
    expect(names('portfolio', ['1', '2', '3', '4'])).toBe('DABC');
  });
});

describe('account values', () => {
  it('shows a converted value only for another currency and a known value', () => {
    expect(convertedValue(sectionAccount({}))).toBeNull();
    const euro = { currency: 'EUR', balanceInRequestedCurrency: '3005.12' };
    expect(convertedValue(sectionAccount(euro))).toBe('3005.12');
    expect(convertedValue(sectionAccount({ ...euro, valueKnown: false }))).toBeNull();
  });

  it('dates an old value, but not a value with only an outdated exchange rate', () => {
    const stale = { requestedValueStatus: 'STALE', valueSourceDate: '2026-10-31' } as const;
    expect(accountStatus(sectionAccount({ ...stale, valueStatus: 'STALE' })).date).toBe(
      '2026-10-31',
    );
    expect(accountStatus(sectionAccount({ ...stale, valueStatus: 'CURRENT' })).date).toBeNull();
  });
});

it('lists the checks of the section and of its accounts only', () => {
  const affecting = check({ affectedSections: ['CASH_AND_SAVINGS'], accountId: 'archived' });
  const own = check({ accountId: 'a1' });
  const other = check({ affectedSections: ['CARDS'], accountId: 'a2' });
  const general = check({});
  expect(
    sectionChecks([affecting, own, other, general], 'CASH_AND_SAVINGS', [
      sectionAccount({ id: 'a1' }),
    ]),
  ).toEqual([affecting, own]);
});
