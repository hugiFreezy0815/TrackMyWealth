import { tabPath } from '@/features/shell/tab-routes';

/**
 * A link from outside the app (`trackmywealth://accounts/1`) opens in the right native tab
 * (ADR 0010). Without this, every plain URL would open in the first tab.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    const url = /^[a-z][a-z0-9+.-]*:/i.test(path) ? new URL(path) : null;
    if (!url) return tabPath(path.startsWith('/') ? path : '/' + path, null);
    // `trackmywealth://accounts/1` has the first segment as its host.
    const pathname = (
      url.protocol === 'trackmywealth:' ? `/${url.host}/${url.pathname}` : url.pathname
    )
      .replace(/\/{2,}/g, '/')
      .replace(/(.)\/$/, '$1');
    return tabPath(pathname, null) + url.search + url.hash;
  } catch {
    return path;
  }
}
