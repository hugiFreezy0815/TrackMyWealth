import {
  useAccount,
  useAccountBalance,
  useAccountPositions,
  useNetWorth,
  usePositionAllocation,
  useRecentAccountActivity,
  useSecurityPositions,
  useWorkspace,
} from '@/api/queries/resources';
import { isAccessFailure } from '@/features/account-detail/access';

import { investmentFigures, mergedPositions } from './model';
import { useInvestmentDepots } from './use-investment-depots';

/** `scopeCurrency`: the currency of the Overview Depot tile that opened the screen, if any. */
export function useInvestments(accountId?: string, scopeCurrency?: string) {
  const { portfolios, views, depots, summaryIds, directoryQueries } = useInvestmentDepots();
  const depot = depots.find(({ account }) => account.accountId === accountId);
  const depotView = depot
    ? views.find(({ data }) =>
        data?.sections.some(({ accounts }) =>
          accounts.some((account) => account.accountId === depot.account.accountId),
        ),
      )
    : undefined;
  const directoryPending = directoryQueries.some(({ isPending }) => isPending);
  const directoryComplete = directoryQueries.every(({ data }) => data != null);
  const directoryFailed = directoryQueries.some(({ isError, data }) => isError && data == null);
  // Only a complete directory proves a depot does not exist: then the screen falls back to All
  // depots. While a view or summary that could list it has failed, the depot is not called
  // missing; the screen says it could not load, beside that request's error banner and retry.
  const directorySettled = portfolios.data != null && !directoryPending;
  const invalidScope = Boolean(accountId && !depot && directoryComplete);
  const scopeUnavailable = Boolean(accountId && !depot && directorySettled && !directoryComplete);
  const showAll = !accountId || invalidScope;
  const workspace = useWorkspace();
  const currency = scopeCurrency ?? workspace.data?.currency;
  const netWorth = useNetWorth(currency, { enabled: showAll && currency != null });
  const selectedId = depot?.account.accountId ?? '';
  const needsBalance = depot != null && depot.account.currency !== depot.portfolioCurrency;
  const balance = useAccountBalance(needsBalance ? selectedId : '', depot?.account.currency);
  const account = useAccount(selectedId);
  const hasActivity = account.data?.hasTransactions === true;
  const activity = useRecentAccountActivity(selectedId, hasActivity);
  const readsAll = showAll && currency != null;
  const depotPositions = useAccountPositions(selectedId);
  // One row per security: the server merges the depots (#873).
  const allPositions = useSecurityPositions({ currency }, { enabled: readsAll });
  const allocation = usePositionAllocation(
    depot ? { accountId: selectedId, currency: depot.account.currency } : { currency },
    { enabled: depot != null || readsAll },
  );
  const positions = depot ? depotPositions : readsAll ? allPositions : undefined;
  // A denied read must not leave earlier figures on the screen.
  const denied = isAccessFailure(positions?.error);
  const listed = depot
    ? depotPositions.data
    : allPositions.data &&
      mergedPositions(
        allPositions.data,
        new Set(depots.map(({ account: { accountId } }) => accountId)),
      );

  return {
    depots,
    depot,
    showAll,
    invalidScope,
    scopeUnavailable,
    directoryPending,
    directoryComplete,
    directoryFailed,
    directoryQueries,
    portfolios: portfolios.data,
    valueQueries: showAll
      ? [workspace, ...(currency ? [netWorth] : [])]
      : needsBalance
        ? [balance]
        : [],
    account,
    // The selected depot's summary, unless the directory already lists that same query: one
    // error banner and one refetch per request.
    accountQueries: selectedId && !summaryIds.includes(selectedId) ? [account] : [],
    activity: hasActivity ? activity : undefined,
    figures: investmentFigures(
      depot,
      showAll ? netWorth.data : undefined,
      depot ? depotPositions.data : undefined,
      balance.data,
      balance.isError && balance.data == null,
    ),
    // The queries behind the figures shown: the value and performance, and the positions.
    figureQueries: [
      ...(showAll
        ? currency
          ? [netWorth]
          : []
        : [...(depotView ? [depotView] : []), ...(needsBalance ? [balance] : [])]),
      ...(positions ? [positions, allocation] : []),
    ],
    list: positions && {
      /** The one depot listed; none when the list merges all depots. */
      account: depot?.account,
      query: positions,
      data: denied ? undefined : listed,
    },
    allocation: positions && allocation,
  };
}
