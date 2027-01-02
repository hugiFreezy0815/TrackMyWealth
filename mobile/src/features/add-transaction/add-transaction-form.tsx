import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Text, type Pressable } from 'react-native';

import { ApiError } from '@/api/client';
import { problemReaction } from '@/api/problems';
import { useAccount, useAccounts, useCategories } from '@/api/queries/resources';
import {
  ActionButton,
  ChipGroup,
  Dialog,
  ErrorBanner,
  LoadingSkeleton,
  SelectField,
  localDateToIso,
  moveAccessibilityFocus,
} from '@/components/shared';
import { TypeScale } from '@/constants/theme';
import { FormButtons, ScreenFrame } from '@/features/add-flow/account-form';
import { validationErrors } from '@/features/add-flow/model';
import { useFormDialog } from '@/features/shell/modal-form-screen';
import { showToast } from '@/features/shell/toast';
import type { DraftState } from '@/features/shell/use-draft-guard';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import {
  INVESTMENT_TYPES,
  canHoldEntries,
  canReceiveTransfer,
  draftErrors,
  entryCurrency,
  entryTypesFor,
  fieldErrorsOf,
  initialDraft,
  isSpending,
  transactionRequest,
  withType,
  type ChosenSecurity,
  type DecimalField,
  type Draft,
  type EntryType,
} from './model';
import { useSaveTransaction } from './queries';
import { SecurityField, SecurityStep } from './security-step';
import { TransactionFields } from './transaction-fields';

/** A card's chips say "Purchase" (spec, "Types"); the rest is named as in the lists. */
const typeKey = (type: EntryType) =>
  type === 'CREDIT_CARD_PURCHASE' ? 'addTransaction.purchase' : `transactionType.${type}`;

/** Sending the same entry again can help: no answer arrived, or the server asks for it. */
function canRetry(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  const { reaction } = problemReaction(error);
  return reaction === 'RETRY' || reaction === 'RETRY_LATER' || error.status >= 500;
}

