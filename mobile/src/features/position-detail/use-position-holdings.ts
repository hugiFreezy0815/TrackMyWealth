import { useQueries } from '@tanstack/react-query';

import { accountPositionsQuery } from '@/api/queries/resources';
import type { components } from '@/api/schema';
import { useInvestmentDepots } from '@/features/investments/use-investment-depots';
import type { Position } from '@/features/portfolio-view/model';

export type Holding = {
  account: components['schemas']['AccountRow'];
  asOf: string | null;
  currency: string;
  position: Position;
};

export function usePositionHoldings(securityId: string) {
  const { depots, directoryQueries } = useInvestmentDepots();
  const accounts = [...new Map(depots.map(({ account }) => [account.accountId, account])).values()];
  const positions = useQueries({
    queries: accounts.map(({ accountId }) => ({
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

  const queries = [...directoryQueries, ...positions];
  const failures = queries.filter((query) => query.isError);
  // A missing or failed depot lookup cannot establish that this security is held in only one depot.
  const holdings = failures.length
    ? []
    : accounts.flatMap((account, index): Holding[] => {
        const data = positions[index]?.data;
        return data?.position ? [{ ...data, position: data.position, account }] : [];
      });

  return {
    holdings,
    pending: queries.some((query) => query.isPending),
    error: failures[0]?.error,
    retry: () => void Promise.all(failures.map((query) => query.refetch())),
  };
}
