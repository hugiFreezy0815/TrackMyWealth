import { act, renderHook } from '@testing-library/react-native';

import { useFileDrop } from './file-drop.web';

function dropEvent(type: string, files: File[]): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', {
    value: { types: ['Files'], files, dropEffect: 'none' },
  });
  return event;
}

describe('web drop zone (#702)', () => {
  it('hands the first dropped file over as a browser File and cancels the browser default', async () => {
    const onFile = jest.fn();
    const node = new EventTarget();
    const { result } = await renderHook(() => useFileDrop(true, onFile));
    await act(async () => result.current.attach(node));
    const file = new File(['Date;Amount\n'], 'synthetic.csv', { type: 'text/csv' });

    const over = dropEvent('dragover', [file]);
    await act(async () => node.dispatchEvent(over));
    expect(over.defaultPrevented).toBe(true);
    expect(result.current.hovering).toBe(true);

    const drop = dropEvent('drop', [file]);
    await act(async () => node.dispatchEvent(drop));
    expect(drop.defaultPrevented).toBe(true);
    expect(result.current.hovering).toBe(false);
    expect(onFile).toHaveBeenCalledWith({
      name: 'synthetic.csv',
      uri: '',
      size: file.size,
      mimeType: 'text/csv',
      webFile: file,
    });
  });

  it('ignores a drop while the import cannot take a file', async () => {
    const onFile = jest.fn();
    const node = new EventTarget();
    const { result } = await renderHook(() => useFileDrop(false, onFile));
    await act(async () => result.current.attach(node));
    await act(async () =>
      node.dispatchEvent(dropEvent('drop', [new File(['x'], 'a.csv', { type: 'text/csv' })])),
    );
    expect(onFile).not.toHaveBeenCalled();
  });
});
