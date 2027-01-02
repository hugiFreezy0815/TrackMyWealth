import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Slot } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { setStringAsync } from 'expo-clipboard';
import { Platform, Text } from 'react-native';

import { collectionPage } from '@/api/collection-page.fixture';
import { ApiError, NetworkError } from '@/api/client';
import { queryKeys } from '@/api/queries/keys';
import type { components } from '@/api/schema';
import { typedApi } from '@/api/typed-api';
import PositionDetailRoute from '@/app/(tabs)/(overview,investments,more,reference-data)/investments/securities/[securityId]';
import { setAmountsHidden } from '@/features/privacy/amount-visibility';
import { inTabs } from '@/features/shell/route-test-utils';
import { redirectSystemPath } from '@/app/+native-intent';
import { withIntl } from '@/i18n/test-utils';

import type { PortfolioSection, PortfolioView } from '@/features/portfolio-view/model';

jest.mock('@/api/typed-api', () => ({ typedApi: { get: jest.fn() } }));
jest.mock('@/global.css', () => ({}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('@/features/auth/use-identity', () => ({ useIdentity: () => undefined }));
const mockWindow = { width: 390, height: 844, scale: 1, fontScale: 1 };
const originalPlatform = Platform.OS;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const date = '2026-10-31';
const security: components['schemas']['SecurityResponse'] = {
  id: 'fund',
  displayName: 'Example World ETF',
  legalName: 'Example World Fund',
  isin: 'IE00B3RBWM25',
  syntheticKey: null,
  denominationCurrency: 'USD',
  instrumentType: 'ETF',
  assetClass: null,
  securityCountry: null,
  issuerCountry: 'IE',
  state: 'ACTIVE',
  completeness: { complete: false, missingFields: ['assetClass', 'securityCountry'] },
};
const position: components['schemas']['AccountPositionResponse'] = {
  securityId: security.id,
  displayName: security.displayName,
  isin: security.isin,
  quantity: '10',
  quantityCorrected: false,
  price: '115',
  priceCurrency: 'CHF',
  value: '1150',
  valueInAccountCurrency: '1150',
  costBasis: '1000',
  costBasisCurrency: 'CHF',
  costBasisInAccountCurrency: '1000',
  costBasisEstimated: false,
  costBasisSource: 'ORDERS',
  unrealisedGain: '150',
  unrealisedGainPercent: '15',
  unrealisedGainCurrency: 'CHF',
  unrealisedGainInAccountCurrency: '150',
  unrealisedGainInAccountCurrencyPercent: '15',
  valueStatus: 'CURRENT',
};

function account(id: string, name: string, section: PortfolioSection['section'] = 'DEPOT') {
  return {
    account: {
      accountId: id,
      name,
      accountType: section === 'CRYPTO' ? 'CRYPTO' : 'SECURITIES',
      currency: 'CHF',
      nature: 'ASSET',
      balance: '1150',
      valueInPortfolioCurrency: '1150',
      valueKnown: true,
      valueStatus: 'CURRENT',
      valueSourceDate: date,
      positionsCount: 1,
      positionsAsOf: date,
      warnings: [],
      totalReturn: null,
      totalReturnPercent: null,
      missingCostBasisCount: 0,
      foreignCurrencyCostBasisCount: null,
      dueDate: null,
      linkedPropertyAccountId: null,
      maskedIdentifier: null,
      reconciliationStatus: 'NOT_APPLICABLE',
      statementDate: null,
    } satisfies components['schemas']['AccountRow'],
    section,
  };
}

let client: QueryClient;
const get = jest.mocked(typedApi.get);

function portfolio(...rows: ReturnType<typeof account>[]): PortfolioView {
  const sections = new Map<PortfolioSection['section'], PortfolioSection>();
  for (const { section, account } of rows) {
    const existing = sections.get(section);
    if (existing) existing.accounts.push(account);
    else
      sections.set(section, {
        section,
        subtotal: '1150',
        subtotalInWorkspaceCurrency: '1150',
        complete: true,
        valueStatus: 'CURRENT',
        accounts: [account],
      });
  }
  return {
    portfolioId: 'p1',
    name: 'Portfolio 1',
    portfolioType: 'MIXED',
    portfolioTypeOverridden: false,
    personalAssetsDefault: false,
    portfolioCurrency: 'CHF',
    workspaceCurrency: 'CHF',
    asOf: date,
    total: '1150',
    totalInWorkspaceCurrency: '1150',
    complete: true,
    valueStatus: 'CURRENT',
    warnings: [],
    sections: [...sections.values()],
    institutionName: null,
    logoUrl: null,
    conversionRate: null,
    conversionRateDate: null,
    conversionRateCarriedForward: false,
    conversionRateStale: false,
    lastImport: null,
  };
}

let viewData: PortfolioView;

const nativeLink = (path: string) => redirectSystemPath({ path, initial: true });

function show(accountId?: string, from?: string) {
  return renderRouter(
    inTabs({
      _layout: () => (
        <QueryClientProvider client={client}>{withIntl(<Slot />)}</QueryClientProvider>
      ),
      'investments/securities/[securityId]': PositionDetailRoute,
      'accounts/[accountId]/index': () => <Text>Depot account</Text>,
      investments: () => <Text>Investments page</Text>,
      checks: () => <Text>Data checks page</Text>,
    }),
    {
      // A native deep link passes through +native-intent, which names its tab; jest skips it.
      initialUrl: (Platform.OS === 'web' ? (path: string) => path : nativeLink)(
        '/investments/securities/fund' +
          (accountId ? '?account=' + accountId : '') +
          (from ? '&from=' + from : ''),
      ),
    },
  );
}

function mockApi(forDepot: (id: string) => typeof position) {
  get.mockImplementation(async (path, options) => {
    if (path === '/api/v1/portfolios')
      return collectionPage([{ id: viewData.portfolioId }]) as never;
    if (path === '/api/v1/portfolios/{portfolioId}/view') return viewData as never;
    if (path === '/api/v1/securities/{id}') return security as never;
    if (path === '/api/v1/accounts/{accountId}/positions') {
      const accountId = (options?.params as { accountId: string }).accountId;
      return {
        accountId,
        asOf: date,
        currency: 'CHF',
        source: 'HOLDINGS_SNAPSHOT',
        complete: true,
        positions: [forDepot(accountId)],
      } as never;
    }
    throw new Error('Unexpected API request: ' + path);
  });
}

beforeEach(async () => {
  await setAmountsHidden(false);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  viewData = portfolio(account('one', 'First depot'));
  mockApi(() => position);
});
afterEach(() => {
  mockWindow.width = 390;
  Platform.OS = originalPlatform;
  client.clear();
  jest.clearAllMocks();
});

it('loads the deep link, shows the single depot holding and lists missing security fields', async () => {
  jest.mocked(setStringAsync).mockResolvedValue(true);
  await show();
  expect(await screen.findByRole('header', { name: 'Example World ETF' })).toBeOnTheScreen();
  expect(await screen.findByText(/1[’'\s]150\.00/)).toBeOnTheScreen();
  expect(screen.getByText('+15.0%')).toBeOnTheScreen();
  expect(screen.getByText(/31 Oct 2026/)).toBeOnTheScreen();
  expect(screen.getByText('Cost basis from orders')).toBeOnTheScreen();
  expect(screen.getByText('Missing: asset class, security country')).toBeOnTheScreen();
  expect(screen.queryByText('Held in')).toBeNull();
  expect(screen.queryByText('Activity')).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Copy ISIN' }));
  expect(setStringAsync).toHaveBeenCalledWith(security.isin);
});

it('shows depot rows and honours the account query parameter without a combined value', async () => {
  viewData = portfolio(account('one', 'First depot'), account('two', 'Second depot'));
  mockApi((id) => ({ ...position, valueInAccountCurrency: id === 'one' ? '3150' : '4150' }));
  const view = await show('two');
  expect(await screen.findByText('Held in 2 depots')).toBeOnTheScreen();
  expect(screen.getAllByRole('link')[0]).toHaveTextContent(/Selected depot/);
  expect(screen.queryByText(/7[’'\s]300\.00/)).toBeNull();

  await fireEvent.press(screen.getAllByRole('link')[0]);
  expect(await screen.findByText('Depot account')).toBeOnTheScreen();
  expect(view.getPathname()).toBe('/accounts/two');
  // Native: the account opens in the tab the position detail is shown in (ADR 0010).
  expect(view.getSegments().slice(0, 2)).toEqual(['(tabs)', '(investments)']);
});

it('leads from a missing cost basis to its data check', async () => {
  mockApi(() => ({ ...position, costBasis: null, costBasisSource: null }));
  const view = await show('one');
  await fireEvent.press(await screen.findByRole('button', { name: 'Add cost basis' }));
  expect(await screen.findByText('Data checks page')).toBeOnTheScreen();
  expect(view.getPathname()).toBe('/checks');
  expect(view.getSearchParams()).toMatchObject({ account: 'one', kind: 'COST_BASIS_MISSING' });
});

it('hides gain when basis is absent, and masks holding amounts and units in privacy mode', async () => {
  await setAmountsHidden(true);
  mockApi(() => ({ ...position, costBasis: null, costBasisSource: null }));
  await show();
  expect(await screen.findByText('No cost basis')).toBeOnTheScreen();
  expect(screen.queryByText('unrealised gain')).toBeNull();
  expect(screen.queryByText(/1[’'\s]150\.00/)).toBeNull();
  expect(screen.queryByText('10')).toBeNull();
  expect(screen.getAllByText('••••').length).toBeGreaterThanOrEqual(3);
});

it('does not report a single depot when another depot request fails', async () => {
  viewData = portfolio(account('one', 'First depot'), account('two', 'Second depot'));
  mockApi((id) => {
    if (id === 'two') throw new NetworkError('Offline');
    return position;
  });
  await show();
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  expect(screen.queryByText('Your holding')).toBeNull();
  expect(screen.queryByText('No current holding in your accounts')).toBeNull();
});

it('drops cached security data when the server denies access', async () => {
  client.setQueryData(queryKeys.security(security.id), security);
  get.mockRejectedValue(new ApiError('Forbidden', 403));
  await show();
  expect(await screen.findByText('This is not possible right now.')).toBeOnTheScreen();
  expect(screen.queryByRole('header', { name: security.displayName })).toBeNull();
  expect(screen.queryByText('Your holding')).toBeNull();
});

it('finds a crypto-only holding using the real portfolio directory', async () => {
  viewData = portfolio(account('wallet', 'Cold wallet', 'CRYPTO'));
  await show('wallet');
  expect(await screen.findByText('Cold wallet')).toBeOnTheScreen();
  expect(screen.getByText(/1[’'\s]150\.00/)).toBeOnTheScreen();
});

it('lists a depot and a crypto account holding the same security without a combined value', async () => {
  viewData = portfolio(account('one', 'First depot'), account('wallet', 'Cold wallet', 'CRYPTO'));
  mockApi((id) => ({ ...position, valueInAccountCurrency: id === 'one' ? '1150' : '2300' }));
  await show('wallet');
  expect(await screen.findByText('Held in 2 accounts')).toBeOnTheScreen();
  const links = screen.getAllByRole('link');
  expect(links[0]).toHaveTextContent(/Cold wallet.*Selected account/);
  expect(links[1]).toHaveTextContent(/First depot/);
  expect(screen.queryByText(/3[’'\s]450\.00/)).toBeNull();
});

it.each([
  ['phone', 390, undefined],
  ['phone', 390, 'one'],
  ['phone', 390, 'missing'],
  ['desktop', 1440, undefined],
  ['desktop', 1440, 'one'],
  ['desktop', 1440, 'missing'],
])('names the single depot on %s at %i px for account=%s', async (_, width, accountId) => {
  Platform.OS = 'web';
  mockWindow.width = width;
  await show(accountId);
  expect(await screen.findByText('First depot')).toBeOnTheScreen();
});

it('keeps complete cached holdings visible during a 503 and retries the failed request', async () => {
  let unavailable = false;
  mockApi(() => {
    if (unavailable) throw new ApiError('Unavailable', 503);
    return position;
  });
  await show();
  expect(await screen.findByText(/1[’'\s]150\.00/)).toBeOnTheScreen();

  unavailable = true;
  await act(async () => {
    await client.invalidateQueries({ queryKey: queryKeys.accountPositions('one') });
  });
  expect(await screen.findByText(/Saved holdings may be out of date/)).toBeOnTheScreen();
  expect(screen.getByText(/1[’'\s]150\.00/)).toBeOnTheScreen();

  unavailable = false;
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(screen.queryByText(/Saved holdings may be out of date/)).toBeNull());
  expect(screen.getByText('First depot')).toBeOnTheScreen();
});

it('suppresses already cached holdings and the depot name after access to a position request is denied', async () => {
  let denied = false;
  mockApi(() => {
    if (denied) throw new ApiError('Forbidden', 403);
    return position;
  });
  await show();
  expect(await screen.findByText('First depot')).toBeOnTheScreen();

  denied = true;
  await act(async () => {
    await client.invalidateQueries({ queryKey: queryKeys.accountPositions('one') });
  });
  expect(await screen.findByText('This is not possible right now.')).toBeOnTheScreen();
  expect(screen.queryByText('Your holding')).toBeNull();
  expect(screen.queryByText('First depot')).toBeNull();
  expect(screen.queryByText(/1[’'\s]150\.00/)).toBeNull();
});

it('explains a valued holding whose snapshot contains no unit price', async () => {
  mockApi(() => ({ ...position, price: null }));
  await show();
  expect(await screen.findByText(/1[’'\s]150\.00/)).toBeOnTheScreen();
  await fireEvent.press(screen.getAllByHintText('How this holding is valued')[0]);
  expect(await screen.findByText('Valuation source')).toBeOnTheScreen();
  expect(screen.getByText('Holdings snapshot')).toBeOnTheScreen();
  expect(screen.getByText('Unit price')).toBeOnTheScreen();
  expect(screen.getByText('Not reported')).toBeOnTheScreen();
  expect(screen.queryByText('Price source')).toBeNull();
});

it('names manually entered cost basis while identifying the valuation as a holdings snapshot', async () => {
  mockApi(() => ({ ...position, costBasisSource: 'ENTERED' }));
  await show();
  expect(await screen.findByText(/1[’'\s]150\.00/)).toBeOnTheScreen();
  await fireEvent.press(screen.getAllByHintText('How this holding is valued')[0]);
  expect(await screen.findByText('Holdings snapshot')).toBeOnTheScreen();
  expect(screen.getByText('Entered manually')).toBeOnTheScreen();
  expect(screen.queryByText('Not reported')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByText('Valuation source')).toBeNull();
});

it('shows the remaining holdings once a removed account has left the portfolio view', async () => {
  viewData = portfolio(account('one', 'First depot'), account('two', 'Second depot'));
  let gone = false;
  mockApi((id) => {
    if (gone && id === 'two') throw new ApiError('Not found', 404);
    return position;
  });
  await show();
  expect(await screen.findByText('Held in 2 depots')).toBeOnTheScreen();

  // The account is removed: its positions answer 404 and the next view no longer lists it.
  gone = true;
  viewData = portfolio(account('one', 'First depot'));
  await act(async () => {
    await client.invalidateQueries({ queryKey: queryKeys.accountPositions('two') });
  });
  await waitFor(() => expect(screen.queryByText('Held in 2 depots')).toBeNull());
  expect(await screen.findByText('First depot')).toBeOnTheScreen();
  expect(screen.queryByText('Second depot')).toBeNull();
  expect(screen.getByText(/1[’'\s]150\.00/)).toBeOnTheScreen();
  expect(screen.queryByText('This is not possible right now.')).toBeNull();
});

it('hides every cached holding while a 404 account is still listed in the view', async () => {
  viewData = portfolio(account('one', 'First depot'), account('two', 'Second depot'));
  let denied = false;
  mockApi((id) => {
    if (denied && id === 'two') throw new ApiError('Not found', 404);
    return position;
  });
  await show();
  expect(await screen.findByText('Held in 2 depots')).toBeOnTheScreen();

  denied = true;
  await act(async () => {
    await client.invalidateQueries({ queryKey: queryKeys.accountPositions('two') });
  });
  expect(await screen.findByText('This is not possible right now.')).toBeOnTheScreen();
  expect(screen.queryByText('First depot')).toBeNull();
  expect(screen.queryByText('Second depot')).toBeNull();
  expect(screen.queryByText(/1[’'\s]150\.00/)).toBeNull();
});

it('keeps cached holdings as possibly out of date after a 422 on refresh', async () => {
  let rejected = false;
  mockApi(() => {
    if (rejected) throw new ApiError('Unprocessable', 422);
    return position;
  });
  await show();
  expect(await screen.findByText(/1[’'\s]150\.00/)).toBeOnTheScreen();

  rejected = true;
  await act(async () => {
    await client.invalidateQueries({ queryKey: queryKeys.accountPositions('one') });
  });
  expect(await screen.findByText(/Saved holdings may be out of date/)).toBeOnTheScreen();
  expect(screen.getByText(/1[’'\s]150\.00/)).toBeOnTheScreen();
});

it.each([
  ['an account', 'one', 'account', 'Depot account', '/accounts/one'],
  ['Investments', 'one', undefined, 'Investments page', '/investments'],
])(
  'goes back on phone-width web to the page opened from (%s)',
  async (_, accountId, from, text, path) => {
    Platform.OS = 'web';
    const view = await show(accountId, from);
    await fireEvent.press(await screen.findByRole('button', { name: 'Back' }));
    expect(await screen.findByText(text)).toBeOnTheScreen();
    expect(view.getPathname()).toBe(path);
  },
);
