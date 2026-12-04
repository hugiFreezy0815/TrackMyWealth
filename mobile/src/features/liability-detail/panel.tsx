import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { Icon, SectionCard } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * A liability card with its title inside (M27 "Next payment"). With `action`, for example "See
 * all", both sit above the card (M27 "Repayments").
 */
export function LiabilityPanel({
  title,
  action,
  above = false,
  children,
}: {
  title: string;
  action?: ReactNode;
  above?: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  if (!above) {
    return (
      <SectionCard title={title} overline>
        {children}
      </SectionCard>
    );
  }
  return (
    <View style={{ gap: Spacing.two }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: Spacing.two,
        }}
      >
        <Text
          accessibilityRole="header"
          style={{
            ...TypeScale.overline,
            color: theme.textSecondary,
            textTransform: 'uppercase',
            flexShrink: 1,
          }}
        >
          {title}
        </Text>
        {/* The wrapper takes the row's centering; the link itself keeps `alignSelf`. */}
        {action ? <View>{action}</View> : null}
      </View>
      <SectionCard>{children}</SectionCard>
    </View>
  );
}

/** A label or value on the left and its amount or state at the right edge; wraps where needed. */
export function PanelRow({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: Spacing.two,
      }}
    >
      {children}
    </View>
  );
}

export function LiabilityLink({
  label,
  onPress,
  expanded,
}: {
  label: string;
  onPress: () => void;
  expanded?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      aria-expanded={expanded}
      onPress={onPress}
      style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}
    >
      <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>{label}</Text>
    </Pressable>
  );
}

/** M27 "Estimated split": a dashed outline, so an estimate never looks like a state. */
export function EstimatedSplitBadge() {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: Spacing.one,
        paddingHorizontal: 6,
        paddingVertical: Spacing.half,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: theme.statusWarning,
        borderRadius: 4,
      }}
    >
      <Icon name="info" size={12} color={theme.statusWarning} />
      <Text style={{ ...TypeScale.labelSmall, color: theme.statusWarning, flexShrink: 1 }}>
        {intl.formatMessage({ id: 'loan.estimatedSplit' })}
      </Text>
    </View>
  );
}
