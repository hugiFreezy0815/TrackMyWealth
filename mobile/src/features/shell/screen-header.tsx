import type { ComponentRef, ReactNode, Ref } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

import { IconButton } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { AmountVisibilityToggle } from '@/features/privacy/amount-visibility-toggle';
import { useTheme } from '@/hooks/use-theme';

/** From this text size on, title and buttons no longer fit side by side on a phone. */
const LARGE_TEXT_SCALE = 1.5;

/**
 * The one header of a screen: a title, or on a detail screen (M25r) the back arrow, a context line
 * and the item's name, with the actions on the same row.
 */
export function ScreenHeader({
  title,
  titleRef,
  context,
  back,
  actions,
  privacyToggle = true,
}: {
  title: string;
  titleRef?: Ref<ComponentRef<typeof Text>>;
  /** Small line above the title, e.g. "DKB · Current account". */
  context?: string;
  back?: { label: string; onPress: () => void };
  actions?: ReactNode;
  /** The eye control (FR-CLI-005). */
  privacyToggle?: boolean;
}) {
  const theme = useTheme();
  const largeText = useWindowDimensions().fontScale >= LARGE_TEXT_SCALE;
  return (
    <View
      testID="screen-header"
      style={{
        flexDirection: largeText ? 'column' : 'row',
        alignItems: largeText ? 'stretch' : 'center',
        gap: Spacing.two,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.two,
          ...(largeText ? null : { flexGrow: 1, flexShrink: 1, minWidth: 0 }),
        }}
      >
        {back ? (
          <IconButton
            icon="chevron-left"
            label={back.label}
            onPress={back.onPress}
            outlined={false}
          />
        ) : null}
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
          {context ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{context}</Text>
          ) : null}
          <Text
            ref={titleRef}
            tabIndex={titleRef ? -1 : undefined}
            accessibilityRole="header"
            style={{
              ...(back ? TypeScale.headingMedium : TypeScale.headingLarge),
              color: theme.textPrimary,
            }}
          >
            {title}
          </Text>
        </View>
      </View>
      {actions != null || privacyToggle ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: Spacing.two,
          }}
        >
          {actions}
          {privacyToggle ? <AmountVisibilityToggle /> : null}
        </View>
      ) : null}
    </View>
  );
}
