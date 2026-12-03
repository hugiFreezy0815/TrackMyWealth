import { useState } from 'react';
import type { IntlShape } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { BottomSheet, ChipGroup, Icon } from '@/components/shared';
import { Radii, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { msg } from './overview-text';

/** S1 scope menu, opening a sheet (Figma 15:197): currency only (`/net-worth` has no account scope). */
export function CurrencyScope({
  currency,
  choices,
  choose,
  intl,
}: {
  currency: string;
  choices: string[];
  choose: (currency: string) => void;
  intl: IntlShape;
}) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        aria-expanded={expanded}
        // The name starts with the visible text, so voice control finds it (WCAG 2.5.3).
        accessibilityLabel={[
          msg(intl, 'overview.scope', { currency }),
          msg(intl, 'overview.scope.choose'),
        ].join(', ')}
        onPress={() => setExpanded(true)}
        style={{
          minHeight: 44,
          alignSelf: 'flex-start',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 12,
          borderRadius: Radii.pill,
          borderWidth: 1,
          borderColor: theme.borderInteractive,
          backgroundColor: theme.bgSurface,
        }}
      >
        <Icon name="layers" size={16} color={theme.brandPrimary} />
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
          {msg(intl, 'overview.scope', { currency })}
        </Text>
        <Icon name="chevron-down" size={16} color={theme.textSecondary} />
      </Pressable>
      <BottomSheet
        title={msg(intl, 'overview.scope.choose')}
        visible={expanded}
        onClose={() => setExpanded(false)}
      >
        <ChipGroup
          label={msg(intl, 'overview.scope.choose')}
          options={choices.map((value) => ({ value, label: value }))}
          selected={[currency]}
          onSelect={(next) => {
            choose(next);
            setExpanded(false);
          }}
        />
      </BottomSheet>
    </View>
  );
}
