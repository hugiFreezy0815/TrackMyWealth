import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { randomUUID } from 'expo-crypto';
import { useEffect, useRef } from 'react';
import { IntlProvider } from 'react-intl';
import { Alert, Keyboard, Platform } from 'react-native';

import { invalidateFinancialData } from '@/api/queries/invalidation';
import { useAccount, useAccounts, usePortfolios } from '@/api/queries/resources';
import { typedApi } from '@/api/typed-api';
import { NetworkError } from '@/api/client';
import type { components } from '@/api/schema';
import en from '@/i18n/en.json';

import { deletePickedCopy, shareErrorsCsv } from './device-files';
import {
  FakeImportServer,
  problem,
  syntheticBatch,
  syntheticRouting,
  syntheticRow,
} from './fake-import-server';
import type { Batch, ImportRow } from './model';
import { AccountForm } from '@/features/add-flow/account-form';

import { StatementImportQueue } from './statement-queue';
import { StatementImportScreen } from './statement-screen';
import { supportsUploadReplay } from './upload-replay';
import { SLOW_UPLOAD_MS } from './use-statement-import';

let mockHidden = false;
const mockUseEffect = useEffect;
const mockUseRef = useRef;
let mockBack: (() => void) | undefined;
let mockStepBack: (() => void) | undefined;
let mockGuard: { blocked: boolean; busy: boolean } | null = null;

jest.mock('@/global.css', () => ({}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'statement-upload-uuid') }));
// The guard needs a navigator (native-import-back-guard.test.tsx); here only its exit.
jest.mock('./native-import-back-guard', () => ({
  NativeImportBackGuard: function Guard(props: {
    blocked: boolean;
    busy: boolean;
    exitRequested: boolean;
    onExit: () => void;
    onConfirmNeeded: () => void;
    onBack?: () => void;
  }) {
    const { exitRequested, onExit } = props;
    const exited = mockUseRef(false);
    mockBack = props.onConfirmNeeded;
    mockStepBack = props.onBack;
    mockGuard = { blocked: props.blocked, busy: props.busy };
    mockUseEffect(() => {
      if (exitRequested && !exited.current) {
        exited.current = true;
        onExit();
      }
    }, [exitRequested, onExit]);
    return null;
  },
}));
jest.mock('./upload-replay', () => ({ supportsUploadReplay: jest.fn(() => false) }));
jest.mock('./device-files', () => ({
  deletePickedCopy: jest.fn(),
  shareErrorsCsv: jest.fn(async () => {}),
}));
jest.mock('@/api/typed-api', () => ({
  typedApi: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    upload: jest.fn(),
    text: jest.fn(),
  },
}));
jest.mock('@/api/queries/invalidation', () => ({
  invalidateFinancialData: jest.fn(async () => {}),
}));
jest.mock('@/features/privacy/amount-visibility', () => ({
  useAmountsHidden: () => mockHidden,
}));
// Tested with the real components in row-correction.test.tsx.
jest.mock('./row-correction', () => ({ RowDialog: () => null }));
jest.mock('@/hooks/use-theme', () => ({
  useTheme: () => ({
    textPrimary: '#0B1C3F',
    textSecondary: '#53627A',
    bgSurface: '#FFFFFF',
    borderDefault: '#E1E7EC',
    statusWarning: '#8F5200',
    statusLoss: '#C42F37',
    brandLink: '#006D64',
    brandPrimary: '#00857A',
    textOnBrand: '#FFFFFF',
  }),
}));
jest.mock('@/features/add-flow/use-create', () => ({
  useInstitutionCatalogue: jest.fn(() => ({ data: { pages: [] } })),
  usePortfolio: jest.fn((id: string) => ({
    data: { id, name: `Portfolio ${id}` },
    isPending: false,
    isError: false,
  })),
}));
// S6 itself is tested in add-flow; here only what the import hands it and what it hands back.
jest.mock('@/features/add-flow/account-form', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  return {
    AccountForm: jest.fn(
      ({
        portfolio,
        onCreated,
        onDraft,
      }: {
        portfolio: { id: string };
        onCreated: (account: { id: string }) => void;
        onDraft?: (draft: string) => void;
      }) =>
        React.createElement(
          React.Fragment,
          {},
          React.createElement(
            Pressable,
            {
              accessibilityRole: 'button',
              accessibilityLabel: `Add account in ${portfolio.id}`,
              onPress: () => onCreated({ id: 'a-new' }),
            },
            React.createElement(Text, {}, `Add account in ${portfolio.id}`),
          ),
          React.createElement(
            Pressable,
            {
              accessibilityRole: 'button',
              accessibilityLabel: `Type in ${portfolio.id}`,
              onPress: () => onDraft?.('unsaved'),
            },
            React.createElement(Text, {}, `Type in ${portfolio.id}`),
          ),
          React.createElement(
            Pressable,
            {
              accessibilityRole: 'button',
              accessibilityLabel: `Save in ${portfolio.id}`,
              onPress: () => onDraft?.('saving'),
            },
            React.createElement(Text, {}, `Save in ${portfolio.id}`),
          ),
        ),
    ),
  };
});
jest.mock('@/api/queries/resources', () => ({
  useAccount: jest.fn(),
  useAccounts: jest.fn(),
  usePortfolios: jest.fn(),
}));
/** The header × of ModalFormScreen: the screen hands it what to do (#755). */
let mockCloseHandler: (() => void) | null = null;
let mockCloseDisabled = false;
jest.mock('@/features/shell/modal-form-screen', () => ({
  useFormUnfinished: jest.fn(),
  useFormHeader: () => {},
  useFormClose: (handler: (() => void) | null, disabled = false, enabled = true) => {
    if (!enabled) return;
    mockCloseHandler = handler;
    mockCloseDisabled = disabled;
  },
}));
const pressHeaderClose = () => act(async () => mockCloseHandler?.());

jest.mock('@/components/shared', () => {
  const React = require('react');
  const { Text, View, Pressable, TextInput } = require('react-native');
  const button = (label: string, onPress: () => void, disabled?: boolean) =>
    React.createElement(
      Pressable,
      {
        accessibilityRole: 'button',
        accessibilityLabel: label,
        accessibilityState: { disabled: !!disabled },
        disabled,
        onPress,
      },
      React.createElement(Text, {}, label),
    );
  const amountText = (value: string, currency: string, masked?: boolean) =>
    masked ? '••••' : `${currency} ${value}`;
  return {
    SectionCard: ({ title, children }: { title: string; children: React.ReactNode }) =>
      React.createElement(View, {}, React.createElement(Text, {}, title), children),
    Icon: () => null,
    IconButton: ({ label, disabled, onPress }: Record<string, never>) =>
      button(label, onPress, disabled),
    Badge: ({ label }: { label: string }) => React.createElement(Text, {}, label),
    // Keeps the live-region role: the account prompt must be the alert, not its button.
    Banner: ({
      children,
      accessibilityRole,
    }: {
      children: React.ReactNode;
      accessibilityRole?: string;
    }) => React.createElement(View, { accessibilityRole }, children),
    IconText: ({ children }: { children: React.ReactNode }) =>
      React.createElement(Text, {}, children),
    ActionButton: ({
      label,
      disabled,
      onPress,
    }: {
      label: string;
      disabled?: boolean;
      onPress: () => void;
    }) => button(label, onPress, disabled),
    TextField: ({
      label,
      value,
      onChangeText,
    }: {
      label: string;
      value: string;
      onChangeText: (text: string) => void;
    }) => React.createElement(TextInput, { accessibilityLabel: label, value, onChangeText }),
    SelectField: ({
      label,
      options,
      onChange,
    }: {
      label: string;
      options: { value: string; label: string }[];
      onChange: (value: string) => void;
    }) =>
      React.createElement(
        View,
        {},
        options.map((option) =>
          React.createElement(Pressable, {
            key: option.value,
            accessibilityRole: 'button',
            accessibilityLabel: `${label}: ${option.label}`,
            onPress: () => onChange(option.value),
          }),
        ),
      ),
    Amount: ({ value, currency }: { value: string; currency: string }) =>
      React.createElement(Text, {}, amountText(value, currency)),
    amountTexts: (
      _intl: unknown,
      { value, currency, masked }: { value: string; currency: string; masked?: boolean },
    ) => ({ display: amountText(value, currency, masked), label: amountText(value, currency) }),
    ChipGroup: ({
      options,
      onSelect,
    }: {
      options: { value: string; label: string }[];
      onSelect: (value: string) => void;
    }) =>
      React.createElement(
        View,
        {},
        ...options.map((option) =>
          React.createElement(
            Pressable,
            {
              key: option.value,
              accessibilityRole: 'radio',
              accessibilityLabel: option.label,
              onPress: () => onSelect(option.value),
            },
            React.createElement(Text, {}, option.label),
          ),
        ),
      ),
    CountTile: ({ label, count }: { label: string; count: number }) =>
      React.createElement(Text, {}, `${label} ${count}`),
    Dialog: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
      visible ? React.createElement(View, {}, children) : null,
    ConflictDialog: ({ visible, onReview }: { visible: boolean; onReview: () => void }) =>
      visible
        ? React.createElement(
            View,
            {},
            React.createElement(Text, {}, 'conflict'),
            button('Review', onReview),
          )
        : null,
    EmptyState: ({ title }: { title: string }) => React.createElement(Text, {}, title),
    ErrorBanner: ({ message, onRetry }: { message?: string; onRetry?: () => void }) =>
      React.createElement(
        View,
        {},
        React.createElement(Text, {}, message ?? 'error'),
        onRetry ? button('Try again', onRetry) : null,
      ),
    LoadingSkeleton: () => null,
    OfflineBanner: () => React.createElement(Text, {}, 'offline'),
  };
});

const account = {
  id: 'a-1',
  portfolioId: 'p-1',
  name: 'DKB account',
  accountType: 'CASH',
  nativeCurrency: 'EUR',
  hasTransactions: true,
};

let server: FakeImportServer;
let client: QueryClient;

function serve(batch: Batch | null, rows: ImportRow[] = []) {
  server = new FakeImportServer(batch, rows);
  jest.mocked(typedApi.get).mockImplementation(server.get as never);
  jest.mocked(typedApi.post).mockImplementation(server.post as never);
  jest.mocked(typedApi.patch).mockImplementation(server.patch as never);
  jest.mocked(typedApi.upload).mockImplementation(server.upload as never);
  jest.mocked(typedApi.text).mockImplementation(server.text as never);
  return server;
}

