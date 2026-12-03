import { View } from 'react-native';

import { Radii, Spacing } from '@/constants/theme';

/** A decorative bar split in the ratio of amounts that the card also shows as text (spec #14). */
export function SplitBar({
  parts,
  testID,
}: {
  parts: readonly { weight: number; color: string }[];
  testID: string;
}) {
  return (
    <View
      testID={testID}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        flexDirection: 'row',
        height: 8,
        gap: Spacing.half,
        borderRadius: Radii.pill,
        overflow: 'hidden',
      }}
    >
      {parts.map(({ weight, color }) =>
        weight > 0 ? (
          <View key={color} style={{ flexGrow: weight, backgroundColor: color }} />
        ) : null,
      )}
    </View>
  );
}
