import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, Platform, View } from 'react-native';

/**
 * How far the keyboard covers the view in `ref`, as padding for its bottom. Unlike
 * KeyboardAvoidingView it measures the view in window coordinates, so it also works inside an iOS
 * page sheet, which starts below the top of the screen (#755). Android draws edge-to-edge (RN 0.88,
 * target SDK 35+), so its window no longer shrinks for the keyboard either; it only reports the
 * keyboard after it moved. The web has no such keyboard: 0 there.
 */
export function useKeyboardOverlap(ref: RefObject<ComponentRef<typeof View> | null>): number {
  const [overlap, setOverlap] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(
      ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow',
      (event) => {
        const keyboardTop = event.endCoordinates.screenY;
        ref.current?.measureInWindow((_x, y, _width, height) =>
          setOverlap(Math.max(0, y + height - keyboardTop)),
        );
      },
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setOverlap(0),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ref]);
  return overlap;
}
