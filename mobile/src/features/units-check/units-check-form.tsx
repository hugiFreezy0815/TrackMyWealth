import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Text, View } from 'react-native';

import type { DecimalString } from '@/api/decimal';
import { useHoldingsSnapshot, type AccountSnapshot } from '@/api/queries/resources';
import {
  ActionButton,
  ErrorBanner,
  Figure,
  figureTexts,
  LoadingSkeleton,
  SectionCard,
  TextField,
  parseAmountInput,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { showToast } from '@/features/shell/toast';
import { formatDate } from '@/format/date';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { useSaveSnapshot } from './api';
import {
  currentAnswer,
  isImported,
  isValidUnits,
  planUnits,
  sameDecimal,
  unitsCorrected,
  type Answer,
  type Answers,
  type Fix,
  type Holding,
} from './model';
import { AnswerToggle, DepotSheet, HiddenNotice, RadioRow, SaveError } from './parts';

const FIXES: readonly Fix[] = ['import', 'correct', 'later'];

/** One depot and the date of the statement its positions come from. */
export type DepotStatement = { accountId: string; name: string; asOf: string };

type FormProps = {
  snapshot: AccountSnapshot;
  /** The answers are handled; the check can still be open ("Ask me later"). */
  onDone?: () => void;
  onImport: () => void;
  onBusy?: (busy: boolean) => void;
};

/** M36 and the W18 card: does each position's count match what the broker shows? */
export function UnitsCheckForm({ snapshot, onDone, onImport, onBusy }: FormProps) {
  const intl = useIntl();
  const online = useOnline();
  const hidden = useAmountsHidden();
  const save = useSaveSnapshot();
  const [answers, setAnswers] = useState<Answers>({});
  const [invalid, setInvalid] = useState<readonly string[]>([]);
  const [stillOpen, setStillOpen] = useState(false);
  const parse = (text: string) => parseAmountInput(text, intl.locale);
  const offline = online ? undefined : msg(intl, 'units.offline');

  const answer = (securityId: string, next: Answer) => {
    setAnswers((current) => ({ ...current, [securityId]: next }));
    setInvalid((current) => current.filter((id) => id !== securityId));
    setStillOpen(false);
  };

  const submit = async (next: Answers) => {
    if (save.isPending) return;
    const plan = planUnits(snapshot.holdings, next, parse);
    setInvalid(plan.invalid);
    if (plan.invalid.length > 0) return;
    if (plan.writes.length > 0 || plan.confirm) {
      onBusy?.(true);
      try {
        // Not mutate's own callbacks: a confirmed check can leave the screen before they run.
        await save.mutateAsync({ snapshot, writes: plan.writes, confirm: plan.confirm });
      } catch {
        return; // `save.error` shows it.
      } finally {
        onBusy?.(false);
      }
      showToast(plan.confirm ? 'units.done.confirmed' : 'units.done.corrected');
    }
    setStillOpen(!plan.confirm);
    onDone?.();
    if (plan.importNewer) onImport();
  };

  const allMatch = () => {
    const all: Answers = Object.fromEntries(
      snapshot.holdings.map(({ securityId, quantity }) => [
        securityId,
        { matches: true, units: quantity } as const,
      ]),
    );
    setAnswers(all);
    void submit(all);
  };

  if (hidden) return <HiddenNotice />;
  return (
    <>
      <InfoText>{msg(intl, 'units.compare.detail')}</InfoText>
      <SectionCard padding={0}>
        <View>
          {snapshot.holdings.map((holding, index) => (
            <UnitsRow
              key={holding.securityId}
              holding={holding}
              first={index === 0}
              answer={currentAnswer(holding, answers)}
              invalid={invalid.includes(holding.securityId)}
              disabled={save.isPending}
              parse={parse}
              onAnswer={(next) => answer(holding.securityId, next)}
            />
          ))}
        </View>
      </SectionCard>
      <SaveError error={save.error} />
      {stillOpen && !onDone ? <InfoText small>{msg(intl, 'units.stillOpen')}</InfoText> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
        <View style={{ flexGrow: 1, flexBasis: 120 }}>
          <ActionButton
            variant="secondary"
            label={msg(intl, 'units.allMatch')}
            disabled={save.isPending}
            disabledReason={offline}
            onPress={allMatch}
          />
        </View>
        <View style={{ flexGrow: 1, flexBasis: 120 }}>
          <ActionButton
            label={msg(intl, 'units.done')}
            disabled={save.isPending}
            disabledReason={offline}
            onPress={() => void submit(answers)}
          />
        </View>
      </View>
    </>
  );
}

function UnitsRow({
  holding,
  first,
  answer,
  invalid,
  disabled,
  parse,
  onAnswer,
}: {
  holding: Holding;
  first: boolean;
  answer: Answer | undefined;
  invalid: boolean;
  disabled: boolean;
  parse: (text: string) => DecimalString | null;
  onAnswer: (answer: Answer) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const { securityDisplayName: name, quantity, correction } = holding;
  const differs = answer && !answer.matches ? answer : null;
  const units = (value: DecimalString) => figureTexts(intl, { value, kind: 'quantity' }).display;
  return (
    <View
      testID={'units-' + holding.securityId}
      style={{
        gap: Spacing.two,
        padding: Spacing.three,
        borderTopWidth: first ? 0 : 1,
        borderColor: theme.borderDefault,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: Spacing.two,
        }}
      >
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 110, gap: Spacing.half }}>
          <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{name}</Text>
          <Figure value={quantity} kind="quantity" style={TypeScale.bodyMedium} />
          {correction && unitsCorrected(holding) ? (
            <InfoText small>
              {msg(intl, 'units.statementSays', { units: units(correction.statementQuantity) })}
            </InfoText>
          ) : null}
        </View>
        <AnswerToggle
          security={name}
          value={answer ? (answer.matches ? 'matches' : 'differs') : null}
          disabled={disabled}
          onChange={(value) =>
            onAnswer(
              value === 'matches'
                ? { matches: true, units: quantity }
                : (differs ?? { matches: false, fix: 'correct', text: '' }),
            )
          }
        />
      </View>
      {differs ? (
        <>
          <TextField
            label={msg(intl, 'units.brokerShows')}
            value={differs.text}
            onChangeText={(text) => onAnswer({ ...differs, text })}
            keyboardType="decimal-pad"
            autoComplete="off"
            editable={!disabled}
            error={invalid ? msg(intl, 'units.invalid') : undefined}
          />
          <View accessibilityRole="radiogroup" accessibilityLabel={msg(intl, 'units.fix')}>
            {FIXES.map((fix) => (
              <RadioRow
                key={fix}
                label={msg(intl, 'units.fix.' + fix)}
                context={name}
                selected={differs.fix === fix}
                disabled={disabled}
                onPress={() => onAnswer({ ...differs, fix })}
              />
            ))}
          </View>
          {differs.fix === 'correct' && losesCostBasis(holding, parse(differs.text)) ? (
            <InfoText small>
              {msg(intl, 'units.costBasisLost', { units: units(quantity) })}
            </InfoText>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** A cost basis is the cost of its own units: with others the position has none until re-entered. */
function losesCostBasis(holding: Holding, next: DecimalString | null): boolean {
  if (holding.reportedCostBasis === null || !isValidUnits(next)) return false;
  if (sameDecimal(next, holding.quantity)) return false;
  const { correction } = holding;
  const backToStatement = correction && sameDecimal(next, correction.statementQuantity);
  return !(backToStatement && correction.statementCostBasis !== null);
}

/** M36 as a sheet over Investments and the depot page. */
export function UnitsCheckSheet({
  depot,
  onClose,
  onImport,
}: {
  depot: DepotStatement;
  onClose: () => void;
  onImport: () => void;
}) {
  const intl = useIntl();
  const [busy, setBusy] = useState(false);
  const query = useHoldingsSnapshot(depot.accountId, depot.asOf);
  const snapshot = query.data;
  return (
    <DepotSheet title={msg(intl, 'units.title')} busy={busy} onClose={onClose}>
      <InfoText small>{depot.name + ' · ' + formatDate(depot.asOf, intl.locale)}</InfoText>
      {snapshot && isImported(snapshot) ? (
        <UnitsCheckForm
          // Another statement starts without the earlier answers.
          key={snapshot.id}
          snapshot={snapshot}
          onDone={onClose}
          onImport={onImport}
          onBusy={setBusy}
        />
      ) : query.isPending ? (
        <LoadingSkeleton count={3} />
      ) : query.isError ? (
        <ErrorBanner error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <InfoText>{msg(intl, 'units.notImported')}</InfoText>
      )}
    </DepotSheet>
  );
}
