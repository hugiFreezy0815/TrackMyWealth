import { useRouter, useSegments, type Href } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Platform } from 'react-native';

/**
 * The native tabs (#751, ADR 0010). Each tab has its own stack in `src/app/(tabs)`, and the screens
 * below a tab exist in every tab's stack (an Expo Router array group). A plain URL such as
 * `/accounts/1` would always open in the first tab, so native links name the tab group: tab roots
 * their own tab, detail screens the tab they are opened from. The web keeps its plain URLs.
 */
export type TabGroup = 'overview' | 'investments' | 'more' | 'reference-data';

const TAB_ROOTS: Record<string, TabGroup> = {
  '/overview': 'overview',
  '/investments': 'investments',
  '/more': 'more',
  '/settings': 'more',
  '/reference-data': 'reference-data',
};

/** Data checks, portfolio, section, account and transaction screens, also as route patterns such as `[accountId]`. */
const DETAIL =
  /^\/(?:checks|overview\/(?:sections\/[^/]+(?:\/activity)?|[^/]+)|accounts\/[^/]+(?:\/transactions\/[^/]+|\/reconcile)?)$/;
/** Position detail: kept in the tab it is opened from, otherwise in Investments. */
const SECURITY = /^\/investments\/securities\/[^/]+$/;

/** The tab of the focused screen, from `useSegments()`; null outside the tabs (forms). */
export function tabOf(segments: readonly string[]): TabGroup | null {
  if (segments[0] !== '(tabs)') return null;
  const group = /^\((.+)\)$/.exec(segments[1] ?? '')?.[1];
  return group && Object.values(TAB_ROOTS).includes(group as TabGroup) ? (group as TabGroup) : null;
}

/** The tab-qualified path, e.g. `/(tabs)/(investments)/accounts/1`; other paths stay as they are. */
export function tabPath(path: string, from: TabGroup | null): string {
  const queryStart = path.search(/[?#]/);
  const pathname = queryStart < 0 ? path : path.slice(0, queryStart);
  const rest = queryStart < 0 ? '' : path.slice(queryStart);
  const root = TAB_ROOTS[pathname];
  // Details opened outside Overview and Investments (a form, a deep link) belong to Overview.
  const group =
    root ??
    (DETAIL.test(pathname)
      ? from === 'investments'
        ? from
        : 'overview'
      : SECURITY.test(pathname)
        ? from === 'overview'
          ? from
          : 'investments'
        : null);
  return group ? `/(tabs)/(${group})${pathname}${rest}` : path;
}

export function tabHref<T extends Href>(href: T, from: TabGroup | null = null): T {
  if (Platform.OS === 'web') return href;
  if (typeof href === 'string') return tabPath(href, from) as T;
  if (typeof href === 'object' && href && 'pathname' in href && typeof href.pathname === 'string') {
    return { ...href, pathname: tabPath(href.pathname, from) } as T;
  }
  return href;
}

/** `tabHref` for the focused screen's tab, for `<Link>`s that do not go through `useAppRouter`. */
export function useTabHref(): <T extends Href>(href: T) => T {
  const from = tabOf(useSegments());
  return useCallback(<T extends Href>(href: T) => tabHref(href, from), [from]);
}

type Router = ReturnType<typeof useRouter>;

/** `useRouter` with tab-qualified links on native. */
export function useAppRouter(): Router {
  const router = useRouter();
  const from = tabOf(useSegments());
  return useMemo(() => {
    if (Platform.OS === 'web') return router;
    const q = <T extends Href>(href: T) => tabHref(href, from);
    return {
      ...router,
      push: (href, ...options) => router.push(q(href), ...options),
      navigate: (href, ...options) => router.navigate(q(href), ...options),
      replace: (href, ...options) => router.replace(q(href), ...options),
      dismissTo: (href, ...options) => router.dismissTo(q(href), ...options),
      prefetch: (href, ...options) => router.prefetch(q(href), ...options),
    };
  }, [router, from]);
}

/** Paths shown inside the native tabs, with the system tab bar below them. */
export function isTabRoute(pathname: string): boolean {
  return pathname in TAB_ROOTS || DETAIL.test(pathname) || SECURITY.test(pathname);
}

/**
 * The height of the system tab bar above the bottom safe area: the floating iOS 26 bar (`229:174`)
 * and the Material navigation bar (`229:439`). The bar draws over the screen's content, so the
 * toast sits this far up.
 */
export const SYSTEM_TAB_BAR_HEIGHT = Platform.OS === 'android' ? 80 : 62;
