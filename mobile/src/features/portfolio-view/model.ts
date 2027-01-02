import { labelFor } from '@/api/enum-label';
import type { components } from '@/api/schema';
import type { IconName } from '@/components/shared';

/** All financial values are generated DecimalString API data; never derive a total here. */
export type PortfolioView = components['schemas']['PortfolioViewResponse'];
export type PortfolioListItem = components['schemas']['PortfolioListItemResponse'];
export type PortfolioSection = PortfolioView['sections'][number];
export type PortfolioAccount = PortfolioSection['accounts'][number];
export type Position = components['schemas']['AccountPositionResponse'];
export type PositionsResponse = components['schemas']['AccountPositionsResponse'];

/** A message id and its values. */
export type NoGainReason = { id: string; values?: Record<string, string> };

/** A position as the lists show it: of one account, or one security merged across accounts. */
export type ListedPosition = Position & {
  merged?: {
    accountCount: number;
    /** Every holder is one of the listed depots; else the row says "accounts". */
    depotsOnly: boolean;
    /** The oldest statement among the holders. */
    asOf: string;
    /** Why the server sends no gain; null when it sends one. */
    noGain: NoGainReason | null;
  };
};

/** Positions shown inline per depot or crypto account (spec S2, "up to 5 positions"). */
export const INLINE_POSITIONS = 5;

/** #452: read through labelFor, so a section from a newer server shows as "Other". */
export const SECTION_LABELS = {
  CASH_AND_SAVINGS: 'portfolio.section.cash',
  PILLAR_3A: 'portfolio.section.pillar3a',
  PENSION: 'portfolio.section.pension',
  DEPOT: 'portfolio.section.depot',
  CRYPTO: 'portfolio.section.crypto',
  CARDS: 'portfolio.section.cards',
  PROPERTY_AND_MORTGAGE: 'portfolio.section.property',
  OTHER: 'portfolio.section.other',
} as const;

/** Section icons from the Figma icon set (M05); the ones M05 does not draw follow the same set. */
const SECTION_ICONS: Record<keyof typeof SECTION_LABELS, IconName> = {
  CASH_AND_SAVINGS: 'wallet',
  PILLAR_3A: 'piggy-bank',
  PENSION: 'shield',
  DEPOT: 'trending-up',
  CRYPTO: 'pie-chart',
  CARDS: 'credit-card',
  PROPERTY_AND_MORTGAGE: 'building',
  OTHER: 'layers',
};

export const PORTFOLIO_TYPE_LABELS = {
  BANK: 'portfolio.type.bank',
  PORTFOLIO: 'portfolio.type.portfolio',
  PILLAR_3A: 'portfolio.type.pillar3a',
  PENSION_FUND: 'portfolio.type.pensionFund',
  CRYPTO: 'portfolio.type.crypto',
  PERSONAL_ASSETS: 'portfolio.type.personal',
  MIXED: 'portfolio.type.mixed',
} as const;

export const ACCOUNT_TYPE_LABELS = {
  CASH: 'portfolio.account.cash',
  SAVINGS: 'portfolio.account.savings',
  SECURITIES: 'portfolio.account.securities',
  MANAGED_MANDATE: 'portfolio.account.mandate',
  PENSION: 'portfolio.account.pension',
  VESTED_BENEFITS: 'portfolio.account.vested',
  CREDIT_CARD: 'portfolio.account.card',
  MORTGAGE: 'portfolio.account.mortgage',
  LOAN: 'portfolio.account.loan',
  CRYPTO: 'portfolio.account.crypto',
  CUSTOM_ASSET: 'portfolio.account.property',
} as const;

const NO_TYPE_BADGE = '';

export function sectionMessageKey(section: string): string {
  return labelFor(SECTION_LABELS, section, SECTION_LABELS.OTHER);
}

export function sectionIcon(section: string): IconName {
  return labelFor<string>(SECTION_ICONS, section, SECTION_ICONS.OTHER) as IconName;
}

/** Spec header #3: an unknown portfolio type shows no badge (null). */
export function typeMessageKey(type: string): string | null {
  return labelFor(PORTFOLIO_TYPE_LABELS, type, NO_TYPE_BADGE) || null;
}

export function accountTypeMessageKey(type: string): string {
  return labelFor(ACCOUNT_TYPE_LABELS, type, 'portfolio.account.other');
}

