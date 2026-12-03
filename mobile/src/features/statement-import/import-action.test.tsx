import { fireEvent, render, screen } from '@testing-library/react-native';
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
  mockWindow.width = 1440;
});

async function mount() {
  const onImport = jest.fn();
  await render(
    <IntlProvider locale="en" messages={en}>
      <GlobalImportAction onImport={onImport} />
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
});
