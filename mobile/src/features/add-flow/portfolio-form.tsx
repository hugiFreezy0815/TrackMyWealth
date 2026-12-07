import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import {
  ActionButton,
  ChipGroup,
  ChoiceField,
  ErrorBanner,
  InstitutionLogo,
  LoadingSkeleton,
  SearchField,
  SelectField,
  TextField,
  moveAccessibilityFocus,
  Icon,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { useFormClose, useFormDialog, useFormRoot } from '@/features/shell/modal-form-screen';
import { layoutFor } from '@/features/shell/navigation';
import type { DraftState } from '@/features/shell/use-draft-guard';
import { useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';
import { countryName, countryOptions, currencyOptions } from '@/i18n/iso';

import {
  CATALOGUE_COUNTRIES,
  INSTITUTION_TYPES,
  MAX_PORTFOLIO_NAME_LENGTH,
  importFormatKey,
  institutionTypeKey,
  preferredCurrency,
  validPortfolioName,
  validationErrors,
  type Institution,
  type Portfolio,
  type PortfolioRequest,
} from './model';
import { useCreatePortfolio, useInstitutionCatalogue } from './use-create';

/** S5: the search waits this long after the last keystroke before it asks the server. */
export const SEARCH_DEBOUNCE_MS = 300;
const ALL_COUNTRIES = 'ALL';
const LIKELY_CURRENCIES = ['CHF', 'EUR', 'USD', 'GBP'];

/** S5 Add portfolio (US-04-11, add-portfolio.md): pick an institution or create your own. */
export function PortfolioForm({
  workspaceCurrency,
  onCreated,
  onCancel,
  onDraft,
}: {
  workspaceCurrency: string;
  onCreated: (portfolio: Portfolio) => void;
  onCancel: () => void;
  /** What closing the form now would lose. */
  onDraft?: (draft: DraftState) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const online = useOnline();
  const dialog = useFormDialog();
  const { width, height } = useWindowDimensions();
  // The W11 cards and the one-row fields need the desktop width; a narrowed window or 200 % zoom
  // keeps the dialog but stacks its content like the phone (#755).
  const wide = dialog && layoutFor(width) === 'desktop';
  const msg = (id: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [countryFilter, setCountryFilter] = useState<string | null>(null);
  const [selected, setSelected] = useState<Institution | null>(null);
  const [own, setOwn] = useState(false);
  const [name, setName] = useState('');
  const [country, setCountry] = useState('CH');
  const [institutionType, setInstitutionType] = useState<string>('BANK');
  const [currency, setCurrency] = useState(workspaceCurrency);
  const create = useCreatePortfolio();
  // Guards the non-idempotent POST: a second tap can arrive before `isPending` re-renders.
  const busy = useRef(false);
  const sheetHeading = useRef<ComponentRef<typeof View>>(null);
  const frame = useRef<ComponentRef<typeof View>>(null);
  const keyboardOverlap = useKeyboardOverlap(frame, useFormRoot());

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [search]);

  // "The bottom sheet takes focus when it opens" (S5 accessibility).
  const sheetFor = own ? 'own' : (selected?.id ?? null);
  useEffect(() => {
    if (sheetFor) moveAccessibilityFocus(sheetHeading.current);
  }, [sheetFor]);

  const draftState = create.isPending ? 'saving' : own || selected ? 'unsaved' : 'clean';
  useEffect(() => onDraft?.(draftState), [draftState, onDraft]);
  // Closing mid-POST would still open Add account once the portfolio exists: × waits for it.
  useFormClose(null, create.isPending);

  const list = useInstitutionCatalogue(debounced, countryFilter);
  const rows = list.data?.pages.flatMap((page) => page.content) ?? [];
  // Grouped under the server's order (name, asc); nothing is filtered on the client.
  const countries = Array.from(new Set(rows.map((row) => row.country)));
  const currencies = useMemo(
    () => currencyOptions(intl.locale, [workspaceCurrency, ...LIKELY_CURRENCIES]),
    [intl.locale, workspaceCurrency],
  );
  const countryChoices = useMemo(
    () => countryOptions(intl.locale, CATALOGUE_COUNTRIES),
    [intl.locale],
  );
  const errors = validationErrors(create.error);
  const fieldError = (...fields: string[]) =>
    fields.some((field) => errors[field]) ? msg('addFlow.fieldError') : undefined;
  const nameTooLong = name.trim().length > MAX_PORTFOLIO_NAME_LENGTH;
  const canCreate =
    online &&
    !create.isPending &&
    (own || selected !== null) &&
    validPortfolioName(name, own) &&
    /^[A-Z]{3}$/.test(currency) &&
    (!own || /^[A-Z]{2}$/.test(country));
  // With a catalogue entry a blank name falls back to the entry's name, as the server does.
  const tabName = name.trim() || selected?.name || '';

  const choose = (institution: Institution) => {
    setSelected(institution);
    setOwn(false);
    setName(institution.name);
    setCurrency(preferredCurrency(institution.country, workspaceCurrency));
    create.reset();
  };
  const chooseOwn = () => {
    const ownCountry = countryFilter ?? 'CH';
    setOwn(true);
    setSelected(null);
    setName(search.trim());
    setCountry(ownCountry);
    setCurrency(preferredCurrency(ownCountry, workspaceCurrency));
    create.reset();
  };

  function request(): PortfolioRequest {
    const trimmed = name.trim();
    if (own) {
      return { name: trimmed, country, institutionType, portfolioCurrency: currency };
    }
    return {
      catalogueInstitutionId: selected!.id,
      ...(trimmed ? { name: trimmed } : {}),
      portfolioCurrency: currency,
    };
  }

  async function submit() {
    if (!canCreate || busy.current) return;
    busy.current = true;
    try {
      onCreated(await create.mutateAsync(request()));
    } catch {
      // The error stays rendered; a non-idempotent POST is never retried automatically.
    } finally {
      busy.current = false;
    }
  }

  const catalogueList = (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={msg('addPortfolio.institution.label')}
      style={{ gap: Spacing.three }}
    >
      {wide ? (
        // W11: one grid of cards, in the server's order grouped by country.
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          {countries.flatMap((code) =>
            rows
              .filter((row) => row.country === code)
              .map((row) => (
                <View key={row.id} style={{ width: '32%', flexGrow: 1, maxWidth: '33%' }}>
                  <CatalogueRow
                    institution={row}
                    active={selected?.id === row.id && !own}
                    onPress={() => choose(row)}
                    tile
                  />
                </View>
              )),
          )}
        </View>
      ) : (
        // M14: a card per country, its institutions separated by lines.
        countries.map((code) => {
          const inCountry = rows.filter((row) => row.country === code);
          return (
            <View key={code} style={{ gap: Spacing.two }}>
              <Text
                accessibilityRole="header"
                style={{
                  ...TypeScale.overline,
                  textTransform: 'uppercase',
                  color: theme.textSecondary,
                }}
              >
                {countryName(code, intl.locale)}
              </Text>
              <View
                style={{
                  borderRadius: Radii.card,
                  borderWidth: 1,
                  borderColor: theme.borderDefault,
                  backgroundColor: theme.bgSurface,
                  overflow: 'hidden',
                }}
              >
                {inCountry.map((row, index) => (
                  <CatalogueRow
                    key={row.id}
                    institution={row}
                    active={selected?.id === row.id && !own}
                    onPress={() => choose(row)}
                    divider={index > 0}
                  />
                ))}
              </View>
            </View>
          );
        })
      )}
      {list.hasNextPage ? (
        <ActionButton
          variant="secondary"
          label={msg('addPortfolio.loadMore')}
          onPress={() => void list.fetchNextPage()}
          disabled={list.isFetchingNextPage}
        />
      ) : null}
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={msg('addPortfolio.createOwn')}
        aria-checked={own}
        onPress={chooseOwn}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}
      >
        <Icon name={own ? 'check' : 'plus'} size={18} color={theme.brandLink} />
        <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink, flexShrink: 1 }}>
          {msg('addPortfolio.createOwn')}
        </Text>
      </Pressable>
    </View>
  );

  // M14 "New tab:" with the tab as it will look: logo and name over the selection line.
  const newTab = (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}
    >
      {/* Focus lands here when the panel opens; a View, since only it takes tabIndex. */}
      <View ref={sheetHeading} tabIndex={-1} accessible accessibilityRole="header">
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {msg('addPortfolio.newTab')}
        </Text>
      </View>
      {/* A picture of the future tab, not a tab: it is read as one text. */}
      <View
        accessible
        accessibilityLabel={msg('addPortfolio.newTab.preview', { name: tabName })}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.one,
          paddingBottom: Spacing.one,
          borderBottomWidth: 2,
          borderBottomColor: theme.brandPrimary,
          flexShrink: 1,
        }}
      >
        <InstitutionLogo name={tabName} logoUrl={selected?.logoUrl} size={20} />
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary, flexShrink: 1 }}>
          {tabName}
        </Text>
      </View>
    </View>
  );

  const nameField = (
    <TextField
      label={msg('addPortfolio.name')}
      value={name}
      onChangeText={setName}
      maxLength={MAX_PORTFOLIO_NAME_LENGTH + 1}
      hint={own ? undefined : msg('addPortfolio.name.optional', { name: selected?.name ?? '' })}
      error={nameTooLong ? msg('addPortfolio.invalidName') : fieldError('name')}
      testID="portfolio-name"
    />
  );
  const ownFields = own ? (
    <>
      <SelectField
        label={msg('addPortfolio.own.country')}
        value={country}
        options={countryChoices}
        onChange={(next) => {
          setCountry(next);
          setCurrency(preferredCurrency(next, workspaceCurrency));
        }}
        error={fieldError('country')}
      />
      <ChoiceField
        label={msg('addPortfolio.own.type')}
        value={institutionType}
        options={INSTITUTION_TYPES.map((value) => ({
          value,
          label: msg(institutionTypeKey(value)),
        }))}
        onChange={setInstitutionType}
        error={fieldError('institutionType')}
      />
    </>
  ) : null;
  const currencyField = (
    <SelectField
      label={msg('addPortfolio.currency')}
      value={currency}
      options={currencies}
      onChange={setCurrency}
      hint={msg('addPortfolio.currency.help')}
      error={fieldError('portfolioCurrency')}
    />
  );
  const status = (
    <>
      {create.isError ? <ErrorBanner error={create.error} /> : null}
      {!online ? (
        <Text accessibilityRole="alert" style={{ color: theme.statusWarning }}>
          {msg('addFlow.offline')}
        </Text>
      ) : null}
    </>
  );
  const picked = selected !== null || own;

  const intro = dialog ? (
    <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
      {msg('addPortfolio.prompt')}
    </Text>
  ) : (
    <View style={{ gap: Spacing.one }}>
      <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>
        {msg('addFlow.step', { current: 1, total: 2 })}
      </Text>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}
      >
        {msg('addPortfolio.heading')}
      </Text>
      <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
        {msg('addPortfolio.prompt')}
      </Text>
    </View>
  );

  const catalogue = (
    <ScrollView
      // Phone: the list takes what the bar leaves, so the bar keeps its size (M14). The W11 dialog
      // grows with its content up to the window.
      style={dialog ? { flexShrink: 1 } : { flex: 1 }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: Spacing.three, paddingBottom: Spacing.three }}
      onScroll={(event) => {
        const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
        if (
          contentOffset.y + layoutMeasurement.height >= contentSize.height - 180 &&
          list.hasNextPage &&
          !list.isFetchingNextPage
        ) {
          void list.fetchNextPage();
        }
      }}
      scrollEventThrottle={120}
    >
      {intro}
      <SearchField
        label={msg('addPortfolio.search.label')}
        value={search}
        onChangeText={setSearch}
        placeholder={msg('addPortfolio.search.placeholder')}
        testID="catalogue-search"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <ChipGroup
        label={msg('addPortfolio.countries')}
        options={[
          { value: ALL_COUNTRIES, label: msg('addPortfolio.countries.all') },
          ...CATALOGUE_COUNTRIES.map((code) => ({
            value: code,
            label: countryName(code, intl.locale),
          })),
        ]}
        selected={[countryFilter ?? ALL_COUNTRIES]}
        onSelect={(value) => setCountryFilter(value === ALL_COUNTRIES ? null : value)}
      />
      {list.isPending ? <LoadingSkeleton count={3} height={44} /> : null}
      {list.isError ? <ErrorBanner error={list.error} onRetry={() => void list.refetch()} /> : null}
      {list.isSuccess && rows.length === 0 ? (
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {msg('addPortfolio.noMatch', { query: debounced.trim() })}
        </Text>
      ) : null}
      {catalogueList}
    </ScrollView>
  );

  if (dialog) {
    // W11: below a line, the fields in one row, then Cancel and Create portfolio.
    return (
      <View style={{ flexShrink: 1, minHeight: 0, gap: Spacing.three }}>
        {catalogue}
        <View
          style={{
            // The dialog keeps its size after a resize or zoom (#755): the fields shrink and
            // scroll too, so Cancel and Create portfolio below them stay reachable.
            flexShrink: 1,
            minHeight: 0,
            gap: Spacing.three,
            paddingTop: Spacing.three,
            borderTopWidth: 1,
            borderTopColor: theme.borderDefault,
          }}
        >
          {picked || create.isError || !online ? (
            <ScrollView
              testID="portfolio-dialog-fields"
              style={{ flexShrink: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: Spacing.three }}
            >
              {picked ? (
                <View
                  style={
                    wide
                      ? { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' }
                      : { gap: Spacing.three }
                  }
                >
                  <View style={{ flex: wide ? 1 : undefined, minWidth: 0, gap: Spacing.three }}>
                    {nameField}
                    {ownFields}
                  </View>
                  <View style={{ flex: wide ? 1 : undefined, minWidth: 0 }}>{currencyField}</View>
                  <View style={wide ? { maxWidth: 160, paddingTop: Spacing.one } : null}>
                    {newTab}
                  </View>
                </View>
              ) : null}
              {status}
            </ScrollView>
          ) : null}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.two }}>
            <ActionButton
              variant="secondary"
              label={msg('addFlow.cancel')}
              onPress={onCancel}
              disabled={create.isPending}
            />
            <ActionButton
              label={msg('addPortfolio.create')}
              onPress={() => void submit()}
              disabled={!canCreate}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    // The keyboard lifts the bar: the focused field and Continue stay above it (#755).
    <View ref={frame} style={{ flex: 1, minHeight: 0, paddingBottom: keyboardOverlap }}>
      {catalogue}
      {picked ? (
        // M14: once an entry is picked, its tab, name, currency and Continue stay at the bottom.
        <View
          testID="portfolio-bottom-bar"
          style={{
            marginHorizontal: -Spacing.three,
            maxHeight: height * 0.6,
            // With the keyboard open, the bar shrinks and scrolls rather than slide under it.
            flexShrink: 1,
            borderTopWidth: 1,
            borderTopColor: theme.borderDefault,
            backgroundColor: theme.bgSurface,
          }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: Spacing.three, padding: Spacing.three }}
          >
            {newTab}
            {nameField}
            {ownFields}
            {currencyField}
            {status}
            <ActionButton
              label={msg('addPortfolio.continue')}
              onPress={() => void submit()}
              disabled={!canCreate}
            />
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

function CatalogueRow({
  institution,
  active,
  onPress,
  divider = false,
  tile = false,
}: {
  institution: Institution;
  active: boolean;
  onPress: () => void;
  /** A line above it, inside the country's card (M14). */
  divider?: boolean;
  /** W11: a card of its own in the grid, naming the country instead of the formats. */
  tile?: boolean;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const type = intl.formatMessage({ id: institutionTypeKey(institution.institutionType) });
  const details = [
    type,
    ...institution.importFormats.map((format) =>
      intl.formatMessage({ id: importFormatKey(format) }),
    ),
  ].join(' · ');
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={institution.name}
      accessibilityHint={details}
      aria-checked={active}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: tile ? 56 : 64,
        gap: Spacing.compact,
        paddingHorizontal: Spacing.compact,
        paddingVertical: Spacing.two,
        backgroundColor: active ? theme.brandSubtle : theme.bgSurface,
        opacity: pressed ? 0.8 : 1,
        ...(tile
          ? {
              borderRadius: Radii.control,
              borderWidth: 1,
              borderColor: active ? theme.brandPrimary : theme.borderDefault,
            }
          : divider
            ? { borderTopWidth: 1, borderTopColor: theme.borderDefault }
            : null),
      })}
    >
      <InstitutionLogo
        name={institution.name}
        logoUrl={institution.logoUrl}
        size={tile ? 36 : 40}
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
          {institution.name}
        </Text>
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {tile ? countryName(institution.country, intl.locale) : details}
        </Text>
      </View>
      {active ? (
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.brandPrimary,
          }}
        >
          <Icon name="check" size={14} color={theme.textOnBrand} />
        </View>
      ) : tile ? null : (
        <Icon name="chevron-right" color={theme.textSecondary} />
      )}
    </Pressable>
  );
}
