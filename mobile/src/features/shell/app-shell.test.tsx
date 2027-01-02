import { onlineManager } from '@tanstack/react-query';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Button, Platform, Text, useWindowDimensions } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';

import type { Identity } from '@/features/auth/session';
import { inTabs } from '@/features/shell/route-test-utils';
import { tabPath, useAppRouter } from '@/features/shell/tab-routes';
import { withIntl } from '@/i18n/test-utils';

import { AppShell } from './app-shell';
import { ShellScreen, UnavailableScreen } from './screen';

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
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const MEMBER: Identity = {
  userId: 'm',
  role: 'STANDARD_USER',
  language: 'EN',
  sessionId: 's1',
  email: 'anna@example.ch',
  displayName: 'Anna Meier',
};
const ADMIN: Identity = {
  userId: 'a',
  role: 'SYSTEM_ADMINISTRATOR',
  language: 'EN',
  sessionId: 's2',
  email: 'admin@example.ch',
  displayName: null,
};
const ORIGINAL_OS = Platform.OS;

function viewport(width: number, os: typeof Platform.OS = 'ios') {
  Platform.OS = os;
  jest.mocked(useWindowDimensions).mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });
}

/** The system tab bar's tabs (ADR 0010): native views, so the tree has their titles, not roles. */
function systemTabs(): string[] {
  const titles: string[] = [];
  const visit = (node: ReturnType<typeof screen.toJSON>): void => {
    if (!node) return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (typeof node === 'object' && 'type' in node) {
      if (/^RNSTabsScreen/.test(node.type)) titles.push(String(node.props.title));
      node.children?.forEach((child) => typeof child === 'object' && visit(child));
    }
  };
  visit(screen.toJSON());
  return titles;
}

/** The native tab the focused screen is in, e.g. `(investments)`. */
const currentTab = (view: { getSegments: () => string[] }) => view.getSegments()[1];

function PortfolioRoute() {
  const router = useAppRouter();
  return <Button title="Open account" onPress={() => router.push('/accounts/acc-1')} />;
}

function InvestmentsRoute() {
  const router = useAppRouter();
  return <Button title="Open depot" onPress={() => router.push('/accounts/acc-1')} />;
}

function AccountRoute() {
  const router = useAppRouter();
  return <Button title="Back to portfolio" onPress={() => router.back()} />;
}

function renderShell(identity: Identity | null = MEMBER, initialUrl = '/overview') {
  return renderRouter(
    inTabs({
      _layout: () => withIntl(<AppShell identity={identity} />),
      overview: () => <ShellScreen title="Overview screen">{null}</ShellScreen>,
      investments: () => null,
      more: () => null,
      settings: () => null,
      'reference-data': () => null,
      'accounts/[accountId]/index': UnavailableScreen,
    }),
    // Native opens a link in its tab, as `+native-intent` does.
    { initialUrl: Platform.OS === 'web' ? initialUrl : tabPath(initialUrl, null) },
  );
}

afterEach(() => {
  Platform.OS = ORIGINAL_OS;
  onlineManager.setOnline(true);
  jest.clearAllMocks();
});

