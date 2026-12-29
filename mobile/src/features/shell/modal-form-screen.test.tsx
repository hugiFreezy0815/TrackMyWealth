import { act, fireEvent, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { Platform, Text, TextInput, useWindowDimensions } from 'react-native';

import { renderWithIntl } from '@/i18n/test-utils';

import {
  ModalFormScreen,
  useFormClose,
  useFormDialog,
  useFormHeader,
  useFormRoot,
  useFormUnfinished,
} from './modal-form-screen';

jest.mock('@/global.css', () => ({}));
jest.mock('@/api/queries/resources', () => ({ useDataChecks: () => ({ data: undefined }) }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: mockReplace, canGoBack: () => true }),
  useIsFocused: () => mockFocused,
  useSegments: () => [],
}));
let mockFocused = true;
// The web Escape listener, on a target of its own (the test has no document).
const mockKeys = new EventTarget();
jest.mock('@/components/shared/escape-key', () => {
  const web = jest.requireActual('@/components/shared/escape-key.web');
  return {
    useEscapeKey: (active: boolean, onEscape: () => void) =>
      web.useEscapeKey(active, onEscape, mockKeys),
  };
});
let mockKeyboardOverlap = 0;
const mockOverlapOptions = jest.fn();
jest.mock('@/hooks/use-keyboard-overlap', () => ({
  useKeyboardOverlap: (_ref: unknown, _root: unknown, options?: { enabled?: boolean }) => {
    mockOverlapOptions(options);
    return options?.enabled === false ? 0 : mockKeyboardOverlap;
  },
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
  mockKeyboardOverlap = 0;
  mockFocused = true;
  mockOverlapOptions.mockClear();
  mockReplace.mockClear();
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
    await act(async () => {
      mockKeys.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    });
    expect(onClose).not.toHaveBeenCalled();

    await view.rerender(screenWith({ onClose }));
    await act(async () => {
      mockKeys.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('leads ‹ back to the page that opened the form, not always the overview', async () => {
    width(390);
    const portfolioPage = { pathname: '/overview/[portfolioId]', params: { portfolioId: 'p-1' } };
    await renderWithIntl(
      <ModalFormScreen title="Add account" leaveTo={portfolioPage as never}>
        <Text>form</Text>
      </ModalFormScreen>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockReplace).toHaveBeenCalledWith(portfolioPage);
  });

  it('asks before ×, Escape or the browser drop unsaved input in the dialog', async () => {
    width(1300);
    const escape = () =>
      act(async () => {
        mockKeys.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
      });
    const dialogWith = (draft: 'clean' | 'unsaved') => (
      <ModalFormScreen title="Add portfolio" leaveTo="/investments" draft={draft}>
        <Text>form</Text>
      </ModalFormScreen>
    );
    const view = await renderWithIntl(dialogWith('unsaved'));

    await escape();
    expect(screen.getByText('Discard your entries?')).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
    // Escape closes the question on top, not the form below it.
    await escape();
    expect(screen.queryByText('Discard your entries?')).toBeNull();
    expect(screen.getByText('form')).toBeTruthy();

    await fireEvent.press(close());
    await fireEvent.press(screen.getByRole('button', { name: 'Keep editing' }));
    expect(mockReplace).not.toHaveBeenCalled();
    await fireEvent.press(close());
    await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));
    expect(mockReplace).toHaveBeenCalledWith('/investments');

    mockReplace.mockClear();
    await view.rerender(dialogWith('clean'));
    await fireEvent.press(close());
    expect(screen.queryByText('Discard your entries?')).toBeNull();
    expect(mockReplace).toHaveBeenCalledWith('/investments');
  });

  it("leaves Escape to its own listener, not react-native-web's Modal (#755)", async () => {
    width(1300);
    await renderWithIntl(
      <ModalFormScreen title="Add portfolio" draft="unsaved">
        <Text>form</Text>
      </ModalFormScreen>,
    );
    // On the web, onRequestClose only carries react-native-web's own Escape (keyup, to the modal
    // it showed last): with it, one Escape could close the form under the discard question.
    const modals: { props: Record<string, unknown> }[] = [];
    const walk = (node: unknown): void => {
      if (node == null || typeof node === 'string') return;
      if (Array.isArray(node)) return node.forEach(walk);
      const element = node as { type: string; props: Record<string, unknown>; children: unknown };
      if (element.type === 'Modal') modals.push(element);
      walk(element.children);
    };
    walk(screen.toJSON());
    expect(modals.length).toBeGreaterThan(0);
    for (const modal of modals) expect(modal.props.onRequestClose).toBeUndefined();
  });

  it('is no dialog for a form outside it', async () => {
    width(1300);
    await renderWithIntl(<Form onClose={jest.fn()} />);
    expect(screen.getByText('on page')).toBeTruthy();
  });
});

describe('ModalFormScreen on a phone (#755)', () => {
  it('gives the form its frame, which reaches the screen bottom, to measure the keyboard against', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    width(390);
    const onRoot = jest.fn<void, [ReturnType<typeof useFormRoot>]>();
    function Reader() {
      onRoot(useFormRoot());
      return null;
    }
    await renderWithIntl(
      <ModalFormScreen title="Add portfolio">
        <Reader />
      </ModalFormScreen>,
    );
    expect(onRoot.mock.lastCall?.[0]?.current).toBeTruthy();
  });
});

