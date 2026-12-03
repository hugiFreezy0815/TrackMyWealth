import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName } from './icon';

export type BannerTone = 'success' | 'warning' | 'error' | 'info';

const ICONS: Record<BannerTone, IconName> = {
  success: 'check',
  warning: 'alert',
  error: 'alert',
  info: 'info',
};

/** A rounded message with its icon on the left (M25r, W16). The text inside names the state. */
export function Banner({
  tone,
  children,
  style,
  ...viewProps
}: ViewProps & { tone: BannerTone; children: ReactNode }) {
  const theme = useTheme();
  const { background, color } = {
    success: { background: theme.statusGainSubtle, color: theme.statusGain },
    warning: { background: theme.statusWarningSubtle, color: theme.statusWarning },
    error: { background: theme.statusLossSubtle, color: theme.statusLoss },
    info: { background: theme.statusInfoSubtle, color: theme.statusInfo },
  }[tone];
  return (
    <View
      {...viewProps}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: Spacing.compact,
          padding: Spacing.compact,
          borderRadius: 12,
          backgroundColor: background,
        },
        style,
      ]}
    >
      <Icon name={ICONS[tone]} size={20} color={color} />
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.one }}>{children}</View>
    </View>
  );
}
