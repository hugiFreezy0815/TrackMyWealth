import type { Href } from 'expo-router';

import type { NetWorthSection } from '@/api/queries/resources';
import type { components } from '@/api/schema';
import { recognizedValueStatus } from '@/components/shared/value-status';
import type { DataCheck } from '@/features/data-checks/model';
import { compareMagnitude, isNegativeAmount } from '@/features/overview/overview-model';

export type SectionAccount = components['schemas']['AccountListItemResponse'];

/** The route segment of every section: the API value in lower case, e.g. `cash-and-savings`. */
const SLUGS: Readonly<Record<NetWorthSection, string>> = {
  CASH_AND_SAVINGS: 'cash-and-savings',
  PILLAR_3A: 'pillar-3a',
  PENSION: 'pension',
  DEPOT: 'depot',
  CRYPTO: 'crypto',
  CARDS: 'cards',
  PROPERTY_AND_MORTGAGE: 'property-and-mortgage',
  OTHER: 'other',
};

export function sectionFromSlug(slug: unknown): NetWorthSection | undefined {
  return (Object.keys(SLUGS) as NetWorthSection[]).find((section) => SLUGS[section] === slug);
}

/** `currency` keeps the currency of the tile that led here, so the totals match. */
export function sectionHref(section: NetWorthSection, currency?: string): Href {
  return {
    pathname: '/overview/sections/[section]',
    params: { section: SLUGS[section], ...(currency ? { currency } : {}) },
  };
}

export function sectionActivityHref(section: NetWorthSection): Href {
  return {
    pathname: '/overview/sections/[section]/activity',
    params: { section: SLUGS[section] },
  };
}

export const ACCOUNT_SORTS = ['value', 'name', 'portfolio'] as const;
export type AccountSort = (typeof ACCOUNT_SORTS)[number];

/** Highest first; a debt is negative as sent, and an unknown value comes last. */
function byValue(left: SectionAccount, right: SectionAccount): number {
  const a = left.balanceInRequestedCurrency;
  const b = right.balanceInRequestedCurrency;
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  const negative = isNegativeAmount(a);
  if (negative !== isNegativeAmount(b)) return negative ? 1 : -1;
  return negative ? compareMagnitude(a, b) : compareMagnitude(b, a);
}

/** Orders the rows by what the server sent; equal rows keep the server's order. */
export function orderAccounts(
  accounts: readonly SectionAccount[],
  sort: AccountSort,
  locale: string,
): SectionAccount[] {
  return [...accounts].sort((left, right) =>
    sort === 'value'
      ? byValue(left, right)
      : sort === 'name'
        ? left.name.localeCompare(right.name, locale)
        : left.portfolioName.localeCompare(right.portfolioName, locale) || byValue(left, right),
  );
}

/** The converted value below the account's own; null where it would only repeat or hide it. */
export function convertedValue(account: SectionAccount): string | null {
  return account.valueKnown && account.requestedCurrency !== account.currency
    ? account.balanceInRequestedCurrency
    : null;
}

/**
 * The status of the value the total counts. A date only belongs to a value that is old itself: with
 * an outdated exchange rate alone, the statement's date would name the wrong reason.
 */
export function accountStatus(account: SectionAccount) {
  const status = recognizedValueStatus(account.requestedValueStatus);
  return {
    status,
    date:
      status === 'STALE' && recognizedValueStatus(account.valueStatus) !== 'STALE'
        ? null
        : account.valueSourceDate,
  };
}

/** The open checks of a section: those that affect its total or belong to one of its accounts. */
export function sectionChecks(
  checks: readonly DataCheck[],
  section: NetWorthSection,
  accounts: readonly SectionAccount[],
): DataCheck[] {
  const ids = new Set(accounts.map(({ id }) => id));
  return checks.filter(
    (check) =>
      check.affectedSections.includes(section) ||
      (check.accountId !== null && ids.has(check.accountId)),
  );
}
