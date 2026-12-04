import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { useReducedMotion, watchReducedMotion } from './use-reduced-motion';

it('knows the setting on the first render of a dialog opened later', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await act(async () => watchReducedMotion());

  const seen: boolean[] = [];
  await renderHook(() => seen.push(useReducedMotion()));
  expect(seen[0]).toBe(true);
});
