import { useRouter } from 'expo-router';
import type { ComponentRef, ReactElement, ReactNode, Ref } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type RefreshControlProps,
  type Text,
} from 'react-native';
import { useIntl } from 'react-intl';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { AmountVisibilityToggle } from '@/features/privacy/amount-visibility-toggle';

import { layoutFor } from './navigation';
import { ShellScrollProvider, useShellScrollEvents } from './scroll-events';

/** W01/W06: the nominal width of the desktop detail panel. */
export const DETAIL_PANEL_WIDTH = 360;

type Props = {
  title: string;
  titleRef?: Ref<ComponentRef<typeof Text>>;
  children: ReactNode;
  /** Contextual detail (W01 right panel): beside the content on desktop, below it otherwise. */
  aside?: ReactNode;
  /** The eye control on every screen (FR-CLI-005); Settings shows its own labelled switch. */
  privacyToggle?: boolean;
  /** Global actions beside the eye (W01r header "Import", the phone "+" menu, #702). */
  actions?: ReactNode;
  /** Pull-to-refresh for the whole screen (a `RefreshControl`). */
  refreshControl?: ReactElement<RefreshControlProps>;
  /** S4 transaction details use a 400px desktop side panel. */
  detailWidth?: number;
  /** One native SectionList owns scrolling on this screen; never nest it in a ScrollView. */
  virtualizedNative?: boolean;
};

export function ShellScreen({
  title,
  titleRef,
  children,
  aside,
  privacyToggle = true,
  actions,
  refreshControl,
  detailWidth = DETAIL_PANEL_WIDTH,
  virtualizedNative = false,
}: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const layout = layoutFor(width);
  const besideContent = aside != null && layout === 'desktop';
  const scroll = useShellScrollEvents();
  const nativeVirtualized = virtualizedNative && Platform.OS !== 'web';
  const frame = (
    <View
      style={[
        styles.frame,
        besideContent && styles.frameWithPanel,
        besideContent && { maxWidth: 960 + 24 + detailWidth },
        nativeVirtualized && { flex: 1 },
      ]}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <ThemedText
            ref={titleRef}
            tabIndex={titleRef ? -1 : undefined}
            type="subtitle"
            role="heading"
            style={styles.heading}
          >
            {title}
          </ThemedText>
          {actions != null || privacyToggle ? (
            <View style={styles.actions}>
              {actions}
              {privacyToggle && <AmountVisibilityToggle />}
            </View>
          ) : null}
        </View>
        <ShellScrollProvider events={scroll.events}>{children}</ShellScrollProvider>
      </View>
      {aside != null && (
        <View
          role="complementary"
          testID="shell-detail-panel"
          style={besideContent ? [styles.panelBeside, { width: detailWidth }] : styles.panelBelow}
        >
          {aside}
        </View>
      )}
    </View>
  );
  if (nativeVirtualized) {
    return (
      <View
        style={[
          styles.scroll,
          layout === 'phone' && styles.scrollPhone,
          { flex: 1, backgroundColor: theme.background },
        ]}
      >
        {frame}
      </View>
    );
  }
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      refreshControl={refreshControl}
      onScroll={scroll.notify}
      scrollEventThrottle={100}
      contentContainerStyle={[styles.scroll, layout === 'phone' && styles.scrollPhone]}
    >
      {frame}
    </ScrollView>
  );
}

/** Until its screen story ships, deep links fail safely without exposing financial data. */
export function UnavailableScreen() {
  const router = useRouter();
  const intl = useIntl();
  const theme = useTheme();
  return (
    <ShellScreen
      title={intl.formatMessage({ id: 'route.unavailable.title' })}
      privacyToggle={false}
    >
      <ThemedText>{intl.formatMessage({ id: 'route.unavailable.description' })}</ThemedText>
      <Pressable
        accessibilityRole="button"
        style={[styles.button, { backgroundColor: theme.primary }]}
        onPress={() => router.replace('/overview')}
      >
        <ThemedText themeColor="onPrimary" style={styles.buttonLabel}>
          {intl.formatMessage({ id: 'nav.overview' })}
        </ThemedText>
      </Pressable>
    </ShellScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', padding: 24 },
  // UX-02 / Figma M-screens: 16 px side padding on a phone.
  scrollPhone: { padding: 16 },
  frame: { width: '100%', maxWidth: 960, gap: 24 },
  frameWithPanel: { flexDirection: 'row', alignItems: 'flex-start', maxWidth: 960 + 24 + 360 },
  content: { flex: 1, minWidth: 0, gap: 20 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heading: { fontSize: 28, lineHeight: 36, flexShrink: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  panelBeside: { width: DETAIL_PANEL_WIDTH, flexShrink: 0 },
  panelBelow: { width: '100%' },
  button: {
    minHeight: 48,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  buttonLabel: { fontWeight: '700' },
});
