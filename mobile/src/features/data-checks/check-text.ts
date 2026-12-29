import type { IntlShape } from 'react-intl';

import { amountTexts, figureTexts } from '@/components/shared';
import { formatDate } from '@/format/date';
import { msg } from '@/features/overview/overview-text';

import type { DataCheck, ResolvedDataCheck } from './model';

const KINDS = new Set<string>([
  'BALANCE_DIFFERS',
  'VALUE_UNKNOWN',
  'VALUE_STALE',
  'COST_BASIS_MISSING',
  'COST_BASIS_FOREIGN',
  'SECURITY_UNRESOLVED',
  'SECURITY_INCOMPLETE',
  'UNCATEGORISED',
  'NEGATIVE_UNITS',
  'SELL_WITHOUT_BUY',
  'STATEMENT_GAP',
  'DUPLICATE_SUSPECTED',
]);
const CAUSES = new Set(['DUPLICATE_ENTRY', 'MISSING_TRANSACTION', 'FX_ROUNDING', 'UNRECORDED_FEE']);
const FIELDS = new Set([
  'instrumentType',
  'assetClass',
  'securityCountry',
  'issuerCountry',
  'gicsSubIndustry',
]);
const RESOLUTIONS = new Set(['RESOLVED', 'ACCEPTED', 'DISMISSED']);

/** The size of a difference; its direction is worded ("more in your ledger"). */
function magnitude(
  intl: IntlShape,
  value: string | null,
  currency: string | null,
  masked: boolean,
) {
  return amountTexts(intl, {
    value: value === null ? null : value.replace(/^-/, ''),
    currency: currency ?? '',
    masked,
  }).display;
}

export function checkTitle(intl: IntlShape, check: DataCheck): string {
  if (!KINDS.has(check.kind)) return msg(intl, 'checks.title.other');
  return msg(intl, 'checks.title.' + check.kind, {
    account: check.accountName ?? '–',
    security: check.securityName ?? '–',
    count: check.count,
    date: check.asOf ? formatDate(check.asOf, intl.locale) : '–',
  });
}

/** Where the problem is, how large it is and its likely cause. Only server figures. */
export function checkBody(intl: IntlShape, check: DataCheck, masked: boolean): string {
  const date = check.asOf ? formatDate(check.asOf, intl.locale) : '–';
  const amount = () => magnitude(intl, check.differenceAmount, check.currency, masked);
  const place = check.accountName ?? '';
  switch (check.kind) {
    case 'BALANCE_DIFFERS': {
      // Statement minus ledger: a negative difference means the ledger holds more.
      const direction = check.differenceAmount?.startsWith('-') ? 'more' : 'less';
      const cause =
        check.probableCause && CAUSES.has(check.probableCause)
          ? ' ' + msg(intl, 'checks.cause.' + check.probableCause)
          : '';
      return (
        msg(intl, 'checks.body.BALANCE_DIFFERS.' + direction, {
          portfolio: check.portfolioName ?? '–',
          amount: amount(),
          date,
        }) + cause
      );
    }
    case 'STATEMENT_GAP':
      return msg(intl, 'checks.body.STATEMENT_GAP', {
        portfolio: check.portfolioName ?? '–',
        from: check.periodStart ? formatDate(check.periodStart, intl.locale) : '–',
        date,
        amount: amount(),
      });
    case 'NEGATIVE_UNITS':
    case 'SELL_WITHOUT_BUY':
      return msg(intl, 'checks.body.' + check.kind, {
        account: place,
        units: figureTexts(intl, { value: check.missingUnits, kind: 'quantity', masked }).display,
      });
    case 'SECURITY_INCOMPLETE': {
      const fields = check.missingFields.map((field) =>
        msg(intl, 'positionDetail.field.' + (FIELDS.has(field) ? field : 'other')),
      );
      return msg(intl, 'checks.body.SECURITY_INCOMPLETE', {
        fields: [...new Set(fields)].join(', '),
      });
    }
    case 'VALUE_UNKNOWN':
    case 'VALUE_STALE':
      return msg(intl, 'checks.body.' + check.kind, { portfolio: check.portfolioName ?? '–' });
    case 'COST_BASIS_MISSING':
    case 'COST_BASIS_FOREIGN':
    case 'SECURITY_UNRESOLVED':
    case 'DUPLICATE_SUSPECTED':
      return msg(intl, 'checks.body.' + check.kind, { account: place, count: check.count, date });
    default:
      return place;
  }
}

/** "Affects: net worth, Cash & savings", for a check that makes a total uncertain. */
export function checkAffects(intl: IntlShape, check: DataCheck): string | null {
  if (check.severity !== 'AFFECTS_TOTAL') return null;
  const sections = check.affectedSections.map((section) =>
    msg(intl, 'overview.sections.' + section),
  );
  return msg(intl, 'checks.affects', {
    totals: [msg(intl, 'checks.affects.netWorth'), ...sections].join(', '),
  });
}

export function resolvedTexts(intl: IntlShape, check: ResolvedDataCheck, masked: boolean) {
  const resolution = RESOLUTIONS.has(check.resolution) ? check.resolution : 'RESOLVED';
  return {
    title: msg(intl, 'checks.resolved.' + resolution, { account: check.accountName }),
    body: msg(intl, 'checks.resolved.body', {
      portfolio: check.portfolioName,
      amount: magnitude(intl, check.differenceAmount, check.currency, masked),
      date: formatDate(check.asOf, intl.locale),
    }),
  };
}
