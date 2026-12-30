import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Platform, Text } from 'react-native';

import { ApiError } from '@/api/client';
import { typedApi } from '@/api/typed-api';
import ReconcileRoute from '@/app/(tabs)/(overview,investments,more,reference-data)/accounts/[accountId]/reconcile';
import { setAmountsHidden } from '@/features/privacy/amount-visibility';
import { inTabs } from '@/features/shell/route-test-utils';
import { withIntl } from '@/i18n/test-utils';

import type { Reconciliation } from './api';

jest.mock('@/api/typed-api', () => ({ typedApi: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@/global.css', () => ({}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'key-1' }));
const mockOverlap = jest.fn();
jest.mock('@/hooks/use-keyboard-overlap', () => ({
  useKeyboardOverlap: (...args: [unknown, unknown, { enabled: boolean }]) => {
    mockOverlap(args[2]);
    return args[2].enabled ? 300 : 0;
  },
}));
jest.mock('@/features/auth/use-identity', () => ({ useIdentity: () => undefined }));

const get = jest.mocked(typedApi.get);
const post = jest.mocked(typedApi.post);
const BASE = '/api/v1/accounts/{accountId}/reconciliations/{resultId}';

const difference: Reconciliation = {
  id: 'r1',
  accountId: 'a1',
  snapshotId: 's1',
  asOf: '2026-09-30',
  differenceAmount: '-12.40',
  currency: 'CHF',
  probableCause: 'UNRECORDED_FEE',
  status: 'OPEN',
  resolvedAt: null,
  createdAt: '2026-10-01T08:00:00Z',
  resolutionNote: null,
  resolutionTransactionId: null,
  version: 3,
  finalized: false,
};
let current: Reconciliation;
let account: object;
let stored: Reconciliation[] | null;

function serve(result: Reconciliation) {
  current = result;
  get.mockImplementation((async (path: string) => {
    if (path === BASE) return current;
    if (path === '/api/v1/accounts/{accountId}/reconciliations')
      return { content: stored ?? [current] };
    if (path.endsWith('/snapshots/{snapshotId}')) return { id: 's1', balance: '48758.95' };
    if (path === '/api/v1/portfolios') {
      return {
        content: [{ id: 'p1', name: 'Example 3a' }],
        page: { number: 0, size: 50, totalElements: 1, totalPages: 1 },
      };
    }
    return {
      id: 'a1',
      name: 'Global 100',
      portfolioId: 'p1',
      accountType: 'SAVINGS',
      hasTransactions: true,
      nature: 'ASSET',
      status: 'ACTIVE',
      ...account,
    };
  }) as never);
}
async function open(query = '?result=r1', locale: 'en' | 'de' = 'en') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return renderRouter(
    inTabs({
      'accounts/[accountId]/reconcile': ReconcileRoute,
      overview: () => <Text>Home</Text>,
      checks: () => <Text>Inbox</Text>,
    }),
    {
      initialUrl: '/(tabs)/(overview)/accounts/a1/reconcile' + query,
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{withIntl(children, locale)}</QueryClientProvider>
      ),
    },
  );
}
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const choose = async (name: string) => fireEvent.press(await screen.findByRole('radio', { name }));

beforeEach(() => {
  setAmountsHidden(false);
  account = {};
  stored = null;
});
afterEach(() => jest.resetAllMocks());

describe('reconcile (M15)', () => {
  it('Android: keeps the space the keyboard covers free, so the reason stays in view', async () => {
    const os = jest.replaceProperty(Platform, 'OS', 'android');
    serve(difference);
    await open();
    await choose('Dismiss with a reason');
    expect(screen.getByTestId('form-keyboard-frame')).toHaveStyle({ paddingBottom: 300 });
    expect(mockOverlap).toHaveBeenLastCalledWith({ enabled: true });
    os.restore();
  });

  it('shows the server figures and suggests the missing fee', async () => {
    serve(difference);
    await open();
    expect(await screen.findByText('Reconcile · Global 100')).toBeTruthy();
    expect(await screen.findByText("CHF\u00a048'758.95")).toBeTruthy();
    expect(screen.getByText('−CHF\u00a012.40')).toBeTruthy();
    expect(screen.getByText('Probable cause: unrecorded fee')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Add the missing fee' })).toBeChecked();
  });

  it('books the fee as money out on the statement date and leaves once it is settled', async () => {
    serve(difference);
    post.mockImplementation((async () => {
      current = { ...difference, status: 'RESOLVED', version: 4 };
      return {};
    }) as never);
    await open();
    await press('Add fee of CHF\u00a012.40');
    await waitFor(() => expect(screen.queryByText('Reconcile · Global 100')).toBeNull());
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      '/api/v1/accounts/{accountId}/transactions',
      expect.objectContaining({
        body: {
          transactionType: 'FEE',
          bookingDate: '2026-09-30',
          amount: '-12.40',
          currency: 'CHF',
        },
        idempotencyKey: 'key-1',
      }),
    );
  });

  it('does not offer the fee again when only the read after the booking fails', async () => {
    serve(difference);
    const answer = get.getMockImplementation()!;
    post.mockImplementation((async () => {
      let failed = false;
      get.mockImplementation((async (path: string, options: never) => {
        if (path === BASE && !failed) {
          failed = true;
          throw new Error('connection lost');
        }
        return answer(path as never, options);
      }) as never);
      return {};
    }) as never);
    await open();
    await press('Add fee of CHF\u00a012.40');
    await waitFor(() => expect(screen.queryByText('Add the missing fee')).toBeNull());
    expect(screen.getByText('Accept the statement figure')).toBeTruthy();
    expect(screen.queryByText('connection lost')).toBeNull();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('books a fee on a card as money out too, where the difference is positive', async () => {
    serve({ ...difference, differenceAmount: '12.40' });
    post.mockResolvedValue({} as never);
    await open();
    await press('Add fee of CHF\u00a012.40');
    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0][1]).toMatchObject({ body: { amount: '-12.40' } });
    // Still open afterwards: the member can decide again, but not book the fee twice.
    await waitFor(() => expect(screen.queryByText('Add the missing fee')).toBeNull());
    expect(screen.getByText('Accept the statement figure')).toBeTruthy();
  });

  it('books nothing when the difference changed since it was shown', async () => {
    serve(difference);
    await open();
    await screen.findByText('Probable cause: unrecorded fee');
    current = { ...difference, differenceAmount: '-20.00', version: 4 };
    await press('Add fee of CHF\u00a012.40');
    expect(await screen.findByText(/has changed and was reloaded/)).toBeTruthy();
    expect(post).not.toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: 'Add fee of CHF\u00a020.00' })).toBeTruthy();
  });

  it.each([
    ['Accept the statement figure', 'Accept the statement figure', 'accept', 'ACCEPTED'],
    ['Dismiss with a reason', 'Dismiss the difference', 'dismiss', 'DISMISSED'],
  ])(
    'asks for a reason, then sends it with the version: %s',
    async (option, submit, action, to) => {
      serve(difference);
      post.mockResolvedValue({ ...difference, status: to, version: 4 } as never);
      await open();
      await choose(option);
      await press(submit);
      expect(await screen.findByText('Enter a reason.')).toBeTruthy();
      expect(post).not.toHaveBeenCalled();
      await fireEvent.changeText(screen.getByLabelText('Reason'), ' Checked with the bank ');
      await press(submit);
      await waitFor(() =>
        expect(post).toHaveBeenCalledWith(`${BASE}/${action}`, {
          params: { accountId: 'a1', resultId: 'r1' },
          version: 3,
          body: { note: 'Checked with the bank' },
        }),
      );
    },
  );

  it('keeps the reason when the server refuses an old version', async () => {
    serve({ ...difference, probableCause: null });
    post.mockRejectedValue(new ApiError('conflict', 412, { code: 'VERSION_CONFLICT' }));
    await open();
    await choose('Dismiss with a reason');
    await fireEvent.changeText(screen.getByLabelText('Reason'), 'Known');
    await press('Dismiss the difference');
    expect(await screen.findByText(/has changed and was reloaded/)).toBeTruthy();
    expect(screen.getByLabelText('Reason').props.value).toBe('Known');
  });

  it('offers no fee for another cause and no action before a choice', async () => {
    serve({ ...difference, probableCause: 'DUPLICATE_ENTRY' });
    await open('?result=r1', 'de');
    expect(await screen.findByText('Wahrscheinliche Ursache: doppelte Buchung')).toBeTruthy();
    expect(screen.queryByText('Fehlende Gebühr erfassen')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Wert des Auszugs übernehmen' })).toBeNull();
  });

  it('opens the newest difference from the account and reopens a decided one', async () => {
    serve({ ...difference, status: 'DISMISSED', resolutionNote: 'Known' });
    post.mockImplementation((async () => {
      current = { ...difference, version: 5 };
      return current;
    }) as never);
    await open('');
    expect(await screen.findByText('Reason: Known')).toBeTruthy();
    await press('Reopen');
    expect(await screen.findByText('Resolve the difference')).toBeTruthy();
    expect(post.mock.calls[0][0]).toBe(`${BASE}/reopen`);
  });

  it('does not offer to reopen a decision a newer statement has finalized', async () => {
    serve({ ...difference, status: 'ACCEPTED', finalized: true });
    await open();
    expect(await screen.findByText('You accepted the statement figure.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reopen' })).toBeNull();
  });

  it.each([
    ['ASSET', '-12.40', '−CHF\u00a012.40'],
    ['LIABILITY', '12.40', '−CHF\u00a012.40'],
    ['LIABILITY', '-12.40', 'CHF\u00a012.40'],
  ])('names the adjustment as the server books it: %s %s', async (nature, amount, shown) => {
    account = { nature };
    serve({ ...difference, differenceAmount: amount, probableCause: null });
    await open();
    expect(
      await screen.findByText(`Adds a visible adjustment of ${shown} to the ledger.`),
    ).toBeTruthy();
  });

  it('offers no decision on an archived account', async () => {
    account = { status: 'ARCHIVED' };
    serve(difference);
    await open();
    expect(await screen.findByText('This account is archived and cannot be changed.')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: /Add fee/ })).toBeNull();
  });

  it('offers no decision before the statement balance is read, and a retry when it fails', async () => {
    serve(difference);
    const answer = get.getMockImplementation()!;
    get.mockImplementation((async (path: string, options: never) => {
      if (path.endsWith('/snapshots/{snapshotId}')) throw new ApiError('broken', 500, {});
      return answer(path as never, options);
    }) as never);
    await open();
    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.queryByRole('radio')).toBeNull();
    get.mockImplementation(answer);
    await fireEvent.press(retry);
    expect(await screen.findByText("CHF\u00a048'758.95")).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Accept the statement figure' })).toBeTruthy();
  });

  it('says that a newer comparison replaced this one, and leads there', async () => {
    serve({ ...difference, status: 'SUPERSEDED' });
    stored = [{ ...difference, id: 'r2', differenceAmount: '-20.00' }];
    await open();
    expect(await screen.findByText(/This comparison no longer applies/)).toBeTruthy();
    expect(screen.queryByText('This difference is settled.')).toBeNull();
    await press('Show the newest comparison');
    expect(await screen.findByRole('button', { name: 'Add fee of CHF\u00a020.00' })).toBeTruthy();
  });

  it.each([
    ['no result', []],
    ['only an older result', [{ ...difference, status: 'RESOLVED', asOf: '2026-08-31' }]],
  ])('does not deny a difference the server has not stored: %s', async (_, results) => {
    account = { reconciliation: { status: 'OPEN_DIFFERENCE', asOf: '2026-09-30' } };
    serve(difference);
    stored = results;
    await open('');
    expect(await screen.findByText('This difference cannot be resolved here yet')).toBeTruthy();
    expect(screen.queryByText('This account has no difference to reconcile.')).toBeNull();
    expect(screen.queryByText('This difference is settled.')).toBeNull();
  });

  it('hides the amounts', async () => {
    setAmountsHidden(true);
    serve(difference);
    await open();
    expect(await screen.findByRole('button', { name: 'Add fee of ••••' })).toBeTruthy();
    expect(screen.queryByText(/12\.40/)).toBeNull();
  });
});
