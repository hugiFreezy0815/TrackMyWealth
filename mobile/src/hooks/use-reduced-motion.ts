import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

let reduced = false;
let watching = false;
const listeners = new Set<() => void>();

function update(value: boolean) {
  if (reduced === value) return;
  reduced = value;
  listeners.forEach((listener) => listener());
}

/**
 * Reads the system setting once and follows its changes. The root layout calls this at app start,
 * so a dialog knows the setting before its opening animation begins.
 */
export function watchReducedMotion() {
  if (watching || Platform.OS === 'web') return;
  watching = true;
  let changed = false;
  AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
    changed = true;
    update(value);
  });
  void Promise.resolve(AccessibilityInfo.isReduceMotionEnabled())
    .then((value) => {
      if (!changed) update(value === true);
    })
    .catch(() => undefined);
}

function subscribe(listener: () => void) {
  watchReducedMotion();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Native transitions follow the system setting, including changes while the app is open. */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => reduced,
    () => false,
  );
}
