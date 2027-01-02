import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Text, View } from 'react-native';

import {
  useAccountPositions,
  useHoldingsSnapshot,
  type AccountSnapshot,
} from '@/api/queries/resources';
import {
  ActionButton,
  amountInputText,
  ChipGroup,
  ErrorBanner,
  figureTexts,
  LoadingSkeleton,
  parseAmountInput,
  SectionCard,
  SelectField,
  TextField,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { showToast } from '@/features/shell/toast';
import { formatDate } from '@/format/date';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';
import { currencyOptions } from '@/i18n/iso';

import { useSaveSnapshot } from './api';
import {
  costBasisHoldings,
  isImported,
  planCostBasis,
  type CostDraft,
  type CostDrafts,
  type Holding,
} from './model';
import { DepotSheet, HiddenNotice, SaveError } from './parts';

/** "Add cost basis": what the member paid for the positions whose statement does not say it. */
export function CostBasisSheet({
  accountId,
  accountName,
  onClose,
}: {
  accountId: string;
  accountName: string;
  onClose: () => void;
}) {
  const intl = useIntl();
  const [busy, setBusy] = useState(false);
  const positions = useAccountPositions(accountId);
  const asOf = positions.data?.asOf;
  const snapshot = useHoldingsSnapshot(accountId, asOf);
  const failed = [positions, snapshot].find(({ isError, data }) => isError && !data);
  const holdings =
    positions.data && snapshot.data && isImported(snapshot.data)
      ? costBasisHoldings(snapshot.data, positions.data.positions)
      : [];
  return (
    <DepotSheet title={msg(intl, 'costBasis.title')} busy={busy} onClose={onClose}>
      <InfoText small>
        {asOf ? accountName + ' · ' + formatDate(asOf, intl.locale) : accountName}
      </InfoText>
      {failed ? (
        <ErrorBanner error={failed.error} onRetry={() => void failed.refetch()} />
      ) : positions.isPending || (asOf && snapshot.isPending) ? (
        <LoadingSkeleton count={3} />
      ) : snapshot.data && holdings.length > 0 ? (
        <CostBasisForm
          key={snapshot.data.id}
          snapshot={snapshot.data}
          holdings={holdings}
          onDone={onClose}
          onBusy={setBusy}
        />
      ) : (
        <InfoText>
          {msg(
            intl,
            snapshot.data && isImported(snapshot.data) ? 'costBasis.none' : 'units.notImported',
          )}
        </InfoText>
      )}
    </DepotSheet>
  );
}

function CostBasisForm({
  snapshot,
  holdings,
  onDone,
  onBusy,
}: {
  snapshot: AccountSnapshot;
  holdings: readonly Holding[];
  onDone: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const intl = useIntl();
  const online = useOnline();
  const hidden = useAmountsHidden();
  const save = useSaveSnapshot();
  const [drafts, setDrafts] = useState<CostDrafts>({});
  const [invalid, setInvalid] = useState<readonly string[]>([]);
  const [nothing, setNothing] = useState(false);

  const change = (securityId: string, draft: CostDraft) => {
    setDrafts((current) => ({ ...current, [securityId]: draft }));
    setInvalid((current) => current.filter((id) => id !== securityId));
    setNothing(false);
  };
  const submit = async () => {
    if (save.isPending) return;
    const plan = planCostBasis(holdings, drafts, (text) => parseAmountInput(text, intl.locale));
    setInvalid(plan.invalid);
    setNothing(plan.invalid.length === 0 && plan.writes.length === 0);
    if (plan.invalid.length > 0 || plan.writes.length === 0) return;
    onBusy(true);
    try {
      await save.mutateAsync({ snapshot, writes: plan.writes });
    } catch {
      return; // `save.error` shows it.
    } finally {
      onBusy(false);
    }
    showToast('costBasis.saved');
    onDone();
  };

  if (hidden) return <HiddenNotice />;
  return (
    <>
      <InfoText>{msg(intl, 'costBasis.detail')}</InfoText>
      <SectionCard padding={0}>
        <View>
          {holdings.map((holding, index) => (
            <CostBasisRow
              key={holding.securityId}
              holding={holding}
              first={index === 0}
              draft={drafts[holding.securityId] ?? savedDraft(holding, snapshot, intl.locale)}
              invalid={invalid.includes(holding.securityId)}
              disabled={save.isPending}
              onChange={(draft) => change(holding.securityId, draft)}
            />
          ))}
        </View>
      </SectionCard>
      <SaveError error={save.error} />
      {nothing ? (
        <Text accessibilityRole="alert">
          <InfoText warning>{msg(intl, 'costBasis.nothing')}</InfoText>
        </Text>
      ) : null}
      <ActionButton
        label={msg(intl, 'costBasis.save')}
        disabled={save.isPending}
        disabledReason={online ? undefined : msg(intl, 'units.offline')}
        onPress={() => void submit()}
      />
    </>
  );
}

/** What the member entered earlier, or an empty row in the currency of the position's price. */
function savedDraft(holding: Holding, snapshot: AccountSnapshot, locale: string): CostDraft {
  const entered = holding.correction?.costBasisEntered === true;
  return {
    text: entered ? amountInputText(holding.reportedCostBasis, locale) : '',
    currency:
      (entered ? holding.reportedCostBasisCurrency : holding.reportedCurrency) ?? snapshot.currency,
    estimated: entered && holding.costBasisIsEstimated,
  };
}

function CostBasisRow({
  holding,
  first,
  draft,
  invalid,
  disabled,
  onChange,
}: {
  holding: Holding;
  first: boolean;
  draft: CostDraft;
  invalid: boolean;
  disabled: boolean;
  onChange: (draft: CostDraft) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const { securityDisplayName: name } = holding;
  const estimated = msg(intl, 'costBasis.estimated');
  const units = figureTexts(intl, { value: holding.quantity, kind: 'quantity' }).display;
  return (
    <View
      testID={'cost-' + holding.securityId}
      style={{
        gap: Spacing.compact,
        padding: Spacing.three,
        borderTopWidth: first ? 0 : 1,
        borderColor: theme.borderDefault,
      }}
    >
      <View style={{ gap: Spacing.half }}>
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{name}</Text>
        <InfoText>{msg(intl, 'portfolio.positions.units', { units })}</InfoText>
      </View>
      <TextField
        label={msg(intl, 'costBasis.total')}
        accessibilityLabel={msg(intl, 'costBasis.total') + ', ' + name}
        value={draft.text}
        onChangeText={(text) => onChange({ ...draft, text })}
        keyboardType="decimal-pad"
        autoComplete="off"
        editable={!disabled}
        error={invalid ? msg(intl, 'ui.invalidAmount') : undefined}
      />
      <SelectField
        label={msg(intl, 'costBasis.currency')}
        value={draft.currency}
        options={currencyOptions(intl.locale, [draft.currency])}
        disabled={disabled}
        onChange={(currency) => onChange({ ...draft, currency })}
      />
      <ChipGroup
        multi
        options={[
          { value: 'estimated', label: estimated, accessibilityLabel: estimated + ', ' + name },
        ]}
        selected={draft.estimated ? ['estimated'] : []}
        disabled={disabled}
        onSelect={() => onChange({ ...draft, estimated: !draft.estimated })}
      />
    </View>
  );
}
