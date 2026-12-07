import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Slot } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { setStringAsync } from 'expo-clipboard';
import { Text } from 'react-native';

import { ApiError, NetworkError } from '@/api/client';
import { queryKeys } from '@/api/queries/keys';
import type { components } from '@/api/schema';
import { typedApi } from '@/api/typed-api';
import PositionDetailRoute from '@/app/investments/securities/[securityId]';
import { setAmountsHidden } from '@/features/privacy/amount-visibility';
import { withIntl } from '@/i18n/test-utils';

import { useInvestmentDepots } from '@/features/investments/use-investment-depots';

jest.mock('@/api/typed-api', () => ({ typedApi: { get: jest.fn() } }));
jest.mock('@/global.css', () => ({}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('@/features/auth/use-identity', () => ({ useIdentity: () => undefined }));
jest.mock('@/features/investments/use-investment-depots', () => ({
  useInvestmentDepots: jest.fn(),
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

function depot(id: string, name: string): ReturnType<typeof useInvestmentDepots>['depots'][number] {
  return {
    account: {
      accountId: id,
      name,
      accountType: 'SECURITIES',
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
    },
    portfolioName: name,
    portfolioCurrency: 'CHF',
    section: 'DEPOT',
  };
}

let client: QueryClient;
const get = jest.mocked(typedApi.get);

function useDepots(depots: ReturnType<typeof useInvestmentDepots>['depots']) {
  jest.mocked(useInvestmentDepots).mockReturnValue({
    portfolios: {} as ReturnType<typeof useInvestmentDepots>['portfolios'],
    views: [],
    summaryIds: [],
    directoryQueries: [],
    depots,
  });
}

function show(accountId = 'one') {
  return renderRouter(
    {
      _layout: () => (
        <QueryClientProvider client={client}>{withIntl(<Slot />)}</QueryClientProvider>
      ),
      'investments/securities/[securityId]': PositionDetailRoute,
      'accounts/[accountId]/index': () => <Text>Depot account</Text>,
    },
    { initialUrl: '/investments/securities/fund?account=' + accountId },
  );
}

function mockApi(forDepot: (id: string) => typeof position) {
  get.mockImplementation(async (path, options) => {
    if (path === '/api/v1/securities/{id}') return security as never;
    if (path === '/api/v1/accounts/{accountId}/positions') {
      const accountId = (options?.params as { accountId: string }).accountId;
      return { accountId, asOf: date, currency: 'CHF', positions: [forDepot(accountId)] } as never;
    }
    throw new Error('Unexpected API request: ' + path);
  });
}

beforeEach(async () => {
  await setAmountsHidden(false);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  useDepots([depot('one', 'First depot')]);
  mockApi(() => position);
});
afterEach(() => {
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
  useDepots([depot('one', 'First depot'), depot('two', 'Second depot')]);
  mockApi((id) => ({ ...position, valueInAccountCurrency: id === 'one' ? '3150' : '4150' }));
  const view = await show('two');
  expect(await screen.findByText('Held in 2 depots')).toBeOnTheScreen();
  expect(screen.getAllByRole('link')[0]).toHaveTextContent(/Selected depot/);
  expect(screen.queryByText(/7[’'\s]300\.00/)).toBeNull();

  await fireEvent.press(screen.getAllByRole('link')[0]);
  expect(await screen.findByText('Depot account')).toBeOnTheScreen();
  expect(view.getPathname()).toBe('/accounts/two');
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
  useDepots([depot('one', 'First depot'), depot('two', 'Second depot')]);
  mockApi((id) => {
    if (id === 'two') throw new NetworkError('Offline');
    return position;
  });
  await show();
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  expect(screen.queryByText('Your holding')).toBeNull();
  expect(screen.queryByText('No current holding in your depots')).toBeNull();
});

it('drops cached security data when the server denies access', async () => {
  client.setQueryData(queryKeys.security(security.id), security);
  get.mockRejectedValue(new ApiError('Forbidden', 403));
  await show();
  expect(await screen.findByText('This is not possible right now.')).toBeOnTheScreen();
  expect(screen.queryByRole('header', { name: security.displayName })).toBeNull();
  expect(screen.queryByText('Your holding')).toBeNull();
});
