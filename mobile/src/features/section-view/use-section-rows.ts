import { useEffect, useMemo, useRef } from 'react';

import { useCategories } from '@/api/queries/resources';
import {
  hasUnknownCategory,
  type Category,
  type RowContext,
  type Transaction,
} from '@/features/account-detail/model';

import type { SectionAccount } from './model';

const NO_CATEGORIES: Category[] = [];

/** What the bookings of several accounts need to be shown: categories and account currencies. */
export function useSectionRows(
  rows: Transaction[],
  accounts: readonly SectionAccount[] | undefined,
): { context: RowContext; categories: ReturnType<typeof useCategories> } {
  const categories = useCategories();
  const known = categories.data ?? NO_CATEGORIES;
  // As on the account (S3): a category the cached list does not know reloads the list once.
  const reloaded = useRef(false);
  const unknown = categories.isSuccess && hasUnknownCategory(rows, known);
  const reload = categories.refetch;
  useEffect(() => {
    if (!unknown || reloaded.current) return;
    reloaded.current = true;
    void reload();
  }, [unknown, reload]);

  // Stable while the accounts are, so a loaded page does not re-render every row.
  const accountCurrencies = useMemo(
    () => new Map((accounts ?? []).map(({ id, currency }) => [id, currency])),
    [accounts],
  );
  return {
    categories,
    context: {
      categories: known,
      // An original outside the loaded rows leaves the note at "Reversal", without its date.
      reversalDates: new Map(rows.map((row) => [row.id, row.bookingDate])),
      accountCurrency: '',
      archived: false,
      includeParent: false,
      accountCurrencies,
    },
  };
}
