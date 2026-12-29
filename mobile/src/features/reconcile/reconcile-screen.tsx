import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { useAccount, usePortfolios } from '@/api/queries/resources';
import {
  ActionButton,
  Amount,
  amountTexts,
  Badge,
  Banner,
  EmptyState,
  ErrorBanner,
  KeyValueList,
  LoadingSkeleton,
  SectionCard,
  TextField,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { formatDate, formatDayMonth } from '@/format/date';
import { isAccessFailure } from '@/features/account-detail/access';
import { accountTypeLabel } from '@/features/account-detail/model';
import { InfoText, msg, SectionHeading } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { KeyboardFrame } from '@/features/shell/modal-form-screen';
import { ShellScreen } from '@/features/shell/screen';
import { ScreenHeader } from '@/features/shell/screen-header';
import { showToast } from '@/features/shell/toast';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import {
  adjustmentOf,
  differenceChanged,
  sizeOf,
  useDecision,
  useReconciliation,
  useStatementBalance,
  type Decision,
  type Reconciliation,
} from './api';

const CAUSES = new Set(['DUPLICATE_ENTRY', 'MISSING_TRANSACTION', 'FX_ROUNDING', 'UNRECORDED_FEE']);
const NOTE_MAX_LENGTH = 500;

type Props = {
  accountId: string;
  resultId?: string;
  onBack: () => void;
  /** Opens the account's newest difference in place of a replaced one. */
  onNewest: () => void;
};

/** M15: one difference between the ledger and a statement, and the member's decision on it. */
export function ReconcileScreen({ accountId, resultId, onBack, onNewest }: Props) {
  const intl = useIntl();
  const theme = useTheme();
  const account = useAccount(accountId);
  const portfolios = usePortfolios();
  const query = useReconciliation(accountId, resultId);
  const focused = useIsFocused();
  const summary = isAccessFailure(account.error) ? undefined : account.data;
  const result = isAccessFailure(query.error) ? undefined : query.data;
  const statement = useStatementBalance(accountId, result?.snapshotId);
  const failed = [account, query, statement].find((item) => item.isError);
  const archived = summary?.status === 'ARCHIVED';
  // The account compares a statement the server has no stored result for yet: an older result is
  // not the difference the member came for.
  const signal = summary?.reconciliation;
  const notStored =
    !resultId &&
    result !== undefined &&
    signal?.status === 'OPEN_DIFFERENCE' &&
    (result === null ||
      result.status === 'SUPERSEDED' ||
      (signal.asOf !== null && result.asOf < signal.asOf));
  const portfolio = portfolios.data?.find(({ id }) => id === summary?.portfolioId)?.name;

  return (
    <KeyboardFrame enabled focused={focused}>
      <ShellScreen keyboardAware>
        <ScreenHeader
          title={
            summary
              ? msg(intl, 'reconcile.header', { account: summary.name })
              : msg(intl, 'checks.fix.reconcile')
          }
          back={{ label: msg(intl, 'ui.back'), onPress: onBack }}
        />
        {failed ? (
          <ErrorBanner
            error={failed.error}
            onRetry={() => {
              void account.refetch();
              void query.refetch();
              if (result) void statement.refetch();
            }}
          />
        ) : null}
        {notStored ? (
          <EmptyState
            title={msg(intl, 'reconcile.notStored')}
            description={msg(intl, 'reconcile.notStored.detail')}
          />
        ) : summary && result && statement.data ? (
          <>
            <View style={{ gap: Spacing.two }}>
              <Text
                accessibilityRole="header"
                style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}
              >
                {msg(intl, 'reconcile.title')}
              </Text>
              <InfoText>
                {[
                  portfolio,
                  accountTypeLabel(summary.accountType, intl),
                  msg(intl, 'reconcile.compared', {
                    currency: result.currency,
                    date: formatDate(result.asOf, intl.locale),
                  }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </InfoText>
            </View>
            <Comparison result={result} balance={statement.data.balance} />
            <Resolution
              // Another difference starts without the earlier choice and reason.
              key={result.id}
              accountId={accountId}
              result={result}
              nature={summary.nature}
              archived={archived}
              canAddFee={summary.hasTransactions}
              onDone={onBack}
              onNewest={resultId ? onNewest : undefined}
            />
          </>
        ) : result === null ? (
          <EmptyState title={msg(intl, 'reconcile.none')} />
        ) : failed ? null : (
          <LoadingSkeleton count={4} />
        )}
      </ShellScreen>
    </KeyboardFrame>
  );
}

function Comparison({ result, balance }: { result: Reconciliation; balance: string | null }) {
  const intl = useIntl();
  const theme = useTheme();
  const { currency, differenceAmount, probableCause } = result;
  const open = result.status === 'OPEN';
  const known = probableCause && CAUSES.has(probableCause) ? probableCause : null;
  return (
    <>
      <SectionCard>
        <KeyValueList
          items={[
            {
              key: 'statement',
              label: msg(intl, 'reconcile.statement', {
                date: formatDayMonth(result.asOf, intl.locale),
              }),
              value: (
                <Amount
                  value={balance}
                  currency={currency}
                  style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}
                />
              ),
            },
            {
              key: 'difference',
              label: msg(intl, 'reconcile.difference'),
              value: (
                <Amount
                  value={differenceAmount}
                  currency={currency}
                  style={{
                    ...TypeScale.labelMedium,
                    color: open ? theme.statusWarning : theme.textPrimary,
                  }}
                />
              ),
            },
          ]}
        />
        {open ? <Badge tone="warning" icon="alert" label={msg(intl, 'reconcile.open')} /> : null}
      </SectionCard>
      {open && known ? (
        <>
          <SectionHeading>{msg(intl, 'reconcile.what')}</SectionHeading>
          <SectionCard>
            <Badge tone="warning" label={msg(intl, 'reconcile.cause.' + known)} />
            <InfoText small>{msg(intl, 'reconcile.explain.' + known)}</InfoText>
          </SectionCard>
        </>
      ) : null}
    </>
  );
}

function Resolution({
  accountId,
  result,
  nature,
  archived,
  canAddFee,
  onDone,
  onNewest,
}: {
  accountId: string;
  result: Reconciliation;
  nature: string;
  archived: boolean;
  canAddFee: boolean;
  onDone: () => void;
  onNewest?: () => void;
}) {
  const intl = useIntl();
  const hidden = useAmountsHidden();
  const online = useOnline();
  const decision = useDecision(accountId);
  const difference = result.differenceAmount;
  // A booked fee that did not settle the difference is not offered again.
  const [feeAdded, setFeeAdded] = useState(false);
  const fee =
    canAddFee && !feeAdded && result.probableCause === 'UNRECORDED_FEE' && difference !== null;
  const [chosen, setChosen] = useState<Decision | null>(null);
  const [note, setNote] = useState('');
  const [noteMissing, setNoteMissing] = useState(false);
  // The suggested fix is selected first; it goes when the cause changes with a new difference.
  const choice = chosen === 'fee' && !fee ? null : (chosen ?? (fee ? 'fee' : null));
  const offline = online ? undefined : msg(intl, 'reconcile.offline');
  const amount = (value: string | null) =>
    amountTexts(intl, { value, currency: result.currency, masked: hidden }).display;
  const size = amount(difference === null ? null : sizeOf(difference));

  const decide = (action: Decision | 'reopen') => {
    if (decision.isPending) return;
    const reason = note.trim();
    if ((action === 'accept' || action === 'dismiss') && !reason) {
      setNoteMissing(true);
      return;
    }
    decision.mutate(
      { result, decision: action, note: reason },
      {
        onSuccess: (updated) => {
          showToast('reconcile.done.' + action);
          if (action === 'fee') setFeeAdded(true);
          // A fee that does not settle the difference leaves it open for another decision.
          if (updated.status !== 'OPEN') onDone();
        },
      },
    );
  };

  const feedback = !decision.isError ? null : differenceChanged(decision.error) ? (
    <Banner tone="warning" accessibilityRole="alert">
      <InfoText>{msg(intl, 'reconcile.changed')}</InfoText>
    </Banner>
  ) : (
    <ErrorBanner error={decision.error} />
  );

  if (result.status !== 'OPEN') {
    const decided = result.status === 'ACCEPTED' || result.status === 'DISMISSED';
    const superseded = result.status === 'SUPERSEDED';
    return (
      <>
        <SectionCard>
          <InfoText>
            {msg(intl, 'reconcile.status.' + (decided || superseded ? result.status : 'SETTLED'))}
          </InfoText>
          {decided && result.resolutionNote ? (
            <InfoText small>
              {msg(intl, 'reconcile.status.note', { note: result.resolutionNote })}
            </InfoText>
          ) : null}
        </SectionCard>
        {feedback}
        {superseded && onNewest ? (
          <ActionButton
            variant="secondary"
            label={msg(intl, 'reconcile.newest')}
            onPress={onNewest}
          />
        ) : null}
        {decided && archived ? (
          <InfoText small>{msg(intl, 'problem.ACCOUNT_ARCHIVED')}</InfoText>
        ) : decided && result.finalized ? (
          <InfoText small>{msg(intl, 'problem.RECONCILIATION_FINALIZED')}</InfoText>
        ) : decided ? (
          <ActionButton
            variant="secondary"
            label={msg(intl, 'reconcile.reopen')}
            disabled={decision.isPending}
            disabledReason={offline}
            onPress={() => decide('reopen')}
          />
        ) : null}
      </>
    );
  }

  if (archived) return <InfoText>{msg(intl, 'problem.ACCOUNT_ARCHIVED')}</InfoText>;

  const options: Decision[] = fee ? ['fee', 'accept', 'dismiss'] : ['accept', 'dismiss'];
  return (
    <>
      <SectionHeading>{msg(intl, 'reconcile.resolve')}</SectionHeading>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={msg(intl, 'reconcile.resolve')}
        style={{ gap: Spacing.three }}
      >
        {options.map((option) => (
          <Option
            key={option}
            title={msg(intl, `reconcile.option.${option}`)}
            detail={msg(intl, `reconcile.option.${option}.detail`, {
              amount:
                option === 'fee'
                  ? size
                  : amount(difference === null ? null : adjustmentOf(difference, nature)),
              date: formatDate(result.asOf, intl.locale),
            })}
            selected={choice === option}
            disabled={decision.isPending}
            onPress={() => setChosen(option)}
          />
        ))}
      </View>
      {choice === 'accept' || choice === 'dismiss' ? (
        <TextField
          label={msg(intl, 'reconcile.note')}
          value={note}
          onChangeText={(value) => {
            setNote(value);
            setNoteMissing(false);
          }}
          maxLength={NOTE_MAX_LENGTH}
          editable={!decision.isPending}
          error={noteMissing ? msg(intl, 'reconcile.note.required') : undefined}
        />
      ) : null}
      {feedback}
      {choice ? (
        <ActionButton
          label={msg(intl, 'reconcile.submit.' + choice, { amount: size })}
          disabled={decision.isPending}
          disabledReason={offline}
          onPress={() => decide(choice)}
        />
      ) : null}
      <Text style={{ textAlign: 'center' }}>
        <InfoText small>{msg(intl, 'reconcile.footer')}</InfoText>
      </Text>
    </>
  );
}

function Option({
  title,
  detail,
  selected,
  disabled,
  onPress,
}: {
  title: string;
  detail: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={title}
      accessibilityHint={detail}
      aria-checked={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        gap: Spacing.compact,
        padding: Spacing.three,
        borderWidth: 1,
        borderRadius: Radii.control,
        borderColor: selected ? theme.brandPrimary : theme.borderInteractive,
        backgroundColor: selected ? theme.brandSubtle : theme.bgSurface,
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: selected ? 6 : 1,
          borderColor: selected ? theme.brandPrimary : theme.borderInteractive,
          backgroundColor: theme.bgSurface,
        }}
      />
      <View style={{ flex: 1, minWidth: 0, gap: Spacing.half }}>
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{title}</Text>
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{detail}</Text>
      </View>
    </Pressable>
  );
}
