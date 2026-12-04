import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Native transitions follow the system setting, including changes while the app is open. */
export function useReducedMotion(active = true) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!active || Platform.OS === 'web') return;
    let current = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      changed = true;
      setEnabled(value);
    });
    void Promise.resolve(AccessibilityInfo.isReduceMotionEnabled())
      .then((value) => {
        if (current && !changed) setEnabled(value === true);
      })
      .catch(() => undefined);
    return () => {
      current = false;
      subscription?.remove();
    };
  }, [active]);

  return enabled;
}
