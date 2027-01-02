import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import { Dialog, Icon, type IconName } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** M28 "Value ⌄", "By asset class ⌄": names the current choice and opens a dialog with the others. */
export function ChoiceMenu<Value extends string>({
  title,
  text,
  accessibilityLabel,
  icon = 'chevron-down',
  options,
  selected,
  onSelect,
}: {
  /** The dialog's title. */
  title: string;
  text: string;
  accessibilityLabel: string;
  icon?: IconName;
  options: readonly { value: Value; label: string }[];
  selected: Value;
  onSelect: (value: Value) => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={() => setOpen(true)}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}
      >
        <Text style={{ ...TypeScale.labelSmall, color: theme.brandLink }}>{text}</Text>
        <Icon name={icon} size={16} color={theme.brandLink} />
      </Pressable>
      <Dialog visible={open} title={title} onClose={() => setOpen(false)}>
        {options.map(({ value, label }) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            aria-checked={value === selected}
            onPress={() => {
              onSelect(value);
              setOpen(false);
            }}
            style={{
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: Spacing.two,
            }}
          >
            <Text style={{ color: theme.textPrimary, flexShrink: 1 }}>{label}</Text>
            {value === selected ? <Icon name="check" color={theme.brandLink} /> : null}
          </Pressable>
        ))}
      </Dialog>
    </>
  );
}
