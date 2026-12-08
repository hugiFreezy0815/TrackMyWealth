import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Dimensions, Keyboard, Platform, View, type KeyboardMetrics } from 'react-native';

type ViewRef = RefObject<ComponentRef<typeof View> | null>;

/**
 * How far the keyboard covers the view in `ref`, as padding for its bottom. Unlike
 * KeyboardAvoidingView it measures the view in window coordinates, so it also works inside an iOS
 * page sheet (#755). There window coordinates start at the sheet while the keyboard's are the
 * screen's, so `root`, a view that reaches the bottom of the screen such as the form's frame
 * (`useFormRoot`), anchors the measure there; without it the window is taken to be the screen.
 * Android draws edge-to-edge (RN 0.88, target SDK 35+), so its window is the screen and no longer
 * shrinks for the keyboard either: it measures against the window and needs no root, which may end
 * above the screen bottom (a 3-button navigation bar, #808). Android only reports the keyboard
 * after it moved. The web has no such keyboard: 0 there.
 *
 * `enabled: false` (a page under another screen, or a platform that does not need the padding)
 * stops listening and reports 0. Enabled again while the keyboard is still open, it measures at
 * once instead of waiting for the next keyboard event (#808).
 */
export function useKeyboardOverlap(
  ref: ViewRef,
  root?: ViewRef | null,
  { enabled = true }: { enabled?: boolean } = {},
): number {
  const [overlap, setOverlap] = useState(0);
  const active = enabled && (Platform.OS === 'ios' || Platform.OS === 'android');
  useEffect(() => {
    if (!active) return;
    const ios = Platform.OS === 'ios';
    const measure = (keyboard: Pick<KeyboardMetrics, 'screenY'>) => {
      const keyboardTop = keyboard.screenY;
      ref.current?.measureInWindow((_x, y, _width, height) => {
        const bottom = y + height;
        const container = ios ? root?.current : null;
        if (!container) {
          setOverlap(Math.max(0, bottom - keyboardTop));
          return;
        }
        const screenHeight = Dimensions.get('screen').height;
        container.measureInWindow((_rx, rootY, _rw, rootHeight) => {
          // The root's bottom is the screen's bottom; the view ends this far above it.
          const aboveScreenBottom = rootY + rootHeight - bottom;
          setOverlap(Math.max(0, screenHeight - aboveScreenBottom - keyboardTop));
        });
      });
    };
    const show = Keyboard.addListener(
      ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow',
      (event) => measure(event.endCoordinates),
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setOverlap(0),
    );
    const open = Keyboard.isVisible() ? Keyboard.metrics() : undefined;
    if (open) measure(open);
    return () => {
      show.remove();
      hide.remove();
      // Not listening any more: start from 0 when enabled again.
      setOverlap(0);
    };
  }, [ref, root, active]);
  return active ? overlap : 0;
}

/**
 * Bottom padding that keeps a form's last control above an Android keyboard (#756). React Native
 * reports the Android keyboard without the navigation bar under it, so its top comes out the bar's
 * height too low; the safe area's bottom inset is that bar when the app draws edge to edge. iOS and
 * the web: 0 (iOS screens adjust their insets or use a keyboard frame).
 */
export function androidKeyboardPadding(overlap: number, bottomInset: number): number {
  if (Platform.OS !== 'android' || overlap <= 0) return 0;
  return overlap + bottomInset;
}
