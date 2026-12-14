import { useCallback, useEffect, useRef, useState, type RefCallback } from 'react';

import type { StatementFile } from './model';

/**
 * S7 v2 drop zone on the web: React Native Web forwards no drag events, so the listeners go on the
 * zone's DOM node. Callers can request the whole selection or just the first file.
 */
export function useFileDrop(
  enabled: boolean,
  onFile: (file: StatementFile) => void,
  onFiles?: (files: StatementFile[]) => void,
): { attach: RefCallback<unknown>; hovering: boolean } {
  const [node, setNode] = useState<EventTarget | null>(null);
  const [hovering, setHovering] = useState(false);
  const latest = useRef({ enabled, onFile, onFiles });
  useEffect(() => {
    latest.current = { enabled, onFile, onFiles };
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
    // dragleave also fires when the pointer moves onto one of the zone's own children.
    const leave = (raw: Event) => {
      const into = (raw as DragEvent).relatedTarget as Node | null;
      if (into && isInside(node, into)) return;
      setHovering(false);
    };
    const drop = (raw: Event) => {
      const event = raw as DragEvent;
      event.preventDefault();
      setHovering(false);
      const files = event.dataTransfer?.files;
      const handlers = latest.current;
      if (!files?.[0] || !handlers.enabled) return;
      const chosen = (handlers.onFiles ? Array.from(files) : [files[0]]).map((file) => ({
        name: file.name,
        uri: '',
        size: file.size,
        mimeType: file.type || null,
        webFile: file,
      }));
      if (handlers.onFiles) handlers.onFiles(chosen);
      else handlers.onFile(chosen[0]);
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

/**
 * While the import screen is open, a file dropped anywhere but on the drop zone (also while the
 * zone is unmounted, as during a phone-width review) must not make the browser open it and leave
 * the app. The zone cancels its own drops first; the page cancels the rest.
 */
export function usePageDropGuard(active: boolean): void {
  useEffect(() => {
    if (!active || typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }
    const guard = (raw: Event) => {
      const event = raw as DragEvent;
      if (event.defaultPrevented || !event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'none';
    };
    window.addEventListener('dragover', guard);
    window.addEventListener('drop', guard);
    return () => {
      window.removeEventListener('dragover', guard);
      window.removeEventListener('drop', guard);
    };
  }, [active]);
}

function isInside(zone: EventTarget, target: Node): boolean {
  const element = zone as Partial<Node>;
  return target === zone || (typeof element.contains === 'function' && element.contains(target));
}
