import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { IconButton } from '@/components/shared';
import { withIntl } from '@/i18n/test-utils';

import { ScreenHeader } from './screen-header';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
}));

const ORIGINAL_OS = Platform.OS;
const HIDDEN = { includeHiddenElements: true };
afterEach(() => {
  Platform.OS = ORIGINAL_OS;
});

const renderHeader = (os: typeof Platform.OS, withBack = true) => {
  Platform.OS = os;
  return render(
    withIntl(
      <ScreenHeader
        title="Girokonto"
        context="DKB · Current account · EUR"
        back={withBack ? { label: 'Back', onPress: jest.fn() } : undefined}
        actions={<IconButton icon="more" label="Actions" onPress={jest.fn()} />}
      />,
    ),
  );
};

describe('ScreenHeader on native (#751, boards 229:204 / 229:467)', () => {
  it('draws round buttons and a centred title on iOS', async () => {
    await renderHeader('ios');

    expect(screen.getByRole('header', { name: 'Girokonto' })).toHaveStyle({
      textAlign: 'center',
      fontSize: 16,
    });
    expect(screen.getByText('DKB · Current account · EUR')).toHaveStyle({ textAlign: 'center' });
    for (const name of ['Back', 'Actions', 'Hide amounts']) {
      expect(screen.getByRole(/button|switch/, { name })).toHaveStyle({
        borderRadius: 22,
        borderWidth: 0,
      });
    }
    expect(screen.getByTestId('icon-chevron-left', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('icon-more', HIDDEN)).toBeTruthy();
  });

  it('draws plain icons, ← and ⋮ with a left-aligned title on Android', async () => {
    await renderHeader('android');

    const title = screen.getByRole('header', { name: 'Girokonto' });
    expect(title).toHaveStyle({ fontSize: 20 });
    expect(title).not.toHaveStyle({ textAlign: 'center' });
    expect(screen.getByRole('button', { name: 'Actions' })).toHaveStyle({
      borderWidth: 0,
      backgroundColor: 'transparent',
    });
    expect(screen.getByTestId('icon-arrow-left', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('icon-more-vertical', HIDDEN)).toBeTruthy();
    expect(screen.queryByTestId('icon-more', HIDDEN)).toBeNull();
  });

  it('puts a long iOS title below the buttons when it would need more than two lines', async () => {
    Platform.OS = 'ios';
    await render(
      withIntl(
        <ScreenHeader
          title="Demo · Alpine Lantern Depot"
          context="Demo · Alpine Lantern Investments"
          back={{ label: 'Back', onPress: jest.fn() }}
          actions={<IconButton icon="more" label="Actions" onPress={jest.fn()} />}
        />,
      ),
    );
    const layout = (width: number) => ({ nativeEvent: { layout: { width } } });
    // Font scale 2 in jest: each word fits the 192 px centre column, the title does not fit in two lines.
    await act(async () => {
      fireEvent(screen.getByTestId('screen-header'), 'layout', layout(400));
      fireEvent(screen.getByTestId('screen-header-actions'), 'layout', layout(96));
    });

    const title = screen.getByRole('header', { name: 'Demo · Alpine Lantern Depot' });
    expect(title).not.toHaveStyle({ textAlign: 'center' });
    expect(screen.getByText('Demo · Alpine Lantern Investments')).not.toHaveStyle({
      textAlign: 'center',
    });
    expect(screen.getByRole('button', { name: 'Back' })).toHaveStyle({ borderRadius: 22 });
  });

  it.each([
    ['web', true],
    ['ios', false],
    ['android', false],
  ] as const)('keeps the bordered buttons on %s (back button: %s)', async (os, withBack) => {
    await renderHeader(os, withBack);

    expect(screen.getByLabelText('Actions', HIDDEN)).toHaveStyle({
      borderWidth: 1,
      borderRadius: 12,
    });
    expect(screen.getByTestId('icon-more', HIDDEN)).toBeTruthy();
  });
});

describe('ScreenHeader with a leading element', () => {
  const layout = (width: number) => ({ nativeEvent: { layout: { width } } });
  const renderWide = async (leading: boolean) => {
    Platform.OS = 'web';
    await render(
      withIntl(
        <ScreenHeader
          title="Wertschriftendepot"
          leading={
            leading ? <IconButton icon="more" label="Avatar" onPress={jest.fn()} /> : undefined
          }
          actions={<IconButton icon="more" label="Actions" onPress={jest.fn()} />}
        />,
      ),
    );
    // Font scale 2 in jest: the title needs about 450 px; 496 px are left beside the actions.
    await act(async () => {
      fireEvent(screen.getByTestId('screen-header'), 'layout', layout(600));
      fireEvent(screen.getByTestId('screen-header-actions'), 'layout', layout(96));
      if (leading) fireEvent(screen.getByTestId('screen-header-leading'), 'layout', layout(52));
    });
  };

  it('keeps the actions beside a title that fits', async () => {
    await renderWide(false);
    expect(screen.getByTestId('screen-header')).toHaveStyle({ flexDirection: 'row' });
  });

  it('moves the actions below when the leading element leaves too little room', async () => {
    await renderWide(true);
    expect(screen.getByTestId('screen-header')).toHaveStyle({ flexDirection: 'column' });
  });
});
