import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { ActionButton, ErrorBanner, localDateToIso } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { useFormClose, useFormDialog, useFormRoot } from '@/features/shell/modal-form-screen';
import { showToast } from '@/features/shell/toast';
import type { DraftState } from '@/features/shell/use-draft-guard';
import { useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { AccountDetails, IdentifierField } from './account-details';
import {
  accountDraftComplete,
  accountRequest,
  initialAccountDraft,
  typeNameKey,
  withAccountType,
  type AccountDraft,
} from './account-draft';
import {
  identifierErrorKey,
  identifierToSend,
  isNotFound,
  needsIdentifier,
  startingStep,
  validationErrors,
  type Account,
  type AccountType,
  type Portfolio,
} from './model';
import { StartingValueStep } from './starting-value-step';
import { useCreateAccount, useSaveIdentifier } from './use-create';

/** form: step 1; identifier: the account exists but its identifier was rejected; starting: step 2. */
type AccountPhase = 'form' | 'identifier' | 'starting';

type AccountFormProps = {
  portfolio: Portfolio;
  /** The account exists; the flow closes (with the "Account added" toast). */
  onFinished: () => void;
  onCancel: () => void;
  /** The portfolio was removed meanwhile (NOT_FOUND): the route returns to S1 with a toast. */
  onPortfolioGone: () => void;
  onImport?: (accountId: string) => void;
  /** What a statement suggests (S7 v2 "Create account from this statement", #702). */
  initial?: { accountType?: AccountType; currency?: string | null };
  /**
   * Replaces the starting value step: the new account at once, for the statement waiting to be
   * imported into it (#702). The statement brings the history, so no opening balance is asked.
   */
  onCreated?: (account: Account) => void;
  /** What closing the form now would lose. */
  onDraft?: (draft: DraftState) => void;
  /**
   * Inside another screen's scroll (the S7 panel, #702): no own scroll view, and its own Cancel,
   * since no header × closes it.
   */
  embedded?: boolean;
};

/** S6 Add account and its starting value (US-04-11, add-account.md). */
export function AccountForm({
  portfolio,
  onFinished,
  onCancel,
  onPortfolioGone,
  onImport,
  initial,
  onCreated,
  onDraft,
  embedded = false,
}: AccountFormProps) {
  const intl = useIntl();
  const theme = useTheme();
  const online = useOnline();
  // Embedded in the import (S7), the form has its own Cancel link below, not the dialog's.
  const dialog = useFormDialog() && !embedded;
  const msg = (id: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const typeName = (type: AccountType) => msg(typeNameKey(type));
  const [draft, setDraft] = useState<AccountDraft>(() => {
    const start = initialAccountDraft(portfolio, typeName);
    const typed = initial?.accountType
      ? withAccountType(start, initial.accountType, typeName)
      : start;
    return initial?.currency ? { ...typed, currency: initial.currency } : typed;
  });
  const [initialDraft] = useState(draft);
  const [phase, setPhase] = useState<AccountPhase>('form');
  const [created, setCreated] = useState<Account | null>(null);
  const create = useCreateAccount();
  const saveIdentifier = useSaveIdentifier();
  // Guards the non-idempotent POST: a second tap can arrive before `isPending` re-renders.
  const busy = useRef(false);
  const inFlight = create.isPending || saveIdentifier.isPending;
  const draftState = inFlight
    ? 'saving'
    : phase === 'identifier' || draft !== initialDraft
      ? 'unsaved'
      : 'clean';
  useEffect(() => {
    // The starting value step reports its own input.
    if (phase !== 'starting') onDraft?.(draftState);
  }, [draftState, onDraft, phase]);
  // The starting value's own POST: × and Escape wait for it as for the account's.
  const [startingSaving, setStartingSaving] = useState(false);
  const onStartingDraft = useCallback(
    (state: DraftState) => {
      setStartingSaving(state === 'saving');
      onDraft?.(state);
    },
    [onDraft],
  );
  const openingDateValid = draft.openedAt === null || draft.openedAt <= localDateToIso(new Date());
  const canCreate =
    online && !inFlight && created === null && openingDateValid && accountDraftComplete(draft);
  const identifierKey = identifierErrorKey(saveIdentifier.error, draft.identifierKind);

  const patch = (next: Partial<AccountDraft>) => setDraft((current) => ({ ...current, ...next }));

  function finish() {
    showToast('addAccount.added');
    onFinished();
  }

  function advance(account: Account) {
    if (onCreated) {
      showToast('addAccount.added');
      onCreated(account);
    } else if (startingStep(account) === 'NONE') finish();
    else setPhase('starting');
  }

  /** Saves the identifier; true when saved. A failure never removes the created account. */
  async function trySaveIdentifier(account: Account): Promise<boolean> {
    const identifier = identifierToSend(draft.identifier, draft.identifierKind);
    if (identifier === null) return true;
    try {
      await saveIdentifier.mutateAsync({ account, identifier, kind: draft.identifierKind });
      return true;
    } catch {
      return false;
    }
  }

  async function guarded(action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
    } finally {
      busy.current = false;
    }
  }

  const submitAccount = () =>
    guarded(async () => {
      if (!canCreate) return;
      let account: Account;
      try {
        account = await create.mutateAsync(accountRequest(portfolio.id, draft));
      } catch (error) {
        if (isNotFound(error)) onPortfolioGone();
        // Otherwise the fields stay for correction; the POST is never replayed automatically.
        return;
      }
      setCreated(account);
      const saved = needsIdentifier(draft.accountType) ? await trySaveIdentifier(account) : true;
      if (saved) advance(account);
      else setPhase('identifier');
    });

  const retryIdentifier = () =>
    guarded(async () => {
      if (!created || !online || inFlight) return;
      if (await trySaveIdentifier(created)) advance(created);
    });

  const step = phase === 'starting' ? 2 : 1;
  return (
    <Frame embedded={embedded} dialog={dialog} saving={inFlight || startingSaving}>
      {/* From a statement (#702) there is no step 2: the statement brings the history. */}
      {onCreated ? null : (
        <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>
          {msg('addFlow.step', { current: step, total: 2 })}
        </Text>
      )}
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}
      >
        {/* M17/M16: the screen title says "Add account"; the heading names the portfolio. */}
        {phase === 'starting'
          ? msg('addAccount.start.title')
          : msg('addAccount.portfolio', { name: portfolio.name })}
      </Text>
      {phase === 'starting' ? (
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {msg('addAccount.portfolio', { name: portfolio.name })}
        </Text>
      ) : null}

      {phase === 'form' ? (
        <>
          <AccountDetails
            draft={draft}
            portfolioCurrency={portfolio.portfolioCurrency}
            disabled={inFlight || created !== null}
            errors={validationErrors(create.error)}
            onChange={(changes) => {
              patch(changes);
              if (create.isError && 'openedAt' in changes) create.reset();
            }}
            onChooseType={(type) => {
              setDraft((current) => withAccountType(current, type, typeName));
              create.reset();
            }}
          />
          {create.isError ? <ErrorBanner error={create.error} /> : null}
          {!online ? (
            <Text accessibilityRole="alert" style={{ color: theme.statusWarning }}>
              {msg('addFlow.offline')}
            </Text>
          ) : null}
          <FormButtons
            dialog={dialog}
            cancelLabel={msg('addFlow.cancel')}
            onCancel={onCancel}
            cancelDisabled={inFlight}
          >
            <ActionButton
              label={msg('addAccount.create')}
              disabled={!canCreate}
              onPress={() => void submitAccount()}
            />
          </FormButtons>
          {embedded ? (
            // Closing the panel mid-POST would release the import's guard while the account is
            // still created, so Cancel waits for the save like the header ×.
            <Pressable
              accessibilityRole="button"
              aria-disabled={inFlight}
              disabled={inFlight}
              onPress={onCancel}
              style={{ minHeight: 44, justifyContent: 'center', opacity: inFlight ? 0.5 : 1 }}
            >
              <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>
                {msg('addFlow.cancel')}
              </Text>
            </Pressable>
          ) : null}
        </>
      ) : null}

      {phase === 'identifier' && created ? (
        <>
          <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
            {msg('addAccount.identifier.failure')}
          </Text>
          <IdentifierField
            kind={draft.identifierKind}
            value={draft.identifier}
            onChange={(identifier) => {
              patch({ identifier });
              saveIdentifier.reset();
            }}
            error={identifierKey ? msg(identifierKey) : undefined}
          />
          {saveIdentifier.isError && !identifierKey ? (
            <ErrorBanner error={saveIdentifier.error} />
          ) : null}
          {!online ? (
            <Text accessibilityRole="alert" style={{ color: theme.statusWarning }}>
              {msg('addFlow.offline')}
            </Text>
          ) : null}
          <ActionButton
            label={msg(`addAccount.identifier.save.${draft.identifierKind}`)}
            disabled={
              !online ||
              inFlight ||
              identifierToSend(draft.identifier, draft.identifierKind) === null
            }
            onPress={() => void retryIdentifier()}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => advance(created)}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>
              {msg('addFlow.skip')}
            </Text>
          </Pressable>
        </>
      ) : null}

      {phase === 'starting' && created ? (
        <StartingValueStep
          account={created}
          online={online}
          onDone={finish}
          onImport={onImport}
          onDraft={onStartingDraft}
        />
      ) : null}
    </Frame>
  );
}

