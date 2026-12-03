import { useIntl } from 'react-intl';
import { Fragment, memo, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

import { Amount, Icon, type IconName } from '@/components/shared';
import { Fonts } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { formatBookingDay, formatBookingMonth, formatDate } from '@/format/date';
import { useLocalDay } from '@/hooks/use-local-day';
import { useTheme } from '@/hooks/use-theme';

import {
  groupedTransactions,
  presentTransaction,
  reversalOf,
  transactionDirection,
  type RowContext,
  type Transaction,
} from './model';
import { transactionElementId } from './row-focus';
import { TransactionResults as PhoneResults } from './transaction-results.native';
import { focusAdjacentTransaction, revealFocusedRow } from './transaction-keyboard.web';

export type TransactionResultsProps = {
  transactions: Transaction[];
  context: RowContext;
  byDate: boolean;
  onOpen?: (id: string) => void;
  onCategory: (transaction: Transaction) => void;
  onActions?: (transaction: Transaction) => void;
  selectedTransactionId?: string | null;
  listHeader?: ReactNode;
  listFooter?: ReactNode;
  /** Native only: web pages with the "Load more" button (spec S3 "Paging"). */
  onEndReached?: () => void;
};

/**
 * ADR 0007 Option B: a real semantic table on web (W06), not a div-based imitation. At phone
 * width the web build shows the M25 list, like the native app, so four columns never squeeze.
 */
export function TransactionResults(props: TransactionResultsProps) {
  const { width } = useWindowDimensions();
  return layoutFor(width) === 'phone' ? (
    // Web pages with "Load more" only. Inside the page's scroll view this list is never
    // height-bound, so every row counts as viewable and infinite scroll would load all pages.
    <PhoneResults {...props} onEndReached={undefined} />
  ) : (
    <TransactionTable {...props} />
  );
}

function TransactionTable({
  transactions,
  context,
  onOpen,
  onCategory,
  onActions,
  byDate,
  selectedTransactionId,
}: TransactionResultsProps) {
  const intl = useIntl();
  const theme = useTheme();
  // Memoised rows re-render when the day changes, so their relative day labels stay current.
  const today = useLocalDay();
  const headerStyle = {
    padding: '8px',
    color: theme.textSecondary,
    fontSize: 12,
    fontWeight: 600,
    borderBottom: `1px solid ${theme.borderDefault}`,
  };
  // W06: the web category cell shows "{parent} › {name}".
  const webContext = { ...context, includeParent: true };
  // Stable handlers, so appending a page re-renders only the new rows (memoised TableRow).
  const handlers = useRef({ onOpen, onCategory, onActions });
  useLayoutEffect(() => {
    handlers.current = { onOpen, onCategory, onActions };
  });
  const [openRow] = useState(() => (id: string) => handlers.current.onOpen?.(id));
  const [categoryRow] = useState(() => (row: Transaction) => handlers.current.onCategory(row));
  const [actionRow] = useState(() => (row: Transaction) => handlers.current.onActions?.(row));
  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          tableLayout: 'auto',
          // Plain DOM elements do not inherit react-native-web's text styles: theme them here.
          fontFamily: Fonts?.sans,
          fontSize: 14,
          lineHeight: '20px',
          color: theme.textPrimary,
        }}
      >
        <thead>
          <tr>
            <th scope="col" style={{ ...headerStyle, textAlign: 'left' }}>
              {intl.formatMessage({ id: 'account.date' })}
            </th>
            <th scope="col" style={{ ...headerStyle, textAlign: 'left' }}>
              {intl.formatMessage({ id: 'account.description' })}
            </th>
            <th scope="col" style={{ ...headerStyle, textAlign: 'left' }}>
              {intl.formatMessage({ id: 'account.category' })}
            </th>
            <th scope="col" style={{ ...headerStyle, textAlign: 'right' }}>
              {intl.formatMessage({ id: 'account.amount' })}
            </th>
          </tr>
        </thead>
        <tbody>
          {groupedTransactions(transactions, byDate).map(({ month, rows }) => (
            <Fragment key={month ?? 'amount'}>
              {month ? (
                <tr data-transaction-month>
                  <td colSpan={4} style={headerStyle}>
                    <span role="heading" aria-level={3}>
                      {formatBookingMonth(month, intl.locale)}
                    </span>
                  </td>
                </tr>
              ) : null}
              {rows.map((transaction) => (
                <TableRow
                  key={transaction.id}
                  transaction={transaction}
                  context={webContext}
                  selected={selectedTransactionId === transaction.id}
                  byDate={byDate}
                  today={today}
                  onOpen={onOpen ? openRow : undefined}
                  onCategory={categoryRow}
                  onActions={onActions ? actionRow : undefined}
                />
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type TableRowProps = {
  transaction: Transaction;
  context: RowContext;
  selected: boolean;
  byDate: boolean;
  /** Local day (YYYY-MM-DD); a new day re-renders the row so "Today" moves on. */
  today: string;
  onOpen?: (id: string) => void;
  onCategory: (transaction: Transaction) => void;
  onActions?: (transaction: Transaction) => void;
};

/**
 * Loaded rows keep their identity when a page is appended, so a row re-renders only when its own
 * inputs change. Compare only the original's date for a reversal row (#494 "Load more" growth).
 */
export function sameRow(prev: TableRowProps, next: TableRowProps): boolean {
  const a = prev.context;
  const b = next.context;
  return (
    prev.transaction === next.transaction &&
    prev.selected === next.selected &&
    prev.byDate === next.byDate &&
    prev.today === next.today &&
    prev.onActions === next.onActions &&
    prev.onOpen === next.onOpen &&
    prev.onCategory === next.onCategory &&
    a.categories === b.categories &&
    a.accountCurrency === b.accountCurrency &&
    a.archived === b.archived &&
    a.includeParent === b.includeParent &&
    reversalOf(next.transaction, a.reversalDates) === reversalOf(next.transaction, b.reversalDates)
  );
}

const TableRow = memo(function TableRow({
  transaction,
  context,
  selected,
  byDate,
  onOpen,
  onCategory,
  onActions,
}: TableRowProps) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const cellStyle = {
    padding: '12px 8px',
    verticalAlign: 'top',
    overflowWrap: 'anywhere' as const,
    borderBottom: `1px solid ${theme.borderDefault}`,
  };
  const view = presentTransaction(transaction, context, intl);
  const categoryColor = view.uncategorized ? theme.statusWarning : theme.brandLink;
  const direction = hidden ? null : transactionDirection(transaction.amount);
  return (
    <tr className="account-transaction-row" onFocus={revealFocusedRow}>
      <td style={cellStyle}>
        <span aria-hidden="true">{formatBookingDay(transaction.bookingDate, intl, byDate)}</span>
        <span style={visuallyHidden}>{formatDate(transaction.bookingDate, intl.locale)}</span>
        {direction ? (
          <>
            {' '}
            <InlineIcon name={direction.icon} color={theme.textSecondary} />
            <span style={visuallyHidden}> {intl.formatMessage({ id: direction.messageId })}</span>
          </>
        ) : null}
      </td>
      <td style={cellStyle}>
        <button
          type="button"
          id={transactionElementId(transaction.id)}
          data-transaction-open
          style={{
            border: 0,
            background: 'transparent',
            color: 'inherit',
            textAlign: 'left',
            cursor: onOpen ? 'pointer' : 'default',
            minHeight: 44,
            font: 'inherit',
            padding: 0,
          }}
          aria-current={selected ? 'true' : undefined}
          disabled={!onOpen}
          onKeyDown={focusAdjacentTransaction}
          onClick={
            onOpen
              ? (event) => {
                  event.currentTarget.focus();
                  onOpen(transaction.id);
                }
              : undefined
          }
        >
          {view.title}
        </button>
        {view.purpose ? (
          <div
            style={{
              color: theme.textSecondary,
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: 2,
              overflow: 'hidden',
              whiteSpace: 'pre-line',
            }}
          >
            {view.purpose}
          </div>
        ) : null}
        <div style={{ color: theme.textSecondary }}>{view.typeLabel}</div>
        {view.voided ? (
          <div style={{ color: theme.statusWarning }}>
            {intl.formatMessage({ id: 'account.voided' })}
            <span style={visuallyHidden}>
              {` (${intl.formatMessage({ id: 'account.voidedA11y' })})`}
            </span>
          </div>
        ) : null}
        {view.lifecycle.map((note) => (
          <div key={note} style={{ color: theme.textSecondary }}>
            {note}
          </div>
        ))}
        {view.warnings.map((warning) => (
          <div key={warning} style={{ color: theme.statusWarning }}>
            <InlineIcon name="alert" color={theme.statusWarning} /> {warning}
          </div>
        ))}
      </td>
      <td style={cellStyle}>
        {view.categoryLabel ? (
          view.canCategorize ? (
            <button
              type="button"
              style={{
                minHeight: 44,
                padding: '4px 10px',
                font: 'inherit',
                cursor: 'pointer',
                color: view.uncategorized ? theme.statusWarning : theme.brandLink,
                background: 'transparent',
                border: '1px solid currentColor',
                borderRadius: 8,
              }}
              onClick={() => onCategory(transaction)}
              aria-label={intl.formatMessage(
                { id: 'account.changeCategoryOf' },
                { category: view.categoryLabel },
              )}
            >
              {view.uncategorized ? <InlineIcon name="alert" color={categoryColor} /> : null}{' '}
              {view.categoryLabel} <InlineIcon name="chevron-down" color={categoryColor} />
            </button>
          ) : (
            <span
              style={{
                color: view.uncategorized ? theme.statusWarning : theme.brandLink,
              }}
            >
              {view.uncategorized ? <InlineIcon name="alert" color={categoryColor} /> : null}{' '}
              {view.categoryLabel}
            </span>
          )
        ) : null}
      </td>
      <td style={{ ...cellStyle, textAlign: 'right' }}>
        <span
          style={{
            textDecoration: view.voided ? 'line-through' : undefined,
            whiteSpace: 'normal',
          }}
        >
          <Amount value={transaction.amount} currency={transaction.currency} signRole="change" />
        </span>
        {view.converted ? (
          <div style={{ color: theme.textSecondary }}>
            <Amount value={view.converted.value} currency={view.converted.currency} approx />
            {view.converted.estimated
              ? ` · ${intl.formatMessage({ id: 'account.estimated' })}`
              : ''}
          </div>
        ) : null}
        {onActions ? (
          <button
            className="account-transaction-actions"
            type="button"
            aria-haspopup="dialog"
            aria-label={intl.formatMessage({ id: 'account.rowActions' }, { title: view.title })}
            style={{
              minHeight: 44,
              minWidth: 44,
              border: 0,
              background: 'transparent',
              color: theme.brandLink,
              cursor: 'pointer',
              font: 'inherit',
            }}
            onClick={(event) => {
              event.currentTarget.focus();
              onActions(transaction);
            }}
          >
            <InlineIcon name="more" size={20} color={theme.textSecondary} />
          </button>
        ) : null}
      </td>
    </tr>
  );
}, sameRow);

/** An icon within a line of DOM text. */
function InlineIcon({ name, color, size = 16 }: { name: IconName; color: string; size?: number }) {
  return (
    <span style={{ display: 'inline-flex', verticalAlign: 'text-bottom' }}>
      <Icon name={name} size={size} color={color} />
    </span>
  );
}

const visuallyHidden = {
  position: 'absolute' as const,
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap' as const,
};