/** 41 new, 5 duplicates and 2 errors on the server; rows 1-3 are listed. */
function reviewFixture(changes: Partial<Batch> = {}, rows?: ImportRow[]) {
  return serve(
    syntheticBatch(changes),
    rows ?? [
      syntheticRow(1, 'PARSED'),
      syntheticRow(2, 'DUPLICATE', {
        duplicateOf: {
          bookingDate: '2026-11-08',
          amount: '-12.50',
          currency: 'EUR',
          merchantDescription: 'Synthetic shop',
        },
      }),
      syntheticRow(3, 'ERROR', {
        canonical: null,
        error: { code: 'IMPORT_ROW_DATE_INVALID', args: {}, message: 'The date cannot be read.' },
      }),
    ],
  );
}

async function mount(
  props: { accountId?: string; initialBatchId?: string; guardNativeBack?: boolean } = {},
) {
  const onShowAccount = jest.fn();
  const onExit = jest.fn();
  await render(
    <QueryClientProvider client={client}>
      <IntlProvider locale="en" messages={en}>
        <StatementImportScreen
          accountId={'accountId' in props ? props.accountId : 'a-1'}
          initialBatchId={props.initialBatchId}
          guardNativeBack={props.guardNativeBack}
          onShowAccount={onShowAccount}
          onExit={onExit}
        />
      </IntlProvider>
    </QueryClientProvider>,
  );
  return { onShowAccount, onExit };
}

function pickFile(asset: Partial<DocumentPicker.DocumentPickerAsset> = {}) {
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({
    canceled: false,
    assets: [
      {
        name: 'synthetic-dkb.csv',
        uri: 'file:///cache/synthetic-dkb.csv',
        size: 140,
        mimeType: 'text/csv',
        lastModified: 0,
        ...asset,
      },
    ],
  } as Awaited<ReturnType<typeof DocumentPicker.getDocumentAsync>>);
}

/** The row list's reads; the error card (#833 item 14) reads its rows on its own. */
const listRowCalls = () =>
  server
    .callsOf('get', '/api/v1/accounts/{accountId}/imports/{batchId}/rows')
    .filter((call) => (call.options.query as { status?: string }).status !== 'ERROR');

/** #833 item 12: the account in the review heading opens "Import into another account". */
async function openChangeFromReview() {
  await fireEvent.press(await screen.findByRole('button', { name: 'Review' }));
  await fireEvent.press(
    await screen.findByRole('button', { name: /\. Import into another account$/ }),
  );
}

const commitButton = (count: number) =>
  screen.findByRole('button', {
    name: count === 1 ? 'Import 1 transaction' : `Import ${count} transactions`,
  });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(supportsUploadReplay).mockReturnValue(false);
  mockHidden = false;
  onlineManager.setOnline(true);
  client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity, staleTime: 30_000 },
      mutations: { gcTime: Infinity },
    },
  });
  jest.mocked(useAccount).mockReturnValue({
    data: account,
    isPending: false,
    isError: false,
  } as unknown as ReturnType<typeof useAccount>);
  jest.mocked(useAccounts).mockReturnValue({
    data: [],
    isPending: false,
    isError: false,
    isSuccess: true,
  } as unknown as ReturnType<typeof useAccounts>);
  jest.mocked(usePortfolios).mockReturnValue({
    data: [{ id: 'p-1', name: 'DKB' }],
  } as unknown as ReturnType<typeof usePortfolios>);
  serve(null);
});

afterEach(() => {
  client.clear();
});

describe('S7 step 1: file and account (#492)', () => {
  it('uploads a synthetic DKB CSV, goes straight to the review and deletes the cached copy', async () => {
    pickFile();
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    // Android labels a CSV in Downloads text/comma-separated-values; the picker must offer it (#636).
    expect(DocumentPicker.getDocumentAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        type: expect.arrayContaining(['text/csv', 'text/comma-separated-values']),
      }),
    );
    expect(await commitButton(41)).toBeTruthy();
    expect(server.callsOf('upload', '/api/v1/accounts/{accountId}/imports')).toHaveLength(1);
    expect(server.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/commit')).toEqual(
      [],
    );
    expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
    // The upload's answer is the batch: no second read of it.
    expect(server.callsOf('get', '/api/v1/accounts/{accountId}/imports/{batchId}')).toEqual([]);
  });

  it('refuses a file over 5 MB on the device without uploading it', async () => {
    pickFile({ name: 'big.csv', size: 5 * 1024 * 1024 + 1 });
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(
      await screen.findByText('This file is larger than 5 MB. Choose a smaller file.'),
    ).toBeTruthy();
    expect(server.calls).toEqual([]);
    expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
  });

  it('shows both template candidates and parses with the chosen one and the batch version', async () => {
    pickFile();
    serve(null).uploadAnswer = syntheticBatch({
      status: 'UPLOADED',
      templateId: null,
      version: 0,
      templateCandidates: [
        { template: { id: 't-dkb', name: 'DKB Girokonto' } as never, match: 'HEADER' },
        { template: { id: 't-dkb-old', name: 'DKB (2019)' } as never, match: 'HEADER' },
      ],
    });
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    await fireEvent.press(await screen.findByRole('radio', { name: 'DKB (2019) · HEADER' }));
    expect(screen.getByRole('radio', { name: 'DKB Girokonto · HEADER' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Read file' }));

    expect(await commitButton(41)).toBeTruthy();
    const [parse] = server.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/parse');
    expect(parse.options).toMatchObject({ version: 0, body: { templateId: 't-dkb-old' } });
  });

  it('lists the unfinished imports on IMPORT_TOO_MANY_OPEN_BATCHES and continues one', async () => {
    pickFile();
    serve(null).failNext(
      'upload',
      '/api/v1/accounts/{accountId}/imports',
      problem('IMPORT_TOO_MANY_OPEN_BATCHES', 409),
    );
    server.open = [syntheticBatch({ id: 'b-open', sourceFileName: 'older.csv', version: 7 })];
    server.batch = server.open[0];
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(
      await screen.findByText(
        'You have unfinished imports for this account. Continue or discard one.',
      ),
    ).toBeTruthy();
    expect(await screen.findByText('older.csv')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));

    expect(await commitButton(41)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Import 41 transactions' }));
    await waitFor(() =>
      expect(
        server.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/commit')[0]?.options,
      ).toMatchObject({ params: { batchId: 'b-open' }, version: 7 }),
    );
  });

  it('discards an unfinished import from the list with its own version', async () => {
    serve(null).open = [syntheticBatch({ id: 'b-old', sourceFileName: 'old.csv', version: 9 })];
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue unfinished imports' }));
    await screen.findByText('old.csv');
    await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));

    await waitFor(() => expect(screen.queryByText('old.csv')).toBeNull());
    const [discard] = server.callsOf(
      'post',
      '/api/v1/accounts/{accountId}/imports/{batchId}/discard',
    );
    expect(discard.options).toMatchObject({ params: { batchId: 'b-old' }, version: 9 });
  });

  it("counts down a busy parser's Retry-After before offering Retry, keeping the file", async () => {
    pickFile();
    serve(null).failNext(
      'upload',
      '/api/v1/accounts/{accountId}/imports',
      problem('IMPORT_PDF_BUSY', 503, 1),
    );
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText('PDF processing is busy. Try again in a moment.')).toBeTruthy();
    expect(await screen.findByText('You can try again in 1 second.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    // Kept for the retry.
    expect(deletePickedCopy).not.toHaveBeenCalled();

    await fireEvent.press(
      await screen.findByRole('button', { name: 'Try again' }, { timeout: 2500 }),
    );
    expect(await commitButton(41)).toBeTruthy();
    const uploads = server.callsOf('upload', '/api/v1/accounts/{accountId}/imports');
    expect(uploads).toHaveLength(2);
    const keys = uploads.map(
      (call) => (call.options.headers as Record<string, string>)['Idempotency-Key'],
    );
    expect(keys).toEqual(['statement-upload-uuid', 'statement-upload-uuid']);
    expect(randomUUID).toHaveBeenCalledTimes(1);
    expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
  });

  it('shows an app error before sending as the generic error, with no retry promise (#640)', async () => {
    jest.mocked(supportsUploadReplay).mockReturnValue(true);
    pickFile();
    serve(null).failNext(
      'upload',
      '/api/v1/accounts/{accountId}/imports',
      new Error('Unsupported FormDataPart implementation'),
    );
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    // The banner gets no import-specific text: the generic error, not the connection message.
    expect(await screen.findByText('error')).toBeTruthy();
    expect(screen.queryByText(en['statement.error.uploadConnection'])).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    // Nothing can retry it, so the statement copy does not stay on the device.
    expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
  });

  it('keeps uncertain retries disabled until backend replay is supported', async () => {
    pickFile();
    serve(null).failNext(
      'upload',
      '/api/v1/accounts/{accountId}/imports',
      new NetworkError('The upload response was lost'),
    );
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText(en['statement.error.connection'])).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(server.callsOf('upload', '/api/v1/accounts/{accountId}/imports')).toHaveLength(1);
    // No Retry can use it, so the statement copy does not stay on the device.
    expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
  });

  it('reuses the original file and key after a lost body only when replay is supported', async () => {
    jest.mocked(supportsUploadReplay).mockReturnValue(true);
    pickFile();
    serve(null).failNext(
      'upload',
      '/api/v1/accounts/{accountId}/imports',
      new NetworkError('The 201 response body was lost'),
    );
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    // The member is told the retry cannot import the statement twice (#574).
    expect(await screen.findByText(en['statement.error.uploadConnection'])).toBeTruthy();
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));

    expect(await commitButton(41)).toBeTruthy();
    const uploads = server.callsOf('upload', '/api/v1/accounts/{accountId}/imports');
    expect(uploads).toHaveLength(2);
    expect(uploads.map((call) => call.options.params)).toEqual([
      { accountId: 'a-1' },
      { accountId: 'a-1' },
    ]);
    const keys = uploads.map(
      (call) => (call.options.headers as Record<string, string>)['Idempotency-Key'],
    );
    expect(keys).toEqual(['statement-upload-uuid', 'statement-upload-uuid']);
    expect(randomUUID).toHaveBeenCalledTimes(1);
    expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
  });

  it('promises no second import only while the lost upload can be retried online', async () => {
    jest.mocked(supportsUploadReplay).mockReturnValue(true);
    pickFile();
    serve(null).failNext(
      'upload',
      '/api/v1/accounts/{accountId}/imports',
      new NetworkError('The 201 response body was lost'),
    );
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    expect(await screen.findByText(en['statement.error.uploadConnection'])).toBeTruthy();

    // Offline there is no Retry, so the text only asks to check the connection (#574).
    await act(async () => onlineManager.setOnline(false));
    expect(await screen.findByText(en['statement.error.connection'])).toBeTruthy();
    expect(screen.queryByText(en['statement.error.uploadConnection'])).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();

    // Back online, the same file and key can be retried again, and the promise returns.
    await act(async () => onlineManager.setOnline(true));
    expect(await screen.findByText(en['statement.error.uploadConnection'])).toBeTruthy();
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));

    expect(await commitButton(41)).toBeTruthy();
    const keys = server
      .callsOf('upload', '/api/v1/accounts/{accountId}/imports')
      .map((call) => (call.options.headers as Record<string, string>)['Idempotency-Key']);
    expect(keys).toEqual(['statement-upload-uuid', 'statement-upload-uuid']);
  });

  it('never retries an old file when committing a resumed batch fails', async () => {
    pickFile();
    const fake = serve(null);
    fake.failNext(
      'upload',
      '/api/v1/accounts/{accountId}/imports',
      problem('IMPORT_PDF_BUSY', 503),
    );
    fake.open = [syntheticBatch({ id: 'b-old', sourceFileName: 'older.csv' })];
    fake.batch = fake.open[0];
    await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    expect(await screen.findByText('PDF processing is busy. Try again in a moment.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Continue unfinished imports' }));
    await screen.findByText('older.csv');
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(await commitButton(41)).toBeTruthy();
    fake.failNext(
      'post',
      '/api/v1/accounts/{accountId}/imports/{batchId}/commit',
      new NetworkError('Commit did not answer'),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Import 41 transactions' }));
    expect(await screen.findByText(en['statement.error.connection'])).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(fake.callsOf('upload', '/api/v1/accounts/{accountId}/imports')).toHaveLength(1);
    expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
  });

  it('says a long upload takes longer and lets the member cancel it', async () => {
    jest.useFakeTimers();
    try {
      pickFile();
      serve(null).hangUploads = true;
      await mount();
      await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

      expect(await screen.findByText('Reading synthetic-dkb.csv…')).toBeTruthy();
      expect(screen.queryByText('Scanned statements take longer.')).toBeNull();
      await act(async () => {
        jest.advanceTimersByTime(SLOW_UPLOAD_MS);
      });
      expect(screen.getByText('Scanned statements take longer.')).toBeTruthy();

      await fireEvent.press(screen.getByRole('button', { name: 'Cancel upload' }));
      expect(await screen.findByRole('button', { name: 'Choose file' })).toBeTruthy();
      expect(screen.queryByText('error')).toBeNull();
      expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows the holdings "coming soon" message with Discard and no review', async () => {
    serve(syntheticBatch({ holdings: {} as Batch['holdings'] }));
    await mount({ initialBatchId: 'b-1' });

    expect(
      await screen.findByText(
        'This is a holdings statement. Importing holdings in the app is coming soon.',
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Import \d+ transactions?$/ })).toBeNull();
  });

  it('treats an unknown batch status as not committable', async () => {
    serve(syntheticBatch({ status: 'SPLIT' }));
    await mount({ initialBatchId: 'b-1' });

    expect(await screen.findByText('Update the app to finish this import.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Import \d+ transactions?$/ })).toBeNull();
  });

  it('disables the upload while offline', async () => {
    onlineManager.setOnline(false);
    await mount();

    expect(screen.getByRole('button', { name: 'Choose file' })).toBeDisabled();
  });
});