describe('AppShell navigation per device (US-01-13)', () => {
  it('shows the system tab bar with Overview, Investments and More on a phone', async () => {
    viewport(390);
    const view = await renderShell();

    expect(systemTabs()).toEqual(['Overview', 'Investments', 'More']);
    expect(currentTab(view)).toBe('(overview)');
    // The shell draws no tab row of its own on native.
    expect(screen.queryByLabelText('Main navigation')).toBeNull();
    expect(screen.queryByTestId('shell-sidebar')).toBeNull();
  });

  it('keeps the phone layout on a 600–1023 px tablet', async () => {
    viewport(800);
    await renderShell();

    expect(systemTabs()).toHaveLength(3);
    expect(screen.queryByTestId('shell-sidebar')).toBeNull();
  });

  it('shows a bottom row of links on a phone-width browser', async () => {
    viewport(390, 'web');
    const view = await renderShell();

    const nav = screen.getByLabelText('Main navigation');
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.props.accessibilityLabel)).toEqual([
      'Overview',
      'Investments',
      'More',
    ]);
    expect(links[0].props['aria-current']).toBe('page');
    expect(systemTabs()).toEqual([]);

    await fireEvent.press(links[2]);
    expect(view.getPathname()).toBe('/more');
  });

  it('shows a 248 px sidebar with Overview, Investments and Settings in a 1280 px browser', async () => {
    viewport(1280, 'web');
    await renderShell();

    const sidebar = screen.getByTestId('shell-sidebar');
    expect(sidebar).toHaveStyle({ width: 248 });
    // A grouping landmark is not an accessibility element itself, so it is found by its name.
    const nav = within(sidebar).getByLabelText('Main navigation');
    expect(nav.props.role).toBe('navigation');
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.props.accessibilityLabel)).toEqual([
      'Overview',
      'Investments',
      'Settings',
    ]);
    expect(links[0].props['aria-current']).toBe('page');
    expect(links[1].props['aria-current']).toBeUndefined();
    for (const link of links) {
      expect(link.props['aria-selected']).toBeUndefined();
      expect(link).not.toBeSelected();
    }
  });

  it('shows who is signed in below Settings, outside the navigation (#760)', async () => {
    viewport(1280, 'web');
    await renderShell();

    const sidebar = screen.getByTestId('shell-sidebar');
    expect(within(sidebar).getByText('Anna Meier')).toBeTruthy();
    expect(within(sidebar).getByText('anna@example.ch')).toBeTruthy();
    const nav = within(sidebar).getByLabelText('Main navigation');
    expect(within(nav).queryByText('Anna Meier')).toBeNull();
    const text = JSON.stringify(screen.toJSON());
    expect(text.indexOf('Anna Meier')).toBeGreaterThan(text.lastIndexOf('Settings'));
  });

  it('keeps the name out of the phone navigation', async () => {
    viewport(390, 'web');
    await renderShell();

    expect(screen.queryByTestId('signed-in-user')).toBeNull();
  });

  it('gives the administrator Reference data and no financial Overview', async () => {
    viewport(390);
    const view = await renderShell(ADMIN, '/reference-data');
    expect(systemTabs()).toEqual(['Reference data', 'More']);
    expect(currentTab(view)).toBe('(reference-data)');

    await renderShell(MEMBER);
    expect(systemTabs()).not.toContain('Reference data');
  });

  it("opens Overview for a member's link to the administrator's tab", async () => {
    viewport(390);
    const view = await renderShell(MEMBER, '/reference-data');

    expect(view.getSegments()).toEqual(['(tabs)', '(overview)', 'overview']);
    expect(screen.getByRole('header', { name: 'Overview screen' })).toBeTruthy();
  });

  it('keeps an account opened from Investments in that tab and goes back there', async () => {
    viewport(390);
    const view = await renderRouter(
      inTabs({
        _layout: () => withIntl(<AppShell identity={MEMBER} />),
        investments: InvestmentsRoute,
        'accounts/[accountId]/index': AccountRoute,
      }),
      { initialUrl: tabPath('/investments', null) },
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Open depot' }));
    expect(view.getPathname()).toBe('/accounts/acc-1');
    expect(currentTab(view)).toBe('(investments)');

    await fireEvent.press(screen.getByRole('button', { name: 'Back to portfolio' }));
    expect(view.getPathname()).toBe('/investments');
    expect(currentTab(view)).toBe('(investments)');
  });

  it('pops an account to its source portfolio on native', async () => {
    viewport(390);
    const view = await renderRouter(
      inTabs({
        _layout: () => withIntl(<AppShell identity={MEMBER} />),
        overview: () => null,
        'overview/[portfolioId]': PortfolioRoute,
        'accounts/[accountId]/index': AccountRoute,
      }),
      { initialUrl: tabPath('/overview/p-1', null) },
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Open account' }));
    expect(view.getPathname()).toBe('/accounts/acc-1');
    expect(currentTab(view)).toBe('(overview)');
    await fireEvent.press(screen.getByRole('button', { name: 'Back to portfolio' }));
    expect(view.getPathname()).toBe('/overview/p-1');
  });

  it.each(['ios', 'web'] as const)('shows the correct navigation on an import (%s)', async (os) => {
    viewport(390, os);
    const view = await renderRouter(
      inTabs({
        _layout: () => withIntl(<AppShell identity={MEMBER} />),
        overview: () => null,
        'imports/new': () => <Text>Import form</Text>,
      }),
      { initialUrl: '/imports/new' },
    );

    expect(screen.getByText('Import form')).toBeTruthy();
    if (os === 'ios') {
      // A form is a modal above the tabs, so it has no tab bar.
      expect(view.getSegments()).toEqual(['imports', 'new']);
      expect(systemTabs()).toEqual([]);
    } else {
      // M32–M34: the phone web shows no bottom menu on the import either (#833 item 10).
      expect(screen.queryByRole('navigation')).toBeNull();
      expect(screen.queryByRole('link', { name: 'Overview' })).toBeNull();
    }
  });

  it('opens a deep link to a screen that is not built yet safely, without data', async () => {
    viewport(390);
    const view = await renderShell(MEMBER, '/accounts/acc-1');

    expect(view.getPathname()).toBe('/accounts/acc-1');
    expect(screen.getByText('This screen is not available yet')).toBeTruthy();
  });
});

describe('AppShell protections (FR-CLI-005, M24)', () => {
  it('shows the offline banner above every screen', async () => {
    viewport(390);
    onlineManager.setOnline(false);
    await renderShell(MEMBER, '/accounts/acc-1');

    expect(screen.getByRole('alert')).toHaveTextContent('You are offline. Showing saved data.');
  });

  it('protects the app switcher natively while signed in', async () => {
    viewport(390, 'ios');
    const view = await renderShell();
    expect(ScreenCapture.enableAppSwitcherProtectionAsync).toHaveBeenCalled();

    await view.unmount();
    expect(ScreenCapture.disableAppSwitcherProtectionAsync).toHaveBeenCalled();
  });
});
