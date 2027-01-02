import type { AccountSnapshot } from '@/api/queries/resources';

import type { Holding } from './model';

export const correction = (
  over: Partial<NonNullable<Holding['correction']>> = {},
): NonNullable<Holding['correction']> => ({
  correctedAt: '2026-11-02T10:00:00Z',
  costBasisEntered: false,
  statementQuantity: '140',
  statementValue: null,
  statementCostBasis: null,
  statementCostBasisCurrency: null,
  ...over,
});

export const holding = (
  securityId: string,
  quantity: string,
  over: Partial<Holding> = {},
): Holding => ({
  id: 'holding-' + securityId,
  securityId,
  isin: null,
  securityDisplayName: 'Fund ' + securityId,
  quantity,
  reportedCostBasis: null,
  reportedCostBasisCurrency: null,
  costBasisInAccountCurrency: null,
  costBasisIsEstimated: false,
  reportedPrice: null,
  reportedValue: null,
  reportedCurrency: 'CHF',
  correction: null,
  ...over,
});

export const snapshot = (over: Partial<AccountSnapshot> = {}): AccountSnapshot => ({
  id: 'snapshot-1',
  accountId: 'depot',
  snapshotDate: '2026-10-31',
  balance: null,
  currency: 'CHF',
  source: 'DOCUMENT',
  openingBalance: false,
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: null,
  unitsConfirmedAt: null,
  version: 3,
  holdings: [
    holding('world', '312.5'),
    holding('em', '140', { reportedCostBasis: '6000', reportedCostBasisCurrency: 'CHF' }),
  ],
  foreignCashBalances: [],
  ...over,
});
