import type { AccountSnapshot } from '@/api/queries/resources';
import type { Position } from '@/features/portfolio-view/model';

import {
  costBasisHoldings,
  fits,
  isValidCost,
  isValidUnits,
  needsUnitsCheck,
  planCostBasis,
  planUnits,
  sameDecimal,
  type Answers,
} from './model';
import { correction, holding, snapshot } from './test-fixtures';

const parse = (text: string) => (/^-?\d+(\.\d+)?$/.test(text) ? text : null);
const matches = (units: string) => ({ matches: true, units }) as const;
const differs = (text: string, fix: 'correct' | 'import' | 'later' = 'correct') =>
  ({ matches: false, fix, text }) as const;

describe('decimals', () => {
  it('compares counts as text, without rounding', () => {
    expect(sameDecimal('150', '150.0000000000')).toBe(true);
    expect(sameDecimal('0150.50', '150.5')).toBe(true);
    expect(sameDecimal('0.1234567891', '0.1234567892')).toBe(false);
    expect(sameDecimal('9007199254740993', '9007199254740992')).toBe(false);
  });

  it('accepts only what the server stores', () => {
    expect(isValidUnits('0.0000000001')).toBe(true);
    expect(isValidUnits('0.00000000001')).toBe(false);
    expect(isValidUnits('0.00')).toBe(false);
    expect(isValidUnits('-1')).toBe(false);
    expect(isValidUnits(null)).toBe(false);
    expect(isValidCost('0')).toBe(true);
    expect(isValidCost('1.00005')).toBe(false);
    expect(fits('12345678901234567', 16, 4)).toBe(false);
  });
});

describe('needsUnitsCheck', () => {
  it('asks only about an imported statement nobody confirmed', () => {
    expect(needsUnitsCheck(snapshot())).toBe(true);
    expect(needsUnitsCheck(snapshot({ unitsConfirmedAt: '2026-11-01T10:00:00Z' }))).toBe(false);
    expect(needsUnitsCheck(snapshot({ source: 'MANUAL' }))).toBe(false);
  });
});

describe('planUnits (PO 2027-01-02)', () => {
  const holdings = [holding('world', '312.5'), holding('em', '140')];
  const plan = (answers: Answers) => planUnits(holdings, answers, parse);

  it('confirms when every row matches or is corrected', () => {
    expect(plan({ world: matches('312.5'), em: differs('150') })).toEqual({
      invalid: [],
      writes: [{ securityId: 'em', body: { quantity: '150' } }],
      confirm: true,
      importNewer: false,
    });
  });

  it.each([
    ['an open row', undefined],
    ['"Ask me later"', differs('150', 'later')],
    ['an import', differs('', 'import')],
  ])('confirms nothing with %s', (_, em) => {
    const result = plan({ world: matches('312.5'), em });
    expect(result).toMatchObject({ confirm: false, writes: [], invalid: [] });
    expect(result.importNewer).toBe(em?.fix === 'import');
  });

  it('rejects a correction without usable units', () => {
    for (const text of ['', 'abc', '0', '-3']) {
      expect(plan({ world: matches('312.5'), em: differs(text) }).invalid).toEqual(['em']);
    }
  });

  it('does not send a correction that is already saved', () => {
    expect(plan({ world: matches('312.5'), em: differs('140.0') })).toMatchObject({
      writes: [],
      confirm: true,
    });
  });

  it('drops a "Matches" given for units that changed since', () => {
    expect(plan({ world: matches('300'), em: matches('140') }).confirm).toBe(false);
  });
});

describe('cost basis', () => {
  const position = (securityId: string, costBasis: string | null) =>
    ({ securityId, costBasis }) as Position;

  it('lists positions without a cost basis, and those the member entered', () => {
    const shot: AccountSnapshot = snapshot({
      holdings: [
        holding('missing', '1'),
        holding('orders', '1'),
        holding('entered', '1', { correction: correction({ costBasisEntered: true }) }),
      ],
    });
    const listed = costBasisHoldings(shot, [
      position('missing', null),
      position('orders', '90'),
      position('entered', '80'),
    ]);
    expect(listed.map(({ securityId }) => securityId)).toEqual(['missing', 'entered']);
  });

  const draft = { text: '4800', currency: 'CHF', estimated: false };

  it('sends the whole cost basis and skips rows left empty', () => {
    const rows = [holding('btc', '52'), holding('other', '1')];
    expect(planCostBasis(rows, { btc: draft }, parse)).toEqual({
      invalid: [],
      writes: [
        {
          securityId: 'btc',
          body: { costBasis: '4800', costBasisCurrency: 'CHF', costBasisIsEstimated: false },
        },
      ],
    });
  });

  it('keeps corrected units, which the server would otherwise reset', () => {
    const row = holding('btc', '60', { correction: correction({ statementQuantity: '52' }) });
    expect(planCostBasis([row], { btc: draft }, parse).writes[0].body).toMatchObject({
      quantity: '60',
      costBasis: '4800',
    });
  });

  it('takes an entered cost basis back when its field is cleared', () => {
    const entered = { reportedCostBasis: '4800.0000', reportedCostBasisCurrency: 'CHF' };
    const onlyCost = holding('btc', '52', {
      ...entered,
      correction: correction({ statementQuantity: '52', costBasisEntered: true }),
    });
    const both = holding('btc', '60', {
      ...entered,
      correction: correction({ statementQuantity: '52', costBasisEntered: true }),
    });
    const cleared = { btc: { ...draft, text: ' ' } };
    expect(planCostBasis([onlyCost], cleared, parse).writes[0].body).toBeNull();
    expect(planCostBasis([both], cleared, parse).writes[0].body).toEqual({ quantity: '60' });
    expect(planCostBasis([onlyCost], { btc: draft }, parse).writes).toEqual([]);
    expect(
      planCostBasis([onlyCost], { btc: { ...draft, estimated: true } }, parse).writes,
    ).toHaveLength(1);
  });

  it('reports an impossible amount and saves nothing for it', () => {
    expect(planCostBasis([holding('btc', '52')], { btc: { ...draft, text: '-5' } }, parse)).toEqual(
      { invalid: ['btc'], writes: [] },
    );
  });
});
