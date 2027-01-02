// Test helper: places a flat route map into the app's real native tab structure (ADR 0010).
import type { renderRouter } from 'expo-router/testing-library';
import { Platform } from 'react-native';

import TabStackLayout, {
  unstable_settings,
} from '@/app/(tabs)/(overview,investments,more,reference-data)/_layout';
import TabsLayout from '@/app/(tabs)/_layout';

export const TAB_GROUP = '(tabs)/(overview,investments,more,reference-data)';

/** The routes of `src/app/(tabs)`; every other route stays at the root, as forms do. */
const IN_TABS =
  /^(?:checks|overview|investments|more|settings|reference-data|overview\/\[portfolioId\]|overview\/sections\/\[section\]\/(?:index|activity)|accounts\/\[accountId\](?:\/index)?|accounts\/\[accountId\]\/reconcile|accounts\/\[accountId\]\/transactions\/\[transactionId\]|investments\/securities\/\[securityId\])$/;

type RouteMap = Extract<Parameters<typeof renderRouter>[0], Record<string, unknown>>;

export function inTabs(routes: Record<string, unknown>): RouteMap {
  const tree: Record<string, unknown> = {
    '(tabs)/_layout': TabsLayout,
    // The app reads the anchors once at load; a test may switch to the web afterwards.
    [`${TAB_GROUP}/_layout`]: {
      default: TabStackLayout,
      unstable_settings: Platform.OS === 'web' ? {} : unstable_settings,
    },
  };
  // Each tab's stack starts at its root screen, so every root needs a route.
  for (const root of ['overview', 'investments', 'more', 'reference-data']) {
    tree[`${TAB_GROUP}/${root}`] = () => null;
  }
  for (const [key, route] of Object.entries(routes)) {
    tree[IN_TABS.test(key) ? `${TAB_GROUP}/${key}` : key] = route;
  }
  return tree as RouteMap;
}
