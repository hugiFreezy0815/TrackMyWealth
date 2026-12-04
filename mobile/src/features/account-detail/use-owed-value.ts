import { useAccountBalance } from '@/api/queries/resources';

import type { AccountListItem, AccountSummary } from './model';

/**
 * The value as the header shows it. The account list sends debts as negative; below "Owed" the
 * amount comes from the balance endpoint, which sends what is owed. No sign is changed here.
 */
export function useOwedValue(
  summary: AccountSummary | undefined,
  value: AccountListItem | undefined,
): { value: AccountListItem | undefined; loading: boolean } {
  const id = summary?.nature === 'LIABILITY' && value ? summary.id : '';
  const foreign = value && value.currency !== value.workspaceCurrency;
  const own = useAccountBalance(id, value?.currency);
  const converted = useAccountBalance(foreign ? id : '', value?.workspaceCurrency);
  if (!id || !value) return { value, loading: false };
  if (own.isLoading || converted.isLoading) return { value: undefined, loading: true };
  // Offline or failed: the amount as the list sent it is still right, with its sign.
  if (!own.data || (foreign && !converted.data)) return { value, loading: false };
  return {
    value: {
      ...value,
      balance: own.data.value,
      balanceInWorkspaceCurrency: converted.data
        ? converted.data.value
        : value.balanceInWorkspaceCurrency,
    },
    loading: false,
  };
}
