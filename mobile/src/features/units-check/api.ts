import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { ifMatch } from '@/api/queries/conflict';
import { invalidateFinancialData } from '@/api/queries/invalidation';
import type { AccountSnapshot } from '@/api/queries/resources';
import { typedApi } from '@/api/typed-api';

import type { HoldingWrite } from './model';

type Save = { snapshot: AccountSnapshot; writes: readonly HoldingWrite[]; confirm?: boolean };

/** The statement changed since it was shown. It is read again, so the member can check it anew. */
export const snapshotChanged = (error: unknown) =>
  error instanceof ApiError && error.status === 412;

/**
 * Corrects positions of one imported snapshot, then confirms its units if asked to. Every write
 * changes the snapshot's version, so they run one after the other, each on the answer before it.
 */
export function useSaveSnapshot() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ snapshot, writes, confirm = false }: Save): Promise<AccountSnapshot> => {
      const params = { accountId: snapshot.accountId, snapshotId: snapshot.id };
      let current = snapshot;
      for (const { securityId, body } of writes) {
        const path =
          '/api/v1/accounts/{accountId}/snapshots/{snapshotId}/holdings/{securityId}/correction';
        const options = { params: { ...params, securityId }, version: ifMatch(current) };
        current = body
          ? await typedApi.put(path, { ...options, body })
          : await typedApi.delete(path, options);
      }
      if (confirm) {
        current = await typedApi.put(
          '/api/v1/accounts/{accountId}/snapshots/{snapshotId}/units-confirmation',
          { params, version: ifMatch(current) },
        );
      }
      return current;
    },
    // Also after a failure: the writes before the failed one are saved.
    onSettled: () => invalidateFinancialData(client),
  });
}
