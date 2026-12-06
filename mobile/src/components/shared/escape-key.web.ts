import { useEffect, useRef } from 'react';

type Target = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;

/** Open dialogs per target, in the order they opened: only the last one answers Escape. */
const openDialogs: { target: Target }[] = [];

/**
 * Web: Escape closes an open dialog (WCAG 2.1.2 / APG dialog pattern). react-native-web's Modal
 * does not call onRequestClose for Escape, so the dialog listens itself while it is open. When
 * dialogs are stacked (a picker over the W11 add dialog), one Escape closes only the top one.
 */
export function useEscapeKey(
  active: boolean,
  onEscape: () => void,
  target: Target | undefined = globalThis.document,
): void {
  const latest = useRef(onEscape);
  useEffect(() => {
    latest.current = onEscape;
  });
  useEffect(() => {
    if (!active || !target) return undefined;
    const entry = { target };
    openDialogs.push(entry);
    const listener = (event: Event) => {
      if ((event as KeyboardEvent).key !== 'Escape') return;
      const top = openDialogs.filter((open) => open.target === target).at(-1);
      if (top === entry) latest.current();
    };
    target.addEventListener('keydown', listener);
    return () => {
      target.removeEventListener('keydown', listener);
      openDialogs.splice(openDialogs.indexOf(entry), 1);
    };
  }, [active, target]);
}
