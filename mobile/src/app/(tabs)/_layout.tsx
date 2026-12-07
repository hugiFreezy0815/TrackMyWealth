import { Navigator, Slot } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { useIntl } from 'react-intl';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { useShellIdentity } from '@/features/shell/shell-identity';
import { useTheme } from '@/hooks/use-theme';

const ICONS = {
  home: require('@/assets/images/tabs/home.png'),
  investments: require('@/assets/images/tabs/pie-chart.png'),
  more: require('@/assets/images/tabs/more.png'),
  layers: require('@/assets/images/tabs/layers.png'),
};

/**
 * The system tab bar on iOS and Android (boards `229:174` / `229:439`, ADR 0010). Each tab keeps its
 * own history. The web keeps its sidebar and bottom row in the app shell.
 */
export default function TabsLayout() {
  return Platform.OS === 'web' ? <WebTabs /> : <SystemTabs />;
}

function WebTabs() {
  // Like the shell's navigator: the page below stays mounted, so Back restores its scroll position.
  return (
    <Navigator activityDefaultThreshold={1}>
      <Slot />
    </Navigator>
  );
}

function SystemTabs() {
  const intl = useIntl();
  const theme = useTheme();
  // The shell's identity; the session's where a test renders the tabs without the shell.
  const sessionIdentity = useIdentity();
  const administrator = isAdministrator(useShellIdentity() ?? sessionIdentity);
  const label = (id: string) => intl.formatMessage({ id });
  return (
    <NativeTabs
      tintColor={theme.brandLink}
      iconColor={{ default: theme.textSecondary, selected: theme.brandLink }}
      labelStyle={{
        default: { color: theme.textSecondary },
        selected: { color: theme.brandLink },
      }}
      backgroundColor={theme.bgSurface}
      indicatorColor={theme.brandSubtle}
      rippleColor={theme.brandSubtle}
      labelVisibilityMode="labeled"
      minimizeBehavior="never"
    >
      {/* The administrator sees no financial data: Reference data and More only (PO 2026-11-09). */}
      <NativeTabs.Trigger name="(overview)" hidden={administrator}>
        <NativeTabs.Trigger.Label>{label('nav.overview')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={ICONS.home} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(investments)" hidden={administrator}>
        <NativeTabs.Trigger.Label>{label('nav.investments')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={ICONS.investments} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(reference-data)" hidden={!administrator}>
        <NativeTabs.Trigger.Label>{label('nav.referenceData')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={ICONS.layers} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(more)">
        <NativeTabs.Trigger.Label>{label('nav.more')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={ICONS.more} renderingMode="template" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
