import { useCallback, useEffect, useRef, useState, type RefCallback } from 'react';

import type { StatementFile } from './model';

/**
 * S7 v2 drop zone on the web: React Native Web forwards no drag events, so the listeners go on the
 * zone's DOM node. One file per import until #688; a second dropped file is ignored.
 */
export function useFileDrop(
  enabled: boolean,
  onFile: (file: StatementFile) => void,
): { attach: RefCallback<unknown>; hovering: boolean } {
  const [node, setNode] = useState<EventTarget | null>(null);
  const [hovering, setHovering] = useState(false);
  const latest = useRef({ enabled, onFile });
  useEffect(() => {
    latest.current = { enabled, onFile };
  });

  useEffect(() => {
    if (!node) return;
    const over = (raw: Event) => {
      const event = raw as DragEvent;
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = latest.current.enabled ? 'copy' : 'none';
      setHovering(latest.current.enabled);
    };
    const leave = () => setHovering(false);
    const drop = (raw: Event) => {
      const event = raw as DragEvent;
      event.preventDefault();
      setHovering(false);
      const file = event.dataTransfer?.files[0];
      if (!file || !latest.current.enabled) return;
      latest.current.onFile({
        name: file.name,
        uri: '',
        size: file.size,
        mimeType: file.type || null,
        webFile: file,
      });
    };
    node.addEventListener('dragover', over);
    node.addEventListener('dragleave', leave);
    node.addEventListener('drop', drop);
    return () => {
      node.removeEventListener('dragover', over);
      node.removeEventListener('dragleave', leave);
      node.removeEventListener('drop', drop);
    };
  }, [node]);

  const attach = useCallback((value: unknown) => {
    // React Native Web's View ref is its DOM element.
    setNode(
      value && typeof (value as EventTarget).addEventListener === 'function'
        ? (value as EventTarget)
        : null,
    );
  }, []);
  return { attach, hovering };
}
