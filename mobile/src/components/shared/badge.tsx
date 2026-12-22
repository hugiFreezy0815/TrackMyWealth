import { Text, View } from 'react-native';

import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName } from './icon';

export type BadgeTone = 'neutral' | 'gain' | 'warning' | 'brand' | 'info';

/** Figma "Badge" (14:280): a small label. Its text names the state; the colour only repeats it. */
export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: BadgeTone;
  icon?: IconName;
}) {
  const theme = useTheme();
  const { background, color } = {
    neutral: { background: theme.bgSubtle, color: theme.textSecondary },
    gain: { background: theme.statusGainSubtle, color: theme.statusGain },
    warning: { background: theme.statusWarningSubtle, color: theme.statusWarning },
    brand: { background: theme.brandSubtle, color: theme.brandLink },
    info: { background: theme.statusInfoSubtle, color: theme.statusInfo },
  }[tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        maxWidth: '100%',
        gap: Spacing.one,
        paddingHorizontal: Spacing.two,
        paddingVertical: Spacing.half,
        borderRadius: Radii.pill,
        backgroundColor: background,
      }}
    >
      {icon ? <Icon name={icon} size={14} color={color} /> : null}
      <Text style={{ ...TypeScale.labelSmall, color, flexShrink: 1 }}>{label}</Text>
    </View>
  );
}
