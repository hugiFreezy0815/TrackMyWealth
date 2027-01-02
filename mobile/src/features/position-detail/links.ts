import type { Href } from 'expo-router';

/** `from: 'account'` marks a link from the account's Positions tab, so web Back returns there. */
export function positionDetailHref(securityId: string, accountId?: string, from?: 'account'): Href {
  return {
    pathname: '/investments/securities/[securityId]',
    params: { securityId, ...(accountId ? { account: accountId } : {}), ...(from ? { from } : {}) },
  };
}
