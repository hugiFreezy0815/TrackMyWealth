import type { Href } from 'expo-router';

import type { CheckFix } from './model';

/** The screen that fixes a check, from the list (S15) and the Section view's card (S9). */
export function checkFixHref(fix: CheckFix): Href {
  const { accountId } = fix;
  switch (fix.type) {
    case 'reconcile':
      return {
        pathname: '/accounts/[accountId]/reconcile',
        params: { accountId, result: fix.reconciliationId },
      };
    case 'import':
      return { pathname: '/accounts/[accountId]/imports/new', params: { accountId } };
    case 'uncategorised':
      return { pathname: '/accounts/[accountId]', params: { accountId, filter: 'uncategorised' } };
    case 'transaction':
    default:
      return {
        pathname: '/accounts/[accountId]/transactions/[transactionId]',
        params: { accountId, transactionId: fix.transactionId },
      };
  }
}
