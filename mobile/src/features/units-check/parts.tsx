import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Banner, BottomSheet, ErrorBanner, Icon } from '@/components/shared';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { AmountVisibilityToggle } from '@/features/privacy/amount-visibility-toggle';
import { useTheme } from '@/hooks/use-theme';

import { snapshotChanged } from './api';

/** The sheet of M36, also for the cost basis. On a wide window it keeps a readable width. */
export function DepotSheet({
  title,
  busy,
  onClose,
  children,
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <BottomSheet
      title={title}
      visible
      scrollable
      keyboardAware
      closeDisabled={busy}
      onClose={onClose}
      contentStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center' }}
    >
      {children}
    </BottomSheet>
  );
}

/** Units and costs cannot be compared or edited while the eye hides them. */
export function HiddenNotice() {
  const intl = useIntl();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.compact }}>
      <View style={{ flex: 1 }}>
        <InfoText>{msg(intl, 'units.hidden')}</InfoText>
      </View>
      <AmountVisibilityToggle />
    </View>
  );
}

export function SaveError({ error }: { error: unknown }) {
  const intl = useIntl();
  if (!error) return null;
  return snapshotChanged(error) ? (
    <Banner tone="warning" accessibilityRole="alert">
      <InfoText>{msg(intl, 'units.changed')}</InfoText>
    </Banner>
  ) : (
    <ErrorBanner error={error} />
  );
}

/** "Matches | Differs" of one position. */
export function AnswerToggle({
  security,
  value,
  disabled,
  onChange,
}: {
  security: string;
  value: 'matches' | 'differs' | null;
  disabled: boolean;
  onChange: (value: 'matches' | 'differs') => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={security}
      style={{
        flexDirection: 'row',
        padding: Spacing.half,
        borderRadius: Radii.control,
        backgroundColor: theme.bgSubtle,
      }}
    >
      {(['matches', 'differs'] as const).map((option) => {
        const selected = value === option;
        const label = msg(intl, 'units.answer.' + option);
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            // Native screen readers do not announce the group, so each choice names the position.
            accessibilityLabel={label + ', ' + security}
            aria-checked={selected}
            aria-disabled={disabled}
            disabled={disabled}
            onPress={() => onChange(option)}
            style={{
              minHeight: TouchTarget,
              flexDirection: 'row',
              alignItems: 'center',
              gap: Spacing.one,
              paddingHorizontal: Spacing.compact,
              borderWidth: 1,
              borderRadius: Radii.control,
              borderColor: selected ? theme.brandPrimary : 'transparent',
              backgroundColor: selected ? theme.brandSubtle : 'transparent',
            }}
          >
            {selected ? (
              <Icon
                name={option === 'matches' ? 'check' : 'x'}
                size={16}
                color={option === 'matches' ? theme.statusGain : theme.statusLoss}
              />
            ) : null}
            <Text
              style={{
                ...TypeScale.labelSmall,
                color: selected ? theme.textPrimary : theme.textSecondary,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function RadioRow({
  label,
  context,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  /** The position the choice is for: several rows can offer the same choices. */
  context: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label + ', ' + context}
      aria-checked={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: TouchTarget,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.compact,
      }}
    >
      <View
        style={{
          width: 18,
          height: 18,
          borderRadius: 9,
          borderWidth: selected ? 6 : 1,
          borderColor: selected ? theme.brandPrimary : theme.borderInteractive,
          backgroundColor: theme.bgSurface,
        }}
      />
      <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary, flexShrink: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}
