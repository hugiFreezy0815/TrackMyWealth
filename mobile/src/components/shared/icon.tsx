import Svg, { Path } from 'react-native-svg';
import type { ReactNode } from 'react';
import { Text, View, type TextProps } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ICON_PATHS, type IconName } from './icon-paths';

export type { IconName };

/** A decorative line icon. The control or text beside it carries the accessible name. */
export function Icon({
  name,
  size = 20,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const theme = useTheme();
  return (
    <Svg
      testID={'icon-' + name}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ flexShrink: 0 }}
    >
      {ICON_PATHS[name].map((path) => (
        <Path
          key={path}
          d={path}
          stroke={color ?? theme.textPrimary}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

/** A line of text with a leading icon in the same colour, e.g. a warning or a confirmation. */
export function IconText({
  icon,
  color,
  size = 16,
  style,
  children,
  ...textProps
}: Omit<TextProps, 'children'> & {
  icon: IconName;
  color: string;
  size?: number;
  children: ReactNode;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.one }}>
      <View style={{ paddingTop: 2 }}>
        <Icon name={icon} size={size} color={color} />
      </View>
      <Text {...textProps} style={[{ color, flexShrink: 1 }, style]}>
        {children}
      </Text>
    </View>
  );
}
