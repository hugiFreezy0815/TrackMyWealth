import { render, renderHook } from '@testing-library/react-native';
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
    let formDepth = 0;
    // React runs a child's effects before its parent's: in one commit the inner dialog
    // registers before the form around it.
    function Inner() {
      useEscapeKey(true, closeInner, target);
      return null;
    }
    function Form() {
      formDepth = useEscapeKey(true, closeForm, target);
      return createElement(EscapeDepth.Provider, { value: formDepth }, createElement(Inner));
    }
    await render(createElement(Form));
    expect(formDepth).toBe(1);

    target.dispatchEvent(key('Escape'));
    expect(closeInner).toHaveBeenCalledTimes(1);
    expect(closeForm).not.toHaveBeenCalled();
  });
});

describe('useEscapeKey (a dialog opened over a deeper one)', () => {
  it('closes the dialog opened last, not the deeper picker under it', async () => {
    const target = new EventTarget();
    const closeForm = jest.fn();
    const closePicker = jest.fn();
    const closeNotice = jest.fn();
    const inside = ({ children }: { children: ReactNode }) =>
      createElement(EscapeDepth.Provider, { value: 1 }, children);
    await renderHook(() => useEscapeKey(true, closeForm, target));
    await renderHook(() => useEscapeKey(true, closePicker, target), { wrapper: inside });
    // A shell dialog (session, app update) at depth 1 opens over the form and its picker.
    const notice = await renderHook(
      ({ open }: { open: boolean }) => useEscapeKey(open, closeNotice, target),
      { initialProps: { open: true } },
    );

    target.dispatchEvent(key('Escape'));
    expect(closeNotice).toHaveBeenCalledTimes(1);
    expect(closePicker).not.toHaveBeenCalled();

    await notice.rerender({ open: false });
    target.dispatchEvent(key('Escape'));
    expect(closePicker).toHaveBeenCalledTimes(1);
    expect(closeForm).not.toHaveBeenCalled();
  });
});

describe('useEscapeKey (Escape typed in a field)', () => {
  it('listens in the capture phase, which a TextInput that stops keydown bubbling cannot block', async () => {
    const target = { addEventListener: jest.fn(), removeEventListener: jest.fn() };
    const view = await renderHook(() => useEscapeKey(true, jest.fn(), target));
    expect(target.addEventListener).toHaveBeenCalledWith('keydown', expect.any(Function), true);
    await view.unmount();
    expect(target.removeEventListener).toHaveBeenCalledWith(
      'keydown',
      target.addEventListener.mock.calls[0][1],
      true,
    );
  });
});
