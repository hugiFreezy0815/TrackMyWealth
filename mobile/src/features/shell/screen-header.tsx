import { Fragment, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { HeaderButtonStyleContext, IconButton, type HeaderButtonStyle } from '@/components/shared';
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
 *
 * A native header with a back button follows its platform's board (#751): on iOS (`229:204`) round
 * buttons and a centred title, on Android (`229:467`) plain icons, `←` and `⋮`.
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
  /** Shown before the title, e.g. a security's avatar. Web and Android layout only (no `back` on iOS). */
  leading?: ReactNode;
  /** A line below the title. Web and Android layout only. */
  subtitle?: ReactNode;
  /** Small line above the title, e.g. "DKB · Current account". */
  context?: string;
  /** W03: the pages above this one, as links before the context line. Replaces `back`. */
  trail?: readonly { label: string; onPress: () => void }[];
  back?: { label: string; onPress: () => void; icon?: 'x'; disabled?: boolean };
  actions?: ReactNode;
  /** The eye control (FR-CLI-005). */
  privacyToggle?: boolean;
}) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [actionsWidth, setActionsWidth] = useState(0);
  const [leadingWidth, setLeadingWidth] = useState(0);
  const platform: HeaderButtonStyle | null =
    back && (Platform.OS === 'ios' || Platform.OS === 'android') ? Platform.OS : null;
  const type = !back
    ? TypeScale.headingLarge
    : platform === 'ios'
      ? TypeScale.headingSmall
      : TypeScale.headingMedium;
  const longestWord = Math.max(...title.split(/\s+/).map((word) => word.length));
  // iOS centres the title, so the back side is as wide as the actions.
  const side = Math.max(TouchTarget, actionsWidth);
  const room =
    platform === 'ios'
      ? width - 2 * (side + Spacing.two)
      : width -
        actionsWidth -
        Spacing.two -
        (back ? TouchTarget + Spacing.two : 0) -
        (leading != null ? leadingWidth + Spacing.two : 0);
  const letter = LETTER_WIDTH * type.fontSize * (fontScale || 1);
  // iOS also stacks when the centred title would need more than two lines (large text).
  const stacked =
    width > 0 &&
    actionsWidth > 0 &&
    (longestWord * letter > room || (platform === 'ios' && title.length * letter > 2 * room));
  const showActions = actions != null || privacyToggle;
  const backButton = back ? (
    <IconButton
      icon={back.icon ?? (platform === 'android' ? 'arrow-left' : 'chevron-left')}
      label={back.label}
      onPress={back.onPress}
      disabled={back.disabled}
      outlined={false}
    />
  ) : null;
  const actionRow = (
    <View
      testID="screen-header-actions"
      onLayout={(event) => setActionsWidth(event.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}
    >
      {actions}
      {privacyToggle ? <AmountVisibilityToggle /> : null}
    </View>
  );
  const contextStyle = { ...TypeScale.caption, color: theme.textSecondary };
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

  if (platform === 'ios' && stacked) {
    // The buttons keep their row; the context and title take the full width below it.
    return (
      <HeaderButtonStyleContext.Provider value={platform}>
        <View
          testID="screen-header"
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={{ gap: Spacing.two }}
        >
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            {backButton}
            {showActions ? actionRow : null}
          </View>
          <View>
            {context ? <Text style={contextStyle}>{context}</Text> : null}
            <Text
              ref={titleRef}
              accessibilityRole="header"
              style={{ ...type, color: theme.textPrimary }}
            >
              {title}
            </Text>
          </View>
        </View>
      </HeaderButtonStyleContext.Provider>
    );
  }

  if (platform === 'ios') {
    return (
      <HeaderButtonStyleContext.Provider value={platform}>
        <View
          testID="screen-header"
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}
        >
          <View style={{ width: side, alignItems: 'flex-start' }}>{backButton}</View>
          <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, alignItems: 'center' }}>
            {context ? (
              <Text style={{ ...contextStyle, textAlign: 'center' }}>{context}</Text>
            ) : null}
            <Text
              ref={titleRef}
              accessibilityRole="header"
              style={{ ...type, color: theme.textPrimary, textAlign: 'center' }}
            >
              {title}
            </Text>
          </View>
          <View style={{ width: side, alignItems: 'flex-end' }}>
            {showActions ? actionRow : null}
          </View>
        </View>
      </HeaderButtonStyleContext.Provider>
    );
  }

  return (
    <HeaderButtonStyleContext.Provider value={platform}>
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
          {backButton}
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
              <Text style={contextStyle}>{context}</Text>
            ) : null}
            {leading != null || subtitle != null ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
                {leading != null ? (
                  <View
                    testID="screen-header-leading"
                    onLayout={(event) => setLeadingWidth(event.nativeEvent.layout.width)}
                  >
                    {leading}
                  </View>
                ) : null}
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
        {showActions ? (
          <View style={{ alignSelf: stacked ? 'flex-end' : 'center' }}>{actionRow}</View>
        ) : null}
      </View>
    </HeaderButtonStyleContext.Provider>
  );
}
