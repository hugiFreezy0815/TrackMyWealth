import { useEffect, useMemo, useState, type ComponentRef, type Ref } from 'react';
import { useIntl } from 'react-intl';
import { BackHandler, Platform, Pressable, Text, View } from 'react-native';

import {
  ActionButton,
  ChoiceField,
  ErrorBanner,
  FieldMessages,
  Icon,
  LoadingSkeleton,
  SearchField,
  SelectField,
  TextField,
  filterOptions,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { FormButtons, ScreenFrame } from '@/features/add-flow/account-form';
import { useFormDialog, useFormHeader } from '@/features/shell/modal-form-screen';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';
import { currencyOptions } from '@/i18n/iso';

import {
  ASSET_CLASSES,
  INSTRUMENT_TYPES,
  completeIsin,
  type ChosenSecurity,
  type SecurityRequest,
} from './model';
import { useCreateSecurity, useHeldSecurities, useSecurityByIsin } from './queries';

const MAX_NAME_LENGTH = 255;

/** The Security field of the form; it opens the list (M18e, W21c). */
export function SecurityField({
  ref,
  value,
  error,
  disabled,
  onPress,
}: {
  ref?: Ref<ComponentRef<typeof Pressable>>;
  value: ChosenSecurity | null;
  error?: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const label = intl.formatMessage({ id: 'addTransaction.security' });
  const shown = value?.name ?? intl.formatMessage({ id: 'select.none' });
  return (
    <View style={{ gap: Spacing.one }}>
      <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>{label}</Text>
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
        accessibilityHint={error}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={onPress}
        style={{
          minHeight: 44,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: Spacing.two,
          borderColor: error ? theme.statusLoss : theme.borderInteractive,
          borderWidth: 1,
          borderRadius: Radii.control,
          paddingHorizontal: Spacing.compact,
          backgroundColor: theme.bgSurface,
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text style={{ ...TypeScale.bodyLarge, color: theme.textPrimary, flexShrink: 1 }}>
          {shown}
        </Text>
        <Icon name="chevron-right" color={theme.textSecondary} />
      </Pressable>
      <FieldMessages error={error} />
    </View>
  );
}

/** Android's back button leaves the step, not the form with its entries. */
function useStepBack(onBack: () => void) {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);
}

type StepProps = {
  onPick: (security: ChosenSecurity) => void;
  onBack: () => void;
};

/**
 * M18e / W21c: the member's securities, filtered by name. A purchase can also be of a security
 * found by its ISIN or added by the member (PO 2026-12-04).
 */
export function SecurityStep({
  buying,
  accountId,
  currency,
  onPick,
  onBack,
}: StepProps & {
  buying: boolean;
  accountId: string;
  /** Preselected for a new security. */
  currency: string;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const dialog = useFormDialog();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const msg = (id: string) => intl.formatMessage({ id });
  // Both steps' title and way back live here: an effect of the inner step would run first and be
  // undone by this one's.
  useFormHeader({
    title: msg(adding ? 'addTransaction.security.new' : 'addTransaction.security.choose'),
  });
  useStepBack(adding ? () => setAdding(false) : onBack);

  // A sale or dividend belongs to a position of this account; a purchase can add to any.
  const held = useHeldSecurities(buying ? null : accountId);
  const isin = completeIsin(query);
  const securities = held.data ?? [];
  const matches = isin
    ? securities.filter((security) => security.isin === isin)
    : filterOptions(
        securities.map(({ id, name }) => ({ value: id, label: name })),
        query,
      ).map(({ value, label }) => ({ id: value, name: label }));
  const searching = buying && isin !== null && held.data !== undefined && matches.length === 0;
  const found = useSecurityByIsin(searching ? isin : null);
  const known = searching ? found.data : undefined;
  const typed = query.trim();
  const noMatch =
    held.data !== undefined &&
    typed !== '' &&
    matches.length === 0 &&
    !(searching && (found.isPending || found.isError || known));

  if (adding) {
    return (
      <NewSecurityStep
        isin={isin}
        name={isin ? '' : typed}
        currency={currency}
        onPick={onPick}
        onBack={() => setAdding(false)}
      />
    );
  }
  return (
    <ScreenFrame dialog={dialog} saving={false} onClose={dialog ? null : onBack}>
      <SearchField
        label={msg(
          buying ? 'addTransaction.security.searchIsin' : 'addTransaction.security.search',
        )}
        placeholder={msg(
          buying ? 'addTransaction.security.searchIsin' : 'addTransaction.security.search',
        )}
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
      />
      {held.isPending ? <LoadingSkeleton count={3} height={44} /> : null}
      {held.isError ? <ErrorBanner error={held.error} onRetry={() => void held.refetch()} /> : null}
      {held.data && securities.length === 0 && !typed ? (
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {msg(buying ? 'addTransaction.security.noneBuy' : 'addTransaction.security.none')}
        </Text>
      ) : null}
      <View>
        {matches.map(({ id, name }) => (
          <SecurityRow key={id} name={name} onPress={() => onPick({ id, name, held: true })} />
        ))}
        {known ? (
          <SecurityRow
            name={known.displayName}
            onPress={() => onPick({ id: known.id, name: known.displayName, held: false })}
          />
        ) : null}
      </View>
      {searching && found.isPending ? <LoadingSkeleton count={1} height={44} /> : null}
      {searching && found.isError ? (
        <ErrorBanner error={found.error} onRetry={() => void found.refetch()} />
      ) : null}
      {noMatch ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}
        >
          {intl.formatMessage({ id: 'select.noMatch' }, { query: typed })}
        </Text>
      ) : null}
      {noMatch && buying ? (
        <ActionButton
          variant="secondary"
          icon="plus"
          label={msg('addTransaction.security.add')}
          onPress={() => setAdding(true)}
        />
      ) : null}
      <ActionButton variant="text" label={msg('addTransaction.security.back')} onPress={onBack} />
    </ScreenFrame>
  );
}

function SecurityRow({ name, onPress }: { name: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: Spacing.two,
        borderBottomWidth: 1,
        borderBottomColor: theme.borderDefault,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary, flexShrink: 1 }}>
        {name}
      </Text>
      <Icon name="chevron-right" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

/** M18f / W21d: a security nobody has recorded yet. */
function NewSecurityStep({
  isin: initialIsin,
  name: initialName,
  currency: initialCurrency,
  onPick,
  onBack,
}: StepProps & { isin: string | null; name: string; currency: string }) {
  const intl = useIntl();
  const theme = useTheme();
  const dialog = useFormDialog();
  const online = useOnline();
  const create = useCreateSecurity();
  const [isin, setIsin] = useState(initialIsin ?? '');
  const [name, setName] = useState(initialName);
  const [instrumentType, setInstrumentType] = useState<string | null>(null);
  const [assetClass, setAssetClass] = useState<string | null>(null);
  const [currency, setCurrency] = useState(initialCurrency);
  const [submitted, setSubmitted] = useState(false);
  const msg = (id: string) => intl.formatMessage({ id });
  const currencies = useMemo(
    () => currencyOptions(intl.locale, [initialCurrency, 'CHF', 'EUR', 'USD', 'GBP']),
    [initialCurrency, intl.locale],
  );
  const isinInvalid = isin.trim() !== '' && completeIsin(isin) === null;
  const required = (missing: boolean) =>
    submitted && missing ? msg('addFlow.required') : undefined;

  function save() {
    setSubmitted(true);
    if (create.isPending || isinInvalid || !name.trim() || !instrumentType || !assetClass) return;
    const validIsin = completeIsin(isin);
    const body: SecurityRequest = {
      displayName: name.trim(),
      instrumentType,
      assetClass,
      denominationCurrency: currency,
      ...(validIsin ? { isin: validIsin } : {}),
    };
    // The server answers an ISIN it knows with the existing security, so its name is shown.
    create.mutate(body, {
      onSuccess: ({ id, displayName }) => onPick({ id, name: displayName, held: false }),
    });
  }

  return (
    <ScreenFrame dialog={dialog} saving={create.isPending} onClose={dialog ? null : onBack}>
      <TextField
        label={msg('addTransaction.security.isin')}
        value={isin}
        onChangeText={setIsin}
        editable={!create.isPending}
        autoCapitalize="characters"
        autoCorrect={false}
        error={submitted && isinInvalid ? msg('addTransaction.error.isin') : undefined}
      />
      <TextField
        label={msg('addTransaction.security.name')}
        value={name}
        onChangeText={setName}
        editable={!create.isPending}
        maxLength={MAX_NAME_LENGTH}
        error={required(!name.trim())}
      />
      <ChoiceField
        label={msg('addTransaction.security.type')}
        value={instrumentType}
        options={INSTRUMENT_TYPES.map((value) => ({
          value,
          label: msg(`positionDetail.instrument.${value}`),
        }))}
        onChange={setInstrumentType}
        disabled={create.isPending}
        error={required(!instrumentType)}
      />
      <SelectField
        label={msg('addTransaction.security.assetClass')}
        value={assetClass}
        options={ASSET_CLASSES.map((value) => ({
          value,
          label: msg(`positionDetail.asset.${value}`),
        }))}
        onChange={setAssetClass}
        disabled={create.isPending}
        error={required(!assetClass)}
      />
      <SelectField
        label={msg('addTransaction.currency')}
        value={currency}
        options={currencies}
        onChange={setCurrency}
        disabled={create.isPending}
      />
      {create.isError ? <ErrorBanner error={create.error} /> : null}
      {!online ? (
        <Text accessibilityRole="alert" style={{ color: theme.statusWarning }}>
          {msg('addFlow.offline')}
        </Text>
      ) : null}
      <FormButtons
        dialog={dialog}
        cancelLabel={msg('ui.back')}
        onCancel={onBack}
        cancelDisabled={create.isPending}
      >
        <ActionButton
          label={msg('addTransaction.security.save')}
          disabled={!online || create.isPending}
          onPress={save}
        />
      </FormButtons>
    </ScreenFrame>
  );
}
