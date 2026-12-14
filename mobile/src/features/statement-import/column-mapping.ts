import type { TemplateDraft, TemplatePreview } from './api';
import type { StatementFile } from './model';

export const MAPPING_FIELDS = [
  'bookingDate',
  'valueDate',
  'amount',
  'debitAmount',
  'creditAmount',
  'currency',
  'description',
  'counterpartyName',
  'externalId',
  'transactionType',
  'notes',
] as const satisfies readonly (keyof TemplateDraft['columnMapping'])[];

export type MappingField = (typeof MAPPING_FIELDS)[number];
export type Assignments = Partial<Record<MappingField, number>>;

export function mappableStatement(file: StatementFile): 'CSV' | 'SPREADSHEET' | null {
  if (/\.csv$/i.test(file.name)) return 'CSV';
  if (/\.xlsx?$/i.test(file.name)) return 'SPREADSHEET';
  return null;
}

/**
 * The parser resolves unique header names before it treats a numeric string as an index. Mirrors
 * the backend's `ImportFileParserService.columnIndex`: names compare trimmed and ignoring case.
 */
export function columnSource(headers: string[], index: number): string | undefined {
  const name = headers[index]?.trim();
  const occurrences = (label: string) =>
    headers.filter((header) => header.trim().toLowerCase() === label.toLowerCase()).length;
  if (name && occurrences(name) === 1) return name;
  const position = String(index);
  return occurrences(position) === 0 ? position : undefined;
}

/**
 * Mirrors the dry run's raw cell keys, including repeated or blank headers: the backend's
 * `ImportFileParserService.rawDataKeys`, which compares trimmed names case-sensitively. The two
 * rules differ on purpose, so a header pair like 'Total' / 'total' is saved by position but keyed
 * by name.
 */
export function columnExamples(preview: TemplatePreview): string[] {
  const seen = new Set<string>();
  return preview.headerColumns.map((header, index) => {
    const name = header.trim();
    const key = !name || seen.has(name) ? `${name}#${index}` : name;
    seen.add(name);
    return (
      preview.rows
        .map((row) => row.rawData[key])
        .find((value) => typeof value === 'string' && value !== '') ?? ''
    );
  });
}

export function mappingRequest(
  base: TemplateDraft,
  headers: string[],
  assignments: Assignments,
): { body: TemplateDraft; missing: MappingField[] } {
  const split = assignments.debitAmount !== undefined || assignments.creditAmount !== undefined;
  const columnMapping: TemplateDraft['columnMapping'] = {};
  for (const field of MAPPING_FIELDS) {
    const index = assignments[field];
    if (index !== undefined) columnMapping[field] = columnSource(headers, index);
  }
  const required: MappingField[] = [
    'bookingDate',
    ...(split ? (['debitAmount', 'creditAmount'] as const) : (['amount'] as const)),
  ];
  return {
    body: {
      ...base,
      columnMapping,
      headerColumns: headers,
      amountRepresentation: split ? 'SEPARATE_DEBIT_CREDIT' : 'SINGLE_SIGNED_COLUMN',
      currencyMode: columnMapping.currency ? 'PER_ROW' : 'FROM_ACCOUNT',
    },
    missing: required.filter((field) => !columnMapping[field]),
  };
}

export function assignColumn(
  current: Assignments,
  index: number,
  meaning?: MappingField,
): Assignments {
  const next = { ...current };
  for (const field of MAPPING_FIELDS) {
    if (next[field] === index) delete next[field];
  }
  if (!meaning) return next;
  if (meaning === 'amount') {
    delete next.debitAmount;
    delete next.creditAmount;
  } else if (meaning === 'debitAmount' || meaning === 'creditAmount') {
    delete next.amount;
  }
  next[meaning] = index;
  return next;
}
