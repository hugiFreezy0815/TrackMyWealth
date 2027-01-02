import { useIntl } from 'react-intl';
import { memo, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Amount, Badge, Icon, type IconName } from '@/components/shared';
import { Fonts, Radii, Spacing, TypeScale } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { formatDate, formatShortDate } from '@/format/date';
import { useLocalDay } from '@/hooks/use-local-day';
import { useTheme } from '@/hooks/use-theme';

import { presentTransaction, reversalOf, type RowContext, type Transaction } from './model';
import { transactionElementId } from './row-focus';
import { TransactionResults as PhoneResults } from './transaction-results.native';
import { focusAdjacentTransaction, revealFocusedRow } from './transaction-keyboard.web';

export type TransactionResultsProps = {
  transactions: Transaction[];
  context: RowContext;
  byDate: boolean;
  onOpen?: (id: string) => void;
  onCategory?: (transaction: Transaction) => void;
  onActions?: (transaction: Transaction) => void;
  selectedTransactionId?: string | null;
  listHeader?: ReactNode;
  listFooter?: ReactNode;
  /** Native only: web pages with the "Load more" button (spec S3 "Paging"). */
  onEndReached?: () => void;
};

/** Below this width the four columns of W06 no longer fit: category names would break in a word. */
const TABLE_MIN_WIDTH = 560;
/** The same with the account column of W15. */
const ACCOUNT_TABLE_MIN_WIDTH = 640;

/**
 * ADR 0007 Option B: a real semantic table on web (W06), not a div-based imitation. Where its
 * columns do not fit (a phone, or the room an open transaction leaves) it is the M25 list.
 */
