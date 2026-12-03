const MOVES: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (index, count) => (index + 1) % count,
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/**
 * Web: arrow keys, Home and End move the focus between the tabs of a tab list (APG tabs pattern).
 * Enter opens the focused tab, because opening one loads another screen. Pressable forwards
 * `onKeyDown` on web, which React Native's types omit.
 */
export function tabKeyProps(): object {
  return {
    onKeyDown: (
      event: Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'> &
        Pick<KeyboardEvent, 'preventDefault' | 'currentTarget'>,
    ) => {
      // Browser shortcuts such as Alt+Left (Back) keep working.
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const move = MOVES[event.key];
      const current = event.currentTarget as HTMLElement;
      const list = current.closest('[role="tablist"]');
      if (!move || !list) return;
      event.preventDefault();
      const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
      tabs[move(tabs.indexOf(current), tabs.length)]?.focus();
    },
  };
}
