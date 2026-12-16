import { assignColumn, columnSource, mappingRequest } from './column-mapping';

const draft = { name: 'Synthetic workspace CSV', columnMapping: {} };

describe('statement format column mappings', () => {
  it('requires the pair of debit and credit, and can switch back to a signed amount', () => {
    const headers = ['Date', 'Paid out', 'Paid in', 'Currency'];
    const assignments = assignColumn({ bookingDate: 0, amount: 1 }, 1, 'debitAmount');
    expect(mappingRequest(draft, headers, assignments).missing).toEqual(['creditAmount']);

    const split = mappingRequest(draft, headers, { ...assignments, creditAmount: 2, currency: 3 });
    expect(split.missing).toEqual([]);
    expect(split.body).toMatchObject({
      amountRepresentation: 'SEPARATE_DEBIT_CREDIT',
      currencyMode: 'PER_ROW',
      columnMapping: {
        bookingDate: 'Date',
        debitAmount: 'Paid out',
        creditAmount: 'Paid in',
        currency: 'Currency',
      },
    });
    expect(assignColumn({ ...assignments, creditAmount: 2 }, 2, 'amount')).toEqual({
      bookingDate: 0,
      amount: 2,
    });
  });

  it('uses positions for repeated and blank headers without confusing numeric column names', () => {
    const headers = ['Date', 'Total', 'total', '', '3'];
    expect(headers.map((_, index) => columnSource(headers, index))).toEqual([
      'Date',
      '1',
      '2',
      undefined,
      '3',
    ]);
    expect(columnSource(['Date', '', 'Total'], 1)).toBe('1');
  });
});
