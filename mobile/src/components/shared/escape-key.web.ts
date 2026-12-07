import { useContext, useEffect, useRef } from 'react';

import { EscapeDepth } from './escape-depth';

type Target = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
type Entry = { target: Target; depth: number; commit: number };

/** Open dialogs, in the order they registered. */
const openDialogs: Entry[] = [];

/**
 * Which React commit an entry registered in: effects of one commit run in one synchronous flush,
 * so the number moves on in the microtask after it. React runs a child's effects before its
 * parent's, so within one commit an inner dialog can register before the dialog around it.
 */
let commit = 0;
let commitEnding = false;
function currentCommit(): number {
  if (!commitEnding) {
    commitEnding = true;
    queueMicrotask(() => {
      commit += 1;
      commitEnding = false;
    });
  }
  return commit;
}

/**
 * The dialog on top on `target`: the one opened last. Dialogs that opened together (a form
 * that opens with its picker already showing) go by depth, the innermost first; of two at one
 * depth, the one registered last. A shell dialog that opens later still beats a deeper picker
 * that is open under it (#755).
 */
function topDialog(target: Target): Entry | undefined {
  let top: Entry | undefined;
  for (const entry of openDialogs) {
    if (entry.target !== target) continue;
    if (
      !top ||
      entry.commit > top.commit ||
      (entry.commit === top.commit && entry.depth >= top.depth)
    ) {
      top = entry;
    }
  }
  return top;
}

/**
 * Web: Escape closes an open dialog (WCAG 2.1.2 / APG dialog pattern). The dialogs listen
 * themselves while they are open, in the capture phase: react-native-web's TextInput stops a
 * key's keydown from bubbling, so Escape typed in a field would never arrive. react-native-web's
 * Modal has an Escape of its own (keyup, to the modal it last showed); the dialogs leave it no
 * onRequestClose on the web, so one Escape is handled once. When dialogs are stacked (a picker or
 * the discard question over the W11 add dialog), one Escape closes only the one on top (#755).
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
    const entry = { target, depth, commit: currentCommit() };
    openDialogs.push(entry);
    const listener = (event: Event) => {
      if ((event as KeyboardEvent).key === 'Escape' && topDialog(target) === entry) {
        latest.current();
      }
    };
    target.addEventListener('keydown', listener, true);
    return () => {
      target.removeEventListener('keydown', listener, true);
      openDialogs.splice(openDialogs.indexOf(entry), 1);
    };
  }, [active, target, depth]);
  return depth;
}