describe('Data checks in the import header (W17, #689)', () => {
  function Import() {
    const [unfinished, setUnfinished] = useState(false);
    useFormUnfinished(unfinished);
    return <Text onPress={() => setUnfinished(!unfinished)}>Toggle work</Text>;
  }

  it('is offered only while leaving loses nothing', async () => {
    width(1440);
    await renderWithIntl(
      <ModalFormScreen kind="import" title="Import statements">
        <Import />
      </ModalFormScreen>,
    );
    expect(screen.getByText('Data checks')).toBeTruthy();
    await fireEvent.press(screen.getByText('Toggle work'));
    expect(screen.queryByText('Data checks')).toBeNull();
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    await fireEvent.press(screen.getByText('Toggle work'));
    expect(screen.getByText('Data checks')).toBeTruthy();
  });
});

describe('The import page and the keyboard (#804)', () => {
  const importPage = () => (
    <ModalFormScreen kind="import" title="Import statement">
      <TextInput accessibilityLabel="IBAN" />
    </ModalFormScreen>
  );

  it('Android: leaves the space the keyboard covers below the page', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    width(390);
    mockKeyboardOverlap = 300;
    await renderWithIntl(importPage());
    expect(screen.getByTestId('form-keyboard-frame')).toHaveStyle({ paddingBottom: 300 });
    expect(screen.getByTestId('shell-scroll').props.keyboardShouldPersistTaps).toBe('handled');
  });

  it('Android: stops measuring while a form is pushed above the import (#808)', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    width(390);
    mockKeyboardOverlap = 300;
    mockFocused = false;
    await renderWithIntl(importPage());
    expect(mockOverlapOptions).toHaveBeenLastCalledWith({ enabled: false });
    expect(screen.getByTestId('form-keyboard-frame')).toHaveStyle({ paddingBottom: 0 });
  });

  it('pads and persists taps on the import only, not on another page form (#808)', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    width(390);
    mockKeyboardOverlap = 300;
    await renderWithIntl(
      <ModalFormScreen title="Add account">
        <TextInput accessibilityLabel="Name" />
      </ModalFormScreen>,
    );
    expect(mockOverlapOptions).toHaveBeenLastCalledWith({ enabled: false });
    expect(screen.getByTestId('form-keyboard-frame')).toHaveStyle({ paddingBottom: 0 });
    const scroll = screen.getByTestId('shell-scroll');
    expect(scroll.props.automaticallyAdjustKeyboardInsets).toBe(false);
    expect(scroll.props.keyboardShouldPersistTaps).toBeUndefined();
  });

  it('iOS: lets the scroll view move the focused field, without padding twice', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    width(390);
    mockKeyboardOverlap = 300;
    await renderWithIntl(importPage());
    expect(screen.getByTestId('form-keyboard-frame')).toHaveStyle({ paddingBottom: 0 });
    // Nothing to measure on iOS: no listeners, no re-renders per keyboard frame (#808).
    expect(mockOverlapOptions).toHaveBeenLastCalledWith({ enabled: false });
    const scroll = screen.getByTestId('shell-scroll');
    expect(scroll.props.automaticallyAdjustKeyboardInsets).toBe(true);
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
  });

  it('web: leaves the page as it was', async () => {
    width(390);
    mockKeyboardOverlap = 300;
    await renderWithIntl(importPage());
    expect(screen.queryByTestId('form-keyboard-frame')).toBeNull();
    const scroll = screen.getByTestId('shell-scroll');
    expect(scroll.props.automaticallyAdjustKeyboardInsets).toBe(false);
    expect(scroll.props.keyboardShouldPersistTaps).toBeUndefined();
  });
});

describe('A step that replaces the page heading (#833 item 11)', () => {
  function Step({ open }: { open: boolean }) {
    useFormHeader(open ? { title: 'Map the columns', context: 'export(3).csv' } : null);
    return <Text>step</Text>;
  }

  it.each(['web', 'android'] as const)(
    'shows the step heading with its file while open, then the page title again (%s)',
    async (os) => {
      jest.replaceProperty(Platform, 'OS', os);
      width(390);
      const view = await renderWithIntl(
        <ModalFormScreen kind="import" title="Import statements">
          <Step open />
        </ModalFormScreen>,
      );
      expect(screen.getByText('Map the columns')).toBeTruthy();
      expect(screen.getByText('export(3).csv')).toBeTruthy();
      expect(screen.queryByText('Import statements')).toBeNull();

      await view.rerender(
        <ModalFormScreen kind="import" title="Import statements">
          <Step open={false} />
        </ModalFormScreen>,
      );
      expect(screen.getByText('Import statements')).toBeTruthy();
      expect(screen.queryByText('export(3).csv')).toBeNull();
    },
  );
});
