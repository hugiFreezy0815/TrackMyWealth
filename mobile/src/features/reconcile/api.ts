import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import type { DecimalString } from '@/api/decimal';
import { useIdempotencyKeys } from '@/api/idempotency-key';
import { problemReaction } from '@/api/problems';
import { ifMatch } from '@/api/queries/conflict';
import { invalidateFinancialData } from '@/api/queries/invalidation';
import { queryKeys } from '@/api/queries/keys';
import type { components } from '@/api/schema';
import { typedApi } from '@/api/typed-api';

export type Reconciliation = components['schemas']['ReconciliationResultResponse'];
export type Decision = 'accept' | 'dismiss' | 'fee';

/** The named result, or without an id (from S3) the account's newest one. Null: there is none. */
export const useReconciliation = (accountId: string, resultId?: string) =>
  useQuery<Reconciliation | null>({
    queryKey: queryKeys.reconciliation(accountId, resultId),
    queryFn: async ({ signal }) => {
      if (resultId) {
        return typedApi.get('/api/v1/accounts/{accountId}/reconciliations/{resultId}', {
          params: { accountId, resultId },
          signal,
        });
      }
      const page = await typedApi.get('/api/v1/accounts/{accountId}/reconciliations', {
        params: { accountId },
        query: { size: 50 },
        signal,
      });
      return page.content.find(({ status }) => status === 'OPEN') ?? page.content[0] ?? null;
    },
    enabled: !!accountId,
    // A decision is taken on the figure shown: never on one from an earlier visit.
    refetchOnMount: 'always',
  });

export const useStatementBalance = (accountId: string, snapshotId?: string) =>
  useQuery({
    queryKey: queryKeys.snapshot(accountId, snapshotId ?? ''),
    queryFn: ({ signal }) =>
      typedApi.get('/api/v1/accounts/{accountId}/snapshots/{snapshotId}', {
        params: { accountId, snapshotId: snapshotId ?? '' },
        signal,
      }),
    enabled: !!accountId && !!snapshotId,
  });

/** The size of the server's difference: only its sign is dropped, nothing is computed. */
export const sizeOf = (difference: DecimalString): DecimalString =>
  difference.replace(/^-/, '') as DecimalString;

/**
 * The signed ledger entry that closes the difference, as the server books it on "accept": what a
 * liability owes moves against its ledger, so there the sign turns.
 */
export function adjustmentOf(difference: DecimalString, nature: string): DecimalString {
  if (nature !== 'LIABILITY') return difference;
  return (difference.startsWith('-') ? difference.slice(1) : '-' + difference) as DecimalString;
}

/** The difference was read again and is not the one the member decided on. */
export class DifferenceChangedError extends Error {}

/** The figure on screen was out of date. It is read again, so the member can decide on the new one. */
export function differenceChanged(error: unknown): boolean {
  if (error instanceof DifferenceChangedError) return true;
  return (
    error instanceof ApiError &&
    (error.status === 412 || problemReaction(error).sentCode === 'RECONCILIATION_STALE')
  );
}

/** Each decision returns the result as the server has it afterwards. */
export function useDecision(accountId: string) {
  const client = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({
      result,
      decision,
      note,
    }: {
      result: Reconciliation;
      decision: Decision | 'reopen';
      note: string;
    }): Promise<Reconciliation> => {
      const params = { accountId, resultId: result.id };
      const version = ifMatch(result);
      const base = '/api/v1/accounts/{accountId}/reconciliations/{resultId}';
      if (decision === 'accept') {
        return typedApi.post(`${base}/accept` as const, { params, version, body: { note } });
      }
      if (decision === 'dismiss') {
        return typedApi.post(`${base}/dismiss` as const, { params, version, body: { note } });
      }
      if (decision === 'reopen') {
        return typedApi.post(`${base}/reopen` as const, { params, version });
      }
      // A booking has no If-Match on the difference, so the figure is compared here.
      const read = () =>
        typedApi.get('/api/v1/accounts/{accountId}/reconciliations/{resultId}', { params });
      const current = await read();
      if (
        current.status !== 'OPEN' ||
        current.version !== result.version ||
        current.differenceAmount === null
      ) {
        throw new DifferenceChangedError();
      }
      const body = {
        transactionType: 'FEE',
        bookingDate: current.asOf,
        // Money that left the account, for an asset and a liability alike.
        amount: ('-' + sizeOf(current.differenceAmount)) as DecimalString,
        currency: current.currency,
      };
      await typedApi.post('/api/v1/accounts/{accountId}/transactions', {
        params: { accountId },
        body,
        idempotencyKey: keys.keyFor({ accountId, resultId: result.id, body }),
      });
      keys.succeeded();
      // The fee is booked: a failed read must not look like a failed booking and invite a second one.
      return read().catch(() => current);
    },
    // Also after a failure: the server may have refreshed the difference or saved the decision.
    onSettled: () => invalidateFinancialData(client),
  });
}
