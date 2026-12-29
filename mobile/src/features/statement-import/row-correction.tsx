import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { problemOf, problemReaction } from '@/api/problems';
import {
  ActionButton,
  Amount,
  AmountField,
  Banner,
  BottomSheet,
  ChoiceField,
  DateField,
  Dialog,
  ErrorBanner,
  IconText,
  KeyValueList,
  SelectField,
  TextField,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { formatDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';

import {
  correctionRequest,
  correctionTypes,
  DESCRIPTION_MAX_LENGTH,
  descriptionTooLong,
  draftOf,
  isStorableAmount,
  rebaseDraft,
  unsigned,
  type MoneyDirection,
} from './correction';
import { importErrorMessageKey, type ImportRow } from './model';
import { transactionTypeLabel, useText } from './statement-text';
import type { RowAtVersion, RowChange, StatementImport } from './use-statement-import';

/** The row a dialog is open for: ⋯ "Correct", or "Show original" of an edited row. */
export type OpenRow = { row: ImportRow; view: 'correct' | 'original' };

type Props = { flow: StatementImport; row: ImportRow; onClose: () => void };

/** #854: a row's own dialog. Keyed by the row, so another row starts without this one's input. */
export function RowDialog({
  flow,
  open,
  onClose,
}: {
  flow: StatementImport;
  open: OpenRow | null;
  onClose: () => void;
}) {
  if (!open) return null;
  const props = { flow, row: open.row, onClose };
  return open.view === 'correct' ? (
    <CorrectRow key={open.row.rowNumber} {...props} />
  ) : (
    <OriginalRow key={open.row.rowNumber} {...props} />
  );
}

function Container({
  title,
  busy,
  onClose,
  children,
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const Surface = Platform.OS === 'web' ? Dialog : BottomSheet;
  return (
    <Surface
      visible
      scrollable
      keyboardAware
      title={title}
      onClose={onClose}
      closeDisabled={busy}
      contentStyle={
        Platform.OS === 'web' ? { width: '100%', maxWidth: 480, alignSelf: 'center' } : undefined
      }
    >
      {children}
    </Surface>
  );
}

/**
 * Runs a change of the row; the dialog closes once it is saved and otherwise shows why not. After
 * a 412 the dialog goes on with the reloaded row: `row` is the current one, not the one it opened
 * with, and `onReload` gets both.
 */
function useRowChange(
  { flow, row: opened, onClose }: Props,
  onReload?: (before: ImportRow, now: ImportRow) => void,
) {
  const [failure, setFailure] = useState<RowChange | null>(null);
  const [at, setAt] = useState<RowAtVersion>(() => ({
    row: opened,
    version: flow.batch?.version ?? 0,
  }));
  const run = async (change: (at: RowAtVersion) => Promise<RowChange>) => {
    setFailure(null);
    const result = await change(at);
    if (result.saved) return onClose();
    if (result.reloaded) {
      setAt(result.reloaded);
      onReload?.(at.row, result.reloaded.row);
    }
    if (result.error) setFailure(result);
  };
  return { row: at.row, failure, run };
}

function ChangeFailure({ failure }: { failure: RowChange | null }) {
  const t = useText();
  const theme = useTheme();
  if (!failure) return null;
  const { error, reloaded } = failure;
  const text = { ...TypeScale.bodyMedium, color: theme.textPrimary };
  if (reloaded) {
    return (
      <Banner tone="warning" accessibilityRole="alert">
        <Text style={text}>{t('statement.correct.reloaded')}</Text>
      </Banner>
    );
  }
  // The one place that shows the server's `detail`: only it says why the ledger refuses the values.
  const reason =
    error instanceof ApiError && problemReaction(error).code === 'UNPROCESSABLE'
      ? problemOf(error)?.detail
      : undefined;
  if (reason) {
    return (
      <Banner tone="error" accessibilityRole="alert">
        <Text style={text}>{t('statement.correct.refused')}</Text>
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{reason}</Text>
      </Banner>
    );
  }
  const key = importErrorMessageKey(error);
  return <ErrorBanner error={error} message={key ? t(key) : undefined} />;
}

/** The file's cells as they are. They hold amounts too, so "Hide amounts" leaves them out. */
function FileCells({ row }: { row: ImportRow }) {
  const t = useText();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const cells = Object.entries(row.rawData);
  if (cells.length === 0) return null;
  return (
    <View style={{ gap: Spacing.two }}>
      <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
        {t('statement.original.cells')}
      </Text>
      {hidden ? (
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {t('statement.original.cellsHidden')}
        </Text>
      ) : (
        <KeyValueList
          items={cells.map(([column, value]) => ({
            key: column,
            label: column,
            value: value || '–',
          }))}
        />
      )}
    </View>
  );
}

function ResetButton({
  flow,
  run,
}: {
  flow: StatementImport;
  run: ReturnType<typeof useRowChange>['run'];
}) {
  const t = useText();
  return (
    <ActionButton
      variant="secondary"
      label={t('statement.correct.reset')}
      disabled={flow.busy}
      disabledReason={flow.online ? undefined : t('statement.correct.offline')}
      onPress={() => void run(flow.resetRow)}
    />
  );
}

/** ⋯ → "Correct": type, booking date, amount and description, prefilled with the row's values. */
function CorrectRow(props: Props) {
  const { flow, onClose } = props;
  const intl = useIntl();
  const t = useText();
  const theme = useTheme();
  const account = flow.account.data;
  const [draft, setDraft] = useState(() => draftOf(props.row));
  const { row, failure, run } = useRowChange(props, (before, now) =>
    setDraft((current) => rebaseDraft(current, before, now)),
  );
  const [amountInvalid, setAmountInvalid] = useState(false);
  const change = (part: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...part }));
  const unreadable = row.canonical === null;
  const currency = row.canonical?.currency ?? account?.nativeCurrency ?? '';
  const request = amountInvalid ? null : correctionRequest(row, draft);
  const typeLabel = (type: string) =>
    transactionTypeLabel(intl, type) ?? t('transactionType.other');

  return (
    <Container title={t('statement.correct.title')} busy={flow.busy} onClose={onClose}>
      {row.error ? (
        <IconText icon="x" color={theme.statusLoss}>
          {row.error.message}
        </IconText>
      ) : null}
      {unreadable ? <FileCells row={row} /> : null}
      <SelectField
        label={t('statement.correct.type')}
        value={draft.transactionType}
        options={correctionTypes(row, account).map((type) => ({
          value: type,
          label: typeLabel(type),
        }))}
        onChange={(transactionType) => change({ transactionType })}
        disabled={flow.busy}
      />
      <DateField
        label={t('statement.correct.date')}
        value={draft.bookingDate}
        onChange={(bookingDate) => change({ bookingDate })}
        disabled={flow.busy}
      />
      <ChoiceField
        label={t('statement.correct.direction')}
        value={draft.direction}
        options={[
          { value: 'out', label: t('statement.correct.direction.out') },
          { value: 'in', label: t('statement.correct.direction.in') },
        ]}
        onChange={(direction) => change({ direction: direction as MoneyDirection })}
        disabled={flow.busy}
      />
      <AmountField
        label={t('statement.correct.amount')}
        currency={currency}
        value={draft.amount}
        hint={unreadable ? t('statement.correct.accountCurrency') : undefined}
        editable={!flow.busy}
        error={
          draft.amount !== null && !isStorableAmount(draft.amount)
            ? t('statement.correct.amountInvalid')
            : undefined
        }
        onChangeValue={(amount, { invalid }) => {
          setAmountInvalid(invalid);
          // A typed or pasted minus sign sets the direction.
          if (amount?.startsWith('-')) change({ amount: unsigned(amount), direction: 'out' });
          else change({ amount });
        }}
      />
      <TextField
        label={t('statement.correct.description')}
        value={draft.description}
        onChangeText={(description) => change({ description })}
        editable={!flow.busy}
        error={
          descriptionTooLong(row, draft.description)
            ? t('statement.correct.descriptionTooLong', { max: DESCRIPTION_MAX_LENGTH })
            : undefined
        }
      />
      <ChangeFailure failure={failure} />
      <ActionButton
        label={t('statement.correct.save')}
        disabled={flow.busy || request === null}
        disabledReason={flow.online ? undefined : t('statement.correct.offline')}
        onPress={() => {
          if (request) void run((at) => flow.correctRow(at, request));
        }}
      />
      {row.correction ? <ResetButton flow={flow} run={run} /> : null}
    </Container>
  );
}

/** "Show original": what the file said, and the way back to it. */
function OriginalRow(props: Props) {
  const { flow, onClose } = props;
  const intl = useIntl();
  const t = useText();
  const theme = useTheme();
  const { row, failure, run } = useRowChange(props);
  const values = row.correction?.fileValues;
  const error = row.correction?.fileError;
  return (
    <Container title={t('statement.original.title')} busy={flow.busy} onClose={onClose}>
      {error ? (
        <IconText icon="x" color={theme.statusLoss}>
          {error.message}
        </IconText>
      ) : null}
      {values ? (
        <KeyValueList
          items={[
            {
              key: 'type',
              label: t('statement.correct.type'),
              value:
                transactionTypeLabel(intl, values.transactionType) ?? t('transactionType.other'),
            },
            {
              key: 'date',
              label: t('statement.correct.date'),
              value: formatDate(values.bookingDate, intl.locale),
            },
            {
              key: 'amount',
              label: t('statement.correct.amount'),
              value: <Amount value={values.amount} currency={values.currency} />,
            },
            {
              key: 'description',
              label: t('statement.correct.description'),
              value: values.description ?? '–',
            },
          ]}
        />
      ) : null}
      <FileCells row={row} />
      <ChangeFailure failure={failure} />
      {row.correction ? <ResetButton flow={flow} run={run} /> : null}
    </Container>
  );
}
