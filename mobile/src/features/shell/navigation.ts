import type { IconName } from '@/components/shared/icon-paths';

export type Layout = 'phone' | 'tablet' | 'desktop';

export type NavigationItem = {
  href: '/overview' | '/investments' | '/more' | '/settings' | '/reference-data';
  labelKey: 'nav.overview' | 'nav.investments' | 'nav.more' | 'nav.settings' | 'nav.referenceData';
  icon: IconName;
};

/** CSS viewport breakpoints from the IA §3, never the platform: phone <600, tablet <1024. */
export function layoutFor(width: number): Layout {
  if (width >= 1024) return 'desktop';
  if (width >= 600) return 'tablet';
  return 'phone';
}

const OVERVIEW: NavigationItem = { href: '/overview', labelKey: 'nav.overview', icon: 'home' };
const INVESTMENTS: NavigationItem = {
  href: '/investments',
  labelKey: 'nav.investments',
  icon: 'pie-chart',
};
const MORE: NavigationItem = { href: '/more', labelKey: 'nav.more', icon: 'more' };
const SETTINGS: NavigationItem = { href: '/settings', labelKey: 'nav.settings', icon: 'settings' };
const REFERENCE_DATA: NavigationItem = {
  href: '/reference-data',
  labelKey: 'nav.referenceData',
  icon: 'layers',
};

/**
 * The administrator is never a workspace member and sees no financial data (PO 2026-11-09): no
 * Overview, Reference data (US-01-05) instead. Visibility only: the screens and the server check
 * the role again.
 */
export function navigationFor(layout: Layout, administrator: boolean): NavigationItem[] {
  const settings = layout === 'desktop' ? SETTINGS : MORE;
  return administrator ? [REFERENCE_DATA, settings] : [OVERVIEW, INVESTMENTS, settings];
}

/** Where a signed-in person lands: Overview for a member, Reference data for the administrator. */
export function homeFor(administrator: boolean): '/overview' | '/reference-data' {
  return administrator ? '/reference-data' : '/overview';
}

export function isCurrentRoute(pathname: string, href: NavigationItem['href']): boolean {
  if (pathname === href) return true;
  // Data checks, portfolio tabs, accounts and transactions all open from Overview (M25r).
  if (href === '/overview') {
    return (
      pathname === '/checks' ||
      /^\/(overview|accounts|portfolios|imports|transactions)\//.test(pathname)
    );
  }
  if (href === '/investments') return pathname.startsWith('/investments/securities/');
  // Settings is reached from More on phone and tablet.
  if (href === '/more') return pathname === '/settings';
  return false;
}

/** Both concrete URLs and file-based route names match these add/import destinations. */
/** The statement import pages (M32–M34): on a phone they have no bottom menu (#833 item 10). */
export function isImportRoute(pathname: string): boolean {
  return /^\/(?:imports|accounts\/[^/]+\/imports)\/new$/.test(pathname);
}

export function isFormRoute(pathname: string): boolean {
  return /^\/(?:imports|transactions|accounts\/[^/]+\/imports|portfolios(?:\/[^/]+\/accounts)?)\/new$/.test(
    pathname,
  );
}