function Frame({
  embedded,
  dialog,
  saving,
  children,
}: {
  embedded: boolean;
  dialog: boolean;
  saving: boolean;
  children: ReactNode;
}) {
  if (embedded) return <View style={{ gap: Spacing.three }}>{children}</View>;
  return (
    <ScreenFrame dialog={dialog} saving={saving}>
      {children}
    </ScreenFrame>
  );
}

/** A form as its own screen (S6, S16): it owns the header × and the keyboard space. */
export function ScreenFrame({
  dialog,
  saving,
  onClose = null,
  children,
}: {
  dialog: boolean;
  saving: boolean;
  /** What the header × does instead of leaving the screen. */
  onClose?: (() => void) | null;
  children: ReactNode;
}) {
  // Closing mid-POST would leave while the record is still created: × waits for the save.
  useFormClose(onClose, saving);
  const frame = useRef<ComponentRef<typeof View>>(null);
  const keyboardOverlap = useKeyboardOverlap(frame, useFormRoot());
  return (
    // iOS: the scroll view moves the focused field above the keyboard itself. Android draws
    // edge-to-edge, so the window no longer shrinks: the frame leaves the keyboard's space (#755).
    <View
      ref={frame}
      style={[
        dialog ? { flexShrink: 1 } : { flex: 1 },
        { minHeight: 0, paddingBottom: Platform.OS === 'android' ? keyboardOverlap : 0 },
      ]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        // The focused field and the main button stay above the keyboard (#755).
        automaticallyAdjustKeyboardInsets
        style={dialog ? { flexShrink: 1 } : { flex: 1 }}
        contentContainerStyle={{ gap: Spacing.three, paddingBottom: Spacing.four }}
      >
        {children}
      </ScrollView>
    </View>
  );
}

/**
 * M17: the main button alone (the header closes the form). W11 dialog: Cancel and the main button
 * side by side on the right.
 */
export function FormButtons({
  dialog,
  cancelLabel,
  onCancel,
  cancelDisabled = false,
  children,
}: {
  dialog: boolean;
  cancelLabel: string;
  onCancel: () => void;
  /** While a save runs, Cancel waits like the header ×. */
  cancelDisabled?: boolean;
  children: ReactNode;
}) {
  if (!dialog) return <>{children}</>;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.two }}>
      <ActionButton
        variant="secondary"
        label={cancelLabel}
        onPress={onCancel}
        disabled={cancelDisabled}
      />
      {children}
    </View>
  );
}
