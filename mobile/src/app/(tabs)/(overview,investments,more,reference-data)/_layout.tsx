import { Navigator, Slot, Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

/**
 * One stack per native tab. Every screen here exists in each tab, so an account opened from
 * Investments stays in the Investments tab and goes back there (ADR 0010). The web opens a link
 * without a page below it, as before.
 */
export const unstable_settings =
  Platform.OS === 'web'
    ? {}
    : {
        anchor: 'overview',
        investments: { anchor: 'investments' },
        more: { anchor: 'more' },
        'reference-data': { anchor: 'reference-data' },
      };

export default function TabStackLayout() {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  if (Platform.OS === 'web') {
    return (
      <Navigator activityDefaultThreshold={1}>
        <Slot />
      </Navigator>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.background },
        animation: reduceMotion ? 'none' : 'default',
      }}
    />
  );
}
