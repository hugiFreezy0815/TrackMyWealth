import { renderHook } from '@testing-library/react-native';
import type { GestureResponderEvent } from 'react-native';

import { useSheetDrag } from './sheet-drag';

const press = {} as GestureResponderEvent;

it.each([true, false])(
  'takes the drag when the grabber is pressed (enabled: %s)',
  async (enabled) => {
    const { result } = await renderHook(() => useSheetDrag(enabled, false, jest.fn()));
    expect(result.current.onStartShouldSetResponder?.(press)).toBe(enabled);
  },
);
