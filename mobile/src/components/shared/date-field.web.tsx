import { useIntl } from 'react-intl';
import { Text, View } from 'react-native';

import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { DateFieldProps } from './date-field.shared';
import { FieldMessages, isValidIsoDate } from './fields';

export { isoToLocalDate, localDateToIso, type DateFieldProps } from './date-field.shared';

/** react-native-web's `System` font, which every other field renders in. */
const SYSTEM_FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/**
 * Web build of DateField: @react-native-community/datetimepicker has no web implementation, so
 * the browser's own date picker (`<input type="date">`) chooses the date. Its value is already
 * `YYYY-MM-DD`; the browser shows it in the user's locale.
 */
export function DateField({
  label,
  value,
  onChange,
  onClear,
  minimumDate,
  maximumDate,
  error,
  hint,
  disabled = false,
  testID,
}: DateFieldProps) {
  const theme = useTheme();
  const intl = useIntl();
  return (
    <View style={{ gap: Spacing.one }}>
      <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{label}</Text>
      <input
        type="date"
        data-testid={testID}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        lang={intl.locale}
        value={value ?? ''}
        min={minimumDate}
        max={maximumDate}
        disabled={disabled}
        onChange={(event) => {
          // The browser's own clear button empties the input; a partial date is never emitted.
          if (isValidIsoDate(event.target.value)) onChange(event.target.value);
          else if (event.target.value === '') onClear?.();
        }}
        style={{
          ...TypeScale.bodyLarge,
          // CSS reads a unitless line-height as a multiple of the font size.
          lineHeight: `${TypeScale.bodyLarge.lineHeight}px`,
          // The stack react-native-web gives text and inputs: 'inherit' fell back to a serif (#755).
          fontFamily: SYSTEM_FONT_STACK,
          minHeight: 44,
          boxSizing: 'border-box',
          borderStyle: 'solid',
          borderWidth: 1,
          borderColor: error ? theme.statusLoss : theme.borderInteractive,
          borderRadius: Radii.control,
          paddingLeft: Spacing.compact,
          paddingRight: Spacing.compact,
          color: theme.textPrimary,
          backgroundColor: theme.bgSurface,
          colorScheme: 'light dark',
        }}
      />
      <FieldMessages hint={hint} error={error} />
    </View>
  );
}
