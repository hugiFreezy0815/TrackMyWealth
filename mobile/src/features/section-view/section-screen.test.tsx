import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Platform } from 'react-native';

import { ApiError } from '@/api/client';
import { collectionPage } from '@/api/collection-page.fixture';
import { typedApi } from '@/api/typed-api';
import type { Transaction } from '@/features/account-detail/model';
import { setAmountsHidden } from '@/features/privacy/amount-visibility';
import { withIntl } from '@/i18n/test-utils';

import { SectionActivityScreen } from './section-activity-screen';
import { sectionAccount } from './section-account.fixture';
import { SectionScreen, type SectionScreenProps } from './section-screen';

jest.mock('@/global.css', () => ({}));
jest.mock('@/api/typed-api', () => ({ typedApi: { get: jest.fn() } }));
jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));

const mockWindow = { width: 390, height: 844, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const get = jest.mocked(typedApi.get);
const originalOS = Platform.OS;
let client: QueryClient;
let answers: Record<string, unknown>;

const giro = sectionAccount({
  id: 'giro',
  name: 'Girokonto',
  portfolioId: 'p2',
  portfolioName: 'DKB',
  currency: 'EUR',
  balance: '3210.55',
  balanceInRequestedCurrency: '3005.12',
  maskedIdentifier: '•••• 7730',
});
const secondGiro = { ...giro, id: 'giro-2', maskedIdentifier: '•••• 7731' };
const booking = (extra: object) =>
  ({
    id: 't1',
    accountId: 'a1',
    accountName: 'Privatkonto',
    transactionType: 'INCOME',
    bookingDate: '2026-11-19',
    amount: '6420.00',
    currency: 'CHF',
    counterpartyName: 'Salary Example AG',
    merchantDescription: null,
    internalTransfer: false,
    categoryId: 'c1',
    warnings: [],
    replacesTransactionId: null,
    amountInAccountCurrency: '6420.00',
    fxRateEstimated: false,
    ...extra,
  }) as unknown as Transaction;
const balanceCheck = {
  kind: 'BALANCE_DIFFERS',
  severity: 'AFFECTS_TOTAL',
  affectedSections: ['CASH_AND_SAVINGS'],
  accountId: 'giro',
  accountName: 'Girokonto',
  portfolioName: 'DKB',
  count: 1,
  asOf: '2026-10-30',
  differenceAmount: '-42.10',
  currency: 'EUR',
  reconciliationId: 'r1',
  importBatchIds: [],
  transactionIds: [],
  missingFields: [],
};
const total = {
  section: 'CASH_AND_SAVINGS',
  subtotal: '47786.10',
  complete: true,
  valueStatus: 'ESTIMATED',
  accountCount: 3,
};
const list = (items: unknown[]) => collectionPage(items, 0, 1, 1);

beforeEach(async () => {
  // A fresh start hides the amounts until the stored choice is read.
  await act(() => setAmountsHidden(false));
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  answers = {
    '/api/v1/workspace': { name: 'My finances', currency: 'CHF' },
    '/api/v1/net-worth': { currency: 'CHF', asOf: '2026-11-20', sections: [total] },
    '/api/v1/net-worth/history': {
      currency: 'CHF',
      period: '1M',
      points: [],
      warningCodes: [],
      sections: [{ section: 'CASH_AND_SAVINGS', change: { amount: '1204.50' } }],
    },
    '/api/v1/accounts': list([sectionAccount({}), giro, secondGiro]),
    '/api/v1/portfolios': list([
      { id: 'p1', name: 'PostFinance' },
      { id: 'p2', name: 'DKB' },
    ]),
    '/api/v1/transactions': list([booking({})]),
    '/api/v1/data-checks': { open: [balanceCheck], resolved: [] },
    '/api/v1/categories': list([
      { id: 'c1', code: 'INCOME', nameEn: 'Income', nameDe: 'Einkommen', parentId: null },
    ]),
  };
  get.mockImplementation(async (path) => {
    const answer = answers[path as string];
    if (answer instanceof Error) throw answer;
    if (answer === undefined) throw new Error('Unexpected request: ' + String(path));
    return answer as never;
  });
});
afterEach(async () => {
  Platform.OS = originalOS;
  mockWindow.width = 390;
  get.mockReset();
  client.clear();
  await act(() => {
    onlineManager.setOnline(true);
    setAmountsHidden(false);
  });
});

const show = (element: ReactElement) =>
  render(withIntl(<QueryClientProvider client={client}>{element}</QueryClientProvider>));

async function open(extra: Partial<SectionScreenProps> = {}) {
  const props: SectionScreenProps = {
    section: 'CASH_AND_SAVINGS',
    onBack: jest.fn(),
    onAccount: jest.fn(),
    onTransaction: jest.fn(),
    onAllActivity: jest.fn(),
    onAddAccount: jest.fn(),
    onImport: jest.fn(),
    onDataChecks: jest.fn(),
    onFix: jest.fn(),
    ...extra,
  };
  await show(<SectionScreen {...props} />);
  // The figures are requested once the workspace names the currency.
  await waitFor(() => {
    expect(requests('/api/v1/accounts').length).toBeGreaterThan(0);
    expect(client.isFetching()).toBe(0);
  });
  return props;
}
const requests = (path: string) => get.mock.calls.filter(([called]) => called === path);
const rowNames = () =>
  screen.getAllByTestId(/^section-account-/).map((row) => row.props.testID.slice(16));

describe('Section view (S9)', () => {
  it('shows the server total, its change and every account of the section', async () => {
    const { onAccount } = await open();
    expect(screen.getByText('Total · 3 accounts')).toBeTruthy();
    expect(screen.getByTestId('section-total').props.children).toMatch(/^CHF\s47'786\.10$/);
    expect(screen.getByText("+CHF 1'204.50")).toBeTruthy();
    expect(screen.getByText('past month')).toBeTruthy();
    expect(screen.getAllByText("≈CHF 3'005.12")).toHaveLength(2);
    expect(requests('/api/v1/accounts')[0][1]).toMatchObject({
      query: { section: 'CASH_AND_SAVINGS', currency: 'CHF', size: 200 },
    });
    await fireEvent.press(screen.getByTestId('section-account-giro'));
    expect(onAccount).toHaveBeenCalledWith('giro');
  });

  it('tells accounts of the same name apart by their masked identifiers', async () => {
    await open();
    expect(screen.getByText('DKB · Current account · •••• 7730')).toBeTruthy();
    expect(screen.getByText('DKB · Current account · •••• 7731')).toBeTruthy();
  });

  it('asks for the currency of the tile that led here', async () => {
    await open({ currency: 'EUR' });
    for (const path of ['/api/v1/net-worth', '/api/v1/accounts']) {
      expect(requests(path)).toHaveLength(1);
      expect(requests(path)[0][1]).toMatchObject({ query: { currency: 'EUR' } });
    }
  });

  it('sorts the accounts from the menu', async () => {
    await open();
    expect(rowNames()).toEqual(['a1', 'giro', 'giro-2']);
    await fireEvent.press(screen.getByLabelText('Sort accounts: Value'));
    await fireEvent.press(screen.getByRole('radio', { name: 'Name' }));
    expect(rowNames()).toEqual(['giro', 'giro-2', 'a1']);
  });

  it('names the account of each booking and opens it there', async () => {
    const { onTransaction, onAllActivity } = await open();
    await fireEvent.press(screen.getByLabelText(/^Salary Example AG, .*Privatkonto.*Income/));
    expect(onTransaction).toHaveBeenCalledWith('a1', 't1');
    // The category is changed on the transaction, not in this list.
    expect(screen.queryByLabelText(/^Change category/)).toBeNull();
    await fireEvent.press(screen.getByRole('link', { name: 'See all activity: Cash & savings' }));
    expect(onAllActivity).toHaveBeenCalled();
  });

  it('shows a debt as sent, with the statement and due dates of the card', async () => {
    answers['/api/v1/net-worth'] = {
      currency: 'CHF',
      asOf: '2026-11-20',
      sections: [{ ...total, section: 'CARDS', subtotal: '-486.20', accountCount: 1 }],
    };
    answers['/api/v1/accounts'] = list([
      sectionAccount({
        accountType: 'CREDIT_CARD',
        balance: '-486.20',
        balanceInRequestedCurrency: '-486.20',
        statementDate: '2026-11-30',
        dueDate: '2026-12-20',
      }),
    ]);
    await open({ section: 'CARDS' });
    expect(screen.getByTestId('section-total').props.children).toMatch(/^−CHF\s486\.20$/);
    expect(screen.getByText('Statement 30 Nov 2026 · due 20 Dec 2026')).toBeTruthy();
  });

  it('explains the total: date, status and the accounts in it', async () => {
    answers['/api/v1/accounts'] = list([
      sectionAccount({ valueKnown: false, balance: null, balanceInRequestedCurrency: null }),
    ]);
    await open();
    await fireEvent.press(screen.getByLabelText(/^Cash & savings, 47786.10/));
    expect(screen.getByText('Accounts in this total')).toBeTruthy();
    expect(screen.getByText('Privatkonto (PostFinance) · Value unknown')).toBeTruthy();
  });

  it('hides every amount with the eye', async () => {
    await act(() => setAmountsHidden(true));
    await open();
    expect(screen.queryByText(/47'786|12'480|3'005|6'420|1'204/)).toBeNull();
    expect(screen.queryByLabelText(/47786|12480|3005|6420|1204/)).toBeNull();
  });

  it('keeps the total when the account list fails, and offers a retry', async () => {
    answers['/api/v1/accounts'] = new Error('offline');
    await open();
    expect(screen.getByTestId('section-total')).toBeTruthy();
    answers['/api/v1/accounts'] = list([giro]);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('section-account-giro')).toBeTruthy();
  });

  it('removes cached figures once the server refuses them', async () => {
    await open();
    const refused = new ApiError('Forbidden', 403, { code: 'FORBIDDEN' });
    answers['/api/v1/accounts'] = refused;
    answers['/api/v1/net-worth'] = refused;
    await act(() => client.invalidateQueries());
    await waitFor(() => expect(screen.queryByTestId('section-account-giro')).toBeNull());
    expect(screen.queryByTestId('section-total')).toBeNull();
  });

  it('offers to add an account to a chosen portfolio when the section is empty', async () => {
    answers['/api/v1/accounts'] = list([]);
    answers['/api/v1/transactions'] = list([]);
    answers['/api/v1/net-worth'] = { currency: 'CHF', asOf: '2026-11-20', sections: [] };
    const { onAddAccount } = await open();
    expect(screen.getByText('No accounts of this type yet')).toBeTruthy();
    expect(screen.queryByText('Recent activity')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Add account' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'DKB' }));
    expect(onAddAccount).toHaveBeenCalledWith('p2');
  });

  it('leaves out the activity of accounts that have no bookings', async () => {
    answers['/api/v1/accounts'] = list([sectionAccount({ hasTransactions: false })]);
    answers['/api/v1/transactions'] = list([]);
    await open({ section: 'PENSION' });
    expect(screen.queryByText('Recent activity')).toBeNull();
  });

  it('shows the data checks of the section beside the content on a wide desktop only', async () => {
    Platform.OS = 'web';
    mockWindow.width = 1440;
    const { onFix } = await open();
    expect(screen.getByTestId('section-rail')).toBeTruthy();
    expect(screen.getByText('Girokonto differs from its statement')).toBeTruthy();
    expect(screen.getByText('EUR 42.10 · statement of 30 Oct 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Reconcile' }));
    expect(onFix).toHaveBeenCalledWith({
      type: 'reconcile',
      accountId: 'giro',
      reconciliationId: 'r1',
    });
    // W15 draws no change chip.
    expect(requests('/api/v1/net-worth/history')).toHaveLength(0);
  });

  it('has no data checks card on a phone', async () => {
    await open();
    expect(screen.queryByText('Girokonto differs from its statement')).toBeNull();
  });
});

describe('All activity of a section', () => {
  it('pages through the bookings and converts with the currency of each account', async () => {
    const first = booking({
      accountId: 'giro',
      accountName: 'Girokonto',
      currency: 'USD',
      amount: '-42.00',
      amountInAccountCurrency: '-39.99',
    });
    get.mockImplementation(async (path, options) => {
      if (path !== '/api/v1/transactions') return answers[path as string] as never;
      const page = (options as { query: { page: number } }).query.page;
      return collectionPage(
        [page === 0 ? first : booking({ id: 't2', counterpartyName: 'Older booking' })],
        page,
        1,
        2,
      ) as never;
    });
    const onTransaction = jest.fn();
    await show(
      <SectionActivityScreen
        section="CASH_AND_SAVINGS"
        onBack={jest.fn()}
        onOverview={jest.fn()}
        onTransaction={onTransaction}
      />,
    );
    expect(await screen.findByText('Showing 1 of 2')).toBeTruthy();
    expect(await screen.findByText('≈−EUR 39.99')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByText('Showing 2 of 2')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(/^Older booking/));
    expect(onTransaction).toHaveBeenCalledWith('a1', 't2');
  });
});