const listedAccounts = (...ids: string[]) =>
  jest.mocked(useAccounts).mockReturnValue({
    data: ids.map((id) => ({
      id,
      name: `Account ${id}`,
      portfolioName: 'DKB',
      archived: false,
      hasTransactions: true,
    })),
    isPending: false,
    isError: false,
    isSuccess: true,
  } as unknown as ReturnType<typeof useAccounts>);

const card = (candidate: Partial<components['schemas']['ImportAccountCandidateResponse']>) => ({
  accountId: 'a-1',
  accountName: 'Visa',
  accountType: 'CREDIT_CARD',
  nativeCurrency: 'EUR',
  portfolioId: 'p-1',
  portfolioName: 'DKB',
  maskedIdentifier: '•••• 5512',
  reason: 'IDENTIFIER' as const,
  ...candidate,
});

const proposal = {
  templateId: 't-dkb',
  institutionCatalogueId: 'cat-dkb',
  institutionName: 'DKB',
  suggestedAccountType: 'CREDIT_CARD',
  suggestedCurrency: 'EUR',
  maskedIdentifier: '•••• 5512',
};

describe('S7 v2: the global Import finds format and account (#702)', () => {
  it('shows a recognised file with its account and opens the review without any question', async () => {
    pickFile();
    reviewFixture();
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText('Recognised')).toBeTruthy();
    expect(screen.getByText('DKB · DKB account')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Review' }));

    expect(await commitButton(41)).toBeTruthy();
    expect(server.callsOf('upload', '/api/v1/imports')).toHaveLength(1);
    expect(server.callsOf('upload', '/api/v1/accounts/{accountId}/imports')).toEqual([]);
    // The routed batch is cached on its own account: no second read of it.
    expect(server.callsOf('get', '/api/v1/accounts/{accountId}/imports/{batchId}')).toEqual([]);
    // The file stays on the device for "Change" until the import ends.
    expect(deletePickedCopy).not.toHaveBeenCalled();
  });

  it('lists exactly the cards a masked number names and opens the preview on the chosen one', async () => {
    pickFile({ name: 'visa.pdf', mimeType: 'application/pdf' });
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({
        outcome: 'CHOOSE_ACCOUNT',
        accountCandidates: [
          card({ accountId: 'a-1', accountName: 'Visa' }),
          card({ accountId: 'a-2', accountName: 'Visa partner' }),
        ],
      }),
    ];
    fake.uploadAnswer = syntheticBatch({ accountId: 'a-2' });
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText('Needs account')).toBeTruthy();
    expect(screen.getByText('Several of your accounts may fit')).toBeTruthy();
    expect(screen.getAllByRole('radio').map((radio) => radio.props.accessibilityLabel)).toEqual([
      'DKB · Visa · •••• 5512',
      'DKB · Visa partner · •••• 5512',
    ]);
    await fireEvent.press(screen.getByRole('radio', { name: 'DKB · Visa partner · •••• 5512' }));

    expect(await screen.findByText('Recognised')).toBeTruthy();
    const uploads = fake.callsOf('upload', '/api/v1/accounts/{accountId}/imports');
    expect(uploads.map((call) => call.options.params)).toEqual([{ accountId: 'a-2' }]);
    await fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    expect(await commitButton(41)).toBeTruthy();
  });

  it("creates the account from the statement on its bank's portfolio, then imports into it", async () => {
    jest.mocked(usePortfolios).mockReturnValue({
      data: [
        { id: 'p-1', name: 'DKB', catalogueInstitutionId: 'cat-dkb' },
        { id: 'p-2', name: 'Yuh', catalogueInstitutionId: 'cat-yuh' },
      ],
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof usePortfolios>);
    pickFile();
    const fake = reviewFixture();
    fake.routeAnswers = [syntheticRouting({ outcome: 'NO_ACCOUNT', accountProposal: proposal })];
    fake.uploadAnswer = syntheticBatch({ accountId: 'a-new' });
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText('New account: DKB · •••• 5512')).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create account from this statement' }),
    );
    // One portfolio of the statement's bank: S6 opens there, prefilled, without a choice.
    expect(screen.queryByRole('radio', { name: 'Yuh' })).toBeNull();
    expect(jest.mocked(AccountForm).mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        portfolio: expect.objectContaining({ id: 'p-1' }),
        initial: { accountType: 'CREDIT_CARD', currency: 'EUR' },
      }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Add account in p-1' }));

    expect(await screen.findByText('Recognised')).toBeTruthy();
    const uploads = fake.callsOf('upload', '/api/v1/accounts/{accountId}/imports');
    expect(uploads.map((call) => call.options.params)).toEqual([{ accountId: 'a-new' }]);
  });

  it('asks before the entries for a new account are lost, and only while the form is open', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.mocked(usePortfolios).mockReturnValue({
      data: [{ id: 'p-1', name: 'DKB', catalogueInstitutionId: 'cat-dkb' }],
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof usePortfolios>);
    pickFile();
    serve(null).routeAnswers = [
      syntheticRouting({ outcome: 'NO_ACCOUNT', accountProposal: proposal }),
    ];
    const { onExit } = await mount({ accountId: undefined, guardNativeBack: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    const create = await screen.findByRole('button', {
      name: 'Create account from this statement',
    });
    await fireEvent.press(create);
    expect(mockGuard?.blocked).toBe(false);

    // No batch yet: system back and × ask the add forms' question (#751, #755).
    await fireEvent.press(screen.getByRole('button', { name: 'Type in p-1' }));
    expect(mockGuard?.blocked).toBe(true);
    await pressHeaderClose();
    expect(alert.mock.calls[0][0]).toBe('Discard your entries?');
    expect(alert.mock.calls[0][3]).toEqual({ cancelable: true });
    const [keep, discard] = alert.mock.calls[0][2] ?? [];
    expect(keep.text).toBe('Keep editing');
    await act(async () => keep.onPress?.());
    expect(onExit).not.toHaveBeenCalled();

    // A closed form holds no entries any more.
    await fireEvent.press(create);
    expect(mockGuard?.blocked).toBe(false);
    await fireEvent.press(create);
    await fireEvent.press(screen.getByRole('button', { name: 'Type in p-1' }));
    await pressHeaderClose();
    await act(async () => alert.mock.calls[1][2]?.[1].onPress?.());
    expect(discard.style).toBe('destructive');
    expect(onExit).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });

  it('ignores × while the new account is being created', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.mocked(usePortfolios).mockReturnValue({
      data: [{ id: 'p-1', name: 'DKB', catalogueInstitutionId: 'cat-dkb' }],
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof usePortfolios>);
    pickFile();
    serve(null).routeAnswers = [
      syntheticRouting({ outcome: 'NO_ACCOUNT', accountProposal: proposal }),
    ];
    const { onExit } = await mount({ accountId: undefined, guardNativeBack: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Create account from this statement' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Type in p-1' }));
    expect(mockCloseDisabled).toBe(false);

    await fireEvent.press(screen.getByRole('button', { name: 'Save in p-1' }));
    // × is greyed out like the old bottom Cancel while the account is saved.
    expect(mockCloseDisabled).toBe(true);
    await pressHeaderClose();
    expect(alert).not.toHaveBeenCalled();
    expect(onExit).not.toHaveBeenCalled();
    expect(mockGuard?.busy).toBe(true);
    alert.mockRestore();
  });

  it("asks for the portfolio when none belongs to the statement's bank", async () => {
    jest.mocked(usePortfolios).mockReturnValue({
      data: [{ id: 'p-2', name: 'Yuh', catalogueInstitutionId: 'cat-yuh' }],
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof usePortfolios>);
    pickFile();
    serve(null).routeAnswers = [
      syntheticRouting({ outcome: 'NO_ACCOUNT', accountProposal: proposal }),
    ];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Create account from this statement' }),
    );

    expect(screen.queryByRole('button', { name: 'Add account in p-2' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add portfolio' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Yuh' }));
    expect(screen.getByRole('button', { name: 'Add account in p-2' })).toBeTruthy();
  });

  it('opens the choose-format step for a file no template reads and sends the chosen format', async () => {
    pickFile({ name: 'export(3).csv' });
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({
        outcome: 'NO_TEMPLATE',
        templateCandidates: [
          { template: { id: 't-a', name: 'Bank A CSV' }, match: 'PARTIAL' },
          { template: { id: 't-b', name: 'Bank B CSV' }, match: 'PARTIAL' },
        ] as never,
      }),
    ];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText('Needs format')).toBeTruthy();
    expect(screen.getByText('Format not recognised')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Bank B CSV · PARTIAL' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Read file' }));

    expect(await screen.findByText('Recognised')).toBeTruthy();
    const routes = fake.callsOf('upload', '/api/v1/imports');
    expect(routes.map((call) => call.options.query)).toEqual([undefined, { templateId: 't-b' }]);
  });

  it('on Change discards the batch with its version and reads the file again for the chosen account', async () => {
    listedAccounts('a-1', 'a-2');
    pickFile();
    const fake = reviewFixture();
    fake.routeAnswers = [syntheticRouting({ outcome: 'BATCH_CREATED', batch: syntheticBatch() })];
    fake.uploadAnswer = syntheticBatch({ id: 'b-2', accountId: 'a-2', version: 1 });
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await openChangeFromReview();

    // The batch's own account is not offered again.
    expect(screen.queryByRole('radio', { name: 'DKB · Account a-1' })).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'DKB · Account a-2' }));

    await waitFor(() =>
      expect(fake.callsOf('upload', '/api/v1/accounts/{accountId}/imports')).toHaveLength(1),
    );
    const discards = fake.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/discard');
    expect(discards.map((call) => [call.options.params, call.options.version])).toEqual([
      [{ accountId: 'a-1', batchId: 'b-1' }, 4],
    ]);
    const upload = fake.callsOf('upload', '/api/v1/accounts/{accountId}/imports')[0];
    expect(upload.options.params).toEqual({ accountId: 'a-2' });
    // The discard went first.
    expect(fake.calls.indexOf(discards[0])).toBeLessThan(fake.calls.indexOf(upload));
  });

  it('keeps the batch when the discard for Change fails', async () => {
    listedAccounts('a-1', 'a-2');
    pickFile();
    const fake = reviewFixture();
    fake.failNext(
      'post',
      '/api/v1/accounts/{accountId}/imports/{batchId}/discard',
      problem('INTERNAL', 500),
    );
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await openChangeFromReview();
    await fireEvent.press(screen.getByRole('radio', { name: 'DKB · Account a-2' }));

    // The review of the kept batch stays open.
    expect(await screen.findByRole('header', { name: /^Review \d+ rows$/ })).toBeTruthy();
    expect(fake.callsOf('upload', '/api/v1/accounts/{accountId}/imports')).toEqual([]);
  });

  it('shows a refused file as an error card with the catalogue message, and Remove clears it', async () => {
    pickFile({ name: 'scan.pdf', mimeType: 'application/pdf' });
    serve(null).failNext('upload', '/api/v1/imports', problem('IMPORT_PDF_NO_TEXT', 422));
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText('Error')).toBeTruthy();
    // M32/W17: a scanned PDF says so in the card's subtitle, not in an error box (#833 item 2).
    expect(screen.getByText(en['import.card.scanned'])).toBeTruthy();
    expect(screen.queryByText(en['statement.error.IMPORT_PDF_NO_TEXT'])).toBeNull();
    // The copy stays while the card shows the file; Remove deletes it.
    expect(deletePickedCopy).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
    expect(screen.queryByText('scan.pdf')).toBeNull();
    expect(deletePickedCopy).toHaveBeenCalledWith('file:///cache/synthetic-dkb.csv');
  });

  it('shows an already imported file with every row a duplicate and nothing to commit', async () => {
    pickFile();
    reviewFixture().uploadAnswer = syntheticBatch({
      counts: {
        total: 3,
        newRows: 0,
        duplicates: 3,
        errors: 0,
        skipped: 0,
        warnings: 0,
        included: 0,
        imported: 0,
      },
    });
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Review' }));

    expect(await commitButton(0)).toBeDisabled();
  });

  it('asks for an app update on a routing outcome it does not know', async () => {
    pickFile();
    serve(null).routeAnswers = [syntheticRouting({ outcome: 'SOMETHING_NEW' as never })];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText(en['statement.updateRequired'])).toBeTruthy();
  });

  it('caches the batch of Change on the chosen account and shows it without reading it again', async () => {
    listedAccounts('a-1', 'a-2');
    pickFile();
    const fake = reviewFixture();
    fake.uploadAnswer = syntheticBatch({ id: 'b-2', accountId: 'a-2', version: 1 });
    fake.routeAnswers = [syntheticRouting({ outcome: 'BATCH_CREATED', batch: syntheticBatch() })];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await openChangeFromReview();
    await fireEvent.press(screen.getByRole('radio', { name: 'DKB · Account a-2' }));

    expect(await screen.findByText('Recognised')).toBeTruthy();
    expect(fake.callsOf('get', '/api/v1/accounts/{accountId}/imports/{batchId}')).toEqual([]);
  });

  it('forgets the portfolio picked for a removed file when the next file names its bank', async () => {
    jest.mocked(usePortfolios).mockReturnValue({
      data: [
        { id: 'p-1', name: 'DKB', catalogueInstitutionId: 'cat-dkb' },
        { id: 'p-2', name: 'Yuh', catalogueInstitutionId: 'cat-yuh' },
      ],
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof usePortfolios>);
    pickFile();
    serve(null).routeAnswers = [
      syntheticRouting({
        outcome: 'NO_ACCOUNT',
        accountProposal: { ...proposal, institutionCatalogueId: 'cat-other' },
      }),
      syntheticRouting({ outcome: 'NO_ACCOUNT', accountProposal: proposal }),
    ];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Create account from this statement' }),
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Yuh' }));
    expect(screen.getByRole('button', { name: 'Add account in p-2' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Create account from this statement' }),
    );
    expect(screen.getByRole('button', { name: 'Add account in p-1' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add account in p-2' })).toBeNull();
  });

  it('keeps the file after a refused read with the chosen format, so Read file can run again', async () => {
    pickFile({ name: 'export(3).csv' });
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({
        outcome: 'NO_TEMPLATE',
        templateCandidates: [
          { template: { id: 't-a', name: 'Bank A CSV' }, match: 'PARTIAL' },
        ] as never,
      }),
    ];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    fake.failNext('upload', '/api/v1/imports', problem('IMPORT_FILE_MALFORMED', 422));
    await fireEvent.press(await screen.findByRole('button', { name: 'Read file' }));
    await waitFor(() => expect(fake.callsOf('upload', '/api/v1/imports')).toHaveLength(2));
    expect(await screen.findByText(en['statement.error.IMPORT_FILE_MALFORMED'])).toBeTruthy();
    expect(screen.getByText('Needs format')).toBeTruthy();
    expect(deletePickedCopy).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Read file' }));
    expect(await screen.findByText('Recognised')).toBeTruthy();
    expect(fake.callsOf('upload', '/api/v1/imports')).toHaveLength(3);
  });

  it('goes back to Needs format when the member cancels the read with the chosen format', async () => {
    pickFile({ name: 'export(3).csv' });
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({
        outcome: 'NO_TEMPLATE',
        templateCandidates: [
          { template: { id: 't-a', name: 'Bank A CSV' }, match: 'PARTIAL' },
        ] as never,
      }),
    ];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await screen.findByText('Needs format');
    fake.hangUploads = true;
    await fireEvent.press(screen.getByRole('button', { name: 'Read file' }));
    expect(await screen.findByText('Reading')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel upload' }));

    expect(await screen.findByText('Needs format')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Read file' })).toBeTruthy();
  });

  it('keeps the file as Needs account when the upload after Change is cancelled', async () => {
    listedAccounts('a-1', 'a-2');
    pickFile();
    const fake = reviewFixture();
    fake.routeAnswers = [syntheticRouting({ outcome: 'BATCH_CREATED', batch: syntheticBatch() })];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await openChangeFromReview();
    fake.hangUploads = true;
    await fireEvent.press(screen.getByRole('radio', { name: 'DKB · Account a-2' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Cancel upload' }));

    // The batch is already discarded; the file waits for an account instead of being dropped.
    expect(await screen.findByText('Needs account')).toBeTruthy();
    expect(screen.getByText('synthetic-dkb.csv')).toBeTruthy();
    // Not "Account not recognised": the bank was known, the member cancelled (PO 2026-12-02).
    expect(screen.getByText('Choose the account')).toBeTruthy();
    expect(screen.queryByText('Account not recognised')).toBeNull();
    expect(deletePickedCopy).not.toHaveBeenCalled();
    fake.hangUploads = false;
    await fireEvent.press(screen.getByRole('button', { name: en['import.card.existingAccount'] }));
    await fireEvent.press(screen.getByRole('radio', { name: 'DKB · Account a-2' }));
    expect(await screen.findByText('Recognised')).toBeTruthy();
  });

  it('reads the new batch with the format chosen before the account was known', async () => {
    pickFile({ name: 'export(3).csv' });
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({
        outcome: 'NO_TEMPLATE',
        templateCandidates: [
          { template: { id: 't-a', name: 'Bank A CSV' }, match: 'PARTIAL' },
          { template: { id: 't-b', name: 'Bank B CSV' }, match: 'PARTIAL' },
        ] as never,
      }),
      syntheticRouting({
        outcome: 'CHOOSE_ACCOUNT',
        accountCandidates: [card({ accountId: 'a-2', accountName: 'Giro' })],
      }),
    ];
    fake.uploadAnswer = syntheticBatch({
      accountId: 'a-2',
      status: 'UPLOADED',
      version: 1,
      templateCandidates: [
        { template: { id: 't-a', name: 'Bank A CSV' }, match: 'PARTIAL' },
        { template: { id: 't-b', name: 'Bank B CSV' }, match: 'PARTIAL' },
      ] as never,
    });
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Bank B CSV · PARTIAL' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Read file' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'DKB · Giro · •••• 5512' }));

    await waitFor(() =>
      expect(
        fake.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/parse'),
      ).toHaveLength(1),
    );
    const parse = fake.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/parse')[0];
    expect(parse.options.params).toEqual({ accountId: 'a-2', batchId: 'b-1' });
    expect(parse.options.body).toEqual({ templateId: 't-b' });
  });

  it.each([
    ['not offered for the new batch', 'IGNORED'],
    ['answered with a version conflict', 'CONFLICT'],
  ] as const)('handles a chosen format %s on the account picked afterwards', async (_, mode) => {
    pickFile({ name: 'export(3).csv' });
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({
        outcome: 'NO_TEMPLATE',
        templateCandidates: [
          { template: { id: 't-b', name: 'Bank B CSV' }, match: 'PARTIAL' },
        ] as never,
      }),
      syntheticRouting({
        outcome: 'CHOOSE_ACCOUNT',
        accountCandidates: [card({ accountId: 'a-2', accountName: 'Giro' })],
      }),
    ];
    const offered = mode === 'IGNORED' ? 't-a' : 't-b';
    fake.uploadAnswer = syntheticBatch({
      accountId: 'a-2',
      status: 'UPLOADED',
      version: 1,
      templateCandidates: [{ template: { id: offered, name: 'Bank CSV' }, match: 'FULL' }] as never,
    });
    const parsePath = '/api/v1/accounts/{accountId}/imports/{batchId}/parse';
    if (mode === 'CONFLICT') fake.failNext('post', parsePath, problem('VERSION_CONFLICT', 412));
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Read file' }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'DKB · Giro · •••• 5512' }));

    if (mode === 'IGNORED') {
      expect(await screen.findByText('Recognised')).toBeTruthy();
      expect(fake.callsOf('post', parsePath)).toEqual([]);
    } else {
      // The conflict reloads the new batch on its own account and opens the dialog.
      expect(await screen.findByText('conflict')).toBeTruthy();
      const reads = fake.callsOf('get', '/api/v1/accounts/{accountId}/imports/{batchId}');
      expect(reads.map((call) => call.options.params)).toContainEqual({
        accountId: 'a-2',
        batchId: 'b-1',
      });
    }
  });

  it('takes no new file while the batch it opened with is still loading', async () => {
    jest.mocked(typedApi.get).mockImplementation(() => new Promise(() => {}));
    await mount({ accountId: undefined, initialBatchId: 'b-1' });

    expect(screen.getByRole('button', { name: 'Choose file' })).toBeDisabled();
  });

  it('takes a new file after a committed import and Back to the file', async () => {
    pickFile();
    reviewFixture();
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Review' }));
    await fireEvent.press(await commitButton(41));
    await fireEvent.press(await screen.findByRole('button', { name: 'Back to the file' }));

    expect(await screen.findByRole('button', { name: 'Choose file' })).toBeEnabled();
  });

  it('closes the keyboard when the next step opens (#808)', async () => {
    pickFile();
    reviewFixture();
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined);
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    await screen.findByRole('button', { name: 'Review' });
    dismiss.mockClear();
    await fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    await commitButton(41);

    expect(dismiss).toHaveBeenCalled();
    dismiss.mockRestore();
  });

  it('states how it works and where the file is read', async () => {
    await mount({ accountId: undefined });
    expect(screen.getByText(en['import.howItWorks.3'])).toBeTruthy();
    expect(screen.getByText(en['import.privacy'], { exact: false })).toBeTruthy();
  });
});

describe('S7 step 2: review (#492)', () => {
  it('shows the server counts, the format, the period and each row with type and duplicate hint', async () => {
    reviewFixture({
      statementBalance: {
        outcome: 'FOUND',
        date: '2026-10-31',
        balance: '1200.00',
        currency: 'EUR',
        openingDate: '2026-10-01',
        openingBalance: '900.00',
        snapshot: 'NEW',
        existingSnapshot: null,
        adds: 'BALANCE',
        conflicts: [],
        explanation: null,
      },
    });
    await mount({ initialBatchId: 'b-1' });

    expect(await commitButton(41)).toBeTruthy();
    expect(screen.getAllByText('New 41').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Possible duplicates 5').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Errors · not imported 2').length).toBeGreaterThan(0);
    // M34/W17: the account over the heading, "{file} · {format}" below it (#833 item 15).
    expect(await screen.findByText('DKB · DKB account')).toBeTruthy();
    expect(await screen.findByText('synthetic-dkb.csv · DKB Girokonto (CSV)')).toBeTruthy();
    // A fixed account (S3) has no account change in the heading.
    expect(screen.queryByRole('button', { name: /Import into another account$/ })).toBeNull();
    expect((await screen.findAllByText('Expense · 8 Nov 2026')).length).toBeGreaterThan(0);
    // M34: a possible duplicate carries its badge (#833 item 3).
    expect(screen.getAllByText('Possible duplicate').length).toBeGreaterThan(0);
    // M34: three tiles; Skipped and the warnings total stay off the tiles (PO 2026-12-05, #755).
    expect(screen.getByRole('header', { name: 'Review 48 rows' })).toBeTruthy();
    expect(screen.getAllByText('New 41')).toHaveLength(2); // tile and chip
    expect(screen.getAllByText('Skipped 0')).toHaveLength(1); // chip only
    expect(screen.queryByText(/With warnings/)).toBeNull();
    expect(
      screen.getByText('Matches the booking of 8 Nov 2026: Synthetic shop EUR -12.50'),
    ).toBeTruthy();
    // #833 item 14: failed rows sit in their own card, each with its row number and reason.
    expect(await screen.findByText(/The date cannot be read\./)).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Errors · not imported' })).toBeTruthy();
    expect(screen.getAllByText(/^Row \d+ · not imported$/).length).toBeGreaterThan(0);
    // Error rows have no switch.
    expect(screen.getAllByRole('switch')).toHaveLength(2);
  });

  it('switching a duplicate on reads "Import 42 transactions" from the response, and the next switch sends the new version', async () => {
    reviewFixture();
    await mount({ initialBatchId: 'b-1' });
    await commitButton(41);

    await fireEvent(
      await screen.findByRole('switch', { name: 'Import Synthetic shop 2, EUR -12.50' }),
      'valueChange',
      true,
    );
    expect(await commitButton(42)).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByRole('switch', { name: 'Import Synthetic shop 2, EUR -12.50' }),
      ).toBeOnTheScreen(),
    );
    await fireEvent(
      screen.getByRole('switch', { name: 'Import Synthetic shop 1, EUR -12.50' }),
      'valueChange',
      false,
    );
    expect(await commitButton(41)).toBeTruthy();

    const patches = server.callsOf(
      'patch',
      '/api/v1/accounts/{accountId}/imports/{batchId}/rows/{rowNumber}',
    );
    expect(patches.map((call) => call.options)).toEqual([
      expect.objectContaining({ version: 4, params: expect.objectContaining({ rowNumber: 2 }) }),
      expect.objectContaining({ version: 5, params: expect.objectContaining({ rowNumber: 1 }) }),
    ]);
    // The answer is the batch: no extra read of it after a switch.
    expect(server.callsOf('get', '/api/v1/accounts/{accountId}/imports/{batchId}')).toHaveLength(1);
  });

  it('masks the amount in the switch label when amounts are hidden', async () => {
    mockHidden = true;
    reviewFixture();
    await mount({ initialBatchId: 'b-1' });

    expect(
      await screen.findByRole('switch', { name: 'Import Synthetic shop 1, ••••' }),
    ).toBeTruthy();
  });

  it('keeps the loaded pages when a switch moves no row between statuses', async () => {
    const rows = Array.from({ length: 60 }, (_, i) => syntheticRow(i + 1, 'PARSED'));
    reviewFixture({ counts: { ...syntheticBatch().counts, total: 60, newRows: 60 } }, rows);
    await mount({ initialBatchId: 'b-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Load more rows' }));
    expect(await screen.findByText('Synthetic shop 55')).toBeTruthy();

    await fireEvent(
      screen.getByRole('switch', { name: 'Import Synthetic shop 55, EUR -12.50' }),
      'valueChange',
      false,
    );
    await commitButton(40);
    await waitFor(() => expect(listRowCalls()).toHaveLength(4));
    // Both pages were read again in place; the member's place in the list stays.
    expect(screen.getByText('Synthetic shop 55')).toBeTruthy();
  });

  it('restarts the row list at page 0 when a re-check moved rows between statuses', async () => {
    const rows = Array.from({ length: 60 }, (_, i) => syntheticRow(i + 1, 'PARSED'));
    reviewFixture({ counts: { ...syntheticBatch().counts, total: 60, newRows: 60 } }, rows);
    await mount({ initialBatchId: 'b-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Load more rows' }));
    expect(await screen.findByText('Synthetic shop 55')).toBeTruthy();

    server.recheckOnNextPatch = [{ rowNumber: 3, status: 'DUPLICATE' }];
    await fireEvent(
      screen.getByRole('switch', { name: 'Import Synthetic shop 1, EUR -12.50' }),
      'valueChange',
      false,
    );
    await waitFor(() => expect(screen.queryByText('Synthetic shop 55')).toBeNull());
    expect(await screen.findByText(/Now a duplicate/)).toBeTruthy();
    const pages = listRowCalls().map((call) => (call.options.query as { page: number }).page);
    expect(pages).toEqual([0, 1, 0]);
  });

  it('reloads the batch and its rows and shows the conflict dialog on VERSION_CONFLICT', async () => {
    reviewFixture();
    await mount({ initialBatchId: 'b-1' });
    await commitButton(41);
    server.failNext(
      'patch',
      '/api/v1/accounts/{accountId}/imports/{batchId}/rows/{rowNumber}',
      problem('VERSION_CONFLICT', 412),
    );
    server.batch = {
      ...syntheticBatch(),
      version: 6,
      counts: { ...syntheticBatch().counts, included: 39 },
    };

    await fireEvent(
      await screen.findByRole('switch', { name: 'Import Synthetic shop 2, EUR -12.50' }),
      'valueChange',
      true,
    );
    expect(await screen.findByText('conflict')).toBeTruthy();
    expect(await commitButton(39)).toBeTruthy();
    expect(server.callsOf('get', '/api/v1/accounts/{accountId}/imports/{batchId}')).toHaveLength(2);
  });

  it('keeps commit disabled until the account is confirmed with If-Match', async () => {
    reviewFixture({
      accountIdentification: {
        outcome: 'NO_MATCH',
        confirmationRequired: true,
        confirmed: false,
      } as Batch['accountIdentification'],
    });
    await mount({ initialBatchId: 'b-1' });

    expect(await commitButton(41)).toBeDisabled();
    // The prompt is the alert; its button is not read out as part of it.
    expect(screen.getByRole('alert', { name: /does not identify this account/ })).toBeOnTheScreen();
    // RNTL finds no role on a plain View, so read the alert containers from the rendered tree.
    type Node = { props: Record<string, unknown>; children: (Node | string)[] | null };
    const alertTexts: string[] = [];
    const text = (node: Node | string): string =>
      typeof node === 'string' ? node : (node.children ?? []).map(text).join('');
    const walk = (node: unknown): void => {
      if (node == null || typeof node === 'string') return;
      if (Array.isArray(node)) return node.forEach(walk);
      const element = node as Node;
      if (element.props.accessibilityRole === 'alert' || element.props.role === 'alert') {
        alertTexts.push(text(element));
      }
      element.children?.forEach(walk);
    };
    walk(screen.toJSON());
    expect(alertTexts.some((t) => t.includes('does not identify this account'))).toBe(true);
    expect(alertTexts.filter((t) => t.includes('Yes, this is my account'))).toEqual([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, this is my account' }));

    await waitFor(async () => expect(await commitButton(41)).toBeEnabled());
    const [confirm] = server.callsOf(
      'post',
      '/api/v1/accounts/{accountId}/imports/{batchId}/confirm-account',
    );
    expect(confirm.options).toMatchObject({ version: 4 });
  });

  it('names the file of a conflicting statement balance', async () => {
    reviewFixture({
      statementBalance: {
        outcome: 'FOUND',
        date: '2026-10-31',
        balance: '1200.00',
        currency: 'EUR',
        openingDate: null,
        openingBalance: null,
        snapshot: 'CONFLICTING',
        existingSnapshot: { importFileName: 'october.pdf' } as never,
        adds: 'BALANCE',
        conflicts: [],
        explanation: null,
      },
    });
    await mount({ initialBatchId: 'b-1' });

    expect(
      await screen.findByText(/differs from the one recorded from october\.pdf\./),
    ).toBeTruthy();
  });

  it('exports the error rows as errors CSV', async () => {
    reviewFixture();
    await mount({ initialBatchId: 'b-1' });
    await fireEvent.press(await screen.findByRole('button', { name: 'Download error rows' }));

    await waitFor(() =>
      expect(shareErrorsCsv).toHaveBeenCalledWith(
        expect.stringContaining('IMPORT_ROW_DATE_INVALID'),
        'import-errors.csv',
        'Download error rows',
      ),
    );
  });

  it('keeps an identical second file at "Import 0 transactions": every row a duplicate and off', async () => {
    reviewFixture(
      {
        counts: { ...syntheticBatch().counts, newRows: 0, duplicates: 48, errors: 0, included: 0 },
        sameFileImportedIn: { batchId: 'b-0', committedAt: '2026-11-08T10:00:00Z' },
      },
      [syntheticRow(1, 'DUPLICATE'), syntheticRow(2, 'DUPLICATE')],
    );
    await mount({ initialBatchId: 'b-1' });

    expect(await screen.findByText(/This exact file was imported on/)).toBeTruthy();
    expect(await commitButton(0)).toBeDisabled();
    for (const toggle of screen.getAllByRole('switch')) expect(toggle.props.value).toBe(false);
    await fireEvent.press(await commitButton(0));
    expect(server.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/commit')).toEqual(
      [],
    );
  });
});

