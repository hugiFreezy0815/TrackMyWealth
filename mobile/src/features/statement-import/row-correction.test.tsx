import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api/client';
import { useAccount, usePortfolios } from '@/api/queries/resources';
import { typedApi } from '@/api/typed-api';
import { setAmountsHidden } from '@/features/privacy/amount-visibility';
import { withIntl } from '@/i18n/test-utils';

import { correctionRequest, correctionTypes, draftOf, rebaseDraft } from './correction';
import { FakeImportServer, problem, syntheticBatch, syntheticRow } from './fake-import-server';
import type { Account, ImportRow } from './model';
import { StatementImportScreen } from './statement-screen';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'uuid') }));
jest.mock('./native-import-back-guard', () => ({ NativeImportBackGuard: () => null }));
jest.mock('./device-files', () => ({ deletePickedCopy: jest.fn(), shareErrorsCsv: jest.fn() }));
jest.mock('./file-card', () => ({ ChangeAccountPanel: () => null, FileCard: () => null }));
jest.mock('@/features/add-flow/account-form', () => ({ AccountForm: () => null }));
jest.mock('@/api/typed-api', () => ({
  typedApi: { get: jest.fn(), put: jest.fn(), delete: jest.fn(), patch: jest.fn() },
}));
jest.mock('@/api/queries/resources', () => ({
  useAccount: jest.fn(),
  useAccounts: jest.fn(() => ({ data: [] })),
  usePortfolios: jest.fn(),
}));

const ROW = '/api/v1/accounts/{accountId}/imports/{batchId}/rows/{rowNumber}/correction';
const account = {
  id: 'a-1',
  portfolioId: 'p-1',
  name: 'DKB account',
  accountType: 'CASH',
  nativeCurrency: 'EUR',
  hasTransactions: true,
  hasStatementCycle: false,
  hasAmortisation: false,
} as Account;
const unreadable = syntheticRow(3, 'ERROR', {
  canonical: null,
  rawData: { Datum: '31.09.2026', Betrag: '-8,00' },
  error: { code: 'IMPORT_ROW_DATE_UNPARSEABLE', args: {}, message: 'Not a date.' },
});

let server: FakeImportServer;
async function review(rows: ImportRow[], locale: 'en' | 'de' = 'en') {
  const count = (status: string) => rows.filter((row) => row.status === status).length;
  server = new FakeImportServer(
    syntheticBatch({
      counts: {
        total: rows.length,
        newRows: count('PARSED'),
        duplicates: count('DUPLICATE'),
        errors: count('ERROR'),
        skipped: count('SKIPPED'),
        warnings: 0,
        included: rows.filter((row) => row.included).length,
        imported: 0,
      },
    }),
    rows,
  );
  jest.mocked(typedApi.get).mockImplementation(server.get as never);
  jest.mocked(typedApi.put).mockImplementation(server.put as never);
  jest.mocked(typedApi.delete).mockImplementation(server.delete as never);
  const loaded = { isPending: false, isError: false };
  jest.mocked(useAccount).mockReturnValue({ ...loaded, data: account } as never);
  jest.mocked(usePortfolios).mockReturnValue({ ...loaded, data: [] } as never);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={client}>
      {withIntl(
        <StatementImportScreen
          accountId="a-1"
          initialBatchId="b-1"
          onExit={jest.fn()}
          onShowAccount={jest.fn()}
        />,
        locale,
      )}
    </QueryClientProvider>,
  );
}
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const sheet = (title = 'Correct row') => screen.queryByRole('header', { name: title });

beforeEach(() => act(() => setAmountsHidden(false)));
afterEach(() => jest.clearAllMocks());

