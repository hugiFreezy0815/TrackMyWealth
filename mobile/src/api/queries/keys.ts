/**
 * API-path-shaped keys; never share a financial cache across authenticated sessions.
 * Every key starts with one of the roots, so invalidation can address a whole resource family.
 */
export const queryRoots = {
  workspace: 'workspace',
  users: 'users',
  portfolios: 'portfolios',
  netWorth: 'net-worth',
  accounts: 'accounts',
  reversalDates: 'reversal-dates',
  categories: 'categories',
  cashFlow: 'cash-flow',
  dataChecks: 'data-checks',
  positions: 'positions',
} as const;

export const queryKeys = {
  workspace: [queryRoots.workspace] as const,
  dataChecks: [queryRoots.dataChecks] as const,
  me: [queryRoots.users, 'me'] as const,
  portfolios: [queryRoots.portfolios] as const,
  portfolio: (id: string) => [queryRoots.portfolios, id] as const,
  portfolioView: (id: string) => [queryRoots.portfolios, id, 'view'] as const,
  netWorth: (currency?: string) => [queryRoots.netWorth, currency ?? 'default'] as const,
  netWorthHistory: (currency: string | undefined, period: string) =>
    [queryRoots.netWorth, currency ?? 'default', 'history', period] as const,
  portfolioHistory: (id: string, period: string) =>
    [queryRoots.portfolios, id, 'history', period] as const,
  accounts: (filters?: object) => [queryRoots.accounts, filters ?? {}] as const,
  account: (id: string) => [queryRoots.accounts, id] as const,
  /** Prefix of every transaction query of one account: lists, counts and single rows. */
  accountTransactionScope: (id: string) => [queryRoots.accounts, id, 'transactions'] as const,
  accountTransactions: (id: string, filters?: object) =>
    [queryRoots.accounts, id, 'transactions', filters ?? {}] as const,
  uncategorizedCount: (accountId: string) =>
    [queryRoots.accounts, accountId, 'transactions', 'uncategorized-count'] as const,
  accountPositions: (accountId: string) => [queryRoots.accounts, accountId, 'positions'] as const,
  /** Positions per security, of one account or of every account that holds some (#696). */
  securityPositions: (filters: { accountId?: string; currency?: string }) =>
    [queryRoots.positions, 'securities', filters] as const,
  allocation: (filters: { accountId?: string; currency?: string }) =>
    [queryRoots.positions, 'allocation', filters] as const,
  holdingsSnapshot: (accountId: string, date: string) =>
    [queryRoots.accounts, accountId, 'snapshots', 'holdings', date] as const,
  snapshot: (accountId: string, snapshotId: string) =>
    [queryRoots.accounts, accountId, 'snapshots', snapshotId] as const,
  reconciliation: (accountId: string, resultId?: string) =>
    [queryRoots.accounts, accountId, 'reconciliations', resultId ?? 'latest'] as const,
  amortisationSchedule: (id: string) => [queryRoots.accounts, id, 'amortisation-schedule'] as const,
  loanRepayments: (id: string, size: number) =>
    [queryRoots.accounts, id, 'repayments', size] as const,
  loanYearlyTotals: (id: string) =>
    [queryRoots.accounts, id, 'repayments', 'yearly-totals'] as const,
  cardStatement: (id: string) => [queryRoots.accounts, id, 'statement'] as const,
  transaction: (accountId: string, transactionId: string) =>
    [queryRoots.accounts, accountId, 'transactions', transactionId] as const,
  reversalDate: (accountId: string, transactionId: string) =>
    [queryRoots.reversalDates, accountId, transactionId] as const,
  transactionHistory: (accountId: string, transactionId: string) =>
    [queryRoots.accounts, accountId, 'transactions', transactionId, 'history'] as const,
  security: (id: string) => ['securities', id] as const,
  categories: (includeInactive?: boolean) =>
    [queryRoots.categories, includeInactive ?? false] as const,
  cashFlow: (month: string, currency?: string) =>
    [queryRoots.cashFlow, month, currency ?? 'default'] as const,
  importBatch: (accountId: string, batchId: string) =>
    [queryRoots.accounts, accountId, 'imports', batchId] as const,
  importRows: (accountId: string, batchId: string, status?: string) =>
    [queryRoots.accounts, accountId, 'imports', batchId, 'rows', status ?? 'all'] as const,
};
