import { usePreventRemove } from 'expo-router';
import { useCallback, useState } from 'react';
import { useIntl } from 'react-intl';
import { Alert, Platform } from 'react-native';

/** What closing a form would lose: nothing, the member's input, or the answer to a running save. */
export type DraftState = 'clean' | 'unsaved' | 'saving';

/**
 * Native forms close by swipe, system back and X. Unsaved input is never lost without a question,
 * and a running save keeps the form open until its answer is there (UX-05).
 */
export function useDraftGuard() {
  const intl = useIntl();
  const [draft, setDraft] = useState<DraftState>('clean');
  const [left, setLeft] = useState(false);
  const blocked = Platform.OS !== 'web' && draft !== 'clean' && !left;
  const disablePrevention = usePreventRemove(blocked, ({ repeat }) => {
    if (draft === 'saving') return;
    const msg = (id: string) => intl.formatMessage({ id });
    Alert.alert(
      msg('addFlow.discard.title'),
      msg('addFlow.discard.body'),
      [
        { text: msg('addFlow.discard.keep'), style: 'cancel' },
        {
          text: msg('addFlow.discard.confirm'),
          style: 'destructive',
          onPress: () => {
            setLeft(true);
            repeat();
          },
        },
      ],
      // Android: system back or a tap outside closes the question and keeps the form.
      { cancelable: true },
    );
  });
  /** Runs a navigation the form itself asks for once its work is done, without the question. */
  const leave = useCallback(
    (navigate: () => void) => {
      setLeft(true);
      disablePrevention();
      navigate();
    },
    [disablePrevention],
  );
  // The web dialog (W11) asks itself before ×, Escape or the browser close it over unsaved input.
  return { onDraft: setDraft, leave, draft };
}
