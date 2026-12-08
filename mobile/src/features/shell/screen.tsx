import type { ComponentRef, ReactElement, ReactNode, Ref } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type RefreshControlProps,
  type Text,
} from 'react-native';
import { useIntl } from 'react-intl';

import { ActionButton } from '@/components/shared';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

import { returnTo } from './leave';
import { layoutFor } from './navigation';
import { ScreenHeader } from './screen-header';
import { ShellScrollProvider, useShellScrollEvents } from './scroll-events';
import { useAppRouter } from '@/features/shell/tab-routes';

/** W01/W06: the nominal width of the desktop detail panel. */
export const DETAIL_PANEL_WIDTH = 360;

type Props = {
  /** Leave out when the content renders its own `ScreenHeader` (detail screens). */
  title?: string;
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
  /** The content lays out its own side column (W01), so it gets the full width. */
  wide?: boolean;
  /** Room for the home indicator where the shell's safe area does not apply (iOS page sheets). */
  bottomInset?: number;
  /**
   * The content has text fields (the import's account panel, #804): iOS scrolls the focused field
   * above the keyboard, and a tap on a button while the keyboard is open reaches the button.
   */
  keyboardAware?: boolean;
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
  wide = false,
  bottomInset = 0,
  keyboardAware = false,
}: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const layout = layoutFor(width);
  const besideContent = aside != null && layout === 'desktop';
  // W01/W16: the content starts next to the sidebar, with more air once there is room for it.
  const desktopPadding = { alignItems: 'flex-start', padding: width >= 1280 ? 40 : 24 } as const;
  const scroll = useShellScrollEvents();
  const nativeVirtualized = virtualizedNative && Platform.OS !== 'web';
  const frame = (
    <View
      style={[
        styles.frame,
        wide && { maxWidth: 960 + 24 + DETAIL_PANEL_WIDTH },
        besideContent && styles.frameWithPanel,
        besideContent && { maxWidth: 960 + 24 + detailWidth },
        nativeVirtualized && { flex: 1 },
      ]}
    >
      <View style={styles.content}>
        {title != null ? (
          <ScreenHeader
            title={title}
            titleRef={titleRef}
            actions={actions}
            privacyToggle={privacyToggle}
          />
        ) : null}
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
          layout === 'desktop' && desktopPadding,
          { flex: 1, backgroundColor: theme.background },
        ]}
      >
        {frame}
      </View>
    );
  }
  return (
    <ScrollView
      testID="shell-scroll"
      style={{ backgroundColor: theme.background }}
      refreshControl={refreshControl}
      onScroll={scroll.notify}
      scrollEventThrottle={100}
      automaticallyAdjustKeyboardInsets={keyboardAware}
      keyboardShouldPersistTaps={keyboardAware ? 'handled' : undefined}
      contentContainerStyle={[
        styles.scroll,
        layout === 'phone' && styles.scrollPhone,
        layout === 'desktop' && desktopPadding,
        bottomInset > 0 && { paddingBottom: bottomInset + 16 },
      ]}
    >
      {frame}
    </ScrollView>
  );
}

/** Until its screen story ships, deep links fail safely without exposing financial data. */
export function UnavailableScreen() {
  const router = useAppRouter();
  const intl = useIntl();
  return (
    <ShellScreen
      title={intl.formatMessage({ id: 'route.unavailable.title' })}
      privacyToggle={false}
    >
      <ThemedText>{intl.formatMessage({ id: 'route.unavailable.description' })}</ThemedText>
      <View style={styles.button}>
        <ActionButton
          label={intl.formatMessage({ id: 'nav.overview' })}
          onPress={() => returnTo(router, '/overview')}
        />
      </View>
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
  panelBeside: { width: DETAIL_PANEL_WIDTH, flexShrink: 0 },
  panelBelow: { width: '100%' },
  button: { alignSelf: 'flex-start' },
});
