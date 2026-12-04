import { useMemo, useState } from 'react';
import { Animated, PanResponder } from 'react-native';

const DISMISS_DISTANCE = 80;
const FLICK_DISTANCE = 24;
const FLICK_VELOCITY = 0.65;

/** Reserve the gesture for the grabber so scrolling and form controls keep their own gestures. */
export function useSheetDrag(enabled: boolean, reducedMotion: boolean, onClose: () => void) {
  const [offset] = useState(() => new Animated.Value(0));

  const responder = useMemo(() => {
    function reset() {
      if (reducedMotion) {
        offset.setValue(0);
      } else {
        Animated.spring(offset, { toValue: 0, useNativeDriver: true }).start();
      }
    }

    return PanResponder.create({
      // Claimed on press: claiming on the first move never moved the sheet on iOS.
      onStartShouldSetPanResponder: () => enabled,
      onPanResponderGrant: () => offset.stopAnimation(),
      onPanResponderMove: (_, { dy }) => {
        if (!reducedMotion) offset.setValue(Math.max(0, dy));
      },
      onPanResponderRelease: (_, { dy, vy }) => {
        if (dy >= DISMISS_DISTANCE || (dy >= FLICK_DISTANCE && vy >= FLICK_VELOCITY)) {
          offset.setValue(0);
          onClose();
        } else {
          reset();
        }
      },
      onPanResponderTerminate: reset,
    });
  }, [enabled, offset, onClose, reducedMotion]);

  return { offset, ...responder.panHandlers };
}
