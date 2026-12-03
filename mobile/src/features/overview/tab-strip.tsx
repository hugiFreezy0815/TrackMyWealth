import { useRef, type ComponentRef, type ReactNode } from 'react';
import type { IntlShape } from 'react-intl';
import { Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import type { components } from '@/api/schema';
import { Icon, InstitutionLogo } from '@/components/shared';
import { tabKeyProps } from '@/components/shared/tab-key';
import { Radii, Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { useTheme } from '@/hooks/use-theme';
import { msg } from './overview-text';

const MAX_UNTRUNCATED = 24;
const LOGO_SIZE = 20;
/** M03: 20 px between two tabs. */
const TAB_GAP = 20;
type Portfolio = components['schemas']['PortfolioListItemResponse'];

/**
 * Tabs are navigation: the selected portfolio renders S2; the first tab renders S1. One scrolling
 * row (M03); in a browser wider than a phone, where there may be no swipe, the tabs wrap instead.
 */
export function TabStrip({
  name,
  intl,
  offline,
  onAddPortfolio,
  portfolios = [],
  selectedId = null,
  onOverview,
  onPortfolio,
}: {
  name: string | null;
  intl: IntlShape;
  offline: boolean;
  onAddPortfolio: () => void;
  portfolios?: readonly Portfolio[];
  selectedId?: string | null;
  onOverview?: () => void;
  onPortfolio?: (id: string) => void;
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const web = Platform.OS === 'web';
  const wraps = web && layoutFor(width) !== 'phone';

  const tab = (key: string, text: string, onPress?: () => void, logo?: ReactNode) => {
    const selected = key === (selectedId ?? 'all');
    return (
      <Pressable
        key={key}
        accessibilityRole="tab"
        accessibilityLabel={text}
        aria-selected={selected}
        onPress={onPress}
        {...tabKeyProps()}
        onLayout={
          selected
            ? (event) =>
                scroll.current?.scrollTo({
                  x: Math.max(0, event.nativeEvent.layout.x - TAB_GAP),
                  animated: false,
                })
            : undefined
        }
        style={{
          minHeight: TouchTarget,
          maxWidth: 256,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          // Both borders keep the label centred; only the lower one ever shows.
          borderTopWidth: 2,
          borderTopColor: 'transparent',
          borderBottomWidth: 2,
          borderBottomColor: selected ? theme.brandPrimary : 'transparent',
        }}
      >
        {logo}
        <Text
          numberOfLines={text.length > MAX_UNTRUNCATED ? 1 : undefined}
          style={{
            ...TypeScale.labelMedium,
            color: selected ? theme.textPrimary : theme.textTertiary,
            flexShrink: 1,
          }}
        >
          {text}
        </Text>
      </Pressable>
    );
  };

  const addLabel = msg(intl, 'overview.tab.addPortfolio');
  const tabs = (
    <>
      {tab('all', name || msg(intl, 'overview.tab.allPortfolios'), onOverview)}
      {portfolios.map((item) =>
        tab(
          item.id,
          item.name,
          onPortfolio ? () => onPortfolio(item.id) : undefined,
          <InstitutionLogo
            name={item.name}
            logoUrl={item.logoUrl}
            personalAssetsDefault={item.personalAssetsDefault}
            size={LOGO_SIZE}
          />,
        ),
      )}
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={addLabel}
        aria-selected={false}
        aria-disabled={offline}
        disabled={offline}
        onPress={onAddPortfolio}
        {...tabKeyProps()}
        style={{
          minHeight: TouchTarget,
          minWidth: TouchTarget,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          opacity: offline ? 0.5 : 1,
        }}
      >
        {wraps ? (
          <>
            <Icon name="plus" size={16} color={theme.brandLink} />
            <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>{addLabel}</Text>
          </>
        ) : (
          <View
            style={{
              padding: Spacing.one,
              borderRadius: Radii.control,
              backgroundColor: theme.brandSubtle,
            }}
          >
            <Icon name="plus" size={16} color={theme.brandLink} />
          </View>
        )}
      </Pressable>
    </>
  );

  if (wraps) {
    return (
      <View
        testID="overview-tabs"
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four }}
      >
        {tabs}
      </View>
    );
  }
  return (
    <ScrollView
      ref={scroll}
      testID="overview-tabs"
      horizontal
      // A narrow browser window may be used with a mouse, which needs the scrollbar.
      showsHorizontalScrollIndicator={web}
      accessibilityRole="tablist"
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ flexDirection: 'row', gap: TAB_GAP }}
    >
      {tabs}
    </ScrollView>
  );
}
