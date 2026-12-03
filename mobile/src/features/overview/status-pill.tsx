import { Text, View } from 'react-native';

import { Icon } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Figma "Data status" (14:303): a small label about the figures next to it. */
export function StatusPill({ tone, label }: { tone: 'date' | 'warning'; label: string }) {
  const theme = useTheme();
  const warning = tone === 'warning';
  const color = warning ? theme.statusWarning : theme.textTertiary;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        // The date sits in a row with taller controls; the notice stands on its own line.
        alignSelf: warning ? 'flex-start' : 'center',
        maxWidth: '100%',
        gap: Spacing.one,
        paddingHorizontal: 6,
        paddingVertical: Spacing.half,
        borderRadius: 6,
        backgroundColor: warning ? theme.statusWarningSubtle : theme.bgSubtle,
      }}
    >
      <Icon name={warning ? 'alert' : 'clock'} size={12} color={color} />
      <Text style={{ ...TypeScale.labelSmall, color, flexShrink: 1 }}>{label}</Text>
    </View>
  );
}
