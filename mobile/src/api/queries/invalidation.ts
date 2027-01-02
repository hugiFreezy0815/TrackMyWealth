import type {
  InfiniteData,
  InvalidateQueryFilters,
  Query,
  QueryClient,
} from '@tanstack/react-query';

import { queryRoots } from './keys';

/** Everything a commit, rollback, account or transaction change can move. */
const FINANCIAL_ROOTS: ReadonlySet<unknown> = new Set([
  queryRoots.netWorth,
  queryRoots.portfolios,
  queryRoots.accounts,
  queryRoots.cashFlow,
  queryRoots.dataChecks,
  queryRoots.transactions,
]);

const isFinancial = (query: Query) => FINANCIAL_ROOTS.has(query.queryKey[0]);

function isPaged(query: Query): boolean {
  const data = query.state.data as Partial<InfiniteData<unknown>> | undefined;
  return Array.isArray(data?.pages) && Array.isArray(data?.pageParams);
}

/**
 * Keeps only the first page of every loaded paged list matching `filters`, then invalidates the
 * matches. TanStack refetches every loaded page of an invalidated infinite query, but a change
 * can shift rows across pages, so the list restarts at page 0. The first page stays rendered
 * meanwhile (and while offline, when the refetch is paused).
 */
export async function invalidateFromFirstPage(
  client: QueryClient,
  filters: InvalidateQueryFilters,
): Promise<void> {
  for (const query of client.getQueryCache().findAll(filters)) {
    if (!isPaged(query)) continue;
    client.setQueryData<InfiniteData<unknown>>(query.queryKey, (data) =>
      data && data.pages.length > 1
        ? { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) }
        : data,
    );
  }
  await client.invalidateQueries(filters);
}

/** Marks all financial data stale and refetches what is on screen, paged lists from page 0. */
export function invalidateFinancialData(client: QueryClient): Promise<void> {
  const foreground = invalidateFromFirstPage(client, { predicate: isFinancial });
  // These dates annotate the list. They must not extend refresh or the lifetime of a save.
  void client.invalidateQueries({ queryKey: [queryRoots.reversalDates] }, { cancelRefetch: false });
  return foreground;
}
