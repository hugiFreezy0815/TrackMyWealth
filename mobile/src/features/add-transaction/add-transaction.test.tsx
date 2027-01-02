import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { BackHandler, Platform } from 'react-native';

import { collectionPage } from '@/api/collection-page.fixture';
import { ApiError, NetworkError } from '@/api/client';
import { typedApi } from '@/api/typed-api';
import AddTransactionRoute from '@/app/transactions/new';
import { createdAccount, problem } from '@/features/add-flow/test-fixtures';
import { showToast } from '@/features/shell/toast';
import type { AppLocale } from '@/i18n';
import { renderWithIntl } from '@/i18n/test-utils';

const mockBack = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('@/global.css', () => ({}));
let mockKey = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `key-${++mockKey}` }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, replace: jest.fn(), canGoBack: () => true }),
  useSegments: () => ['transactions', 'new'],
  useIsFocused: () => true,
  usePreventRemove: () => () => undefined,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/features/shell/toast', () => ({ showToast: jest.fn(), ToastHost: () => null }));
jest.mock('@/api/typed-api', () => ({
  typedApi: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
}));

const api = jest.mocked(typedApi);
const ISIN = 'IE00B3RBWM25';

const ACCOUNTS = [
  createdAccount({ id: 'cash', name: 'Everyday', nativeCurrency: 'CHF' }),
  createdAccount({ id: 'euro', name: 'Euro', nativeCurrency: 'EUR' }),
  createdAccount({
    id: 'depot',
    name: 'Depot',
    accountType: 'SECURITIES',
    nativeCurrency: 'CHF',
    holdsPositions: true,
  }),
  createdAccount({
    id: 'depot2',
    name: 'Second depot',
    accountType: 'SECURITIES',
    nativeCurrency: 'CHF',
    holdsPositions: true,
  }),
  createdAccount({
    id: 'pension',
    name: 'Pillar',
    accountType: 'PENSION',
    hasContributionLimit: true,
  }),
  createdAccount({ id: 'loan', name: 'Loan', accountType: 'LOAN', hasAmortisation: true }),
];
const HELD = { securityId: 'fund', displayName: 'World ETF', isin: 'IE00B4L5Y983' };
/** The depots that hold the security. */
let holders: string[];
let client: QueryClient;

function answer(path: string, options: { params?: unknown; query?: unknown } = {}): unknown {
  const params = (options.params ?? {}) as Record<string, string>;
  switch (path) {
    case '/api/v1/accounts':
      return collectionPage(
        ACCOUNTS.map((account) => ({
          ...account,
          currency: account.nativeCurrency,
          portfolioName: 'Bank',
          archived: false,
        })),
      );
    case '/api/v1/accounts/{accountId}':
      return ACCOUNTS.find(({ id }) => id === params.accountId);
    case '/api/v1/categories':
      return collectionPage([
        { id: 'food', code: 'FOOD', nameEn: 'Food', nameDe: 'Essen', parentId: null, active: true },
      ]);
    case '/api/v1/positions':
      return { positions: [HELD] };
    case '/api/v1/securities':
      throw new ApiError('Not found', 404);
    case '/api/v1/securities/{id}':
      return { id: 'fund', displayName: 'World ETF' };
    case '/api/v1/portfolios':
      return collectionPage([{ id: 'p-1' }]);
    case '/api/v1/portfolios/{portfolioId}/view':
      return {
        sections: [
          {
            section: 'DEPOT',
            accounts: holders.map((accountId) => ({ accountId, positionsCount: 1 })),
          },
        ],
      };
    case '/api/v1/accounts/{accountId}/positions':
      return { positions: [HELD], asOf: '2026-12-30', currency: 'CHF' };
    default:
      throw new Error('Unexpected request: ' + path);
  }
}

async function show(params: Record<string, string>, locale: AppLocale = 'en') {
  mockParams = params;
  await renderWithIntl(
    <QueryClientProvider client={client}>
      <AddTransactionRoute />
    </QueryClientProvider>,
    locale,
  );
}
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = (name: string | RegExp, role: 'button' | 'radio' = 'button') =>
  fireEvent.press(screen.getByRole(role, { name }));
const save = () => press('Save transaction');
const sent = (call = 0) =>
  api.post.mock.calls[call][1] as unknown as { body: object; idempotencyKey: string };

async function expense() {
  await show({ account: 'cash' });
  await screen.findByLabelText('Amount');
  await type('Amount', '84.35');
  await type('Description', 'Groceries');
}

