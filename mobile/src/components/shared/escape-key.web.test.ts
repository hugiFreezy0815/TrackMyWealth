import { renderHook } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';

import { EscapeDepth } from './escape-depth';

import { useEscapeKey } from './escape-key.web';

const key = (name: string) => Object.assign(new Event('keydown'), { key: name });

describe('useEscapeKey (web dialogs)', () => {
  it('closes on Escape only while the dialog is open', async () => {
    const target = new EventTarget();
    const onEscape = jest.fn();
    const view = await renderHook(
      ({ open }: { open: boolean }) => useEscapeKey(open, onEscape, target),
      {
        initialProps: { open: true },
      },
    );

    target.dispatchEvent(key('Enter'));
    target.dispatchEvent(key('Escape'));
    expect(onEscape).toHaveBeenCalledTimes(1);

    await view.rerender({ open: false });
    target.dispatchEvent(key('Escape'));
    expect(onEscape).toHaveBeenCalledTimes(1);
  });
});

describe('useEscapeKey (stacked dialogs)', () => {
  it('closes only the dialog opened last, then the one below it', async () => {
    const target = new EventTarget();
    const closeForm = jest.fn();
    const closePicker = jest.fn();
    await renderHook(() => useEscapeKey(true, closeForm, target));
    const picker = await renderHook(
      ({ open }: { open: boolean }) => useEscapeKey(open, closePicker, target),
      { initialProps: { open: true } },
    );

    target.dispatchEvent(key('Escape'));
    expect(closePicker).toHaveBeenCalledTimes(1);
    expect(closeForm).not.toHaveBeenCalled();

    await picker.rerender({ open: false });
    target.dispatchEvent(key('Escape'));
    expect(closePicker).toHaveBeenCalledTimes(1);
    expect(closeForm).toHaveBeenCalledTimes(1);
  });
});

describe('useEscapeKey (a dialog already open inside another)', () => {
  it('closes the inner dialog even when it registered first', async () => {
    const target = new EventTarget();
    const closeForm = jest.fn();
    const closeInner = jest.fn();
    const inside = ({ children }: { children: ReactNode }) =>
      createElement(EscapeDepth.Provider, { value: 1 }, children);
    // React runs a child's effects before its parent's: the inner dialog registers first.
    await renderHook(() => useEscapeKey(true, closeInner, target), { wrapper: inside });
    const form = await renderHook(() => useEscapeKey(true, closeForm, target));
    expect(form.result.current).toBe(1);

    target.dispatchEvent(key('Escape'));
    expect(closeInner).toHaveBeenCalledTimes(1);
    expect(closeForm).not.toHaveBeenCalled();
  });
});