describe('S7 step 3 and cancel (#492)', () => {
  it('commits once with If-Match, shows the result and refreshes the financial data', async () => {
    reviewFixture();
    const { onShowAccount } = await mount({ initialBatchId: 'b-1' });
    await fireEvent.press(await commitButton(41));

    expect(await screen.findByText('41 transactions imported into DKB account.')).toBeTruthy();
    expect(server.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/commit')).toEqual(
      [expect.objectContaining({ options: expect.objectContaining({ version: 4 }) })],
    );
    expect(invalidateFinancialData).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Show account' }));
    expect(onShowAccount).toHaveBeenCalledWith('a-1');
  });

  it('shows step 3 when the commit answers IMPORT_BATCH_STATE for a batch already committed', async () => {
    reviewFixture();
    await mount({ initialBatchId: 'b-1' });
    await commitButton(41);
    server.failNext(
      'post',
      '/api/v1/accounts/{accountId}/imports/{batchId}/commit',
      problem('IMPORT_BATCH_STATE', 409),
    );
    server.batch = syntheticBatch({
      status: 'COMMITTED',
      version: 5,
      counts: { ...syntheticBatch().counts, imported: 41 },
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Import 41 transactions' }));

    expect(await screen.findByText('41 transactions imported into DKB account.')).toBeTruthy();
    expect(screen.queryByText('This import has changed. Reload its status.')).toBeNull();
    expect(invalidateFinancialData).toHaveBeenCalledTimes(1);
  });

  it('asks before × leaves and discards the uncommitted batch with its version', async () => {
    reviewFixture();
    const { onExit } = await mount({ initialBatchId: 'b-1' });
    await commitButton(41);
    await pressHeaderClose();
    expect(
      server.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/discard'),
    ).toEqual([]);

    await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));

    await waitFor(() => expect(onExit).toHaveBeenCalledTimes(1));
    expect(
      server.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/discard')[0].options,
    ).toMatchObject({ version: 4 });
  });
  it('lets the member leave an open import offline without discarding it', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    reviewFixture();
    const { onExit } = await mount({ initialBatchId: 'b-1', guardNativeBack: true });
    await commitButton(41);
    await act(async () => onlineManager.setOnline(false));
    await pressHeaderClose();

    const buttons = alert.mock.calls[0][2] ?? [];
    expect(buttons.map((button) => button.text)).toEqual(['Stay', 'Leave']);
    // Android: system back closes the question and stays.
    expect(alert.mock.calls[0][3]).toEqual({ cancelable: true });
    await act(async () => buttons[1].onPress?.());

    expect(onExit).toHaveBeenCalled();
    expect(
      server.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/discard'),
    ).toEqual([]);
    alert.mockRestore();
  });
});