beforeEach(() => {
  jest.clearAllMocks();
  holders = ['depot'];
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  api.get.mockImplementation((async (path: string, options: object) =>
    answer(path, options)) as never);
  api.post.mockResolvedValue({ id: 't-1', version: 0 } as never);
  api.put.mockResolvedValue({} as never);
});
afterEach(async () => {
  await act(() => onlineManager.setOnline(true));
  client.clear();
});

describe('from an account (#769)', () => {
  it('records an expense with a minus and closes', async () => {
    await expense();
    expect(screen.getAllByRole('radio').map((chip) => chip.props.accessibilityLabel)).toHaveLength(
      3,
    );
    await save();
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(api.post).toHaveBeenCalledWith(
      '/api/v1/accounts/{accountId}/transactions',
      expect.objectContaining({
        params: { accountId: 'cash' },
        body: expect.objectContaining({
          transactionType: 'EXPENSE',
          amount: '-84.35',
          currency: 'CHF',
          merchantDescription: 'Groceries',
        }),
      }),
    );
    expect(api.put).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('addTransaction.saved');
  });

  it('shows what is missing at the fields and sends nothing', async () => {
    await show({ account: 'cash' });
    await screen.findByLabelText('Amount');
    await save();
    expect(screen.getAllByText('Required.')).toHaveLength(2);
    expect(api.post).not.toHaveBeenCalled();
  });

  it('sends the same key again after a lost connection, and a new one for other entries', async () => {
    await expense();
    api.post.mockRejectedValue(new NetworkError('Lost'));
    await save();
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
    expect(sent(0).idempotencyKey).toBeTruthy();
    expect(sent(1).idempotencyKey).toBe(sent(0).idempotencyKey);
    expect(screen.getByLabelText('Amount').props.value).toBe('84.35');

    await type('Amount', '90');
    await save();
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(3));
    expect(sent(2).idempotencyKey).not.toBe(sent(0).idempotencyKey);
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('keeps the entries and offers no retry when the server refuses them', async () => {
    await expense();
    api.post.mockRejectedValue(problem(422, 'UNPROCESSABLE'));
    await save();
    expect(await screen.findByText('This is not possible with these entries.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByLabelText('Description').props.value).toBe('Groceries');
  });

  it('saves the chosen category with the version of the new transaction', async () => {
    await expense();
    await press(/^Category/);
    await press('Food', 'radio');
    api.put.mockRejectedValue(problem(500, 'INTERNAL'));
    await save();
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(api.put).toHaveBeenCalledWith(
      '/api/v1/accounts/{accountId}/transactions/{transactionId}/category',
      {
        params: { accountId: 'cash', transactionId: 't-1' },
        version: 0,
        body: { categoryId: 'food' },
      },
    );
    expect(showToast).toHaveBeenCalledWith('addTransaction.savedWithoutCategory');
  });

  it('asks what a transfer into another currency brought there', async () => {
    await show({ account: 'cash' });
    await screen.findByLabelText('Amount');
    await press('Transfer', 'radio');
    await press(/^To account/);
    expect(screen.queryByRole('radio', { name: /Pillar|Loan|Everyday/ })).toBeNull();
    await press('Euro · Bank', 'radio');
    await type('Amount', '500');
    await type('Amount received', '530.10');
    await save();
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(sent().body).toMatchObject({
      amount: '-500',
      currency: 'CHF',
      counterpartyAccountId: 'euro',
      counterpartyAmount: '530.10',
    });
  });

  it('changes the types with the account', async () => {
    await show({ account: 'cash' });
    await screen.findByRole('radio', { name: 'Expense' });
    await press(/^Account/);
    await press('Depot · Bank', 'radio');
    expect(await screen.findByRole('radio', { name: 'Buy' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Expense' })).toBeNull();
  });

  it('cannot save offline', async () => {
    await expense();
    await act(() => onlineManager.setOnline(false));
    expect(screen.getByRole('button', { name: 'Save transaction' })).toBeDisabled();
    expect(screen.getAllByText("You're offline. Connect to save your changes.")).toHaveLength(1);
  });

  it('is available in German', async () => {
    await show({ account: 'cash' }, 'de');
    expect(await screen.findByRole('button', { name: 'Transaktion speichern' })).toBeOnTheScreen();
  });
});

describe('from a position', () => {
  it('fills in the security and the only depot', async () => {
    await show({ security: 'fund' });
    expect(await screen.findByRole('button', { name: 'Security: World ETF' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Account: Depot · Bank' })).toBeOnTheScreen();
  });

  it('lets the member pick among the depots that hold it', async () => {
    holders = ['depot', 'depot2'];
    await show({ security: 'fund' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Account: Choose' }));
    expect(await screen.findByRole('radio', { name: 'Second depot · Bank' })).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'Everyday · Bank' })).toBeNull();
    await press('Depot · Bank', 'radio');
    expect(await screen.findByRole('button', { name: 'Security: World ETF' })).toBeOnTheScreen();
  });
});

describe('choosing a security', () => {
  it('names each step, and Android back leaves one step at a time', async () => {
    const os = Platform.OS;
    Platform.OS = 'android';
    const handlers: Parameters<typeof BackHandler.addEventListener>[1][] = [];
    const listen = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
      handlers.push(handler);
      return { remove: () => void handlers.splice(handlers.indexOf(handler), 1) };
    });
    const heading = (name: string) => screen.findByRole('header', { name });
    // React Native asks the handler added last first.
    const back = () => act(async () => void handlers.at(-1)?.({} as never));
    try {
      await choose();
      expect(await heading('Choose a security')).toBeOnTheScreen();
      await type('Search by name or ISIN', 'Private fund');
      await press('Add a new security');
      expect(await heading('New security')).toBeOnTheScreen();
      await back();
      expect(await heading('Choose a security')).toBeOnTheScreen();
      await back();
      expect(await heading('Add transaction')).toBeOnTheScreen();
      expect(mockBack).not.toHaveBeenCalled();
    } finally {
      listen.mockRestore();
      Platform.OS = os;
    }
  });

  async function choose(chip = 'Buy') {
    await show({ account: 'depot' });
    await fireEvent.press(await screen.findByRole('radio', { name: chip }));
    await press(/^Security/);
    await screen.findByRole('button', { name: 'World ETF' });
  }

  it('filters by name, and keeps the entries on the way back', async () => {
    await show({ account: 'depot' });
    await type((await screen.findByLabelText('Units')).props.accessibilityLabel, '12.5');
    await press(/^Security/);
    await fireEvent.press(await screen.findByRole('button', { name: 'World ETF' }));
    expect(screen.getByRole('button', { name: 'Security: World ETF' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Units').props.value).toBe('12.5');
  });

  it('finds a security nobody holds by its ISIN', async () => {
    await choose();
    api.get.mockImplementation((async (path: string, options: object) =>
      path === '/api/v1/securities'
        ? { id: 'new', displayName: 'Found Fund', isin: ISIN }
        : answer(path, options)) as never);
    await type('Search by name or ISIN', ISIN.toLowerCase());
    await fireEvent.press(await screen.findByRole('button', { name: 'Found Fund' }));
    expect(screen.getByRole('button', { name: 'Security: Found Fund' })).toBeOnTheScreen();
  });

  it('adds an unknown one with the ISIN filled in, and selects what the server answers', async () => {
    await choose();
    await type('Search by name or ISIN', ISIN);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add a new security' }));
    expect(screen.getByLabelText('ISIN (optional)').props.value).toBe(ISIN);
    await press('Add security');
    expect(api.post).not.toHaveBeenCalled();
    await type('Name', 'My Fund');
    await press('Fund', 'radio');
    await press(/^Asset class/);
    await press('Equity', 'radio');
    api.post.mockResolvedValue({ id: 'new', displayName: 'Official Fund', isin: ISIN } as never);
    await press('Add security');
    expect(
      await screen.findByRole('button', { name: 'Security: Official Fund' }),
    ).toBeOnTheScreen();
    expect(api.post).toHaveBeenCalledWith('/api/v1/securities', {
      body: {
        isin: ISIN,
        displayName: 'My Fund',
        instrumentType: 'FUND',
        assetClass: 'EQUITY',
        denominationCurrency: 'CHF',
      },
    });
  });

  it('sends a key for a security without an ISIN', async () => {
    await choose();
    await type('Search by name or ISIN', 'Private fund');
    await press('Add a new security');
    expect(screen.getByLabelText('Name').props.value).toBe('Private fund');
    await press('Fund', 'radio');
    await press(/^Asset class/);
    await press('Commodities', 'radio');
    await press('Add security');
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(sent().body).toMatchObject({ idempotencyKey: expect.any(String) });
    expect(sent().body).not.toHaveProperty('isin');
  });

  it('offers only held securities of this account for a sale', async () => {
    await choose('Sell');
    expect(api.get).toHaveBeenCalledWith(
      '/api/v1/positions',
      expect.objectContaining({ query: { accountId: 'depot' } }),
    );
    await type('Search by name', ISIN);
    expect(screen.queryByRole('button', { name: 'Add a new security' })).toBeNull();
    expect(api.get).not.toHaveBeenCalledWith('/api/v1/securities', expect.anything());
  });
});
