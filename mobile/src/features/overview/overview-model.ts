import { labelFor } from '@/api/enum-label';
import type { components } from '@/api/schema';
import { requestedHistoryStart } from '@/features/value-history/period';

export type Portfolio = components['schemas']['PortfolioListItemResponse'];
export type NetWorth = components['schemas']['NetWorthResponse'];
export type Account = components['schemas']['AccountListItemResponse'];
export type CashFlow = components['schemas']['CashFlowResponse'];
export type ValueHistory = components['schemas']['ValueHistoryResponse'];
export type CurrencyAmount = components['schemas']['CurrencyAmount'];
export type Section = components['schemas']['NetWorthSectionResponse'];

/** Empty means no figures have ever been entered, not merely a total of zero. */
export function isFirstRunEmpty(portfolios: readonly Portfolio[], netWorth: NetWorth): boolean {
  const onlyDefault =
    portfolios.length === 0 ||
    (portfolios.length === 1 &&
      portfolios[0].personalAssetsDefault &&
      portfolios[0].activeAccountCount === 0);
  return onlyDefault && netWorth.accounts.length === 0;
}

export function unreconciledAccounts(accounts: readonly Account[]): Account[] {
  return accounts.filter((account) => !account.archived && account.valueStatus === 'UNRECONCILED');
}

export function unknownValuations(netWorth: NetWorth): NetWorth['accounts'] {
  return netWorth.accounts.filter((account) => !account.valueKnown);
}

/** Decimal-string magnitude comparison without Number, parseFloat or arithmetic. */
export function compareMagnitude(left: string, right: string): number {
  const normalize = (value: string) => {
    const [integer, fraction = ''] = value.replace(/^-/, '').split('.');
    return { integer: integer.replace(/^0+(?=\d)/, ''), fraction: fraction.replace(/0+$/, '') };
  };
  const a = normalize(left);
  const b = normalize(right);
  if (a.integer.length !== b.integer.length) return a.integer.length - b.integer.length;
  if (a.integer !== b.integer) return a.integer < b.integer ? -1 : 1;
  const paddedA = a.fraction.padEnd(Math.max(a.fraction.length, b.fraction.length), '0');
  const paddedB = b.fraction.padEnd(Math.max(a.fraction.length, b.fraction.length), '0');
  return paddedA === paddedB ? 0 : paddedA < paddedB ? -1 : 1;
}

/** Only the *order* changes here; all amounts remain exactly as supplied by the API. */
export function largestLiabilities(netWorth: NetWorth) {
  return netWorth.accounts
    .filter(
      (account) => account.nature === 'LIABILITY' && account.valueKnown && account.value !== null,
    )
    .sort((a, b) => compareMagnitude(b.value!, a.value!));
}

export function currencyAmount(
  entries: readonly CurrencyAmount[],
  currency: string,
): CurrencyAmount | undefined {
  return entries.find((entry) => entry.currency === currency);
}

/** The UI hides pending review when it is genuinely zero; it never derives a new amount. */
export function hasNonZeroAmount(value: string | null | undefined): boolean {
  return value != null && !/^-?0+(?:\.0+)?$/.test(value);
}

/** Sign test on the server's decimal string ("-0.00" is not negative). */
export function isNegativeAmount(value: string | null | undefined): boolean {
  return value != null && value.startsWith('-') && hasNonZeroAmount(value);
}

/**
 * Relative widths for a decorative two-part bar (aria-hidden, spec #14). The result
 * only sizes two flex boxes; it is never displayed, announced or used for another figure.
 */
export function barWeights(first: string, second: string): [number, number] | null {
  const weight = (value: string) => Math.max(0, Number(value.replace(/^-/, '')) || 0);
  const weights: [number, number] = [weight(first), weight(second)];
  return weights[0] + weights[1] > 0 ? weights : null;
}

/** `GET /portfolios` carries each portfolio's return for this period only. */
export const PORTFOLIO_LIST_PERIOD = '1M';

/**
 * A portfolio's return over `period`: from its list item, or from its own history for the periods
 * the list does not carry. Null when the return starts after the period does: neither the row nor
 * the table cell has room to say "since", and a part-period return must not read as the whole
 * period's (PO 2026-11-21).
 */
export function portfolioReturn(
  item: Portfolio,
  period: ValueHistory['period'],
  history?: ValueHistory,
): string | null {
  const change =
    item.change?.period === period
      ? item.change
      : history?.period === period
        ? { ...history.change, from: requestedHistoryStart(history) }
        : null;
  return change && change.returnFrom === change.from ? change.returnPercent : null;
}

/** #379 data-quality warning codes the overview can name (DataQualityWarningValues). */
export const DATA_WARNING_LABELS = {
  TRANSACTIONS_BEFORE_OPENING_BALANCE: 'overview.dataWarning.TRANSACTIONS_BEFORE_OPENING_BALANCE',
  BOOKED_BEFORE_OPENING_BALANCE: 'overview.dataWarning.BOOKED_BEFORE_OPENING_BALANCE',
  OPEN_RECONCILIATION_DIFFERENCE: 'overview.dataWarning.OPEN_RECONCILIATION_DIFFERENCE',
} as const;
export const OTHER_DATA_WARNING = 'overview.dataWarning.other';

/** Message ids for the warnings, de-duplicated: unknown codes collapse to one generic line. */
export function dataWarningMessageIds(warnings: readonly string[]): string[] {
  return Array.from(
    new Set(warnings.map((code) => labelFor(DATA_WARNING_LABELS, code, OTHER_DATA_WARNING))),
  );
}

export function scopeCurrencies(workspaceCurrency: string | undefined): string[] {
  return Array.from(
    new Set(
      [workspaceCurrency, 'CHF', 'EUR', 'USD', 'GBP'].filter((value): value is string =>
        Boolean(value),
      ),
    ),
  );
}

export function monthKey(now: Date): string {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0')].join('-');
}
