import { Fragment, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import { IconButton } from '@/components/shared';
import { linkKeyProps } from '@/components/shared/link-key';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { AmountVisibilityToggle } from '@/features/privacy/amount-visibility-toggle';
import { useTheme } from '@/hooks/use-theme';

/** Average width of a letter in a heading, as a share of the font size. */
const LETTER_WIDTH = 0.52;

/**
 * The one header of a screen: a title, or on a detail screen (M25r) the back arrow, a context line
 * and the item's name, with the actions on the same row. The actions move below
 * the title when its longest word would not fit beside them (long names, large text).
 */
export function ScreenHeader({
  title,
  titleRef,
  leading,
  subtitle,
  context,
  trail = [],
  back,
  actions,
  privacyToggle = true,
}: {
  title: string;
  titleRef?: Ref<ComponentRef<typeof Text>>;
  leading?: ReactNode;
  subtitle?: ReactNode;
  /** Small line above the title, e.g. "DKB · Current account". */
  context?: string;
  /** W03: the pages above this one, as links before the context line. Replaces `back`. */
  trail?: readonly { label: string; onPress: () => void }[];
  back?: { label: string; onPress: () => void; icon?: 'x' };
  actions?: ReactNode;
  /** The eye control (FR-CLI-005). */
  privacyToggle?: boolean;
}) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [actionsWidth, setActionsWidth] = useState(0);
  const type = back ? TypeScale.headingMedium : TypeScale.headingLarge;
  const longestWord = Math.max(...title.split(/\s+/).map((word) => word.length));
  const room = width - actionsWidth - Spacing.two - (back ? TouchTarget + Spacing.two : 0);
  const stacked =
    width > 0 &&
    actionsWidth > 0 &&
    longestWord * LETTER_WIDTH * type.fontSize * (fontScale || 1) > room;
  const titleText = (
    <Text
      ref={titleRef}
      tabIndex={titleRef ? -1 : undefined}
      accessibilityRole="header"
      style={{
        ...type,
        color: theme.textPrimary,
      }}
    >
      {title}
    </Text>
  );
  return (
    <View
      testID="screen-header"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'center',
        gap: Spacing.two,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.two,
          ...(stacked ? null : { flexGrow: 1, flexShrink: 1, minWidth: 0 }),
        }}
      >
        {back ? (
          <IconButton
            icon={back.icon ?? 'chevron-left'}
            label={back.label}
            onPress={back.onPress}
            outlined={false}
          />
        ) : null}
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
          {trail.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
              {trail.map(({ label, onPress }, index) => (
                // A portfolio can have the same name as another link.
                <Fragment key={index}>
                  <Pressable
                    accessibilityRole="link"
                    onPress={onPress}
                    {...linkKeyProps(onPress)}
                    style={{ minHeight: 24, justifyContent: 'center' }}
                  >
                    <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
                      {label}
                    </Text>
                  </Pressable>
                  <Text aria-hidden style={{ ...TypeScale.caption, color: theme.textSecondary }}>
                    {' / '}
                  </Text>
                </Fragment>
              ))}
              <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{context}</Text>
            </View>
          ) : context ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{context}</Text>
          ) : null}
          {leading != null || subtitle != null ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
              {leading}
              <View style={{ flex: 1, minWidth: 0 }}>
                {titleText}
                {subtitle}
              </View>
            </View>
          ) : (
            titleText
          )}
        </View>
      </View>
      {actions != null || privacyToggle ? (
        <View
          testID="screen-header-actions"
          onLayout={(event) => setActionsWidth(event.nativeEvent.layout.width)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: stacked ? 'flex-end' : 'center',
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
