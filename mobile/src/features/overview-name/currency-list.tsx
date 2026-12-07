import { Fragment } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/shared';
import { choiceKeyProps } from '@/components/shared/choice-key';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { currencyName } from '@/i18n/iso';

/** M02 "Reporting currency": one radio row per currency, its code and its name in a card. */
export function CurrencyList({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (currency: string) => void;
  disabled?: boolean;
}) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.two }}>
      <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{label}</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{
          backgroundColor: theme.bgSurface,
          borderColor: theme.borderDefault,
          borderWidth: 1,
          borderRadius: Radii.card,
          overflow: 'hidden',
        }}
      >
        {options.map((code, index) => {
          const selected = code === value;
          const name = currencyName(code, intl.locale);
          return (
            <Fragment key={code}>
              {index > 0 ? (
                <View style={{ height: 1, backgroundColor: theme.borderDefault }} />
              ) : null}
              <Pressable
                accessibilityRole="radio"
                aria-checked={selected}
                aria-disabled={disabled}
                accessibilityLabel={`${code}, ${name}`}
                disabled={disabled}
                onPress={() => onChange(code)}
                {...choiceKeyProps(() => onChange(code), disabled)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Spacing.compact,
                  minHeight: 48,
                  paddingHorizontal: Spacing.three,
                  opacity: disabled ? 0.5 : 1,
                }}
              >
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: Radii.pill,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: selected ? 0 : 1.5,
                    borderColor: theme.borderStrong,
                    backgroundColor: selected ? theme.brandPrimary : 'transparent',
                  }}
                >
                  {selected ? <Icon name="check" size={14} color={theme.textOnBrand} /> : null}
                </View>
                <Text
                  style={{ ...TypeScale.labelMedium, fontWeight: '600', color: theme.textPrimary }}
                >
                  {code}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ ...TypeScale.bodyMedium, color: theme.textSecondary, flexShrink: 1 }}
                >
                  {name}
                </Text>
              </Pressable>
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}
