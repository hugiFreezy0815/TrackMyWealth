// The global Import entry (#702): Overview and Investments open /imports/new from their header.
import { Slot } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import InvestmentsRoute from '@/app/(tabs)/(overview,investments,more,reference-data)/investments';
import OverviewRoute from '@/app/(tabs)/(overview,investments,more,reference-data)/overview';
import type { Identity } from '@/features/auth/session';
import { withIntl } from '@/i18n/test-utils';
import { inTabs } from '@/features/shell/route-test-utils';
import { tabPath } from '@/features/shell/tab-routes';

jest.mock('@/global.css', () => ({}));
// The screens have their own query tests; here only the route's wiring of the entry.
jest.mock('@/features/overview/overview-screen', () => ({
  // Overview renders the entry in its own header.
  OverviewScreen: ({ actions }: { actions?: unknown }) => actions ?? null,
}));
jest.mock('@/features/investments/investments-screen', () => {
  const React = require('react');
  const { GlobalImportAction } = jest.requireActual('@/features/statement-import/import-action');
  return {
    // Investments renders the entry itself in its shell header when the route hands onImport.
    InvestmentsScreen: ({ onImport }: { onImport?: () => void }) =>
      onImport ? React.createElement(GlobalImportAction, { onImport }) : null,
  };
});
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
}));
jest.mock('@/features/auth/session', () => ({
  ...jest.requireActual('@/features/auth/session'),
  sessionSnapshot: () => ({ signedIn: true, identity: MEMBER, mfaRequired: false }),
  subscribeSession: () => () => {},
}));

const MEMBER: Identity = {
  userId: 'm',
  role: 'STANDARD_USER',
  language: 'EN',
  sessionId: 's1',
  email: 'anna@example.ch',
  displayName: 'Anna Meier',
};

// One real screen per run: the native tabs keep every tab's first screen mounted.
const SCREENS = { overview: OverviewRoute, investments: InvestmentsRoute };

describe('global Import entry on the routes (#702)', () => {
  it.each(['overview', 'investments'] as const)('opens /imports/new from /%s', async (from) => {
    const routes = {
      _layout: () => withIntl(<Slot />),
      [from]: SCREENS[from],
      'imports/new': () => null,
    };
    // The app opens links in their tab (`+native-intent`).
    const view = await renderRouter(inTabs(routes), { initialUrl: tabPath('/' + from, null) });

    // Jest runs as iOS: the "+" menu (M03r) holds "Import statement".
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Import statement' }));

    expect(view.getPathname()).toBe('/imports/new');
  });
});
