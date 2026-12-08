import { createContext, useContext } from 'react';
import { Pressable, Text } from 'react-native';

import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { useDisabledReason } from './disabled-reason';
import { Icon, type IconName } from './icon';

/**
 * Figma `14:249`. One `primary` per area: the action the screen is for. Cancel, refresh and "load
 * more" are `secondary` or `text`; anything that deletes is `destructive`.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'destructive';

export function ActionButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled: disabledWithoutReason = false,
  disabledReason,
  accessibilityHint,
  minHeight = TouchTarget,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  /** Disables the button and tells screen readers why. */
  disabledReason?: string;
  accessibilityHint?: string;
  minHeight?: number;
}) {
  const theme = useTheme();
  const reason = useDisabledReason(disabledReason);
  const disabled = disabledWithoutReason || disabledReason != null;
  const { background, color } = {
    primary: { background: theme.brandPrimary, color: theme.textOnBrand },
    secondary: { background: theme.bgSurface, color: theme.textPrimary },
    text: { background: 'transparent', color: theme.brandLink },
    destructive: { background: theme.statusLossSubtle, color: theme.statusLoss },
  }[variant];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={accessibilityHint}
        aria-disabled={disabled}
        disabled={disabled}
        {...reason.props}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight,
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          gap: Spacing.two,
          borderRadius: Radii.control,
          borderWidth: 1,
          borderColor: variant === 'secondary' ? theme.borderInteractive : 'transparent',
          paddingHorizontal: Spacing.three,
          paddingVertical: Spacing.one,
          backgroundColor: background,
          opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
        })}
      >
        {icon ? <Icon name={icon} size={18} color={color} /> : null}
        <Text
          style={{
            ...TypeScale.labelMedium,
            fontWeight: '600',
            color,
            flexShrink: 1,
            textAlign: 'center',
          }}
        >
          {label}
        </Text>
      </Pressable>
      {reason.note}
    </>
  );
}

/**
 * How the icon buttons of a native back header look (boards `229:204` / `229:467`): white circles
 * on iOS, plain icons with the vertical overflow glyph on Android. Set by `ScreenHeader`.
 */
export type HeaderButtonStyle = 'ios' | 'android';
export const HeaderButtonStyleContext = createContext<HeaderButtonStyle | null>(null);

/** A square button with only an icon (M25r header). `label` is its accessible name. */
export function IconButton({
  icon,
  label,
  onPress,
  outlined = true,
  iconSize = outlined ? 20 : 24,
  role = 'button',
  checked,
  disabled = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  outlined?: boolean;
  iconSize?: number;
  role?: 'button' | 'switch';
  /** The state of a `switch`. */
  checked?: boolean;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const header = useContext(HeaderButtonStyleContext);
  const round = header != null;
  const bordered = outlined && !round;
  const name = header === 'android' && icon === 'more' ? 'more-vertical' : icon;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TouchTarget,
        height: TouchTarget,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: round ? TouchTarget / 2 : 12,
        borderWidth: bordered ? 1 : 0,
        borderColor: theme.borderInteractive,
        backgroundColor: bordered || header === 'ios' ? theme.bgSurface : 'transparent',
        opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
      })}
    >
      <Icon name={name} size={round ? 24 : iconSize} />
    </Pressable>
  );
}
