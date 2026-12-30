import { useIntl } from 'react-intl';
import { Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { useDataChecks } from '@/api/queries/resources';
import { Icon } from '@/components/shared';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { msg } from '@/features/overview/overview-text';
import { layoutFor } from '@/features/shell/navigation';
import { useTheme } from '@/hooks/use-theme';

import { affectingTotal } from './model';

/** W16: "Data checks" in the desktop web header. The badge counts the checks that affect a total. */
export function DataChecksButton({ onPress }: { onPress: () => void }) {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && layoutFor(width) === 'desktop' ? (
    <HeaderButton onPress={onPress} />
  ) : null;
}

function HeaderButton({ onPress }: { onPress: () => void }) {
  const intl = useIntl();
  const theme = useTheme();
  const { data } = useDataChecks();
  const count = affectingTotal(data?.open ?? []).length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        count > 0 ? msg(intl, 'checks.button', { count }) : msg(intl, 'checks.title')
      }
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: TouchTarget,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.two,
        borderRadius: Radii.control,
        borderWidth: 1,
        borderColor: theme.borderInteractive,
        paddingHorizontal: Spacing.three,
        backgroundColor: theme.bgSurface,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon
        name={count > 0 ? 'alert' : 'check'}
        size={18}
        color={count > 0 ? theme.statusWarning : theme.textSecondary}
      />
      <Text style={{ ...TypeScale.labelMedium, fontWeight: '600', color: theme.textPrimary }}>
        {msg(intl, 'checks.title')}
      </Text>
      {count > 0 ? (
        <View
          style={{
            minWidth: 20,
            paddingHorizontal: 6,
            borderRadius: Radii.pill,
            alignItems: 'center',
            backgroundColor: theme.statusWarning,
          }}
        >
          <Text style={{ ...TypeScale.labelSmall, lineHeight: 20, color: theme.bgSurface }}>
            {count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
