import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Platform, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { NetworkError } from '@/api/client';
import { typedApi } from '@/api/typed-api';
import ChecksRoute from '@/app/(tabs)/(overview,investments,more,reference-data)/checks';
import { collectionPage } from '@/api/collection-page.fixture';
import { setAmountsHidden } from '@/features/privacy/amount-visibility';
import { inTabs } from '@/features/shell/route-test-utils';
import { holding, snapshot } from '@/features/units-check/test-fixtures';
import { withIntl } from '@/i18n/test-utils';

import { DataChecksButton } from './data-checks-button';
import { fixFor, type DataCheck, type ResolvedDataCheck } from './model';

jest.mock('@/api/typed-api', () => ({ typedApi: { get: jest.fn() } }));
jest.mock('@/global.css', () => ({}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('@/features/auth/use-identity', () => ({ useIdentity: () => undefined }));
const mockWindow = { width: 390, height: 844, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const originalPlatform = Platform.OS;
const get = jest.mocked(typedApi.get);

function check(kind: DataCheck['kind'], over: Partial<DataCheck> = {}): DataCheck {
  return {
    kind,
    severity: 'LIMITS_DETAIL',
    affectedSections: [],
    accountId: 'giro',
    accountName: 'Girokonto',
    accountHasTransactions: true,
    portfolioId: 'bank',
    portfolioName: 'Example Bank',
    securityId: null,
    securityName: null,
    count: 1,
    periodStart: null,
    asOf: '2026-10-30',
    differenceAmount: null,
    currency: null,
    missingUnits: null,
    probableCause: null,
    reconciliationId: null,
    importBatchIds: [],
    securityIds: [],
    transactionIds: [],
    missingFields: [],
    ...over,
  };
}
const balance = check('BALANCE_DIFFERS', {
  severity: 'AFFECTS_TOTAL',
  affectedSections: ['CASH_AND_SAVINGS'],
  differenceAmount: '-42.10',
  currency: 'EUR',
  probableCause: 'DUPLICATE_ENTRY',
  reconciliationId: 'result',
});
const costBasis = check('COST_BASIS_MISSING', {
  accountId: 'depot',
  accountName: 'Example depot',
  count: 2,
  securityIds: ['a', 'b'],
});
const settled: ResolvedDataCheck = {
  kind: 'BALANCE_DIFFERS',
  accountId: 'giro',
  accountName: 'Girokonto',
  portfolioId: 'bank',
  portfolioName: 'Example Bank',
  asOf: '2026-10-30',
  differenceAmount: '-42.10',
  currency: 'EUR',
  reconciliationId: 'result',
  resolution: 'ACCEPTED',
  resolvedAt: '2026-11-02T10:00:00Z',
};
const uncategorised = check('UNCATEGORISED', { count: 3 });

function serve(open: DataCheck[], resolved: ResolvedDataCheck[] = []) {
  get.mockImplementation((async (path: string) =>
    path === '/api/v1/data-checks'
      ? { open, resolved }
      : { id: 'w', name: 'My finances', currency: 'CHF', version: 1 }) as never);
}

function Target() {
  return <Text>{'params ' + JSON.stringify(useLocalSearchParams())}</Text>;
}
async function open(url = '/checks', locale: 'en' | 'de' = 'en') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return renderRouter(
    inTabs({
      checks: ChecksRoute,
      'accounts/[accountId]': Target,
      'accounts/[accountId]/imports/new': Target,
      'accounts/[accountId]/reconcile': Target,
      'accounts/[accountId]/transactions/[transactionId]': Target,
    }),
    {
      initialUrl: Platform.OS === 'web' ? url : '/(tabs)/(overview)' + url,
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{withIntl(children, locale)}</QueryClientProvider>
      ),
    },
  );
}

beforeEach(() => {
  mockWindow.width = 390;
  setAmountsHidden(false);
});
afterEach(() => {
  Platform.OS = originalPlatform;
  jest.resetAllMocks();
});

describe('data checks (S15)', () => {
  it('shows one card per check and counts those that affect the net worth', async () => {
    serve([balance, costBasis]);
    await open();
    expect(await screen.findByText('Girokonto differs from its statement')).toBeTruthy();
    expect(
      screen.getByText(
        'Example Bank · EUR\u00a042.10 more in your ledger than on the statement of 30 Oct 2026. Likely cause: a booking imported twice.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Affects: net worth, Cash & savings')).toBeTruthy();
    expect(screen.getByText('2 positions have no cost basis')).toBeTruthy();
    expect(screen.getByText('1 check affects your net worth')).toBeTruthy();
    expect(screen.queryByText('Done recently')).toBeNull();
  });

  it('words a positive difference as less in the ledger and leaves out an unknown cause', async () => {
    serve([{ ...balance, differenceAmount: '5.00', probableCause: 'UNKNOWN' }]);
    await open('/checks', 'de');
    expect(
      await screen.findByText(
        'Example Bank · EUR\u00a05.00 weniger in deinen Buchungen als im Auszug vom 30.10.2026.',
      ),
    ).toBeTruthy();
  });

  it('hides the difference while amounts are hidden', async () => {
    setAmountsHidden(true);
    serve([balance]);
    await open();
    expect(await screen.findByText(/•••• more in your ledger/)).toBeTruthy();
    expect(screen.queryByText(/42\.10/)).toBeNull();
  });

  it('filters by group and offers only groups that have a check', async () => {
    serve([balance, costBasis, uncategorised]);
    await open();
    await fireEvent.press(await screen.findByRole('radio', { name: 'Transactions 1' }));
    expect(screen.getByText('3 transactions need a category')).toBeTruthy();
    expect(screen.queryByText('Girokonto differs from its statement')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'All 3' }));
    expect(screen.getByText('Girokonto differs from its statement')).toBeTruthy();
  });

  it('shows one account from the link, and all checks again on request', async () => {
    serve([balance, costBasis]);
    await open('/checks?account=depot');
    expect(await screen.findByText('2 positions have no cost basis')).toBeTruthy();
    expect(screen.queryByText('Girokonto differs from its statement')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Show all checks' }));
    expect(await screen.findByText('Girokonto differs from its statement')).toBeTruthy();
  });

  it('does not claim that all checks passed when only this account has none', async () => {
    serve([balance]);
    await open('/checks?account=other');
    expect(await screen.findByText('No open checks here')).toBeTruthy();
    expect(screen.queryByText('All checks passed')).toBeNull();
  });

  it('says when everything passed', async () => {
    serve([]);
    await open('/checks', 'de');
    expect(await screen.findByText('Alles geprüft')).toBeTruthy();
  });

  it('shows the error with a retry instead of an empty inbox', async () => {
    get.mockRejectedValue(new NetworkError('offline'));
    await open();
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.queryByText('All checks passed')).toBeNull();
    serve([uncategorised]);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('3 transactions need a category')).toBeTruthy();
  });

  it('lists the settled differences on request', async () => {
    serve([], [settled]);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Done recently' }));
    // The way back to a decision, to reopen it.
    await fireEvent.press(screen.getByRole('button', { name: /Girokonto: difference accepted/ }));
    const text = await screen.findByText(/^params /);
    expect(JSON.parse(String(text.props.children).slice(7))).toEqual({
      accountId: 'giro',
      result: 'result',
    });
  });

  it('keeps settled differences of other accounts out of one account’s checks', async () => {
    serve([costBasis], [settled]);
    await open('/checks?account=depot');
    expect(await screen.findByText('2 positions have no cost basis')).toBeTruthy();
    expect(screen.queryByText('Done recently')).toBeNull();
  });

  it.each([
    [uncategorised, 'Review', { accountId: 'giro', filter: 'uncategorised' }],
    [check('VALUE_STALE'), 'Import statement', { accountId: 'giro' }],
    [
      check('SELL_WITHOUT_BUY', { securityName: 'Example ETF', transactionIds: ['sale'] }),
      'Open transaction',
      { accountId: 'giro', transactionId: 'sale' },
    ],
  ])('leads to the fix (%#)', async (item, label, params) => {
    serve([item as DataCheck]);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: label as string }));
    const text = await screen.findByText(/^params /);
    expect(JSON.parse(String(text.props.children).slice(7))).toEqual(params);
  });

  /** One workspace with one depot, whose statement nobody has compared yet. */
  function serveDepot(open: DataCheck[]) {
    get.mockImplementation((async (path: string) => {
      switch (path) {
        case '/api/v1/data-checks':
          return { open, resolved: [] };
        case '/api/v1/portfolios':
          return collectionPage([{ id: 'bank', name: 'Example Bank' }]);
        case '/api/v1/portfolios/{portfolioId}/view':
          return {
            portfolioId: 'bank',
            name: 'Example Bank',
            sections: [
              {
                section: 'DEPOT',
                accounts: [
                  {
                    accountId: 'depot',
                    name: 'Example depot',
                    positionsCount: 1,
                    positionsAsOf: '2026-10-31',
                  },
                ],
              },
            ],
          };
        case '/api/v1/accounts/{accountId}/positions':
          return { asOf: '2026-10-31', positions: [{ securityId: 'btc', costBasis: null }] };
        case '/api/v1/accounts/{accountId}/snapshots':
          return collectionPage([snapshot({ holdings: [holding('btc', '52')] })]);
        default:
          return { id: 'w', name: 'My finances', currency: 'CHF', version: 1 };
      }
    }) as never);
  }

  it('enters a missing cost basis in a sheet over the list', async () => {
    serveDepot([costBasis]);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Add cost basis' }));
    expect(await screen.findByLabelText('Total cost, Fund btc')).toBeTruthy();
    expect(screen.queryByText(/^params /)).toBeNull();
  });

  it('shows the units check beside the list on the desktop web only (W18)', async () => {
    Platform.OS = 'web';
    mockWindow.width = 1440;
    serveDepot([costBasis]);
    await open();
    expect(await screen.findByTestId('units-check-panel')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Matches, Fund btc' })).toBeTruthy();
  });

  it('asks for no depots on the phone', async () => {
    serveDepot([costBasis]);
    await open();
    await screen.findByText('2 positions have no cost basis');
    expect(get.mock.calls.some(([path]) => path === '/api/v1/portfolios')).toBe(false);
  });

  it('offers no button where the app has no fix', () => {
    for (const kind of [
      'COST_BASIS_FOREIGN',
      'SECURITY_UNRESOLVED',
      'SECURITY_INCOMPLETE',
    ] as const) {
      expect(fixFor(check(kind))).toBeNull();
    }
    expect(
      fixFor(check('VALUE_UNKNOWN', { affectedSections: ['PROPERTY_AND_MORTGAGE'] })),
    ).toBeNull();
    expect(fixFor(check('DUPLICATE_SUSPECTED'))).toBeNull();
  });

  it('offers an import only to an account that takes statements', () => {
    for (const kind of ['VALUE_UNKNOWN', 'VALUE_STALE'] as const) {
      const other = { affectedSections: ['OTHER' as const] };
      expect(fixFor(check(kind, { ...other, accountHasTransactions: false }))).toBeNull();
      // A loan is in the same section and has statements.
      expect(fixFor(check(kind, other))).toEqual({ type: 'import', accountId: 'giro' });
    }
  });
});

describe('web header button (W16)', () => {
  const renderButton = () =>
    renderRouter(
      { index: () => <DataChecksButton onPress={jest.fn()} /> },
      {
        wrapper: ({ children }) => (
          <QueryClientProvider client={new QueryClient()}>{withIntl(children)}</QueryClientProvider>
        ),
      },
    );

  it('counts the checks that affect a total', async () => {
    Platform.OS = 'web';
    mockWindow.width = 1440;
    serve([balance, costBasis]);
    await renderButton();
    expect(
      await screen.findByRole('button', { name: 'Data checks, 1 check affects your net worth' }),
    ).toBeTruthy();
  });

  it('asks for nothing outside the desktop web', async () => {
    serve([balance]);
    await renderButton();
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
    expect(get).not.toHaveBeenCalled();
  });
});
