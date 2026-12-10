import { act, renderHook } from '@testing-library/react-native';

import { useFileDrop, usePageDropGuard } from './file-drop.web';

function dropEvent(type: string, files: File[]): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', {
    value: { types: ['Files'], files, dropEffect: 'none' },
  });
  return event;
}

/** A zone with one child, as the DOM's `contains` sees it. */
function zoneWithChild(): { zone: EventTarget; child: EventTarget } {
  const zone = new EventTarget();
  const child = new EventTarget();
  Object.assign(zone, { contains: (other: unknown) => other === zone || other === child });
  return { zone, child };
}

function dragLeave(relatedTarget: EventTarget | null): Event {
  const event = new Event('dragleave', { bubbles: true });
  Object.defineProperty(event, 'relatedTarget', { value: relatedTarget });
  return event;
}

const page = new EventTarget();
const originalAdd = window.addEventListener;
const originalRemove = window.removeEventListener;
beforeEach(() => {
  window.addEventListener = page.addEventListener.bind(page) as never;
  window.removeEventListener = page.removeEventListener.bind(page) as never;
});
afterEach(() => {
  window.addEventListener = originalAdd;
  window.removeEventListener = originalRemove;
});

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

  it('preserves the order of all dropped files in the queue', async () => {
    const onFile = jest.fn();
    const onFiles = jest.fn();
    const node = new EventTarget();
    const { result } = await renderHook(() => useFileDrop(true, onFile, onFiles));
    await act(async () => result.current.attach(node));
    const files = ['synthetic.csv', 'sheet.xlsx', 'scan.pdf'].map((name) => new File(['x'], name));
    await act(async () => node.dispatchEvent(dropEvent('drop', files)));
    expect(onFiles).toHaveBeenCalledWith(
      files.map((file) => expect.objectContaining({ webFile: file })),
    );
    expect(onFile).not.toHaveBeenCalled();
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

  it('cancels a file dropped anywhere on the page, but leaves the zone its own drop', async () => {
    const file = new File(['x'], 'a.csv', { type: 'text/csv' });
    const { rerender, unmount } = await renderHook(
      ({ active }: { active: boolean }) => usePageDropGuard(active),
      { initialProps: { active: true } },
    );

    const over = dropEvent('dragover', [file]);
    page.dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    const drop = dropEvent('drop', [file]);
    page.dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect((drop as DragEvent).dataTransfer?.dropEffect).toBe('none');

    // The zone already took it: its "copy" stays.
    const onZone = dropEvent('dragover', [file]);
    onZone.preventDefault();
    (onZone as DragEvent).dataTransfer!.dropEffect = 'copy';
    page.dispatchEvent(onZone);
    expect((onZone as DragEvent).dataTransfer?.dropEffect).toBe('copy');

    // Off (a fixed-account import) and gone with the screen: the page keeps its default.
    await rerender({ active: false });
    const inactive = dropEvent('drop', [file]);
    page.dispatchEvent(inactive);
    expect(inactive.defaultPrevented).toBe(false);
    await rerender({ active: true });
    await unmount();
    const later = dropEvent('drop', [file]);
    page.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });

  it('keeps the highlight while the pointer moves onto a child of the zone', async () => {
    const { zone, child } = zoneWithChild();
    const { result } = await renderHook(() => useFileDrop(true, jest.fn()));
    await act(async () => result.current.attach(zone));
    const file = new File(['x'], 'a.csv', { type: 'text/csv' });

    await act(async () => zone.dispatchEvent(dropEvent('dragover', [file])));
    await act(async () => zone.dispatchEvent(dragLeave(child)));
    expect(result.current.hovering).toBe(true);
    await act(async () => zone.dispatchEvent(dragLeave(null)));
    expect(result.current.hovering).toBe(false);
  });
});
