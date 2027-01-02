import { View } from 'react-native';

import type { DecimalString } from '@/api/decimal';
import { Radii } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A decorative bar for a server-calculated percentage, which is always shown as text beside it. */
export function ShareBar({ share }: { share: DecimalString }) {
  const theme = useTheme();
  // This conversion is only for the bar's geometry. The text formats the server's exact decimal.
  const percent = Math.min(100, Math.max(0, Number(share) || 0));
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height: 8,
        borderRadius: Radii.pill,
        backgroundColor: theme.bgSubtle,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${percent}%`,
          height: '100%',
          borderRadius: Radii.pill,
          backgroundColor: theme.brandPrimary,
        }}
      />
    </View>
  );
}
