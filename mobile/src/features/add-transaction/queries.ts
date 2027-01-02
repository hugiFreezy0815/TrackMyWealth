import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { useIdempotencyKeys } from '@/api/idempotency-key';
import { ifMatch } from '@/api/queries/conflict';
import { invalidateFinancialData } from '@/api/queries/invalidation';
import { queryKeys } from '@/api/queries/keys';
import { typedApi } from '@/api/typed-api';

import type { SecurityRequest, TransactionRequest } from './model';

/** The member's securities, in one account or (null) in all of them. */
export const useHeldSecurities = (accountId: string | null) =>
  useQuery({
    queryKey: queryKeys.heldSecurities(accountId),
    queryFn: ({ signal }) =>
      typedApi.get('/api/v1/positions', { query: accountId ? { accountId } : {}, signal }),
    select: ({ positions }) =>
      positions.map(({ securityId, displayName, isin }) => ({
        id: securityId,
        name: displayName,
        isin,
      })),
  });

/** The known security with this ISIN; null when there is none. */
export const useSecurityByIsin = (isin: string | null) =>
  useQuery({
    queryKey: queryKeys.securityByIsin(isin ?? ''),
    queryFn: async ({ signal }) => {
      try {
        return await typedApi.get('/api/v1/securities', { query: { isin: isin ?? '' }, signal });
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: isin !== null,
  });

export function useCreateSecurity() {
  const client = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    // The ISIN is the identity; only a security without one needs a key against a second copy.
    mutationFn: (body: SecurityRequest) =>
      typedApi.post('/api/v1/securities', {
        body: body.isin ? body : { ...body, idempotencyKey: keys.keyFor(body) },
      }),
    onSuccess: ({ isin }) => {
      keys.succeeded();
      if (isin) void client.invalidateQueries({ queryKey: queryKeys.securityByIsin(isin) });
    },
  });
}

export type SaveTransaction = {
  accountId: string;
  body: TransactionRequest;
  /** The member's own choice; null leaves the server's automatic category. */
  categoryId: string | null;
};

/**
 * Records the transaction once, however often the same entry is sent (ADR 0006), then its
 * category. Once the transaction exists a failed category is only reported: the entry is kept.
 */
export function useSaveTransaction() {
  const client = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ accountId, body, categoryId }: SaveTransaction) => {
      const transaction = await typedApi.post('/api/v1/accounts/{accountId}/transactions', {
        params: { accountId },
        body,
        idempotencyKey: keys.keyFor({ accountId, body }),
      });
      if (!categoryId) return { categorySaved: true };
      try {
        await typedApi.put('/api/v1/accounts/{accountId}/transactions/{transactionId}/category', {
          params: { accountId, transactionId: transaction.id },
          version: ifMatch(transaction),
          body: { categoryId },
        });
        return { categorySaved: true };
      } catch {
        return { categorySaved: false };
      }
    },
    onSuccess: () => {
      keys.succeeded();
      // Not awaited: the form closes at once, and the screen below shows its own refresh.
      void invalidateFinancialData(client);
    },
  });
}