async function mountQueue(...names: string[]) {
  const onExit = jest.fn();
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({
    canceled: false,
    assets: names.map((name) => ({
      name,
      uri: `file:///cache/${name}`,
      mimeType: name.endsWith('.pdf') ? 'application/pdf' : 'text/csv',
      size: 600,
      lastModified: 0,
    })),
  });
  await render(
    <QueryClientProvider client={client}>
      <IntlProvider locale="en" messages={en}>
        <StatementImportQueue
          onExit={onExit}
          onShowAccount={jest.fn()}
          onAddPortfolio={jest.fn()}
        />
      </IntlProvider>
    </QueryClientProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Choose files' }));
  return { onExit };
}

const batchPath = '/api/v1/accounts/{accountId}/imports/{batchId}' as const;
const discardPath = `${batchPath}/discard` as const;
const commitPath = `${batchPath}/commit` as const;

function serveQueue(...batches: Batch[]) {
  const routing = new FakeImportServer(null);
  routing.routeAnswers = batches.map((batch) =>
    syntheticRouting({ outcome: 'BATCH_CREATED', batch }),
  );
  const servers = new Map(
    batches.map((batch) => [batch.id, new FakeImportServer(batch, [syntheticRow(1, 'PARSED')])]),
  );
  jest.mocked(typedApi.upload).mockImplementation(routing.upload as never);
  jest.mocked(typedApi.get).mockImplementation(((path, options) => {
    const batchId =
      options && 'params' in options && options.params && 'batchId' in options.params
        ? String(options.params.batchId)
        : '';
    return (servers.get(batchId) ?? routing).get(path, {
      ...options,
      signal: options?.signal ?? undefined,
    });
  }) as typeof typedApi.get);
  jest.mocked(typedApi.post).mockImplementation(((path, options) => {
    const batchId =
      options && 'params' in options && options.params && 'batchId' in options.params
        ? String(options.params.batchId)
        : '';
    return (servers.get(batchId) ?? routing).post(path, {
      ...options,
      signal: options?.signal ?? undefined,
    });
  }) as typeof typedApi.post);
  return { routing, servers };
}

describe('S9 statement-file queue (#688)', () => {
  it.each(['header', 'native back'] as const)(
    'discards every open batch on %s and stays open on failure',
    async (entryPoint) => {
      const os = jest.replaceProperty(Platform, 'OS', entryPoint === 'header' ? 'web' : 'android');
      try {
        const first = syntheticBatch({ id: 'one', sourceFileName: 'one.csv' });
        const second = syntheticBatch({ id: 'two', sourceFileName: 'two.csv' });
        const done = syntheticBatch({
          id: 'done',
          sourceFileName: 'done.csv',
          status: 'COMMITTED',
        });
        const { servers } = serveQueue(first, second, done);
        const one = servers.get('one');
        const two = servers.get('two');
        const committed = servers.get('done');
        const { onExit } = await mountQueue('one.csv', 'two.csv', 'done.csv');
        await screen.findByText('Imported');
        if (!one || !two || !committed) throw Error('Missing mock batch');
        one.batch = { ...first, version: 10 };
        two.batch = { ...second, version: 12 };
        two.failNext('post', discardPath, new NetworkError('offline'));
        if (entryPoint === 'header') await pressHeaderClose();
        else await act(async () => mockBack?.());

        expect(one.callsOf('post', discardPath)).toHaveLength(0);
        await fireEvent.press(await screen.findByRole('button', { name: 'Discard and leave' }));
        expect(await screen.findByText('Could not discard two.csv.')).toBeTruthy();
        expect(screen.getByText(en['statement.error.connection'])).toBeTruthy();
        expect(onExit).not.toHaveBeenCalled();
        expect(one.batch?.status).toBe('DISCARDED');
        expect(one.callsOf('post', discardPath)[0].options.version).toBe(10);
        expect(two.callsOf('post', discardPath)[0].options.version).toBe(12);
        expect(committed.callsOf('post', discardPath)).toHaveLength(0);

        two.batch = { ...second, version: 13 };
        await fireEvent.press(screen.getByRole('button', { name: 'Discard and leave' }));
        await waitFor(() => expect(onExit).toHaveBeenCalledTimes(1));
        expect(two.callsOf('post', discardPath)[1].options.version).toBe(13);
        expect(one.callsOf('post', discardPath)).toHaveLength(1);
        expect(committed.batch?.status).toBe('COMMITTED');
      } finally {
        os.restore();
      }
    },
  );

  it('retries the queued file from its own card when a slot frees up', async () => {
    const first = syntheticBatch({ id: 'one', sourceFileName: 'one.csv' });
    const second = syntheticBatch({ id: 'two', sourceFileName: 'two.csv' });
    const { routing, servers } = serveQueue(first, second);
    jest
      .mocked(typedApi.upload)
      .mockImplementationOnce(routing.upload as never)
      .mockImplementationOnce(async () => {
        expect(servers.get('one')?.batch?.status).toBe('PARSED');
        throw problem('IMPORT_TOO_MANY_OPEN_BATCHES', 409);
      });
    await mountQueue('one.csv', 'two.csv');
    await screen.findByText(en['statement.error.IMPORT_TOO_MANY_OPEN_BATCHES']);
    await fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    const commit = await commitButton(41);
    await waitFor(() => expect(commit).toBeEnabled());
    await fireEvent.press(commit);
    await screen.findByText('41 transactions imported into DKB account.');
    await fireEvent.press(screen.getByRole('button', { name: 'Back to files' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Recognised')).toBeTruthy();
    expect(typedApi.upload).toHaveBeenCalledTimes(3);
    expect(DocumentPicker.getDocumentAsync).toHaveBeenCalledTimes(1);
    expect(screen.getByText('two.csv')).toBeTruthy();
  });

  it('refreshes a cached overlapping preview after a different file commits', async () => {
    const first = syntheticBatch({ id: 'one', sourceFileName: 'one.csv' });
    const second = syntheticBatch({ id: 'two', sourceFileName: 'two.csv' });
    const { servers } = serveQueue(first, second);
    await mountQueue('one.csv', 'two.csv');
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Review' })).toHaveLength(2));
    await fireEvent.press(screen.getAllByRole('button', { name: 'Review' })[1]);
    await screen.findByText('Synthetic shop 1');
    await fireEvent.press(screen.getByRole('button', { name: 'Back to files' }));
    await fireEvent.press(screen.getAllByRole('button', { name: 'Review' })[0]);
    const commit = await commitButton(41);
    await waitFor(() => expect(commit).toBeEnabled());

    // The server rechecks siblings against the ledger when their batch and rows are read.
    const secondServer = servers.get('two');
    if (!secondServer) throw Error('Missing second mock batch');
    const firstServer = servers.get('one');
    if (!firstServer) throw Error('Missing first mock batch');
    jest.mocked(typedApi.post).mockImplementationOnce((async (path, options) => {
      const result = await firstServer.post(path, {
        ...options,
        signal: options?.signal ?? undefined,
      });
      if (path === commitPath) {
        secondServer.batch = {
          ...second,
          counts: { ...second.counts, newRows: 0, duplicates: 46, included: 0 },
        };
        secondServer.rows = [syntheticRow(1, 'DUPLICATE')];
      }
      return result;
    }) as typeof typedApi.post);
    await fireEvent.press(commit);
    await screen.findByText('41 transactions imported into DKB account.');
    await fireEvent.press(screen.getByRole('button', { name: 'Back to files' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    expect(await screen.findAllByText('Possible duplicates 46')).not.toHaveLength(0);
    expect((await screen.findAllByText('Possible duplicate')).length).toBeGreaterThan(0);
    expect(await commitButton(0)).toBeDisabled();
    expect(
      secondServer
        .callsOf('get', `${batchPath}/rows`)
        .filter((call) => (call.options.query as { status?: string }).status !== 'ERROR'),
    ).toHaveLength(2);
  });

  it('routes one file at a time and lets the recognised file commit independently', async () => {
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({
        outcome: 'BATCH_CREATED',
        batch: syntheticBatch({ sourceFileName: 'recognised.csv' }),
      }),
      syntheticRouting({ outcome: 'NO_TEMPLATE' }),
    ];
    let release = () => {};
    const firstRead = new Promise<void>((resolve) => {
      release = resolve;
    });
    const uploads = jest.mocked(typedApi.upload);
    let rejectScan = () => {};
    const scan = new Promise<never>((_resolve, reject) => {
      rejectScan = () => reject(problem('IMPORT_PDF_NO_TEXT', 422));
    });
    uploads
      .mockImplementationOnce((async (path, options) => {
        await firstRead;
        return fake.upload(path, { ...options, signal: options.signal ?? undefined });
      }) as typeof typedApi.upload)
      .mockImplementationOnce(fake.upload as never)
      .mockImplementationOnce(() => scan);

    await mountQueue('recognised.csv', 'unknown.csv', 'scanned.pdf');
    expect(DocumentPicker.getDocumentAsync).toHaveBeenCalledWith(
      expect.objectContaining({ multiple: true }),
    );
    expect(uploads).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('Waiting to be read')).toHaveLength(2);
    await act(async () => release());

    expect(await screen.findByText('Reading')).toBeTruthy();
    expect(screen.getByText('Needs format')).toBeTruthy();
    expect(screen.getByText('Recognised')).toBeTruthy();
    expect(uploads).toHaveBeenCalledTimes(3);
    await fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    const commit = await commitButton(41);
    await waitFor(() => expect(commit).toBeEnabled());
    await fireEvent.press(commit);
    expect(await screen.findByText('41 transactions imported into DKB account.')).toBeTruthy();
    expect(
      fake.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/commit'),
    ).toHaveLength(1);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Back to files' })[0]);
    expect(screen.getByText('Imported')).toBeTruthy();
    await act(async () => rejectScan());
    expect(await screen.findByText(en['import.card.scanned'])).toBeTruthy();
    expect(screen.getByText('unknown.csv')).toBeTruthy();
    expect(screen.getByText('scanned.pdf')).toBeTruthy();
  });

  it('discards only the file whose Remove was pressed and can continue using the queue', async () => {
    const fake = reviewFixture();
    fake.uploadAnswer = syntheticBatch({ sourceFileName: 'discard-me.csv' });
    await mountQueue('discard-me.csv');
    await screen.findByRole('button', { name: 'Review' });
    // #833 item 13: Remove on a recognised card asks, then discards its open batch.
    await fireEvent.press(screen.getByRole('button', { name: en['import.card.remove'] }));
    expect(
      fake.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/discard'),
    ).toHaveLength(0);
    await fireEvent.press(screen.getByRole('button', { name: en['statement.discard'] }));
    await waitFor(() => expect(screen.queryByText('discard-me.csv')).toBeNull());
    expect(
      fake.callsOf('post', '/api/v1/accounts/{accountId}/imports/{batchId}/discard'),
    ).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Choose files' })).toBeEnabled();
  });

  it('requires a successful mapped dry run before saving and reads the file with that workspace format', async () => {
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({ outcome: 'NO_TEMPLATE' }),
      syntheticRouting({
        outcome: 'CHOOSE_ACCOUNT',
        accountCandidates: [card({ accountId: 'a-1', accountName: 'Giro' })],
      }),
    ];
    fake.uploadAnswer = syntheticBatch({
      sourceFileName: 'unknown.csv',
      templateId: 't-workspace',
    });
    const preview = {
      headerColumns: ['Datum', 'Betrag'],
      parsedRowCount: 1,
      errorRowCount: 0,
      skippedRowCount: 0,
      rows: [{ rawData: { Datum: '2026-11-08', Betrag: '-12.50' } }],
    };
    const uploads = jest.mocked(typedApi.upload);
    uploads.mockImplementation((async (path, options) =>
      path === '/api/v1/import-templates/test'
        ? preview
        : fake.upload(path, {
            ...options,
            signal: options.signal ?? undefined,
          })) as typeof typedApi.upload);
    jest.mocked(typedApi.post).mockResolvedValueOnce({ id: 't-workspace' } as never);

    await mountQueue('unknown.csv');
    await fireEvent.press(await screen.findByRole('button', { name: 'Choose format' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Map columns' }));
    expect(await screen.findByText('2026-11-08')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: en['import.mapping.testFirst'] }));
    expect(screen.getByText(/Map the required fields/)).toBeTruthy();
    expect(
      uploads.mock.calls.filter(([path]) => path === '/api/v1/import-templates/test'),
    ).toHaveLength(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Datum: Booking date *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Betrag: Amount (signed) *' }));
    await fireEvent.changeText(screen.getByLabelText('Name of the format'), 'Workspace CSV');
    await fireEvent.press(screen.getByRole('button', { name: en['import.mapping.testFirst'] }));
    expect(await screen.findByText('Preview: 1 row read · 0 errors · 0 skipped')).toBeTruthy();
    // #833 item 5: once tested, the preview line offers "Test again" inside it.
    expect(screen.getByRole('button', { name: 'Test again' })).toBeTruthy();
    fake.failNext('upload', '/api/v1/imports', new NetworkError('dropped response'));
    jest.mocked(supportsUploadReplay).mockReturnValue(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Save and read file' }));
    expect(await screen.findByText(en['statement.error.uploadConnection'])).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Read file again' }));
    expect(
      jest.mocked(typedApi.post).mock.calls.filter(([path]) => path === '/api/v1/import-templates'),
    ).toHaveLength(1);

    expect(typedApi.post).toHaveBeenCalledWith(
      '/api/v1/import-templates',
      expect.objectContaining({
        body: expect.objectContaining({
          name: 'Workspace CSV',
          headerColumns: ['Datum', 'Betrag'],
          columnMapping: { bookingDate: 'Datum', amount: 'Betrag' },
        }),
        idempotencyKey: expect.any(String),
      }),
    );
    const attempts = fake.callsOf('upload', '/api/v1/imports').slice(1);
    expect(attempts).toHaveLength(2);
    expect(attempts[1].options.query).toEqual({ templateId: 't-workspace' });
    expect(attempts[1].options.headers).toEqual(attempts[0].options.headers);
    await fireEvent.press(await screen.findByRole('radio', { name: 'DKB · Giro · •••• 5512' }));
    expect(fake.callsOf('upload', '/api/v1/accounts/{accountId}/imports')[0].options.query).toEqual(
      { templateId: 't-workspace' },
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Review' }));
    expect(await commitButton(41)).toBeTruthy();
  });

  it('keeps the mapping open with its saved format when the routing still needs a format', async () => {
    const fake = reviewFixture();
    fake.routeAnswers = [
      syntheticRouting({ outcome: 'NO_TEMPLATE' }),
      syntheticRouting({ outcome: 'NO_TEMPLATE' }),
    ];
    const preview = {
      headerColumns: ['Datum', 'Betrag'],
      parsedRowCount: 1,
      errorRowCount: 0,
      skippedRowCount: 0,
      rows: [{ rawData: { Datum: '2026-11-08', Betrag: '-12.50' } }],
    };
    jest.mocked(typedApi.upload).mockImplementation((async (path, options) =>
      path === '/api/v1/import-templates/test'
        ? preview
        : fake.upload(path, {
            ...options,
            signal: options.signal ?? undefined,
          })) as typeof typedApi.upload);
    jest.mocked(typedApi.post).mockResolvedValueOnce({ id: 't-workspace' } as never);

    await mountQueue('unknown.csv');
    await fireEvent.press(await screen.findByRole('button', { name: 'Choose format' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Map columns' }));
    await screen.findByText('2026-11-08');
    await fireEvent.press(screen.getByRole('button', { name: 'Datum: Booking date *' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Betrag: Amount (signed) *' }));
    await fireEvent.changeText(screen.getByLabelText('Name of the format'), 'Workspace CSV');
    await fireEvent.press(screen.getByRole('button', { name: en['import.mapping.testFirst'] }));
    await screen.findByText('Preview: 1 row read · 0 errors · 0 skipped');
    await fireEvent.press(screen.getByRole('button', { name: 'Save and read file' }));

    // Not read: the panel stays, and reading again reuses the saved format.
    expect(await screen.findByRole('button', { name: 'Read file again' })).toBeTruthy();
    expect(
      jest.mocked(typedApi.post).mock.calls.filter(([path]) => path === '/api/v1/import-templates'),
    ).toHaveLength(1);
    expect(fake.callsOf('upload', '/api/v1/imports')[1].options.query).toEqual({
      templateId: 't-workspace',
    });
  });

  it('shows Remove and why an unknown PDF cannot be read without opening the format choice', async () => {
    const fake = reviewFixture();
    fake.routeAnswers = [syntheticRouting({ outcome: 'NO_TEMPLATE' })];
    await mountQueue('scanned.pdf');

    expect(await screen.findByText("We can't read this file yet.")).toBeTruthy();
    expect(screen.getByRole('button', { name: en['import.card.remove'] })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Choose format' })).toBeNull();
  });

  it('leaves without asking when no file holds an open import or waits to be read', async () => {
    const fake = reviewFixture();
    fake.routeAnswers = [syntheticRouting({ outcome: 'NO_TEMPLATE' })];
    const { onExit } = await mountQueue('scanned.pdf');
    await screen.findByText('Needs format');

    await pressHeaderClose();

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(en['import.queue.discardTitle'])).toBeNull();
  });
});

describe('#833 review fixes (#853)', () => {
  const preview = {
    headerColumns: ['Datum', 'Betrag'],
    parsedRowCount: 1,
    errorRowCount: 0,
    skippedRowCount: 0,
    rows: [{ rawData: { Datum: '2026-11-08', Betrag: '-12.50' } }],
  };

  it('on a phone, × and the system back wait for a running test, then go back to the files', async () => {
    const fake = reviewFixture();
    fake.routeAnswers = [syntheticRouting({ outcome: 'NO_TEMPLATE' })];
    let answer: (value: typeof preview) => void = () => {};
    jest.mocked(typedApi.upload).mockImplementation((async (path, options) =>
      path === '/api/v1/import-templates/test'
        ? new Promise((resolve) => {
            answer = resolve as never;
          })
        : fake.upload(path, {
            ...options,
            signal: options.signal ?? undefined,
          })) as typeof typedApi.upload);

    await mountQueue('unknown.csv');
    await fireEvent.press(await screen.findByRole('button', { name: 'Choose format' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Map columns' }));
    // The first dry run is still running: × is greyed out and does nothing.
    await waitFor(() => expect(mockCloseDisabled).toBe(true));
    await pressHeaderClose();
    await act(async () => mockStepBack?.());
    expect(screen.queryByRole('button', { name: 'Choose format' })).toBeNull();

    await act(async () => answer(preview));
    expect(await screen.findByText('2026-11-08')).toBeTruthy();
    await waitFor(() => expect(mockCloseDisabled).toBe(false));
    // The system back (Android back, iOS swipe) goes where × goes: back to the files.
    expect(mockStepBack).toBeDefined();
    await act(async () => mockStepBack?.());
    expect(await screen.findByRole('button', { name: 'Choose format' })).toBeTruthy();
    expect(screen.queryByText('2026-11-08')).toBeNull();
    expect(mockStepBack).toBeUndefined();

    // × does the same, and the card is back to its plain "Choose format" state.
    await fireEvent.press(screen.getByRole('button', { name: 'Choose format' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Map columns' }));
    await act(async () => answer(preview));
    expect(await screen.findByText('2026-11-08')).toBeTruthy();
    await pressHeaderClose();
    expect(await screen.findByRole('button', { name: 'Choose format' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: en['import.card.map'] })).toBeNull();
  });

  it('offers Change on the card of a holdings statement, which has no review', async () => {
    listedAccounts('a-1', 'a-2');
    pickFile();
    const holdings = { holdings: {} as Batch['holdings'] };
    const fake = reviewFixture(holdings);
    fake.routeAnswers = [
      syntheticRouting({ outcome: 'BATCH_CREATED', batch: syntheticBatch(holdings) }),
    ];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    await fireEvent.press(await screen.findByRole('button', { name: en['import.card.change'] }));
    expect(screen.getByText(en['import.card.changeTitle'])).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'DKB · Account a-2' })).toBeTruthy();
  });

  it('keeps Change in the review heading only, for a recognised file with a review', async () => {
    listedAccounts('a-1', 'a-2');
    pickFile();
    const fake = reviewFixture();
    fake.routeAnswers = [syntheticRouting({ outcome: 'BATCH_CREATED', batch: syntheticBatch() })];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));

    expect(await screen.findByText('Recognised')).toBeTruthy();
    expect(screen.queryByRole('button', { name: en['import.card.change'] })).toBeNull();
  });

  it('in the phone queue, shows the card again when the upload after a change of account is cancelled', async () => {
    listedAccounts('a-1', 'a-2');
    const { routing } = serveQueue(syntheticBatch({ id: 'one', sourceFileName: 'one.csv' }));
    await mountQueue('one.csv');
    await openChangeFromReview();
    routing.hangUploads = true;
    await fireEvent.press(screen.getByRole('radio', { name: 'DKB · Account a-2' }));

    // The batch is discarded and the file read again: the card with "Cancel upload" is on screen.
    await fireEvent.press(await screen.findByRole('button', { name: 'Cancel upload' }));
    expect(await screen.findByText('Needs account')).toBeTruthy();
    expect(screen.getByText('Choose the account')).toBeTruthy();
    expect(screen.getByText('one.csv')).toBeTruthy();
  });

  it('offers no Remove on a single file whose import is done', async () => {
    pickFile();
    const fake = reviewFixture();
    fake.routeAnswers = [syntheticRouting({ outcome: 'BATCH_CREATED', batch: syntheticBatch() })];
    await mount({ accountId: undefined });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose file' }));
    expect(await screen.findByRole('button', { name: en['import.card.remove'] })).toBeTruthy();

    await fireEvent.press(await screen.findByRole('button', { name: 'Review' }));
    await fireEvent.press(await commitButton(41));
    await fireEvent.press(await screen.findByRole('button', { name: en['import.backToFile'] }));
    expect(await screen.findByText('synthetic-dkb.csv')).toBeTruthy();
    expect(screen.queryByRole('button', { name: en['import.card.remove'] })).toBeNull();
  });

  it('loads the next page by itself when an "All" page holds only failed rows', async () => {
    const rows = [
      ...Array.from({ length: 50 }, (_, i) =>
        syntheticRow(i + 1, 'ERROR', {
          error: { code: 'IMPORT_ROW_DATE_UNPARSEABLE', message: 'The date cannot be read.' },
        } as Partial<ImportRow>),
      ),
      syntheticRow(51, 'PARSED'),
    ];
    reviewFixture(
      {
        counts: {
          ...syntheticBatch().counts,
          total: 51,
          newRows: 1,
          duplicates: 0,
          errors: 50,
          included: 1,
        },
      },
      rows,
    );
    await mount({ initialBatchId: 'b-1' });

    expect(await screen.findByText('Synthetic shop 51')).toBeTruthy();
    expect(listRowCalls().map((call) => (call.options.query as { page?: number }).page)).toEqual([
      0, 1,
    ]);
    expect(screen.queryByRole('button', { name: 'Load more rows' })).toBeNull();
  });
});
