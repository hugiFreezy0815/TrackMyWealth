import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';

import type { Transaction } from '@/features/account-detail/model';
import { TransactionResults } from '@/features/account-detail/transaction-results.web';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { withIntl } from '@/i18n/test-utils';

import { SectionAccounts } from './accounts.web';
import { sectionAccount } from './section-account.fixture';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('@/features/privacy/amount-visibility', () => ({
  useAmountsHidden: jest.fn(() => false),
}));
const mockWindow = { width: 1440, height: 900, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));
afterEach(() => {
  mockWindow.width = 1440;
  jest.mocked(useAmountsHidden).mockReturnValue(false);
});

type Node = { type: string; children: (Node | string)[] | null };
const text = (node: Node | string): string =>
  typeof node === 'string' ? node : (node.children ?? []).map(text).join(' ');
const find = (node: Node | string, type: string): Node[] =>
  typeof node === 'string'
    ? []
    : [
        ...(node.type === type ? [node] : []),
        ...(node.children ?? []).flatMap((child) => find(child, type)),
      ];
/** The text of every cell, row by row, with the header first. */
async function cells(element: ReactElement<{ children?: ReactNode }>) {
  const view = await render(withIntl(element));
  return find(view.toJSON() as unknown as Node, 'tr').map((row) =>
    [...find(row, 'th'), ...find(row, 'td')].map((cell) => text(cell).replace(/\s+/g, ' ').trim()),
  );
}

const giro = sectionAccount({
  id: 'giro',
  name: 'Girokonto',
  portfolioName: 'DKB',
  currency: 'EUR',
  balance: '3210.55',
  balanceInRequestedCurrency: '3005.12',
  maskedIdentifier: '•••• 7730',
});
const accounts = (list = [giro, { ...giro, id: 'giro-2', maskedIdentifier: null }]) => (
  <SectionAccounts accounts={list} portfolios={[]} title="Cash & savings" onAccount={jest.fn()} />
);

describe('W15 tables', () => {
  it('lists the accounts in five columns, the same name told apart by the identifier', async () => {
    const [header, first, second] = await cells(accounts());
    expect(header).toEqual(['Account', 'Type', 'Identifier', 'Value', 'Status']);
    expect(first[0]).toContain('Girokonto DKB');
    expect(first.slice(2)).toEqual(['•••• 7730', "EUR 3'210.55 ≈CHF 3'005.12", '–']);
    expect(second[2]).toBe('–');
  });

  it('hides the amounts of the table with the eye', async () => {
    jest.mocked(useAmountsHidden).mockReturnValue(true);
    const [, first] = await cells(accounts());
    expect(first[3]).not.toMatch(/\d/);
  });

  it('is the phone list below the desktop width', async () => {
    mockWindow.width = 800;
    expect(await cells(accounts())).toEqual([]);
  });

  it('names the account of every booking and offers no category picker', async () => {
    const booking = {
      id: 't1',
      accountId: 'giro',
      accountName: 'Girokonto',
      bookingDate: '2026-11-15',
      transactionType: 'TRANSFER',
      amount: '-500.00',
      currency: 'EUR',
      merchantDescription: null,
      counterpartyName: 'Transfer to Tagesgeld',
      categoryId: null,
      internalTransfer: true,
      amountInAccountCurrency: '-500.00',
      warnings: [],
      replacesTransactionId: null,
    } as unknown as Transaction;
    // Plain strings in table cells: the native renderer refuses them, as in the S3 table test.
    const { renderToStaticMarkup } = jest.requireActual<{
      renderToStaticMarkup: (node: ReactNode) => string;
    }>('react-dom/server');
    const html = renderToStaticMarkup(
      withIntl(
        <TransactionResults
          transactions={[booking]}
          context={{
            categories: [],
            reversalDates: new Map(),
            accountCurrency: '',
            accountCurrencies: new Map([['giro', 'EUR']]),
            archived: false,
            includeParent: false,
          }}
          byDate
          onOpen={jest.fn()}
        />,
      ),
    );
    const [header, row] = [...html.matchAll(/<tr.*?<\/tr>/g)].map(([tr]) =>
      [...tr.matchAll(/<t[hd].*?<\/t[hd]>/g)].map(([cell]) => cell.replace(/<[^>]*>/g, '')),
    );
    expect(header).toEqual(['Date', 'Description', 'Account', 'Category', 'Amount']);
    expect(row[2]).toBe('Girokonto');
    expect(row[3]).toBe('Internal transfer · excluded');
    expect(row[4]).toMatch(/^−EUR\s500\.00$/);
  });
});
