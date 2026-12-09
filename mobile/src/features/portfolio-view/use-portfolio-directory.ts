import { useQueries } from '@tanstack/react-query';

import { portfolioViewQuery, usePortfolios } from '@/api/queries/resources';

export function usePortfolioDirectory() {
  const portfolios = usePortfolios();
  const views = useQueries({
    queries: (portfolios.data ?? []).map(({ id }) => portfolioViewQuery(id)),
  });
  return { portfolios, views };
}
