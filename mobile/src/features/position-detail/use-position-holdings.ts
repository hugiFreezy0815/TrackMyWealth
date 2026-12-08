import { useQueries, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { queryKeys } from '@/api/queries/keys';
import { accountPositionsQuery } from '@/api/queries/resources';
import type { components } from '@/api/schema';
import { isAccessFailure, isNotFound } from '@/features/account-detail/access';
import type { PortfolioSection, Position } from '@/features/portfolio-view/model';
import { usePortfolioDirectory } from '@/features/portfolio-view/use-portfolio-directory';

export type Holding = {
  account: components['schemas']['AccountRow'];
  section: PortfolioSection['section'];
  asOf: string | null;
  currency: string;
  position: Position;
};

export function usePositionHoldings(securityId: string) {
  const queryClient = useQueryClient();
  const { portfolios, views } = usePortfolioDirectory();
  // The portfolio view reports a position count for every account with a holdings snapshot,
  // including crypto. The Investments tab has a narrower scope than security detail.
  const rows = views.flatMap(
    ({ data }) =>
      data?.sections.flatMap(({ accounts, section }) =>
        accounts
          .filter(({ positionsCount }) => (positionsCount ?? 0) > 0)
          .map((account) => ({ account, section })),
      ) ?? [],
  );
  const accounts = [...new Map(rows.map((row) => [row.account.accountId, row])).values()];
  const positions = useQueries({
    queries: accounts.map(({ account: { accountId } }) => ({
      ...accountPositionsQuery(accountId),
      select: ({
        positions,
        asOf,
        currency,
      }: components['schemas']['AccountPositionsResponse']) => ({
        position: positions.find((position) => position.securityId === securityId),
        asOf,
        currency,
      }),
    })),
  });

  const queries = [portfolios, ...views, ...positions];
  const errors = queries.filter((query) => query.isError);
  // Access denial (401, 403, 404) suppresses cached figures. Other failures keep a cached result
  // and show it as possibly out of date, like a network error.
  const hardFailure = errors.find(({ error }) => isAccessFailure(error));
  // A 404 can also mean the portfolio or account was removed. Reload the portfolio list and views:
  // once they no longer name it, its request drops out and the remaining holdings show again.
  const notFound = queries.some(({ error }) => isNotFound(error));
  useEffect(() => {
    if (notFound) void queryClient.invalidateQueries({ queryKey: queryKeys.portfolios });
  }, [notFound, queryClient]);
  // A cached result is complete only when every request needed to establish the holding count
  // has data.
  const complete = queries.every((query) => query.data !== undefined);
  const holdings =
    !complete || hardFailure
      ? undefined
      : accounts.flatMap((row, index): Holding[] => {
          const data = positions[index]?.data;
          return data?.position ? [{ ...row, ...data, position: data.position }] : [];
        });

  return {
    holdings,
    pending: queries.some((query) => query.isPending),
    error: hardFailure?.error ?? errors[0]?.error,
    stale: holdings !== undefined && errors.length > 0,
    retry: () => void Promise.all(errors.map((query) => query.refetch())),
  };
}
