import type { Href } from 'expo-router';

export function positionDetailHref(securityId: string, accountId: string): Href {
  return {
    pathname: '/investments/securities/[securityId]',
    params: { securityId, account: accountId },
  };
}
