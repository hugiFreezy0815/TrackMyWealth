import { useId } from 'react';
import { Platform, Text } from 'react-native';

/**
 * Disables a button and says why to screen readers: as the hint on native, and on the web, which
 * has no hints, as the description. Spread `props` on the button and render `note` beside it.
 */
export function useDisabledReason(reason: string | undefined) {
  const id = useId();
  const described = reason != null && Platform.OS === 'web';
  return {
    props: reason
      ? ({
          disabled: true,
          'aria-disabled': true,
          accessibilityHint: reason,
          'aria-describedby': described ? id : undefined,
        } as const)
      : undefined,
    note: described ? (
      <Text nativeID={id} style={{ display: 'none' }}>
        {reason}
      </Text>
    ) : null,
  };
}
