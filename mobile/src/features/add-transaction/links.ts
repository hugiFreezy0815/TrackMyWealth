import type { Href } from 'expo-router';

export type AddTransactionParams = {
  /** The account the form starts with. */
  account?: string;
  /** Opened from a position: the security the form starts with. */
  security?: string;
  /** The position's own link (`positionDetailHref`), so the web returns to the same page. */
  depot?: string;
  from?: string;
};

/** S16. Outside `/accounts/…`, since a position may not know its account yet. */
export function addTransactionHref(params: AddTransactionParams): Href {
  return { pathname: '/transactions/new', params } as Href;
}

/** The page that opened the form; the web keeps no stack to go back to. */
export function addTransactionOrigin({
  account,
  security,
  depot,
  from,
}: AddTransactionParams): Href {
  if (security) {
    return {
      pathname: '/investments/securities/[securityId]',
      params: {
        securityId: security,
        ...(depot ? { account: depot } : {}),
        ...(from ? { from } : {}),
      },
    };
  }
  return account
    ? { pathname: '/accounts/[accountId]', params: { accountId: account } }
    : '/overview';
}
