import type { DecimalString } from '@/api/decimal';
import type { AccountSnapshot } from '@/api/queries/resources';
import type { components } from '@/api/schema';
import type { Position } from '@/features/portfolio-view/model';

export type Holding = components['schemas']['SnapshotHoldingResponse'];
export type Correction = components['schemas']['CorrectSnapshotHoldingRequest'];
export type Fix = 'correct' | 'import' | 'later';

/** One row of M36. `units` is the count on screen when the member answered. */
export type Answer =
  { matches: true; units: DecimalString } | { matches: false; fix: Fix; text: string };
export type Answers = Readonly<Record<string, Answer | undefined>>;

/** One write: a null body takes the correction back. */
export type HoldingWrite = { securityId: string; body: Correction | null };

/** The server corrects only positions of an imported statement (#689). */
export const isImported = (snapshot: AccountSnapshot) => snapshot.source === 'DOCUMENT';

export const needsUnitsCheck = (snapshot: AccountSnapshot) =>
  isImported(snapshot) && snapshot.holdings.length > 0 && snapshot.unitsConfirmedAt === null;

const canonical = (value: DecimalString) => {
  const [integer, fraction = ''] = value.split('.');
  const digits = fraction.replace(/0+$/, '');
  return integer.replace(/^0+(?=\d)/, '') + (digits ? '.' + digits : '');
};

/** "150" and "150.0000000000" are the same count. Compared as text, never as a rounded float. */
export const sameDecimal = (a: DecimalString, b: DecimalString) => canonical(a) === canonical(b);

/** Whether the server's column holds the number: it refuses more digits, it does not round. */
export function fits(value: DecimalString, integerDigits: number, fractionDigits: number) {
  const [integer, fraction = ''] = canonical(value).split('.');
  return integer.length <= integerDigits && fraction.length <= fractionDigits;
}

export const isValidUnits = (value: DecimalString | null): value is DecimalString =>
  value !== null && !value.startsWith('-') && !/^[0.]*$/.test(value) && fits(value, 18, 10);

export const isValidCost = (value: DecimalString | null): value is DecimalString =>
  value !== null && !value.startsWith('-') && fits(value, 16, 4);

/** An older server does not send `correction` yet: then nothing is corrected. */
export const unitsCorrected = ({ quantity, correction }: Holding) =>
  correction ? !sameDecimal(quantity, correction.statementQuantity) : false;

/** An answer for units that changed since (another device, a reload) no longer counts. */
export function currentAnswer(holding: Holding, answers: Answers): Answer | undefined {
  const answer = answers[holding.securityId];
  return answer?.matches && !sameDecimal(answer.units, holding.quantity) ? undefined : answer;
}

export type UnitsPlan = {
  /** Rows whose corrected units are missing or impossible. Nothing is saved while there are any. */
  invalid: string[];
  writes: HoldingWrite[];
  /** Every row matches or is corrected (PO 2027-01-02). Otherwise the check stays open. */
  confirm: boolean;
  importNewer: boolean;
};

/** What "Done" does with the answers. */
export function planUnits(
  holdings: readonly Holding[],
  answers: Answers,
  parse: (text: string) => DecimalString | null,
): UnitsPlan {
  const plan: UnitsPlan = { invalid: [], writes: [], confirm: true, importNewer: false };
  for (const holding of holdings) {
    const answer = currentAnswer(holding, answers);
    if (answer?.matches) continue;
    if (answer?.fix !== 'correct') {
      plan.confirm = false;
      if (answer?.fix === 'import') plan.importNewer = true;
      continue;
    }
    const quantity = parse(answer.text);
    if (!isValidUnits(quantity)) plan.invalid.push(holding.securityId);
    // Already saved by an attempt that failed later on: not sent twice.
    else if (!sameDecimal(quantity, holding.quantity)) {
      // Without the cost basis: it is the cost of other units (see data-checks.md).
      plan.writes.push({ securityId: holding.securityId, body: { quantity } });
    }
  }
  return plan;
}

export type CostDraft = { text: string; currency: string; estimated: boolean };
export type CostDrafts = Readonly<Record<string, CostDraft | undefined>>;

/** The positions "Add cost basis" lists: those without one, and those a member entered. */
export function costBasisHoldings(
  snapshot: AccountSnapshot,
  positions: readonly Position[],
): Holding[] {
  // A position can have a cost basis from its orders that the snapshot does not know.
  const missing = new Set(
    positions.filter(({ costBasis }) => costBasis === null).map(({ securityId }) => securityId),
  );
  return snapshot.holdings.filter(
    ({ securityId, correction }) => missing.has(securityId) || correction?.costBasisEntered,
  );
}

export function planCostBasis(
  holdings: readonly Holding[],
  drafts: CostDrafts,
  parse: (text: string) => DecimalString | null,
): { invalid: string[]; writes: HoldingWrite[] } {
  const invalid: string[] = [];
  const writes: HoldingWrite[] = [];
  for (const holding of holdings) {
    const { securityId, correction } = holding;
    const draft = drafts[securityId];
    if (!draft) continue;
    // The request is the whole correction: corrected units left out would be the statement's again.
    const units = unitsCorrected(holding) ? { quantity: holding.quantity } : null;
    if (draft.text.trim() === '') {
      if (correction?.costBasisEntered) writes.push({ securityId, body: units });
      continue;
    }
    const costBasis = parse(draft.text);
    if (!isValidCost(costBasis)) {
      invalid.push(securityId);
      continue;
    }
    const unchanged =
      correction?.costBasisEntered &&
      holding.reportedCostBasis !== null &&
      sameDecimal(costBasis, holding.reportedCostBasis) &&
      draft.currency === holding.reportedCostBasisCurrency &&
      draft.estimated === holding.costBasisIsEstimated;
    if (unchanged) continue;
    writes.push({
      securityId,
      body: {
        ...units,
        costBasis,
        costBasisCurrency: draft.currency,
        costBasisIsEstimated: draft.estimated,
      },
    });
  }
  return { invalid, writes };
}
