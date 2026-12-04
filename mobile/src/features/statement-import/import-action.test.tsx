import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';
import { IntlProvider } from 'react-intl';
import { Platform } from 'react-native';

import en from '@/i18n/en.json';

import { GlobalImportAction } from './import-action';

jest.mock('@/global.css', () => ({}));
jest.mock('@/components/shared', () => {
  const React = require('react');
  const { Text, View } = require('react-native');
  return {
    ...jest.requireActual('@/components/shared/button'),
    BottomSheet: ({ visible, title, children }: Record<string, unknown>) =>
      visible
        ? React.createElement(View, {}, React.createElement(Text, {}, title), children)
        : null,
  };
});

const mockWindow = { width: 1440, height: 900, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const original = Platform.OS;
afterEach(() => {
  Platform.OS = original;
  onlineManager.setOnline(true);
  mockWindow.width = 1440;
});

async function mount(onAddAccount?: () => void) {
  const onImport = jest.fn();
  await render(
    <IntlProvider locale="en" messages={en}>
      <GlobalImportAction onImport={onImport} onAddAccount={onAddAccount} />
    </IntlProvider>,
  );
  return onImport;
}

describe('global Import entry (#702)', () => {
  it('is the "Import" header button on the desktop web (W01)', async () => {
    Platform.OS = 'web';
    const onImport = await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Import' }));
    expect(onImport).toHaveBeenCalledTimes(1);
  });

  it('is the "+" menu in a narrow browser window, as on a phone', async () => {
    Platform.OS = 'web';
    mockWindow.width = 390;
    await mount();
    expect(screen.queryByRole('button', { name: 'Import' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
  });

  it('is the "+" menu with "Import statement" on a phone (M03r)', async () => {
    Platform.OS = 'ios';
    const onImport = await mount();
    expect(screen.queryByRole('button', { name: 'Import statement' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Import statement' }));
    expect(onImport).toHaveBeenCalledTimes(1);
    // The menu closes behind the import.
    expect(screen.queryByRole('button', { name: 'Import statement' })).toBeNull();
  });

  it.each([
    ['web', 'Import'],
    ['ios', 'Import statement'],
  ] as const)('is disabled offline on %s until the connection returns (#774)', async (os, name) => {
    Platform.OS = os;
    onlineManager.setOnline(false);
    const onAddAccount = jest.fn();
    const onImport = await mount(onAddAccount);
    if (os === 'ios') {
      await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
    }
    expect(screen.getByRole('button', { name })).toBeDisabled();
    // Hidden on the desktop web: the button refers to it, because the web has no hints.
    const reason = screen.getByText('Connect to the internet to import a statement.', {
      includeHiddenElements: true,
    });
    expect(reason.props.nativeID).toBeTruthy();
    expect(screen.getByRole('button', { name }).props['aria-describedby']).toBe(
      reason.props.nativeID,
    );
    expect(screen.getByRole('button', { name: 'Add account' })).toBeEnabled();
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(onImport).not.toHaveBeenCalled();

    await act(async () => onlineManager.setOnline(true));
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(onImport).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['web', 'as a header button (W02)'],
    ['ios', 'in the "+" menu'],
  ] as const)(
    'offers "Add account" on %s where the screen has a portfolio, %s',
    async (os, _place) => {
      Platform.OS = os;
      const onAddAccount = jest.fn();
      const onImport = await mount(onAddAccount);
      if (os === 'ios') await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Add account' }));
      expect(onAddAccount).toHaveBeenCalledTimes(1);
      expect(onImport).not.toHaveBeenCalled();
    },
  );
});
