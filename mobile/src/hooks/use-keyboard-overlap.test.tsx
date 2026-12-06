import { act, renderHook } from '@testing-library/react-native';
import { Keyboard, Platform } from 'react-native';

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
