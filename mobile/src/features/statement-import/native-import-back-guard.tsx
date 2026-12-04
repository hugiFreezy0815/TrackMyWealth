import { useFocusEffect, useNavigation, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

type Props = {
  blocked: boolean;
  busy: boolean;
  confirming: boolean;
  exitRequested: boolean;
  onConfirmNeeded: () => void;
  onExit: () => void;
};

/** A back action resumes only after the existing discard flow confirms success. */
export function NativeImportBackGuard({
  blocked,
  busy,
  confirming,
  exitRequested,
  onConfirmNeeded,
  onExit,
}: Props) {
  const navigation = useNavigation();
  const pendingBack = useRef<(() => void) | null>(null);
  const hasExited = useRef(false);
  const disablePrevention = usePreventRemove(blocked && !exitRequested, ({ repeat }) => {
    if (busy || confirming) return;
    pendingBack.current = repeat;
    onConfirmNeeded();
  });

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android' || !blocked || exitRequested) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        // A cold-start deep link may be the only entry in the stack.
        if (navigation.canGoBack()) return false;
        if (!busy && !confirming) onConfirmNeeded();
        return true;
      });
      return () => subscription.remove();
    }, [blocked, busy, confirming, exitRequested, navigation, onConfirmNeeded]),
  );

  useEffect(() => {
    if (exitRequested && !hasExited.current) {
      hasExited.current = true;
      const resume = pendingBack.current;
      pendingBack.current = null;
      if (resume) {
        resume();
      } else {
        disablePrevention();
        onExit();
      }
    } else if (!confirming && !busy) {
      pendingBack.current = null;
    }
  }, [busy, confirming, disablePrevention, exitRequested, onExit]);

  return null;
}
