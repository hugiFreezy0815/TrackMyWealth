// Settings route (M13/W09): the Hide amounts switch and sign-out. Lives outside src/app, where
// expo-router would treat a test file as a route.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { onlineManager } from '@tanstack/react-query';

import SettingsRoute from '@/app/(tabs)/(overview,investments,more,reference-data)/settings';
import { signOut } from '@/features/auth/session';
import { replaceDocument } from '@/features/auth/web-document';
import { amountsHidden, setAmountsHidden } from '@/features/privacy/amount-visibility';
import { withIntl } from '@/i18n/test-utils';
import { inTabs } from '@/features/shell/route-test-utils';
import { ShellIdentityContext } from '@/features/shell/shell-identity';

jest.mock('@/global.css', () => ({}));
jest.mock('@/features/overview-name/settings-row', () => ({
  OverviewNameRow: () => null,
  OverviewNameCard: () => null,
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
}));
jest.mock('@/features/auth/session', () => ({ signOut: jest.fn(async () => {}) }));
jest.mock('@/features/auth/web-document', () => ({ replaceDocument: jest.fn() }));

const routes = {
  _layout: () => withIntl(<SettingsRoute />),
  settings: () => null,
  overview: () => null,
  'accounts/[accountId]/index': () => null,
  'imports/new': () => null,
};

beforeEach(async () => {
  onlineManager.setOnline(true);
  jest.mocked(signOut).mockClear();
  await setAmountsHidden(false);
});

describe('Settings', () => {
  it('turns Hide amounts on for every screen', async () => {
    await renderRouter(inTabs(routes), { initialUrl: '/settings' });

    await fireEvent(screen.getByRole('switch', { name: 'Hide amounts' }), 'valueChange', true);

    expect(amountsHidden()).toBe(true);
    expect(screen.getByRole('switch', { name: 'Hide amounts' }).props.value).toBe(true);
  });

  it('leaves the previous member screen when signing out', async () => {
    const view = await renderRouter(inTabs(routes), { initialUrl: '/accounts/acc-1' });

    await fireEvent.press(screen.getByRole('button', { name: 'Sign out' }));

    expect(signOut).toHaveBeenCalledTimes(1);
    // The next person signing in on this device starts on Overview, not on that account.
    expect(view.getPathname()).toBe('/overview');
    // Only after the session is cleared: a fresh web document keeps nothing in memory.
    expect(replaceDocument).toHaveBeenCalledWith('/overview');
    expect(jest.mocked(replaceDocument).mock.invocationCallOrder[0]).toBeGreaterThan(
      jest.mocked(signOut).mock.invocationCallOrder[0],
    );
  });

  it('groups the settings as in M13 and opens the statement import', async () => {
    const view = await renderRouter(routes, { initialUrl: '/settings' });

    for (const group of ['Data', 'Preferences', 'Privacy']) {
      expect(screen.getByRole('header', { name: group })).toBeTruthy();
    }
    await fireEvent.press(screen.getByRole('link', { name: 'Import statement' }));

    expect(view.getPathname()).toBe('/imports/new');
  });

  it('says why the statement import waits while offline', async () => {
    onlineManager.setOnline(false);
    const view = await renderRouter(routes, { initialUrl: '/settings' });

    const row = screen.getByRole('link', { name: 'Import statement' });
    expect(row).toBeDisabled();
    expect(row.props.accessibilityHint).toBe('Connect to the internet to import a statement.');
    await fireEvent.press(row);

    expect(view.getPathname()).toBe('/settings');
  });

  it('shows who is signed in at the top of More, without an action (#760)', async () => {
    const identity = {
      userId: 'm',
      role: 'STANDARD_USER',
      language: 'EN',
      sessionId: 's1',
      email: 'anna@example.ch',
      displayName: 'Anna Meier',
    };
    await renderRouter(
      {
        ...routes,
        _layout: () =>
          withIntl(
            <ShellIdentityContext.Provider value={identity}>
              <SettingsRoute />
            </ShellIdentityContext.Provider>,
          ),
      },
      { initialUrl: '/settings' },
    );

    expect(screen.getByText('anna@example.ch')).toBeTruthy();
    const text = JSON.stringify(screen.toJSON());
    expect(text.indexOf('Anna Meier')).toBeLessThan(text.indexOf('Import statement'));
    // No profile screen exists yet, so the card opens nothing.
    for (const role of ['button', 'link'] as const) {
      expect(screen.queryByRole(role, { name: /Anna Meier/ })).toBeNull();
    }
  });
});
