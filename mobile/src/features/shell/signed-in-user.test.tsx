import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import type { Identity } from '@/features/auth/session';
import { renderWithIntl } from '@/i18n/test-utils';

import { ShellIdentityContext } from './shell-identity';
import { SignedInUser, userInitials } from './signed-in-user';

jest.mock('@/global.css', () => ({}));

const MEMBER: Identity = {
  userId: 'm',
  role: 'STANDARD_USER',
  language: 'EN',
  sessionId: 's1',
  email: 'anna@example.ch',
  displayName: 'Anna Meier',
};

const renderUser = (identity: Identity | null, placement: 'sidebar' | 'card' = 'sidebar') =>
  renderWithIntl(
    <ShellIdentityContext.Provider value={identity}>
      <SignedInUser placement={placement} />
    </ShellIdentityContext.Provider>,
  );

describe('userInitials', () => {
  it.each([
    ['Anna Meier', 'anna@example.ch', 'AM'],
    ['Anna Maria Meier', 'anna@example.ch', 'AM'],
    ['anna.meier', 'anna.meier@example.ch', 'AM'],
    ['  élodie ', 'e@example.ch', 'É'],
    [null, 'admin@example.ch', 'A'],
    [undefined, 'ben_hug@example.ch', 'BH'],
    ['   ', 'ben@example.ch', 'B'],
  ])('%s, %s → %s', (name, email, initials) => {
    expect(userInitials(name, email)).toBe(initials);
  });
});

describe('SignedInUser (#760)', () => {
  it.each(['sidebar', 'card'] as const)('shows initials, name and e-mail (%s)', async (place) => {
    await renderUser(MEMBER, place);

    expect(screen.getByText('Anna Meier')).toBeTruthy();
    expect(screen.getByText('anna@example.ch')).toBeTruthy();
    // The initials repeat the name, so only sighted members get them.
    expect(screen.queryByText('AM')).toBeNull();
    expect(screen.getByText('AM', { includeHiddenElements: true })).toBeTruthy();
  });

  it('shows only the e-mail of an administrator', async () => {
    await renderUser({ ...MEMBER, role: 'SYSTEM_ADMINISTRATOR', displayName: null });

    expect(screen.getAllByText(/./)).toHaveLength(1);
    expect(screen.getByText('anna@example.ch')).toBeTruthy();
  });

  it('shortens long values to one line inside the available width', async () => {
    const long = 'a'.repeat(120);
    await renderUser({ ...MEMBER, displayName: long, email: `${long}@example.ch` });

    for (const text of [long, `${long}@example.ch`]) {
      const line = screen.getByText(text);
      expect(line.props.numberOfLines).toBe(1);
      expect(StyleSheet.flatten(line.parent?.props.style)).toMatchObject({ flex: 1, minWidth: 0 });
    }
  });

  it('shows nothing before the identity is known or when the server sends no e-mail', async () => {
    const view = await renderUser(null);
    expect(view.toJSON()).toBeNull();

    // A server older than the app leaves both fields out.
    const { email: _email, displayName: _name, ...older } = MEMBER;
    const old = await renderUser(older as Identity, 'card');
    expect(old.toJSON()).toBeNull();
  });
});
