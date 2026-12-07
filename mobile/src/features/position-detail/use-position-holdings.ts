import { useQueries } from '@tanstack/react-query';

import { accountPositionsQuery } from '@/api/queries/resources';
import type { components } from '@/api/schema';
import { ApiError, NetworkError } from '@/api/client';
import { isAccessFailure } from '@/features/account-detail/access';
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
  const hardFailure = errors.find(({ error }) => !isTransient(error));
  // A cached result is complete only when every request needed to establish the holding count
  // has data. Access denial takes precedence over any other failure and suppresses cached figures.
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

function isTransient(error: unknown) {
  return (
    !isAccessFailure(error) &&
    (error instanceof NetworkError ||
      (error instanceof ApiError &&
        (error.status >= 500 || error.status === 429 || error.status === 408)))
  );
}