/** S16 Add a transaction by hand (US-07-47, add-transaction.md). */
export function AddTransactionForm({
  initialAccountId = null,
  security = null,
  depotIds = null,
  onSaved,
  onCancel,
  onDraft,
}: {
  initialAccountId?: string | null;
  /** Opened from a position: its security. */
  security?: ChosenSecurity | null;
  /** Opened from a position: the accounts that hold it, the only ones to choose from. */
  depotIds?: readonly string[] | null;
  onSaved: () => void;
  onCancel: () => void;
  onDraft: (draft: DraftState) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const online = useOnline();
  const dialog = useFormDialog();
  const msg = (id: string) => intl.formatMessage({ id });
  const [accountId, setAccountId] = useState(initialAccountId);
  const [draft, setDraft] = useState<Draft>(() =>
    initialDraft(security ? 'BUY' : 'EXPENSE', localDateToIso(new Date()), security),
  );
  const [changed, setChanged] = useState(false);
  const [invalid, setInvalid] = useState<ReadonlySet<DecimalField>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [asking, setAsking] = useState(false);
  const accounts = useAccounts();
  const account = useAccount(accountId ?? '');
  const categories = useCategories();
  const save = useSaveTransaction();
  // A second tap can arrive before `isPending` re-renders.
  const busy = useRef(false);

  const draftState: DraftState = save.isPending ? 'saving' : changed ? 'unsaved' : 'clean';
  useEffect(() => onDraft(draftState), [draftState, onDraft]);

  // The pressed field is gone while the list shows, so focus returns to it by hand.
  const securityField = useRef<ComponentRef<typeof Pressable>>(null);
  const wasChoosing = useRef(false);
  useEffect(() => {
    if (wasChoosing.current && !choosing) moveAccessibilityFocus(securityField.current);
    wasChoosing.current = choosing;
  }, [choosing]);

  const options = (accounts.data ?? []).filter(
    (option) => canHoldEntries(option) && (!depotIds || depotIds.includes(option.id)),
  );
  const chosen = account.data;
  const types = chosen ? entryTypesFor(chosen) : security ? INVESTMENT_TYPES : [];
  // An account of another kind takes other types; its first one is then the choice.
  const entry = types.length && !types.includes(draft.type) ? withType(draft, types[0]) : draft;
  const toAccounts = (accounts.data ?? []).filter((option) =>
    canReceiveTransfer(option, accountId ?? ''),
  );
  const to = toAccounts.find((option) => option.id === entry.toAccountId);

  const missing = chosen ? draftErrors(entry, chosen, to, invalid) : {};
  const errors = {
    ...fieldErrorsOf(validationErrors(save.error)),
    ...(submitted ? missing : {}),
  };

  function edit(next: Draft) {
    setDraft(next);
    setChanged(true);
    if (save.isError) save.reset();
  }

  function chooseAccount(id: string) {
    if (id === accountId) return;
    setAccountId(id);
    edit({
      ...entry,
      currency: null,
      toAccountId: entry.toAccountId === id ? null : entry.toAccountId,
      // What can be sold depends on the account; the position's own security stays.
      security: entry.security?.id === security?.id ? entry.security : null,
    });
  }

  async function submit() {
    setSubmitted(true);
    if (busy.current || !online || !chosen || !accountId) return;
    if (types.length === 0 || Object.keys(missing).length > 0) return;
    busy.current = true;
    try {
      const { categorySaved } = await save.mutateAsync({
        accountId,
        body: transactionRequest(entry, chosen, to),
        categoryId: isSpending(entry.type) ? entry.categoryId : null,
      });
      showToast(categorySaved ? 'addTransaction.saved' : 'addTransaction.savedWithoutCategory');
      onSaved();
    } catch {
      // The banner above the button says why; the entries stay.
    } finally {
      busy.current = false;
    }
  }

  if (choosing && chosen && accountId) {
    return (
      <SecurityStep
        buying={entry.type === 'BUY'}
        accountId={accountId}
        currency={entryCurrency(entry, chosen)}
        onBack={() => setChoosing(false)}
        onPick={(picked) => {
          edit({ ...entry, security: picked });
          setChoosing(false);
        }}
      />
    );
  }

  const disabled = save.isPending;
  // Native asks through the draft guard and the desktop dialog for its own ×. The web's back arrow
  // and the dialog's Cancel ask here.
  const askFirst = Platform.OS === 'web' && draftState === 'unsaved';
  const cancel = () => (askFirst ? setAsking(true) : onCancel());
  return (
    <ScreenFrame
      dialog={dialog}
      saving={save.isPending}
      onClose={askFirst && !dialog ? cancel : null}
    >
      {types.length ? (
        <ChipGroup
          label={msg('addTransaction.type')}
          options={types.map((type) => ({ value: type, label: msg(typeKey(type)) }))}
          selected={[entry.type]}
          onSelect={(type) => {
            setInvalid(new Set());
            setSubmitted(false);
            edit(withType(entry, type as EntryType));
          }}
          disabled={disabled}
        />
      ) : null}
      {accounts.isError ? (
        <ErrorBanner error={accounts.error} onRetry={() => void accounts.refetch()} />
      ) : null}
      <SelectField
        label={msg('addTransaction.account')}
        value={accountId}
        options={
          options.length || !chosen
            ? options.map(({ id, name, portfolioName }) => ({
                value: id,
                label: `${name} · ${portfolioName}`,
              }))
            : // Until the list is there, the account the form was opened from.
              [{ value: chosen.id, label: chosen.name }]
        }
        onChange={chooseAccount}
        disabled={disabled}
        error={submitted && !accountId ? msg('addFlow.required') : undefined}
      />
      {account.isError && !chosen ? (
        <ErrorBanner error={account.error} onRetry={() => void account.refetch()} />
      ) : null}
      {accountId && account.isPending ? <LoadingSkeleton count={4} height={44} /> : null}
      {chosen && types.length === 0 ? (
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {msg('addTransaction.notPossible')}
        </Text>
      ) : null}
      {chosen && types.length ? (
        <TransactionFields
          draft={entry}
          account={chosen}
          toAccounts={toAccounts}
          categories={categories.data ?? []}
          errors={errors}
          disabled={disabled}
          onChange={(patch) => edit({ ...entry, ...patch })}
          onInvalid={(field, isInvalid) =>
            setInvalid((current) => {
              if (current.has(field) === isInvalid) return current;
              const next = new Set(current);
              if (isInvalid) next.add(field);
              else next.delete(field);
              return next;
            })
          }
          securityField={
            <SecurityField
              ref={securityField}
              value={entry.security}
              error={errors.security ? msg(errors.security) : undefined}
              disabled={disabled}
              onPress={() => {
                // The fields are rebuilt afterwards and show only amounts that were understood.
                setInvalid(new Set());
                setChoosing(true);
              }}
            />
          }
        />
      ) : null}
      {save.isError ? (
        <ErrorBanner
          error={save.error}
          onRetry={canRetry(save.error) ? () => void submit() : undefined}
        />
      ) : null}
      {!online ? (
        <Text accessibilityRole="alert" style={{ color: theme.statusWarning }}>
          {msg('addFlow.offline')}
        </Text>
      ) : null}
      <FormButtons
        dialog={dialog}
        cancelLabel={msg('addFlow.cancel')}
        onCancel={cancel}
        cancelDisabled={disabled}
      >
        <ActionButton
          label={msg('addTransaction.save')}
          disabled={!online || disabled || (!!chosen && types.length === 0)}
          onPress={() => void submit()}
        />
      </FormButtons>
      <Dialog
        title={msg('addFlow.discard.title')}
        visible={asking}
        onClose={() => setAsking(false)}
        closeLabel={msg('addFlow.discard.keep')}
      >
        <Text style={{ color: theme.textPrimary }}>{msg('addFlow.discard.body')}</Text>
        <ActionButton
          variant="destructive"
          label={msg('addFlow.discard.confirm')}
          onPress={() => {
            setAsking(false);
            onCancel();
          }}
        />
      </Dialog>
    </ScreenFrame>
  );
}