export function TransactionResults(props: TransactionResultsProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState<number>();
  const minWidth = props.context.accountCurrencies ? ACCOUNT_TABLE_MIN_WIDTH : TABLE_MIN_WIDTH;
  const list = layoutFor(windowWidth) === 'phone' || (width !== undefined && width < minWidth);
  const focusedRow = useRef<string | null>(null);
  // The list and the table have different elements for a row: keep the focus on the same row.
  useLayoutEffect(() => {
    const id = focusedRow.current;
    focusedRow.current = null;
    if (id) document.getElementById(id)?.focus();
  }, [list]);
  if (props.transactions.length === 0) return null;
  return (
    <View
      onLayout={(event) => {
        const next = event.nativeEvent.layout.width;
        const id = document.activeElement?.id;
        focusedRow.current = id?.startsWith(transactionElementId('')) ? id : null;
        setWidth(next);
      }}
    >
      {list ? (
        // Web pages with "Load more" only. Inside the page's scroll view this list is never
        // height-bound, so every row counts as viewable and infinite scroll would load all pages.
        // The first day heading brings its own room above.
        <View style={{ marginTop: props.byDate ? -Spacing.three : 0 }}>
          <PhoneResults {...props} onEndReached={undefined} />
        </View>
      ) : (
        <TransactionTable {...props} />
      )}
    </View>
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
  const today = useLocalDay();
  // W15: an account column, and a header row in small capitals like its account table.
  const accounts = context.accountCurrencies !== undefined;
  const header = (id: string, style?: CSSProperties) => (
    <th
      scope="col"
      style={{
        padding: '10px 8px',
        textAlign: 'left',
        color: theme.textSecondary,
        background: theme.bgSubtle,
        fontSize: 12,
        lineHeight: '16px',
        fontWeight: 500,
        ...(accounts && {
          background: 'transparent',
          ...TypeScale.overline,
          lineHeight: `${TypeScale.overline.lineHeight}px`,
          textTransform: 'uppercase' as const,
        }),
        ...style,
      }}
    >
      {intl.formatMessage({ id })}
    </th>
  );
  // W06: the web category cell shows "{parent} › {name}".
  const webContext = { ...context, includeParent: !accounts };
  // Stable handlers, so appending a page re-renders only the new rows (memoised TableRow).
  const handlers = useRef({ onOpen, onCategory, onActions });
  useLayoutEffect(() => {
    handlers.current = { onOpen, onCategory, onActions };
  });
  const [openRow] = useState(() => (id: string) => handlers.current.onOpen?.(id));
  const [categoryRow] = useState(() => (row: Transaction) => handlers.current.onCategory?.(row));
  const [actionRow] = useState(() => (row: Transaction) => handlers.current.onActions?.(row));
  return (
    <div
      style={{
        overflowX: 'auto',
        containerType: 'inline-size',
        background: theme.bgSurface,
        border: `1px solid ${theme.borderDefault}`,
        borderRadius: Radii.card,
      }}
    >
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
            {header('account.date', { paddingLeft: 20 })}
            {header('account.description')}
            {accounts ? header('section.column.account') : null}
            {header('account.category')}
            {header('account.amount', {
              textAlign: 'right',
              ...(accounts && { paddingRight: 20 }),
            })}
            {onActions ? (
              <th scope="col" style={{ width: 44, background: theme.bgSubtle }}>
                <span style={visuallyHidden}>
                  {intl.formatMessage({ id: 'account.actionsColumn' })}
                </span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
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
  /** Local day (YYYY-MM-DD); a new year adds the year to older dates. */
  today: string;
  onOpen?: (id: string) => void;
  onCategory?: (transaction: Transaction) => void;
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
    a.accountCurrencies === b.accountCurrencies &&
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
  today,
  onOpen,
  onCategory,
  onActions,
}: TableRowProps) {
  const intl = useIntl();
  const theme = useTheme();
  const view = presentTransaction(transaction, context, intl);
  const cell: CSSProperties = {
    padding: '6px 8px',
    borderTop: `1px solid ${theme.borderDefault}`,
  };
  const small: CSSProperties = { fontSize: 12, lineHeight: '16px', color: theme.textSecondary };
  const date = formatDate(transaction.bookingDate, intl.locale);
  return (
    <tr className="account-transaction-row" onFocus={revealFocusedRow}>
      <td
        style={{
          ...cell,
          paddingLeft: 20,
          whiteSpace: 'nowrap',
          // A bar, not a fill: a fill would hide a category badge of the same colour.
          boxShadow: selected ? `inset 3px 0 0 ${theme.brandPrimary}` : undefined,
        }}
      >
        {byDate ? formatShortDate(transaction.bookingDate, today, intl.locale) : date}
      </td>
      {/* Takes the room the other columns leave; long texts are cut, S4 has them in full. */}
      <td style={{ ...cell, width: '100%', maxWidth: 0 }}>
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
            width: '100%',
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
          <span style={{ ...oneLine, fontWeight: 500 }}>{view.title}</span>
          {context.accountCurrencies ? null : (
            <span style={{ ...oneLine, ...small }}>{view.subtitle}</span>
          )}
        </button>
        {view.voided ? (
          <div style={{ ...small, color: theme.statusWarning }}>
            {intl.formatMessage({ id: 'account.voided' })}
            <span style={visuallyHidden}>
              {` (${intl.formatMessage({ id: 'account.voidedA11y' })})`}
            </span>
          </div>
        ) : null}
        {view.lifecycle.map((note) => (
          <div key={note} style={small}>
            {note}
          </div>
        ))}
        {view.warnings.map((warning) => (
          <div key={warning} style={{ ...small, color: theme.statusWarning }}>
            <InlineIcon name="alert" color={theme.statusWarning} /> {warning}
          </div>
        ))}
      </td>
      {context.accountCurrencies ? (
        <td style={{ ...cell, color: theme.textSecondary }}>
          <div style={{ ...oneLine, maxWidth: '22cqw' }}>{transaction.accountName}</div>
        </td>
      ) : null}
      <td style={cell}>
        {/* On one line where there is room: the share of the table's width a name may take. */}
        <div style={{ width: 'max-content', maxWidth: '28cqw' }}>
          {view.categoryLabel && view.canCategorize ? (
            <button
              type="button"
              style={{
                minHeight: 44,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: 0,
                border: 0,
                font: 'inherit',
                cursor: 'pointer',
                background: 'transparent',
              }}
              onClick={() => onCategory?.(transaction)}
              aria-label={intl.formatMessage(
                { id: 'account.changeCategoryOf' },
                { category: view.categoryLabel },
              )}
            >
              <View>
                <Badge label={view.categoryLabel} tone={view.categoryTone} />
              </View>
              <Icon name="chevron-down" size={14} color={theme.textSecondary} />
            </button>
          ) : view.categoryLabel ? (
            <Badge label={view.categoryLabel} tone={view.categoryTone} />
          ) : null}
        </div>
      </td>
      <td
        style={{
          ...cell,
          textAlign: 'right',
          whiteSpace: 'nowrap',
          ...(context.accountCurrencies && { paddingRight: 20 }),
        }}
      >
        <Amount
          value={transaction.amount}
          currency={transaction.currency}
          signRole="change"
          tone={view.voided ? 'neutral' : 'income'}
          style={[
            TypeScale.numberMedium,
            view.excluded && { color: theme.textSecondary },
            view.voided && { textDecorationLine: 'line-through' },
          ]}
        />
        {view.converted ? (
          <div style={small}>
            <Amount
              value={view.converted.value}
              currency={view.converted.currency}
              approx
              style={{ ...TypeScale.caption, color: theme.textSecondary }}
            />
            {view.converted.estimated
              ? ` · ${intl.formatMessage({ id: 'account.estimated' })}`
              : ''}
          </div>
        ) : null}
      </td>
      {onActions ? (
        <td style={{ ...cell, padding: 0 }}>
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
              cursor: 'pointer',
            }}
            onClick={(event) => {
              event.currentTarget.focus();
              onActions(transaction);
            }}
          >
            <InlineIcon name="more" size={20} color={theme.textSecondary} />
          </button>
        </td>
      ) : null}
    </tr>
  );
}, sameRow);

const oneLine: CSSProperties = {
  display: 'block',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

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
