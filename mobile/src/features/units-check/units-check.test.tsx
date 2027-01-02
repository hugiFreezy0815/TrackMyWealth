import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';

import { ApiError } from '@/api/client';
import { collectionPage } from '@/api/collection-page.fixture';
import { resetPositionRequests, type AccountSnapshot } from '@/api/queries/resources';
import { typedApi } from '@/api/typed-api';
import { setAmountsHidden } from '@/features/privacy/amount-visibility';
import { withIntl } from '@/i18n/test-utils';

import { CostBasisSheet } from './cost-basis-sheet';
import { dismissedKey, resetDismissedForTests } from './dismissed';
import { correction, holding, snapshot } from './test-fixtures';
import { UnitsCheckCard, UnitsCheckPanel } from './units-check-card';

jest.mock('@/api/typed-api', () => ({
  typedApi: { get: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock('@/global.css', () => ({}));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
}));

const CORRECTION =
  '/api/v1/accounts/{accountId}/snapshots/{snapshotId}/holdings/{securityId}/correction';
const CONFIRMATION = '/api/v1/accounts/{accountId}/snapshots/{snapshotId}/units-confirmation';
const get = jest.mocked(typedApi.get);
const put = jest.mocked(typedApi.put);
const remove = jest.mocked(typedApi.delete);
const depot = { accountId: 'depot', name: 'Example depot', asOf: '2026-10-31' };

/** A server with one snapshot: it checks If-Match and counts the version up, as the real one. */
let server: AccountSnapshot;
type Write = { version: number; params: { securityId: string }; body: Record<string, string> };
const conflict = () => new ApiError('Conflict', 412, { status: 412, code: 'VERSION_CONFLICT' });

beforeEach(async () => {
  server = snapshot();
  resetDismissedForTests();
  resetPositionRequests();
  await setAmountsHidden(false);
  jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
  get.mockImplementation((async (path: string) =>
    path.endsWith('/positions')
      ? {
          accountId: 'depot',
          asOf: server.snapshotDate,
          currency: 'CHF',
          positions: server.holdings.map(({ securityId, reportedCostBasis }) => ({
            securityId,
            costBasis: reportedCostBasis,
          })),
        }
      : collectionPage([server])) as never);
  put.mockImplementation((async (path: string, { version, params, body }: Write) => {
    if (version !== server.version) throw conflict();
    server = { ...server, version: version + 1 };
    if (path === CONFIRMATION) {
      server.unitsConfirmedAt = '2026-11-02T10:00:00Z';
    } else {
      server.holdings = server.holdings.map((row) =>
        row.securityId !== params.securityId
          ? row
          : {
              ...row,
              quantity: body.quantity ?? row.quantity,
              reportedCostBasis: body.costBasis ?? null,
              reportedCostBasisCurrency: body.costBasisCurrency ?? null,
              correction: correction({
                statementQuantity: row.quantity,
                costBasisEntered: body.costBasis !== undefined,
              }),
            },
      );
    }
    return server;
  }) as never);
});
afterEach(async () => {
  await act(async () => onlineManager.setOnline(true));
  jest.clearAllMocks();
});

async function show(element: React.ReactElement, locale: 'en' | 'de' = 'en') {
  const client = new QueryClient({
    // No cleanup timers: the one of a mutation would keep Jest running for five minutes.
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  await render(
    <QueryClientProvider client={client}>{withIntl(element, locale)}</QueryClientProvider>,
  );
  return client;
}
/** The statement is loaded and the device storage read: only now does "no card" mean anything. */
async function settled(client: QueryClient) {
  await waitFor(() => {
    const queries = client.getQueryCache().getAll();
    expect(queries.length).toBeGreaterThan(0);
    expect(queries.every(({ state }) => state.status === 'success')).toBe(true);
  });
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}
const press = (role: 'button' | 'radio' | 'checkbox', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));
const paths = () => put.mock.calls.map(([path]) => path);

describe('"Check your units" card', () => {
  const card = (onImport = jest.fn()) => <UnitsCheckCard depots={[depot]} onImport={onImport} />;

  it('confirms the whole statement with "All match" and goes away', async () => {
    await show(card());
    expect(
      await screen.findByText(
        'We read 2 positions from the 31 Oct statement. Do the units match your broker?',
      ),
    ).toBeTruthy();
    await press('button', 'All match');
    await waitFor(() => expect(screen.queryByTestId('units-check-card')).toBeNull());
    expect(put).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledWith(CONFIRMATION, {
      params: { accountId: 'depot', snapshotId: 'snapshot-1' },
      version: 3,
    });
  });

  it('asks in German', async () => {
    await show(card(), 'de');
    expect(await screen.findByRole('header', { name: 'Anteile prüfen' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Alle stimmen' })).toBeTruthy();
  });

  it('is hidden for this statement only after ×', async () => {
    await show(card());
    await screen.findByTestId('units-check-card');
    await press('button', 'Hide until the next statement');
    expect(screen.queryByTestId('units-check-card')).toBeNull();
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(dismissedKey('depot'), 'snapshot-1');
  });

  it.each([
    ['the same statement', 'snapshot-1', false],
    ['an older statement', 'snapshot-0', true],
  ])('restores × for %s', async (_, saved, shown) => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(saved);
    await settled(await show(card()));
    expect(screen.queryByTestId('units-check-card') !== null).toBe(shown);
  });

  it('survives a server that does not send corrections yet', async () => {
    const { correction: _, ...row } = holding('world', '1');
    server = snapshot({ unitsConfirmedAt: '2026-11-02T10:00:00Z', holdings: [row as never] });
    await settled(await show(card()));
    expect(screen.queryByTestId('units-corrected')).toBeNull();
  });

  it('does not ask about units entered by hand', async () => {
    server = snapshot({ source: 'MANUAL' });
    await settled(await show(card()));
    expect(screen.queryByTestId('units-check-card')).toBeNull();
  });

  it('asks about the newest statement first when several depots are listed', async () => {
    get.mockImplementation((async (_: string, { params }: { params: { accountId: string } }) =>
      collectionPage([
        snapshot({
          id: params.accountId,
          accountId: params.accountId,
          snapshotDate: params.accountId === 'new' ? '2026-11-30' : '2026-10-31',
        }),
      ])) as never);
    await show(
      <UnitsCheckCard
        named
        depots={[
          { ...depot, accountId: 'old', name: 'Old depot' },
          { accountId: 'new', name: 'New depot', asOf: '2026-11-30' },
        ]}
        onImport={jest.fn()}
      />,
    );
    expect(await screen.findByText('Check your units · New depot')).toBeTruthy();
  });

  it('cannot confirm offline', async () => {
    await show(card());
    await screen.findByTestId('units-check-card');
    await act(async () => onlineManager.setOnline(false));
    expect(screen.getByRole('button', { name: 'All match' })).toBeDisabled();
  });
});

describe('units check sheet (M36)', () => {
  async function openSheet(onImport = jest.fn()) {
    await show(<UnitsCheckCard depots={[depot]} onImport={onImport} />);
    await screen.findByTestId('units-check-card');
    await press('button', 'Compare');
    await screen.findByText('Example depot · 31 Oct 2026');
  }
  const done = () => press('button', 'Done');
  const closed = () =>
    waitFor(() => expect(screen.queryByText('Example depot · 31 Oct 2026')).toBeNull());

  it('corrects a position, then confirms, each with the version before it', async () => {
    await openSheet();
    await press('radio', 'Matches, Fund world');
    await press('radio', 'Differs, Fund em');
    await fireEvent.changeText(screen.getByLabelText('What does your broker show?'), '150');
    expect(
      screen.getByText('The cost basis is for 140 units. Enter it again after you correct them.'),
    ).toBeTruthy();
    await done();
    await closed();
    expect(put.mock.calls).toEqual([
      [
        CORRECTION,
        {
          params: { accountId: 'depot', snapshotId: 'snapshot-1', securityId: 'em' },
          version: 3,
          body: { quantity: '150' },
        },
      ],
      [CONFIRMATION, { params: { accountId: 'depot', snapshotId: 'snapshot-1' }, version: 4 }],
    ]);
    // The card is gone, the correction stays reachable.
    expect(screen.queryByTestId('units-check-card')).toBeNull();
    await press('button', 'Review 1 corrected position');
    expect(await screen.findByText('Statement: 140 units')).toBeTruthy();
  });

  it('keeps the check open while a row is unanswered', async () => {
    await openSheet();
    await press('radio', 'Matches, Fund world');
    await done();
    await closed();
    expect(put).not.toHaveBeenCalled();
    expect(screen.getByTestId('units-check-card')).toBeTruthy();
  });

  it('opens the import for a newer statement and confirms nothing', async () => {
    const onImport = jest.fn();
    await openSheet(onImport);
    await press('radio', 'Matches, Fund world');
    await press('radio', 'Differs, Fund em');
    await press('radio', 'Import a newer holdings statement, Fund em');
    await done();
    await waitFor(() => expect(onImport).toHaveBeenCalledWith('depot'));
    expect(put).not.toHaveBeenCalled();
  });

  it('asks for the units before it saves anything', async () => {
    await openSheet();
    await press('radio', 'Matches, Fund world');
    await press('radio', 'Differs, Fund em');
    await done();
    expect(await screen.findByText(/more than 0/)).toBeTruthy();
    expect(put).not.toHaveBeenCalled();
  });

  it('reloads a statement that changed and keeps the entries', async () => {
    await openSheet();
    await press('radio', 'Matches, Fund world');
    await press('radio', 'Differs, Fund em');
    await fireEvent.changeText(screen.getByLabelText('What does your broker show?'), '150');
    // Another device changed the units of the first position.
    server = {
      ...server,
      version: 9,
      holdings: [holding('world', '300'), server.holdings[1]],
    };
    await done();
    expect(await screen.findByText(/has changed and was reloaded/)).toBeTruthy();
    expect(paths()).toEqual([CORRECTION]);
    expect(screen.getByLabelText('What does your broker show?').props.value).toBe('150');
    // "Matches" was for 312.5 units, not for 300.
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: 'Matches, Fund world' })).not.toBeChecked(),
    );
  });

  it('does not repeat a saved correction when the confirmation failed', async () => {
    await openSheet();
    await press('radio', 'Matches, Fund world');
    await press('radio', 'Differs, Fund em');
    await fireEvent.changeText(screen.getByLabelText('What does your broker show?'), '150');
    const write = put.getMockImplementation()!;
    put.mockImplementation((async (path: string, options: never) => {
      if (path === CONFIRMATION) throw new ApiError('Server error', 500);
      return write(path as never, options);
    }) as never);
    await done();
    expect(await screen.findByText('Something went wrong.')).toBeTruthy();
    put.mockImplementation(write);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Done' })).toBeEnabled());
    await done();
    await closed();
    expect(paths()).toEqual([CORRECTION, CONFIRMATION, CONFIRMATION]);
  });

  it('shows no units while the amounts are hidden', async () => {
    await setAmountsHidden(true);
    await openSheet();
    expect(screen.getByText('Your amounts are hidden. Show them to continue.')).toBeTruthy();
    expect(screen.queryByText('312.5')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
  });
});

describe('units check panel (W18)', () => {
  it('says why the check stays open, and leaves once it is confirmed', async () => {
    await show(<UnitsCheckPanel depots={[depot]} onImport={jest.fn()} />);
    await screen.findByText('Example depot · 31 Oct 2026');
    await press('button', 'Done');
    expect(await screen.findByText(/stays open until every position/)).toBeTruthy();
    await press('button', 'All match');
    await waitFor(() => expect(screen.queryByTestId('units-check-panel')).toBeNull());
    expect(paths()).toEqual([CONFIRMATION]);
  });
});

describe('"Add cost basis" sheet', () => {
  const onClose = jest.fn();
  const open = async () => {
    await show(<CostBasisSheet accountId="depot" accountName="Example depot" onClose={onClose} />);
    return within(await screen.findByTestId('cost-world'));
  };

  it('lists only positions without a cost basis and saves the entry', async () => {
    const row = await open();
    expect(screen.queryByTestId('cost-em')).toBeNull();
    await fireEvent.changeText(row.getByLabelText('Total cost, Fund world'), "24'800.50");
    await press('checkbox', 'I estimated this, Fund world');
    await press('button', 'Save');
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(put).toHaveBeenCalledWith(CORRECTION, {
      params: { accountId: 'depot', snapshotId: 'snapshot-1', securityId: 'world' },
      version: 3,
      body: { costBasis: '24800.50', costBasisCurrency: 'CHF', costBasisIsEstimated: true },
    });
  });

  it('asks for at least one entry', async () => {
    await open();
    await press('button', 'Save');
    expect(await screen.findByText('Enter at least one cost basis.')).toBeTruthy();
    expect(put).not.toHaveBeenCalled();
  });

  it('marks an invalid amount', async () => {
    const row = await open();
    await fireEvent.changeText(row.getByLabelText('Total cost, Fund world'), 'abc');
    await press('button', 'Save');
    expect(put).not.toHaveBeenCalled();
    expect(row.getByRole('alert')).toBeTruthy();
  });

  it('takes an entered cost basis back with DELETE when it is cleared', async () => {
    server = snapshot({
      holdings: [
        holding('world', '312.5', {
          reportedCostBasis: '24800.5000',
          reportedCostBasisCurrency: 'CHF',
          correction: correction({ statementQuantity: '312.5', costBasisEntered: true }),
        }),
      ],
    });
    remove.mockResolvedValue({ ...server, version: 4 } as never);
    const row = await open();
    const field = row.getByLabelText('Total cost, Fund world');
    expect(field.props.value).toBe('24800.5000');
    await fireEvent.changeText(field, '');
    await press('button', 'Save');
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(remove).toHaveBeenCalledWith(CORRECTION, {
      params: { accountId: 'depot', snapshotId: 'snapshot-1', securityId: 'world' },
      version: 3,
    });
  });

  it('explains positions that no import brought', async () => {
    server = snapshot({ source: 'MANUAL' });
    await show(<CostBasisSheet accountId="depot" accountName="Example depot" onClose={onClose} />);
    expect(await screen.findByText(/do not come from an imported statement/)).toBeTruthy();
  });
});
