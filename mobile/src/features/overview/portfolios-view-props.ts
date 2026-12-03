import type { IntlShape } from 'react-intl';

import type { HistoryPeriod } from '@/features/value-history/period';

import type { Portfolio } from './overview-model';

/** What the phone list and the web table (`portfolios-view.web.tsx`) both get. */
export type PortfoliosViewProps = {
  items: readonly Portfolio[];
  hidden: boolean;
  intl: IntlShape;
  period: HistoryPeriod;
  /** The return of each portfolio over `period`, by id; null when there is none to show. */
  returns: Readonly<Record<string, string | null>>;
  onPortfolio?: (id: string) => void;
};
