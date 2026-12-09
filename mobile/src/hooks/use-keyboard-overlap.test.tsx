import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { Dimensions, Keyboard, Platform } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useKeyboardOverlap } from './use-keyboard-overlap';

type Listener = (event: { endCoordinates: { screenY: number } }) => void;

function setup(os: typeof Platform.OS) {
  const original = Platform.OS;
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
  const listeners: Record<string, Listener> = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation((name, listener) => {
    listeners[name] = listener as Listener;
    return { remove: jest.fn() } as never;
  });
  // The view ends at y = 800 in the window, e.g. the bottom of a page sheet.
  const ref = {
    current: { measureInWindow: (done: (...a: number[]) => void) => done(0, 60, 390, 740) },
  };
  return {
    listeners,
    ref,
    restore: () => Object.defineProperty(Platform, 'OS', { value: original, configurable: true }),
  };
}

afterEach(() => jest.restoreAllMocks());

it('pads by how far the keyboard covers the view in window coordinates (#755)', async () => {
  const { listeners, ref, restore } = setup('ios');
  const { result } = await renderHook(() => useKeyboardOverlap(ref as never));
  expect(result.current).toBe(0);
  await act(async () => listeners.keyboardWillChangeFrame({ endCoordinates: { screenY: 500 } }));
  expect(result.current).toBe(300);
  await act(async () => listeners.keyboardWillHide({ endCoordinates: { screenY: 874 } }));
  expect(result.current).toBe(0);
  restore();
});

it('measures inside a sheet against its root, which reaches the screen bottom (#755)', async () => {
  const { listeners, ref, restore } = setup('ios');
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 402, height: 874, scale: 3, fontScale: 1 });
  // In sheet coordinates the view ends at 768 and the sheet at 804; on screen the sheet ends at 874.
  ref.current.measureInWindow = (done) => done(0, 76, 390, 692);
  const root = {
    current: { measureInWindow: (done: (...a: number[]) => void) => done(0, 0, 402, 804) },
  };
  const { result } = await renderHook(() => useKeyboardOverlap(ref as never, root as never));
  await act(async () => listeners.keyboardWillChangeFrame({ endCoordinates: { screenY: 546 } }));
  // The view ends 36 pt above the screen bottom (838 on screen): the keyboard from 546 covers 292.
  expect(result.current).toBe(292);
  restore();
});

it('pads on Android too, which draws edge-to-edge and no longer resizes the window (#755)', async () => {
  const { listeners, ref, restore } = setup('android');
  const { result } = await renderHook(() => useKeyboardOverlap(ref as never));
  await act(async () => listeners.keyboardDidShow({ endCoordinates: { screenY: 520 } }));
  expect(result.current).toBe(280);
  await act(async () => listeners.keyboardDidHide({ endCoordinates: { screenY: 874 } }));
  expect(result.current).toBe(0);
  restore();
});

it('does nothing on the web', async () => {
  const { ref, restore } = setup('web');
  const { result } = await renderHook(() => useKeyboardOverlap(ref as never));
  expect(Keyboard.addListener).not.toHaveBeenCalled();
  expect(result.current).toBe(0);
  restore();
});

it('measures Android against the window, even when the root ends above the screen bottom (#808)', async () => {
  const { listeners, ref, restore } = setup('android');
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 412, height: 915, scale: 2.625, fontScale: 1 });
  // A root that stops 48 dp above the screen bottom (3-button navigation): it must not count.
  const root = {
    current: { measureInWindow: (done: (...a: number[]) => void) => done(0, 0, 412, 867) },
  };
  const { result } = await renderHook(() => useKeyboardOverlap(ref as never, root as never));
  await act(async () => listeners.keyboardDidShow({ endCoordinates: { screenY: 520 } }));
  // The view ends at 800 in the window, which is the screen: the keyboard from 520 covers 280.
  expect(result.current).toBe(280);
  restore();
});

it('listens to nothing and reports 0 while disabled (#808)', async () => {
  const { ref, restore } = setup('android');
  const { result } = await renderHook(() =>
    useKeyboardOverlap(ref as never, null, { enabled: false }),
  );
  expect(Keyboard.addListener).not.toHaveBeenCalled();
  expect(result.current).toBe(0);
  restore();
});

it('measures at once when enabled again while the keyboard is still open (#808)', async () => {
  const { ref, restore } = setup('android');
  jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
  jest.spyOn(Keyboard, 'metrics').mockReturnValue({
    screenX: 0,
    screenY: 600,
    width: 390,
    height: 300,
  });
  const view = await renderHook(
    ({ enabled }: { enabled: boolean }) => useKeyboardOverlap(ref as never, null, { enabled }),
    { initialProps: { enabled: false } },
  );
  expect(view.result.current).toBe(0);
  await view.rerender({ enabled: true });
  expect(view.result.current).toBe(200);
  await view.rerender({ enabled: false });
  expect(view.result.current).toBe(0);
  restore();
});

it('starts from 0 when enabled again after the keyboard closed meanwhile (#808)', async () => {
  const { listeners, ref, restore } = setup('android');
  const view = await renderHook(
    ({ enabled }: { enabled: boolean }) => useKeyboardOverlap(ref as never, null, { enabled }),
    { initialProps: { enabled: true } },
  );
  await act(async () => listeners.keyboardDidShow({ endCoordinates: { screenY: 520 } }));
  expect(view.result.current).toBe(280);
  // Disabled while the keyboard is up; it closes unheard, then the page is enabled again.
  await view.rerender({ enabled: false });
  await view.rerender({ enabled: true });
  expect(view.result.current).toBe(0);
  restore();
});

describe('the navigation bar under the Android keyboard (#812)', () => {
  // React Native reports the Android keyboard without the navigation bar under it, so its top
  // comes out the bar's height too low; the safe area's bottom inset is that bar.
  const insets = (bottom: number) =>
    function Insets({ children }: { children: ReactNode }) {
      return (
        <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom, left: 0 }}>
          {children}
        </SafeAreaInsetsContext.Provider>
      );
    };

  it.each([
    // The view ends at 800. Reported top 520: the keyboard really starts 48 above it.
    ['android', 48, 520, 328],
    // Reported below the view's bottom, yet the keyboard covers its last 18 dp.
    ['android', 48, 830, 18],
    ['android', 0, 520, 280],
    // iOS reports the keyboard's real top: the inset is the home indicator and is not taken off.
    ['ios', 34, 500, 300],
  ] as const)(
    'on %s with a %d bar and the top reported at %d pads %d',
    async (os, bar, screenY, padding) => {
      const { listeners, ref, restore } = setup(os);
      const { result } = await renderHook(() => useKeyboardOverlap(ref as never), {
        wrapper: insets(bar),
      });
      const event = os === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow';
      await act(async () => listeners[event]({ endCoordinates: { screenY } }));
      expect(result.current).toBe(padding);
      restore();
    },
  );
});
