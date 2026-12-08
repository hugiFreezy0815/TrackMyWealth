import { Platform, StyleSheet, TextInput } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { NetworkError } from '@/api/client';
import { saveServerUrl } from '@/api/server-url';
import { useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { withIntl } from '@/i18n/test-utils';

import { AuthScreen, hostOf } from './auth-screen';
import { cancelMfa, signIn, verifyMfa } from './session';

jest.mock('@/global.css', () => ({}));
jest.mock('./session', () => ({
  signIn: jest.fn(async () => {}),
  verifyMfa: jest.fn(async () => {}),
  cancelMfa: jest.fn(),
}));
jest.mock('@/api/server-url', () => {
  const actual = jest.requireActual('@/api/server-url');
  return {
    ...actual,
    saveServerUrl: jest.fn(async (input: string) => actual.normalizeServerUrl(input)),
  };
});
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/hooks/use-keyboard-overlap', () => ({
  ...jest.requireActual('@/hooks/use-keyboard-overlap'),
  useKeyboardOverlap: jest.fn(() => 0),
}));
const mockWindow = { width: 390, height: 844, scale: 2, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

describe('AuthScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWindow.width = 390;
  });
  afterEach(() => jest.restoreAllMocks());

  /** The saved server shows as a row; Change opens its address field (M22). */
  const changeServer = () =>
    fireEvent.press(screen.getByRole('button', { name: 'Change, Server' }));

  it('saves the chosen server before sending the credentials to it', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await changeServer();
    await fireEvent.changeText(
      screen.getByLabelText('Server address'),
      'https://wealth.example.com/',
    );
    await fireEvent.changeText(screen.getByLabelText('Email'), ' demo@example.com ');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'secret');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(signIn).toHaveBeenCalledWith('demo@example.com', 'secret'));
    expect(saveServerUrl).toHaveBeenCalledWith('https://wealth.example.com/');
    expect(jest.mocked(saveServerUrl).mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(signIn).mock.invocationCallOrder[0],
    );
  });

  it.each([
    ['Server address', 'Email'],
    ['Email', 'Password'],
  ])('moves focus from %s to %s when Return is pressed', async (from, to) => {
    // The React Native Jest preset defines focus() on the TextInput mock's prototype.
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    try {
      await render(withIntl(<AuthScreen mfaRequired={false} />));
      if (from === 'Server address') await changeServer();
      const field = screen.getByLabelText(from);

      expect(field.props.returnKeyType).toBe('next');
      // Keeps the keyboard open while focus moves on.
      expect(field.props.submitBehavior).toBe('submit');
      await fireEvent(field, 'submitEditing');

      await waitFor(() => expect(focus).toHaveBeenCalledTimes(1));
      expect(focus.mock.contexts[0]).toMatchObject({ props: { accessibilityLabel: to } });
      expect(signIn).not.toHaveBeenCalled();
    } finally {
      focus.mockRestore();
    }
  });

  it('submits the authenticator code on Return', async () => {
    await render(withIntl(<AuthScreen mfaRequired />));

    const code = screen.getByLabelText('Authenticator code');
    await fireEvent.changeText(code, '123456');
    await fireEvent(code, 'submitEditing');

    await waitFor(() => expect(verifyMfa).toHaveBeenCalledWith('123456'));
    expect(verifyMfa).toHaveBeenCalledTimes(1);
  });

  it('gives web a main landmark, a level-one heading and a valid password autocomplete', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    expect(screen.getByRole('header').props['aria-level']).toBe(1);
    expect(screen.getByLabelText('Password').props.autoComplete).toBe('current-password');
    // Password managers fill the pair on iOS too.
    expect(screen.getByLabelText('Email').props.textContentType).toBe('username');
    expect(screen.getByLabelText('Password').props.textContentType).toBe('password');
    const landmarks = JSON.stringify(screen.toJSON()).match(/"role":"main"/g);
    expect(landmarks).toHaveLength(1);
  });

  it('submits from Password on Return and ignores another Return while busy', async () => {
    let finishSignIn: (() => void) | undefined;
    jest.mocked(signIn).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishSignIn = resolve;
      }),
    );
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await fireEvent.changeText(screen.getByLabelText('Email'), 'demo@example.com');
    const password = screen.getByLabelText('Password');
    await fireEvent.changeText(password, 'secret');
    await fireEvent(password, 'submitEditing');
    await waitFor(() => expect(signIn).toHaveBeenCalledWith('demo@example.com', 'secret'));

    await fireEvent(password, 'submitEditing');

    expect(signIn).toHaveBeenCalledTimes(1);
    expect(saveServerUrl).toHaveBeenCalledTimes(1);
    finishSignIn?.();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).not.toBeBusy());
  });

  it('labels every field visibly, not only for screen readers', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />));
    await changeServer();

    for (const label of ['Server address', 'Email', 'Password']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it('never sends credentials to a server without HTTPS', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await changeServer();
    await fireEvent.changeText(
      screen.getByLabelText('Server address'),
      'http://wealth.example.com',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('The server must use https://');
    // Explained at the address field, as with "Use this server".
    expect(screen.getByLabelText('Server address').props.accessibilityHint).toBe(
      'The server must use https://',
    );
    expect(signIn).not.toHaveBeenCalled();
  });

  it('shows one generic message for any failed sign-in', async () => {
    jest.mocked(signIn).mockRejectedValueOnce(new Error('401'));
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Could not sign in/);
  });

  it('says when the server could not be reached instead of blaming the credentials', async () => {
    jest.mocked(signIn).mockRejectedValueOnce(new NetworkError('could not reach the server'));
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Could not reach the server/);
  });

  it('forgets the password once the server accepted it', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await fireEvent.changeText(screen.getByLabelText('Email'), 'demo@example.com');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'secret');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(screen.getByLabelText('Password').props.value).toBe(''));
  });

  it('keeps the password for another try when sign-in failed', async () => {
    jest.mocked(signIn).mockRejectedValueOnce(new Error('401'));
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await fireEvent.changeText(screen.getByLabelText('Password'), 'secret');
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    await screen.findByRole('alert');
    expect(screen.getByLabelText('Password').props.value).toBe('secret');
  });

  it('asks only for the authenticator code during MFA and goes back to sign-in (M23)', async () => {
    jest.mocked(verifyMfa).mockRejectedValueOnce(new Error('401'));
    await render(withIntl(<AuthScreen mfaRequired />));

    expect(screen.queryByLabelText('Password')).toBeNull();
    expect(screen.getByText('Enter your code')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Authenticator code'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Verify' }));
    await waitFor(() => expect(verifyMfa).toHaveBeenCalledWith('123456'));
    expect(await screen.findByRole('alert')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Back to sign-in' }));

    expect(cancelMfa).toHaveBeenCalled();
  });

  it('keeps only digits in the code and shows them in the six boxes (M23)', async () => {
    await render(withIntl(<AuthScreen mfaRequired />));

    const code = screen.getByLabelText('Authenticator code');
    expect(code.props.autoComplete).toBe('one-time-code');
    expect(code.props.textContentType).toBe('oneTimeCode');
    await fireEvent.changeText(code, '12 3-45678');

    expect(screen.getByLabelText('Authenticator code').props.value).toBe('123456');
    // The boxes only show the field's digits; screen readers meet the field itself.
    for (const digit of ['1', '2', '3', '4', '5', '6']) {
      expect(screen.getByText(digit, { includeHiddenElements: true })).toBeTruthy();
    }
  });

  it('waits for all six digits before Verify or Return sends the code (M23)', async () => {
    await render(withIntl(<AuthScreen mfaRequired />));

    const code = screen.getByLabelText('Authenticator code');
    await fireEvent.changeText(code, '123');
    const verify = screen.getByRole('button', { name: 'Verify' });
    expect(verify).toBeDisabled();
    expect(verify.props.accessibilityHint).toBe('Enter all 6 digits of the code.');
    await fireEvent(code, 'submitEditing');
    await fireEvent.press(verify);
    expect(verifyMfa).not.toHaveBeenCalled();

    await fireEvent.changeText(code, '123456');
    expect(screen.getByRole('button', { name: 'Verify' })).toBeEnabled();
  });

  it('lets the six boxes narrow on a 320 px screen and keeps each digit inside its box', async () => {
    await render(withIntl(<AuthScreen mfaRequired />));
    await fireEvent.changeText(screen.getByLabelText('Authenticator code'), '1');

    const boxes = screen.getAllByTestId('code-box', { includeHiddenElements: true });
    expect(boxes).toHaveLength(6);
    for (const box of boxes) {
      expect(StyleSheet.flatten(box.props.style)).toMatchObject({ flex: 1, maxWidth: 48 });
    }
    expect(screen.getByText('1', { includeHiddenElements: true }).props.maxFontSizeMultiplier).toBe(
      1.5,
    );
  });

  it('shows a saved server as a row and opens the address on Change (M22)', async () => {
    const { getApiBaseUrl, setApiBaseUrl } = jest.requireActual('@/api/client');
    const previous = getApiBaseUrl();
    setApiBaseUrl('https://wealth.example.com');
    try {
      await render(withIntl(<AuthScreen mfaRequired={false} />));

      expect(screen.getByText('wealth.example.com')).toBeTruthy();
      expect(screen.queryByLabelText('Server address')).toBeNull();

      await changeServer();
      await fireEvent.changeText(
        screen.getByLabelText('Server address'),
        'https://other.example.com',
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Use this server' }));

      await waitFor(() => expect(screen.getByText('other.example.com')).toBeTruthy());
      expect(saveServerUrl).toHaveBeenCalledWith('https://other.example.com');
      expect(signIn).not.toHaveBeenCalled();
    } finally {
      setApiBaseUrl(previous);
    }
  });

  it('says why an address cannot be used, at the field', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await changeServer();
    await fireEvent.changeText(
      screen.getByLabelText('Server address'),
      'http://wealth.example.com',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Use this server' }));

    expect(await screen.findByText('The server must use https://')).toBeTruthy();
    expect(screen.getByLabelText('Server address')).toBeTruthy();
  });

  it('explains a malformed server address in the member language', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />, 'de'));

    await fireEvent.press(screen.getByRole('button', { name: 'Ändern, Server' }));
    await fireEvent.changeText(screen.getByLabelText('Serveradresse'), 'not an address');
    await fireEvent.press(screen.getByRole('button', { name: 'Anmelden' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Gib die Serveradresse ein/);
    expect(signIn).not.toHaveBeenCalled();
  });

  it('renders every sign-in text from the German catalogue', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />, 'de'));

    for (const label of ['E-Mail', 'Passwort']) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    expect(screen.getByRole('header')).toHaveTextContent('Anmelden');
  });

  it('keeps the button name and announces its state while the request runs', async () => {
    jest.mocked(signIn).mockReturnValueOnce(new Promise(() => {}));
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));

    const button = screen.getByRole('button', { name: 'Sign in' });
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
  });

  it('puts sign-in beside the brand panel on the desktop web, without figures (W10)', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    mockWindow.width = 1440;
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    expect(screen.getByText('Read-only')).toBeTruthy();
    expect(screen.getByText('No data sold')).toBeTruthy();
    expect(screen.getByText('Self-host or cloud')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Sign in' }).props['aria-level']).toBe(1);
  });

  it.each([
    ['android', 16 + 300],
    ['ios', 16],
  ] as const)('keeps Sign in reachable above the keyboard on %s (#554)', async (os, padding) => {
    jest.replaceProperty(Platform, 'OS', os);
    // As the real hook: a 300 overlap while enabled, 0 while not (#812).
    jest
      .mocked(useKeyboardOverlap)
      .mockImplementation((_frame, _root, options) => (options?.enabled === false ? 0 : 300));
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    // Android: the measured overlap below the form; iOS: the keyboard frame pads instead.
    const scroll = screen.getByTestId('auth-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBe(padding);
    jest.mocked(useKeyboardOverlap).mockReturnValue(0);
  });

  it('shows no brand panel on a phone (M22)', async () => {
    await render(withIntl(<AuthScreen mfaRequired={false} />));

    expect(screen.queryByText('Read-only')).toBeNull();
  });
});

describe('hostOf', () => {
  it.each([
    ['https://wealth.example.com/', 'wealth.example.com'],
    ['https://wealth.example.com:8443/api?x=1', 'wealth.example.com:8443'],
    ['wealth.example.com', 'wealth.example.com'],
    ['', null],
  ])('shows %p as %p', (server, host) => {
    expect(hostOf(server)).toBe(host);
  });
});
