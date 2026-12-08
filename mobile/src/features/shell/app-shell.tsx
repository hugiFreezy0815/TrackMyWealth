import { useEffect, type ReactNode } from 'react';
import { Navigator, Slot, Stack, usePathname, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIntl } from 'react-intl';

import { Icon } from '@/components/shared';
import { TypeScale } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';
import { ContentLoading, OverviewSetupGate } from '@/features/overview-name/setup-gate';
import { type Identity, isAdministrator } from '@/features/auth/session';
import { RepaymentHistoryProvider } from '@/features/liability-detail/repayment-history-view';
import { restoreAmountVisibility } from '@/features/privacy/amount-visibility';
import { useAppSwitcherProtection } from '@/features/privacy/screen-protection';

import { OfflineBanner } from './offline-banner';
import { ToastHost } from './toast';
import { isCurrentRoute, isFormRoute, layoutFor, navigationFor } from './navigation';
import { ShellIdentityContext } from './shell-identity';
import { SYSTEM_TAB_BAR_HEIGHT, isTabRoute } from './tab-routes';

/** W01: the 248 px desktop sidebar. */
export const SIDEBAR_WIDTH = 248;

/**
 * The signed-in frame: navigation per layout, global banners and screen protection.
 * `verifyingIdentity`: the server has not yet said who signed in, so it is not known whether the
 * first-run step must come before the route.
 */
export function AppShell({
  identity,
  verifyingIdentity = false,
}: {
  identity: Identity | null;
  verifyingIdentity?: boolean;
}) {
  const { width } = useWindowDimensions();
  const layout = layoutFor(width);
  const web = Platform.OS === 'web';
  const desktop = web && layout === 'desktop';
  const administrator = isAdministrator(identity);
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname();
  const intl = useIntl();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Native: the system tab bar of `src/app/(tabs)` (ADR 0010) draws below the tab screens and
  // keeps clear of the home indicator itself.
  const inTabs = !web && isTabRoute(pathname);

  useAppSwitcherProtection();
  useEffect(() => {
    void restoreAmountVisibility();
  }, []);

  // The web's navigation landmark of links; aria-current marks the page.
  const menu = (
    <View
      role="navigation"
      accessibilityLabel={intl.formatMessage({ id: 'nav.main' })}
      style={
        desktop
          ? styles.sidebarMenu
          : [
              styles.bottomMenu,
              { borderTopColor: theme.borderDefault, backgroundColor: theme.bgSurface },
            ]
      }
    >
      {navigationFor(layout, administrator).map((item) => {
        const selected = isCurrentRoute(pathname, item.href);
        const label = intl.formatMessage({ id: item.labelKey });
        const color = selected ? theme.brandLink : theme.textSecondary;
        return (
          <Pressable
            key={item.href}
            role="link"
            accessibilityLabel={label}
            aria-current={selected ? 'page' : undefined}
            onPress={() => router.navigate(item.href)}
            style={({ pressed }) => [
              styles.navigationItem,
              desktop && styles.desktopItem,
              // W01: Settings sits at the bottom of the sidebar.
              desktop && item.href === '/settings' && styles.lastItem,
              desktop && selected && { backgroundColor: theme.brandSubtle },
              pressed && styles.pressed,
            ]}
          >
            <Icon name={item.icon} size={desktop ? 20 : 24} color={color} />
            <Text style={[desktop ? TypeScale.labelMedium : styles.tabLabel, { color }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  // Keep navigation state alive while identity verification or setup hides the route (#553).
  const gate = (children: ReactNode) =>
    identity && !administrator ? (
      <OverviewSetupGate userId={identity.userId}>{children}</OverviewSetupGate>
    ) : !identity && verifyingIdentity ? (
      <ContentLoading />
    ) : (
      children
    );

  return (
    <ShellIdentityContext.Provider value={identity}>
      <SafeAreaView
        style={[styles.root, { backgroundColor: theme.background }]}
        edges={inTabs ? ['top'] : ['top', 'bottom']}
      >
        <View style={styles.layout}>
          {desktop && (
            <View
              testID="shell-sidebar"
              style={[
                styles.sidebar,
                { borderRightColor: theme.borderDefault, backgroundColor: theme.bgSurface },
              ]}
            >
              <Brand />
              {menu}
            </View>
          )}
          <View style={styles.main}>
            <OfflineBanner />
            <View style={styles.content}>
              <RepaymentHistoryProvider resetKey={identity?.userId}>
                {web ? (
                  <Navigator activityDefaultThreshold={1}>{gate(<Slot />)}</Navigator>
                ) : (
                  <Stack
                    layout={({ children }) => <>{gate(children)}</>}
                    screenOptions={({ route }) => ({
                      headerShown: false,
                      contentStyle: { backgroundColor: theme.background },
                      animation: reduceMotion ? 'none' : 'default',
                      presentation: isFormRoute('/' + route.name)
                        ? Platform.OS === 'ios'
                          ? 'modal'
                          : 'fullScreenModal'
                        : 'card',
                    })}
                  />
                )}
              </RepaymentHistoryProvider>
              {/* An iOS form is a page sheet above the shell and shows the toast itself. */}
              {Platform.OS === 'ios' && isFormRoute(pathname) ? null : (
                <ToastHost bottomInset={inTabs ? SYSTEM_TAB_BAR_HEIGHT + insets.bottom : 0} />
              )}
            </View>
            {web && !desktop && menu}
          </View>
        </View>
      </SafeAreaView>
    </ShellIdentityContext.Provider>
  );
}

/** The logo `75:188`: app icon and wordmark. */
function Brand() {
  const theme = useTheme();
  const name = useIntl().formatMessage({ id: 'app.name' });
  const accent = 'My';
  const [first, last] = name.split(accent);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8 }}>
      <Image
        source={require('@/assets/images/app-icon.png')}
        accessibilityLabel={name}
        style={{ width: 36, height: 36, borderRadius: 8 }}
      />
      <Text aria-hidden style={{ fontSize: 19, fontWeight: '800', color: theme.textPrimary }}>
        {first}
        {last ? <Text style={{ color: theme.brandPrimary }}>{accent}</Text> : null}
        {last}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  layout: { flex: 1, flexDirection: 'row' },
  sidebar: {
    width: SIDEBAR_WIDTH,
    paddingHorizontal: 16,
    paddingVertical: 24,
    borderRightWidth: 1,
  },
  sidebarMenu: { flex: 1, gap: 4, marginTop: 20 },
  lastItem: { marginTop: 'auto' },
  tabLabel: { fontSize: 11, lineHeight: 16, fontWeight: '500' },
  bottomMenu: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  navigationItem: {
    minHeight: 48,
    minWidth: 96,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  desktopItem: { minHeight: 44, flexDirection: 'row', justifyContent: 'flex-start', gap: 12 },
  main: { flex: 1, minWidth: 0 },
  content: { flex: 1, minHeight: 0 },
  pressed: { opacity: 0.7 },
});
