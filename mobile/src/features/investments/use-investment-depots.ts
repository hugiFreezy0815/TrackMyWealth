import { needsHoldsPositions } from '@/features/portfolio-view/model';
import { usePortfolioDirectory } from '@/features/portfolio-view/use-portfolio-directory';
import { usePositionAccounts } from '@/features/portfolio-view/use-position-accounts';

import { investmentDepots } from './model';

export function useInvestmentDepots() {
  const { portfolios, views } = usePortfolioDirectory();
  const summaryIds = views.flatMap(
    ({ data }) =>
      data?.sections.flatMap((section) =>
        section.accounts
          .filter((account) => needsHoldsPositions(account, section))
          .map(({ accountId }) => accountId),
      ) ?? [],
  );
  const positionAccounts = usePositionAccounts(summaryIds);
  const depots = investmentDepots(
    views.map(({ data }) => data),
    positionAccounts.ids,
  );
  return {
    portfolios,
    views,
    depots,
    summaryIds,
    directoryQueries: [portfolios, ...views, ...positionAccounts.queries],
  };
}
