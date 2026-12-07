import { useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';

import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const CODE_LENGTH = 6;

/**
 * M23: the one-time code as six boxes. One real text field lies over them, so the keyboard,
 * paste, the platform's one-time-code autofill and password managers work as with any field; the
 * boxes only show its digits. Screen readers meet the field with its label, not the boxes.
 */
export function CodeBoxes({
  label,
  value,
  onChange,
  onSubmit,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const digits = value.split('');
  const current = Math.min(value.length, CODE_LENGTH - 1);
  return (
    <View style={{ alignSelf: 'center' }}>
      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', gap: Spacing.two }}
      >
        {Array.from({ length: CODE_LENGTH }, (_, index) => {
          const active = focused && index === current;
          return (
            <View
              key={index}
              style={{
                width: 48,
                height: 56,
                borderRadius: Radii.control,
                borderWidth: active ? 1.5 : 1,
                borderColor: active ? theme.brandPrimary : theme.borderStrong,
                backgroundColor: theme.bgSurface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ ...TypeScale.headingMedium, color: theme.textPrimary }}>
                {digits[index] ?? ''}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        accessibilityLabel={label}
        testID="mfa-code"
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={CODE_LENGTH}
        // The iOS number pad has no Return key; Android's Done key and web Enter submit.
        returnKeyType="done"
        onSubmitEditing={onSubmit}
        caretHidden
        autoFocus={Platform.OS !== 'web'}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          // Present and tappable, but the boxes show the digits.
          color: 'transparent',
          backgroundColor: 'transparent',
          opacity: Platform.OS === 'web' ? 0.01 : 0.02,
          fontSize: 16,
        }}
      />
    </View>
  );
}
