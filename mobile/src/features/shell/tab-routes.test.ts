import { Platform } from 'react-native';

import { redirectSystemPath } from '@/app/+native-intent';

import { isTabRoute, tabHref, tabOf, tabPath } from './tab-routes';

const ORIGINAL_OS = Platform.OS;
afterEach(() => {
  Platform.OS = ORIGINAL_OS;
});

describe('native tab links (ADR 0010)', () => {
  it('opens each tab root in its own tab, Settings in More', () => {
    expect(tabPath('/overview', 'investments')).toBe('/(tabs)/(overview)/overview');
    expect(tabPath('/investments', null)).toBe('/(tabs)/(investments)/investments');
    expect(tabPath('/more', null)).toBe('/(tabs)/(more)/more');
    expect(tabPath('/settings', 'overview')).toBe('/(tabs)/(more)/settings');
    expect(tabPath('/reference-data', null)).toBe('/(tabs)/(reference-data)/reference-data');
  });

  it('opens a detail screen in the tab it is opened from, otherwise in Overview', () => {
    expect(tabPath('/accounts/a1', 'investments')).toBe('/(tabs)/(investments)/accounts/a1');
    expect(tabPath('/accounts/[accountId]', 'overview')).toBe(
      '/(tabs)/(overview)/accounts/[accountId]',
    );
    expect(tabPath('/accounts/a1/transactions/t1', 'investments')).toBe(
      '/(tabs)/(investments)/accounts/a1/transactions/t1',
    );
    expect(tabPath('/checks?kind=VALUE_STALE', 'investments')).toBe(
      '/(tabs)/(investments)/checks?kind=VALUE_STALE',
    );
    expect(tabPath('/accounts/a1/reconcile', 'investments')).toBe(
      '/(tabs)/(investments)/accounts/a1/reconcile',
    );
    expect(tabPath('/checks', null)).toBe('/(tabs)/(overview)/checks');
    expect(tabPath('/overview/p1', null)).toBe('/(tabs)/(overview)/overview/p1');
    expect(tabPath('/overview/sections/cards?currency=EUR', 'overview')).toBe(
      '/(tabs)/(overview)/overview/sections/cards?currency=EUR',
    );
    expect(tabPath('/overview/sections/[section]/activity', null)).toBe(
      '/(tabs)/(overview)/overview/sections/[section]/activity',
    );
    expect(tabPath('/accounts/a1', 'more')).toBe('/(tabs)/(overview)/accounts/a1');
  });

  it('opens a position detail in Overview or Investments, otherwise in Investments', () => {
    expect(tabPath('/investments/securities/s1', 'overview')).toBe(
      '/(tabs)/(overview)/investments/securities/s1',
    );
    expect(tabPath('/investments/securities/[securityId]?account=a1', 'investments')).toBe(
      '/(tabs)/(investments)/investments/securities/[securityId]?account=a1',
    );
    expect(tabPath('/investments/securities/s1', null)).toBe(
      '/(tabs)/(investments)/investments/securities/s1',
    );
    expect(tabPath('/investments/securities/s1', 'more')).toBe(
      '/(tabs)/(investments)/investments/securities/s1',
    );
    expect(isTabRoute('/investments/securities/s1')).toBe(true);
  });

  it('keeps the query and leaves forms and other routes at the root', () => {
    expect(tabPath('/investments?account=a1', null)).toBe(
      '/(tabs)/(investments)/investments?account=a1',
    );
    for (const path of ['/', '/imports/new', '/portfolios/new', '/accounts/a1/imports/new']) {
      expect(tabPath(path, 'investments')).toBe(path);
    }
  });

  it('qualifies object hrefs on native and nothing on the web', () => {
    const href = { pathname: '/accounts/[accountId]', params: { accountId: 'a1' } } as const;
    expect(tabHref(href, 'investments')).toEqual({
      pathname: '/(tabs)/(investments)/accounts/[accountId]',
      params: { accountId: 'a1' },
    });

    Platform.OS = 'web';
    expect(tabHref(href, 'investments')).toBe(href);
    expect(tabHref('/investments')).toBe('/investments');
  });

  it('reads the tab from the segments', () => {
    expect(tabOf(['(tabs)', '(investments)', 'accounts', '[accountId]'])).toBe('investments');
    expect(tabOf(['imports', 'new'])).toBeNull();
    expect(isTabRoute('/accounts/a1')).toBe(true);
    expect(isTabRoute('/imports/new')).toBe(false);
  });
});

describe('links from outside the app', () => {
  it.each([
    ['trackmywealth://accounts/a1', '/(tabs)/(overview)/accounts/a1'],
    ['trackmywealth:///investments?account=a1', '/(tabs)/(investments)/investments?account=a1'],
    ['trackmywealth://settings/', '/(tabs)/(more)/settings'],
    ['/accounts/a1/transactions/t1', '/(tabs)/(overview)/accounts/a1/transactions/t1'],
    [
      'trackmywealth://investments/securities/s1',
      '/(tabs)/(investments)/investments/securities/s1',
    ],
    ['trackmywealth://imports/new', '/imports/new'],
    ['/', '/'],
  ])('opens %s at %s', (path, expected) => {
    expect(redirectSystemPath({ path, initial: true })).toBe(expected);
  });
});