/** Calendar-day difference; never an elapsed-hours calculation or a financial calculation. */
export function daysUntil(dueDate: string, now: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate);
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const due = Date.UTC(year, month - 1, day);
  if (new Date(due).getUTCMonth() !== month - 1 || new Date(due).getUTCDate() !== day) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((due - today) / 86_400_000);
}

export type AccountRowEntry = {
  account: PortfolioAccount;
  /** Shown indented under its property: only when that property is a row of the same section. */
  nested: boolean;
};

export function accountRows(section: PortfolioSection): AccountRowEntry[] {
  // The backend owns section order; only nest mortgages under their property, never reorder
  // unrelated rows or move an account into a section that the backend did not send.
  const rows = section.accounts;
  if (section.section !== 'PROPERTY_AND_MORTGAGE') {
    return rows.map((account) => ({ account, nested: false }));
  }
  const properties = new Set(rows.map((row) => row.accountId));
  const children = new Map<string, PortfolioAccount[]>();
  for (const row of rows) {
    const parent = row.linkedPropertyAccountId;
    if (parent && parent !== row.accountId && properties.has(parent)) {
      children.set(parent, [...(children.get(parent) ?? []), row]);
    }
  }
  const nested = new Set([...children.values()].flat().map((row) => row.accountId));
  return rows
    .filter((row) => !nested.has(row.accountId))
    .flatMap((row) => [
      { account: row, nested: false },
      ...(children.get(row.accountId) ?? []).map((child) => ({ account: child, nested: true })),
    ]);
}

/** Positions exist only for a depot or crypto account the server counted positions for. */
export function hasPositions(account: PortfolioAccount, section: PortfolioSection): boolean {
  return (
    (section.section === 'DEPOT' || section.section === 'CRYPTO') &&
    account.positionsCount != null &&
    account.positionsCount > 0
  );
}

/**
 * M05: the only depot or card of a section has no row of its own, because the row would repeat the
 * subtotal (PO 2026-12-03). It keeps the row when that says more than the section header does:
 * another currency, another value status, or a depot without positions to show.
 */
export function soleAccount(
  section: PortfolioSection,
  portfolioCurrency: string,
): PortfolioAccount | null {
  const [account, ...others] = section.accounts;
  if (
    !account ||
    others.length > 0 ||
    account.currency !== portfolioCurrency ||
    account.valueStatus !== section.valueStatus
  ) {
    return null;
  }
  return section.section === 'CARDS' || hasPositions(account, section) ? account : null;
}

/** Accounts whose value is unknown: named in the explanation sheet (NFR-UX-003). */
export function unknownAccounts(sections: readonly PortfolioSection[]): PortfolioAccount[] {
  return sections
    .flatMap((section) => section.accounts)
    .filter((account) => !account.valueKnown || account.valueStatus === 'UNKNOWN');
}

/**
 * The Investments scope includes depots that hold positions and Pillar 3a accounts with positions.
 * A DEPOT row tracked as a balance only (holdsPositions = false, e.g. a managed mandate) is left
 * out: its positions request answers 422 POSITIONS_NOT_APPLICABLE. The view row does not carry
 * holdsPositions, so a depot without a snapshot yet (positionsCount = null) needs the account
 * summary's flag from `positionAccountIds`; a snapshot proves the account holds positions.
 * `needsHoldsPositions` names the rows that need it.
 */
export function isInvestmentDepot(
  account: PortfolioAccount,
  section: PortfolioSection,
  positionAccountIds?: ReadonlySet<string>,
): boolean {
  if (account.positionsCount != null) {
    return section.section === 'DEPOT' || section.section === 'PILLAR_3A';
  }
  return section.section === 'DEPOT' && positionAccountIds?.has(account.accountId) === true;
}

/** A depot row whose Investments scope depends on the account summary's holdsPositions. */
export function needsHoldsPositions(account: PortfolioAccount, section: PortfolioSection): boolean {
  return section.section === 'DEPOT' && account.positionsCount == null;
}

export type PositionSort = {
  key: 'name' | 'units' | 'costBasis' | 'value' | 'gain';
  direction: 'ascending' | 'descending';
};

/** Use list rows where the table columns would not fit, including at 200% zoom. */
export const POSITION_TABLE_MIN_WIDTH = 600;