describe('correcting an import row (#854)', () => {
  it('is offered on new, duplicate and error rows, not on skipped ones', async () => {
    await review([
      syntheticRow(1, 'PARSED'),
      syntheticRow(2, 'DUPLICATE'),
      unreadable,
      syntheticRow(4, 'SKIPPED'),
    ]);
    expect(await screen.findByRole('button', { name: 'Correct Synthetic shop 1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Correct Synthetic shop 2' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Correct row 3' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Correct Synthetic shop 4' })).toBeNull();
  });

  it('sends all four values with the batch version and shows the duplicate the server found', async () => {
    await review([syntheticRow(1, 'PARSED'), syntheticRow(2, 'PARSED')]);
    server.bookedAmount = '-20.00';
    await press('Correct Synthetic shop 1');
    expect(screen.getByLabelText('Amount').props.value).toBe('12.50');
    await type('Amount', '20.00');
    await press('Save');
    await waitFor(() => expect(sheet()).toBeNull());
    expect(server.callsOf('put', ROW)[0].options).toMatchObject({
      params: { rowNumber: 1 },
      version: 4,
      body: {
        transactionType: 'EXPENSE',
        bookingDate: '2026-11-08',
        amount: '-20.00',
        description: 'Synthetic shop 1',
      },
    });
    expect(await screen.findByText('Possible duplicate')).toBeTruthy();
    expect(screen.getByText(/Matches the booking of/)).toBeTruthy();
    expect(screen.getByRole('switch', { name: /Synthetic shop 1/ }).props.value).toBe(false);
    expect(screen.getByRole('button', { name: 'Import 1 transaction' })).toBeTruthy();
    expect(screen.getByText('Edited · Show original')).toBeTruthy();
  });

  it('turns an unreadable row into a new one, in the account’s currency', async () => {
    await review([syntheticRow(1, 'PARSED'), unreadable]);
    await press('Correct row 3');
    expect(screen.getByText(/amount is in the account's currency/)).toBeTruthy();
    expect(screen.getByText('31.09.2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    const draft = { ...draftOf(unreadable), transactionType: 'FEE', bookingDate: '2026-09-30' };
    expect(correctionRequest(unreadable, { ...draft, amount: '8' as never })).toBeNull();
    expect(
      correctionRequest(unreadable, { ...draft, amount: '8' as never, direction: 'out' }),
    ).toEqual({ transactionType: 'FEE', bookingDate: '2026-09-30', amount: '-8' });
  });

  it('keeps the sheet and the input open when the ledger refuses, with the reason', async () => {
    await review([syntheticRow(1, 'PARSED')]);
    server.failNext(
      'put',
      ROW,
      new ApiError('refused', 422, {
        code: 'UNPROCESSABLE',
        status: 422,
        title: 'Unprocessable',
        type: 'about:blank',
        detail: 'INCOME must be positive.',
      }),
    );
    await press('Correct Synthetic shop 1');
    await type('Amount', '33.00');
    await press('Save');
    expect(await screen.findByText('INCOME must be positive.')).toBeTruthy();
    expect(screen.getByLabelText('Amount').props.value).toBe('33.00');
    await press('Save');
    await waitFor(() => expect(sheet()).toBeNull());
  });

  it('reloads after a stale version and saves again on the new one', async () => {
    await review([syntheticRow(1, 'PARSED')]);
    await press('Correct Synthetic shop 1');
    await type('Description', 'Changed');
    server.batch = { ...server.batch!, version: 9 };
    await press('Save');
    expect(await screen.findByText(/has been reloaded/)).toBeTruthy();
    expect(screen.getByLabelText('Description').props.value).toBe('Changed');
    await press('Save');
    await waitFor(() => expect(sheet()).toBeNull());
    expect(server.callsOf('put', ROW).map(({ options }) => options.version)).toEqual([4, 9]);
    expect(await screen.findByText('Changed')).toBeTruthy();
  });

  describe('when someone else corrected the same row meanwhile', () => {
    /** The other member's correction: a fee of 20.00, on a new batch version. */
    const correctElsewhere = (rowNumber: number) => {
      server.batch = { ...server.batch!, version: 9 };
      server.rows = server.rows.map((row) =>
        row.rowNumber === rowNumber
          ? {
              ...row,
              canonical: { ...row.canonical!, transactionType: 'FEE', amount: '-20.00' },
              correction: {
                correctedAt: '2026-12-29T10:00:00Z',
                fileValues: row.canonical,
                fileError: null,
              },
            }
          : row,
      );
    };
    const bodies = () => server.callsOf('put', ROW).map(({ options }) => options.body);

    // Row 60 is not on the first page, the only one the lists hold after a reload.
    it.each([1, 60])('keeps their values and only the own edits (row %i)', async (rowNumber) => {
      const rows = Array.from({ length: 60 }, (_, index) => syntheticRow(index + 1, 'PARSED'));
      await review(rows);
      const name = `Correct Synthetic shop ${rowNumber}`;
      await screen.findByRole('button', { name: 'Correct Synthetic shop 1' });
      if (rowNumber > 50) await press('Load more rows');
      await press(name);
      await type('Description', 'Changed');
      correctElsewhere(rowNumber);
      await press('Save');
      expect(await screen.findByText(/has been reloaded/)).toBeTruthy();
      expect(screen.getByLabelText('Amount').props.value).toBe('20.00');
      expect(screen.getByLabelText('Description').props.value).toBe('Changed');
      expect(screen.getByRole('button', { name: "Use the file's value" })).toBeTruthy();
      await press('Save');
      await waitFor(() => expect(sheet()).toBeNull());
      expect(bodies()[1]).toEqual({
        transactionType: 'FEE',
        bookingDate: '2026-11-08',
        amount: '-20.00',
        description: 'Changed',
      });
    });

    it('does not overwrite them when the reload failed', async () => {
      await review([syntheticRow(1, 'PARSED')]);
      await press('Correct Synthetic shop 1');
      await type('Description', 'Changed');
      correctElsewhere(1);
      // The batch loads with its new version, but no read of the rows does.
      const { get } = server;
      jest.mocked(typedApi.get).mockImplementation((async (path: string, options: never) => {
        if (path.endsWith('/rows')) throw problem('INTERNAL_ERROR', 500);
        return get(path, options);
      }) as never);
      await press('Save');
      await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
      expect(screen.queryByText(/has been reloaded/)).toBeNull();
      jest.mocked(typedApi.get).mockImplementation(get as never);
      await press('Save');
      expect(await screen.findByText(/has been reloaded/)).toBeTruthy();
      expect(server.callsOf('put', ROW).map(({ options }) => options.version)).toEqual([4, 4]);
      expect(server.rows[0].canonical).toMatchObject({ transactionType: 'FEE', amount: '-20.00' });
      expect(screen.getByLabelText('Amount').props.value).toBe('20.00');
    });
  });

  it('shows the original and brings an error row’s error back', async () => {
    const corrected = syntheticRow(3, 'PARSED', {
      rawData: unreadable.rawData,
      correction: {
        correctedAt: '2026-12-29T10:00:00Z',
        fileValues: null,
        fileError: unreadable.error,
      },
    });
    await review([syntheticRow(1, 'PARSED'), corrected]);
    await press('Edited · Show original: Synthetic shop 3');
    expect(screen.getByText('Not a date.')).toBeTruthy();
    expect(screen.getByText('-8,00')).toBeTruthy();
    await press("Use the file's value");
    await waitFor(() => expect(sheet('What the file says')).toBeNull());
    expect(server.callsOf('delete', ROW)[0].options).toMatchObject({ version: 4 });
    expect(await screen.findByText('Row 3 · not imported')).toBeTruthy();
    expect(screen.queryByText('Edited · Show original')).toBeNull();
  });

  it('leaves the file’s cells out while amounts are hidden', async () => {
    await act(() => setAmountsHidden(true));
    await review([unreadable, syntheticRow(1, 'PARSED')], 'de');
    await press('Zeile 3 korrigieren');
    expect(screen.queryByText('-8,00')).toBeNull();
    expect(screen.getByText('Ausgeblendet, solange Beträge verborgen sind.')).toBeTruthy();
  });

  it('takes a typed minus sign as money out', async () => {
    await review([
      syntheticRow(1, 'PARSED', {
        canonical: { ...syntheticRow(1, 'PARSED').canonical!, amount: '5.00' },
      }),
    ]);
    await press('Correct Synthetic shop 1');
    expect(screen.getByRole('radio', { name: 'Money in' })).toBeChecked();
    await type('Amount', '-7');
    expect(screen.getByRole('radio', { name: 'Money out' })).toBeChecked();
    expect(screen.getByLabelText('Amount').props.value).toBe('7');
  });

  it('reports a batch that is gone on the page', async () => {
    await review([syntheticRow(1, 'PARSED')]);
    server.failNext('put', ROW, problem('IMPORT_BATCH_STATE', 409));
    await press('Correct Synthetic shop 1');
    server.batch = { ...server.batch!, status: 'DISCARDED' };
    await press('Save');
    await waitFor(() => expect(sheet()).toBeNull());
  });
});

describe('the values of a correction', () => {
  const row = syntheticRow(1, 'PARSED');
  it.each(['0', '0.00', '1.23456', '12345678901234567'])('refuses the amount %s', (amount) => {
    expect(correctionRequest(row, { ...draftOf(row), amount: amount as never })).toBeNull();
  });
  it('keeps or replaces amount and direction together after a reload', () => {
    const now = { ...row, canonical: { ...row.canonical!, amount: '20.00' as never } };
    const own = { ...draftOf(row), amount: '33' as never };
    expect(rebaseDraft(own, row, now)).toMatchObject({ amount: '33', direction: 'out' });
    expect(rebaseDraft(draftOf(row), row, now)).toEqual(draftOf(now));
  });
  it('takes a long description only when it is the file’s own', () => {
    const long = 'x'.repeat(501);
    const own = { ...row, canonical: { ...row.canonical!, description: long } };
    expect(correctionRequest(own, draftOf(own))?.description).toBe(long);
    expect(correctionRequest(row, { ...draftOf(row), description: long })).toBeNull();
  });
  it('offers card purchases and loan repayments only where they can be booked', () => {
    expect(correctionTypes(row, account)).not.toContain('CREDIT_CARD_PURCHASE');
    expect(correctionTypes(row, { ...account, hasStatementCycle: true })).toContain(
      'CREDIT_CARD_PURCHASE',
    );
    expect(correctionTypes(row, { ...account, hasAmortisation: true })).toContain('DEBT_REPAYMENT');
  });
});
