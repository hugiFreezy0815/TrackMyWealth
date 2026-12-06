import { fireEvent, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { Platform, Text, TextInput, useWindowDimensions } from 'react-native';

import { renderWithIntl } from '@/i18n/test-utils';

import { ModalFormScreen, useFormClose, useFormDialog } from './modal-form-screen';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn(), canGoBack: () => false }),
  useIsFocused: () => true,
}));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const ORIGINAL_OS = Platform.OS;
const width = (value: number) =>
  jest.mocked(useWindowDimensions).mockReturnValue({
    width: value,
    height: 800,
    scale: 2,
    fontScale: 1,
  });

let mounts = 0;
function Form({ saving = false, onClose }: { saving?: boolean; onClose: () => void }) {
  const dialog = useFormDialog();
  const [name, setName] = useState('');
  useEffect(() => {
    mounts += 1;
  }, []);
  useFormClose(onClose, saving);
  return (
    <>
      <Text>{dialog ? 'in dialog' : 'on page'}</Text>
      <TextInput accessibilityLabel="Name" value={name} onChangeText={setName} />
    </>
  );
}

const screenWith = (props: { saving?: boolean; onClose: () => void }) => (
  <ModalFormScreen title="Add portfolio">
    <Form {...props} />
  </ModalFormScreen>
);
const close = () => screen.getByRole('button', { name: 'Close' });

beforeEach(() => {
  mounts = 0;
  jest.replaceProperty(Platform, 'OS', 'web');
});
afterAll(() => {
  Platform.OS = ORIGINAL_OS;
});

describe('ModalFormScreen on the web (#755)', () => {
  it('keeps the dialog and what was typed when the window narrows', async () => {
    width(1300);
    const view = await renderWithIntl(screenWith({ onClose: jest.fn() }));
    expect(screen.getByText('in dialog')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Savings');

    width(400);
    await view.rerender(screenWith({ onClose: jest.fn() }));

    expect(mounts).toBe(1);
    expect(screen.getByLabelText('Name').props.value).toBe('Savings');
    expect(screen.getByText('in dialog')).toBeTruthy();
  });

  it('greys out × while the form says a save runs', async () => {
    width(1300);
    const onClose = jest.fn();
    const view = await renderWithIntl(screenWith({ onClose }));
    expect(close()).toBeEnabled();

    await view.rerender(screenWith({ onClose, saving: true }));
    expect(close()).toBeDisabled();
    await fireEvent.press(close());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('is no dialog for a form outside it', async () => {
    width(1300);
    await renderWithIntl(<Form onClose={jest.fn()} />);
    expect(screen.getByText('on page')).toBeTruthy();
  });
});
