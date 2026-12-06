import { useContext, useEffect, useRef } from 'react';

import { EscapeDepth } from './escape-depth';

type Target = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
type Entry = { target: Target; depth: number };

/** Open dialogs, in the order they opened. */
const openDialogs: Entry[] = [];

/** The innermost open dialog on `target`; of two at one depth, the one opened last. */
function topDialog(target: Target): Entry | undefined {
  let top: Entry | undefined;
  for (const entry of openDialogs) {
    if (entry.target === target && (!top || entry.depth >= top.depth)) top = entry;
  }
  return top;
}

/**
 * Web: Escape closes an open dialog (WCAG 2.1.2 / APG dialog pattern). react-native-web's Modal
 * does not call onRequestClose for Escape, so the dialog listens itself while it is open. When
 * dialogs are stacked (a picker over the W11 add dialog), one Escape closes only the inner one.
 * Returns the depth the dialog provides to its content through EscapeDepth.
 */
export function useEscapeKey(
  active: boolean,
  onEscape: () => void,
  target: Target | undefined = globalThis.document,
): number {
  const depth = useContext(EscapeDepth) + 1;
  const latest = useRef(onEscape);
  useEffect(() => {
    latest.current = onEscape;
  });
  useEffect(() => {
    if (!active || !target) return undefined;
    const entry = { target, depth };
    openDialogs.push(entry);
    const listener = (event: Event) => {
      if ((event as KeyboardEvent).key === 'Escape' && topDialog(target) === entry) {
        latest.current();
      }
    };
    target.addEventListener('keydown', listener);
    return () => {
      target.removeEventListener('keydown', listener);
      openDialogs.splice(openDialogs.indexOf(entry), 1);
    };
  }, [active, target, depth]);
  return depth;
}
