// The native stack keeps earlier screens mounted: these run the real router (US-01-20).
import { router, useRouter } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { useState } from 'react';
import { Alert, Button, Text } from 'react-native';

import type { Identity } from '@/features/auth/session';
import { withIntl } from '@/i18n/test-utils';

import { AppShell } from './app-shell';
import { leaveScreen } from './leave';
import { ModalFormScreen, useFormClose } from './modal-form-screen';
import { dismissToast, showToast } from './toast';
import { useDraftGuard } from './use-draft-guard';
import { useSignOut } from './use-sign-out';

jest.mock('@/global.css', () => ({}));
jest.mock('@/features/overview-name/setup-gate', () => ({
  OverviewSetupGate: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
}));
jest.mock('expo-screen-capture', () => ({
  enableAppSwitcherProtectionAsync: jest.fn(async () => {}),
  disableAppSwitcherProtectionAsync: jest.fn(async () => {}),
  preventScreenCaptureAsync: jest.fn(async () => {}),
  allowScreenCaptureAsync: jest.fn(async () => {}),
}));
jest.mock('@/features/auth/session', () => ({
  ...jest.requireActual('@/features/auth/session'),
  signOut: jest.fn(async () => {}),
}));

const MEMBER: Identity = { userId: 'm', role: 'STANDARD_USER', language: 'EN', sessionId: 's1' };

function Settings() {
  const signOut = useSignOut();
  return <Button title="Sign out" onPress={() => void signOut()} />;
}

function Form() {
  const nav = useRouter();
  const { onDraft, leave } = useDraftGuard();
  const [typed, setTyped] = useState(false);
  return (
    <ModalFormScreen title="Form">
      <Text>{typed ? 'typed' : 'empty'}</Text>
      <Button
        title="Type"
        onPress={() => {
          setTyped(true);
          onDraft('unsaved');
        }}
      />
      <Button title="Save" onPress={() => onDraft('saving')} />
      <Button title="Finish" onPress={() => leave(() => leaveScreen(nav))} />
    </ModalFormScreen>
  );
}

/** An import keeps × for itself: it asks before an open batch is discarded (#755). */
function ImportForm() {
  const [asked, setAsked] = useState(false);
  return (
    <ModalFormScreen kind="import" title="Import">
      <ImportBody onClose={() => setAsked(true)} />
      <Text>{asked ? 'asked' : 'Import form'}</Text>
    </ModalFormScreen>
  );
}
function ImportBody({ onClose }: { onClose: () => void }) {
  useFormClose(onClose);
  return null;
}

function renderApp(initialUrl = '/overview') {
  return renderRouter(
    {
      _layout: () => withIntl(<AppShell identity={MEMBER} />),
      overview: () => <Text>Overview screen</Text>,
      'overview/[portfolioId]': () => null,
      investments: () => null,
      more: () => null,
      settings: Settings,
      'accounts/[accountId]/index': () => null,
      'imports/new': ImportForm,
      'portfolios/new': Form,
    },
    { initialUrl },
  );
}

const go = (action: () => void) => act(async () => action());

afterEach(async () => {
  await act(async () => dismissToast());
  jest.restoreAllMocks();
});

it('keeps at most the home tab below another tab', async () => {
  const view = await renderApp('/accounts/acc-1');
  for (const name of ['Investments', 'Overview', 'Investments', 'More', 'Investments']) {
    await fireEvent.press(screen.getByRole('tab', { name }));
  }
  expect(view.getPathname()).toBe('/investments');
  await go(() => router.back());
  expect(view.getPathname()).toBe('/overview');
  expect(router.canGoBack()).toBe(false);
});

it('leaves no screen of the previous member below Overview after signing out', async () => {
  const view = await renderApp();
  await go(() => router.push('/overview/p-1'));
  await go(() => router.push('/accounts/acc-1'));
  await go(() => router.push('/settings'));
  await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));
  expect(view.getPathname()).toBe('/overview');
  expect(router.canGoBack()).toBe(false);
});

it('closes a form opened from an import onto that import', async () => {
  const view = await renderApp();
  await go(() => router.push('/imports/new'));
  await go(() => router.push('/portfolios/new'));
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(view.getPathname()).toBe('/imports/new');
});

it('asks before unsaved input is lost, and keeps the form open while it saves', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const view = await renderApp();
  await go(() => router.push('/portfolios/new'));

  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await go(() => router.back());
  expect(alert).not.toHaveBeenCalled();
  expect(view.getPathname()).toBe('/portfolios/new');

  await fireEvent.press(screen.getByRole('button', { name: 'Type' }));
  await go(() => router.back());
  expect(view.getPathname()).toBe('/portfolios/new');
  expect(screen.getByText('typed')).toBeTruthy();

  // Android: system back closes the question and keeps the form.
  expect(alert.mock.calls[0][3]).toEqual({ cancelable: true });
  const discard = alert.mock.calls[0][2]?.find((button) => button.style === 'destructive');
  await go(() => discard?.onPress?.());
  expect(view.getPathname()).toBe('/overview');
});

it('closes a finished form without asking', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  const view = await renderApp();
  await go(() => router.push('/portfolios/new'));
  await fireEvent.press(screen.getByRole('button', { name: 'Type' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Finish' }));
  expect(view.getPathname()).toBe('/overview');
  expect(alert).not.toHaveBeenCalled();
});

it('shows a toast once, inside the form that covers the shell', async () => {
  await renderApp();
  await go(() => router.push('/portfolios/new'));
  await go(() => showToast('addAccount.added'));
  expect(screen.getAllByTestId('toast')).toHaveLength(1);
});

it('shows no eye control in a form; hiding amounts still applies inside (PO 2026-12-05)', async () => {
  await renderApp();
  await go(() => router.push('/portfolios/new'));
  expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Hide amounts|Show amounts/ })).toBeNull();
});

it('lets the form decide what × does (#755)', async () => {
  const view = await renderApp();
  await go(() => router.push('/imports/new'));
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(screen.getByText('asked')).toBeTruthy();
  expect(view.getPathname()).toBe('/imports/new');
});
