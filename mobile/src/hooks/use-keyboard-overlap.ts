import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, Platform, View } from 'react-native';

/**
 * How far the iOS keyboard covers the view in `ref`, as padding for its bottom. Unlike
 * KeyboardAvoidingView it measures the view in window coordinates, so it also works inside a page
 * sheet, which starts below the top of the screen (#755). Android resizes the window itself
 * (adjustResize) and the web has no such keyboard: 0 there.
 */
export function useKeyboardOverlap(ref: RefObject<ComponentRef<typeof View> | null>): number {
  const [overlap, setOverlap] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillChangeFrame', (event) => {
      const keyboardTop = event.endCoordinates.screenY;
      ref.current?.measureInWindow((_x, y, _width, height) =>
        setOverlap(Math.max(0, y + height - keyboardTop)),
      );
    });
    const hide = Keyboard.addListener('keyboardWillHide', () => setOverlap(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [ref]);
  return overlap;
}
