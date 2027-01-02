import type { components } from '@/api/schema';

export type DataCheck = components['schemas']['DataCheckResponse'];
export type ResolvedDataCheck = components['schemas']['ResolvedDataCheckResponse'];
export type CheckGroup = 'balances' | 'investments' | 'transactions';
type Kind = DataCheck['kind'];

/** The filter chips of M35. A kind this version does not know is listed under "All" only. */
const GROUPS: Readonly<Record<Kind, CheckGroup>> = {
  BALANCE_DIFFERS: 'balances',
  VALUE_UNKNOWN: 'balances',
  VALUE_STALE: 'balances',
  STATEMENT_GAP: 'balances',
  COST_BASIS_MISSING: 'investments',
  COST_BASIS_FOREIGN: 'investments',
  SECURITY_UNRESOLVED: 'investments',
  SECURITY_INCOMPLETE: 'investments',
  NEGATIVE_UNITS: 'investments',
  SELL_WITHOUT_BUY: 'investments',
  UNCATEGORISED: 'transactions',
  DUPLICATE_SUSPECTED: 'transactions',
};

export const CHECK_GROUPS: readonly CheckGroup[] = ['balances', 'investments', 'transactions'];

export function groupOf(check: DataCheck): CheckGroup | undefined {
  return Object.prototype.hasOwnProperty.call(GROUPS, check.kind) ? GROUPS[check.kind] : undefined;
}

/** S1 banner, web header badge and the line above the list: the checks that make a total uncertain. */
export function affectingTotal(checks: readonly DataCheck[]): DataCheck[] {
  return checks.filter((check) => check.severity === 'AFFECTS_TOTAL');
}

/** `/checks?account=…&kind=…` */
export type CheckScope = { accountId?: string; kind?: string };

export function inScope(checks: readonly DataCheck[], { accountId, kind }: CheckScope) {
  return checks.filter(
    (check) => (!accountId || check.accountId === accountId) && (!kind || check.kind === kind),
  );
}

/** Where a check is fixed. Null: the card explains the check, the app has no fix for it yet. */
export type CheckFix =
  | { type: 'reconcile'; accountId: string; reconciliationId: string }
  | { type: 'import'; accountId: string }
  | { type: 'uncategorised'; accountId: string }
  | { type: 'transaction'; accountId: string; transactionId: string }
  | { type: 'costBasis'; accountId: string; accountName: string };

export function fixFor(check: DataCheck): CheckFix | null {
  const { accountId } = check;
  if (!accountId) return null;
  // Without a ledger (a car, vested benefits) the account takes no statement.
  const importStatement: CheckFix | null =
    check.accountHasTransactions === false ? null : { type: 'import', accountId };
  switch (check.kind) {
    case 'BALANCE_DIFFERS':
      return check.reconciliationId
        ? { type: 'reconcile', accountId, reconciliationId: check.reconciliationId }
        : null;
    case 'VALUE_UNKNOWN':
      // No statement carries the value of a property; the app can only set it when adding one.
      return check.affectedSections.includes('PROPERTY_AND_MORTGAGE') ? null : importStatement;
    case 'VALUE_STALE':
    case 'STATEMENT_GAP':
      return importStatement;
    case 'UNCATEGORISED':
      return { type: 'uncategorised', accountId };
    case 'COST_BASIS_MISSING':
      return { type: 'costBasis', accountId, accountName: check.accountName ?? '–' };
    case 'NEGATIVE_UNITS':
    case 'SELL_WITHOUT_BUY':
    case 'DUPLICATE_SUSPECTED': {
      const transactionId = check.transactionIds[0];
      return transactionId ? { type: 'transaction', accountId, transactionId } : null;
    }
    default:
      return null;
  }
}

/** The fixes that lead to another screen; a cost basis is entered in a sheet over the list. */
export type CheckLink = Exclude<CheckFix, { type: 'costBasis' }>;

/** A stable list key: a security has one check per kind and account, an import one per batch. */
export function checkKey(check: DataCheck): string {
  return [
    check.kind,
    check.accountId,
    check.securityId,
    check.reconciliationId,
    ...check.importBatchIds,
  ].join(':');
}
