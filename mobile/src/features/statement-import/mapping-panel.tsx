import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';

import { useIdempotencyKeys } from '@/api/idempotency-key';
import {
  ActionButton,
  Banner,
  ErrorBanner,
  SectionCard,
  SelectField,
  TextField,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { useInstitutionCatalogue } from '@/features/add-flow/use-create';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { layoutFor } from '@/features/shell/navigation';
import { useTheme } from '@/hooks/use-theme';

import {
  createStatementTemplate,
  testStatementTemplate,
  type TemplateDraft,
  type TemplatePreview,
} from './api';
import {
  assignColumn,
  columnExamples,
  MAPPING_FIELDS,
  mappingRequest,
  mappableStatement,
  type Assignments,
} from './column-mapping';
import { useSecondsUntil } from './flow-error';
import { importErrorMessageKey, type StatementFile } from './model';
import { useText } from './statement-text';

const DATE_FORMATS = [
  'yyyy-MM-dd',
  'dd.MM.yyyy',
  'dd/MM/yyyy',
  'MM/dd/yyyy',
  'dd-MM-yyyy',
  'M/d/yyyy',
  'd.M.yyyy',
];
const ENCODINGS = ['UTF-8', 'ISO-8859-1', 'windows-1252'] as const;

export function MappingPanel({
  file,
  disabled,
  readRetryAt,
  readError,
  onBusy,
  onCancel,
  onRead,
}: {
  file: StatementFile;
  disabled: boolean;
  readRetryAt: number | null;
  readError: ReactNode;
  onBusy: (value: boolean) => void;
  onCancel: () => void;
  onRead: (templateId: string) => Promise<boolean | undefined>;
}) {
  const t = useText();
  const readWait = useSecondsUntil(readRetryAt);
  const theme = useTheme();
  const desktop = layoutFor(useWindowDimensions().width) === 'desktop';
  const [header, setHeader] = useState('1');
  const [delimiter, setDelimiter] = useState(',');
  const [decimal, setDecimal] = useState('.');
  const [thousands, setThousands] = useState('');
  const [date, setDate] = useState('yyyy-MM-dd');
  const [encoding, setEncoding] = useState<(typeof ENCODINGS)[number]>('UTF-8');
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [chosenInstitution, setChosenInstitution] = useState<{ value: string; label: string }>();
  const [lookup, setLookup] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(lookup.trim()), 250);
    return () => clearTimeout(timer);
  }, [lookup]);
  const catalogue = useInstitutionCatalogue(debounced, null);
  const [columns, setColumns] = useState<TemplatePreview | null>(null);
  const [assignments, setAssignments] = useState<Assignments>({});
  const [tested, setTested] = useState<TemplatePreview | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [showMissing, setShowMissing] = useState(false);
  const [pending, setPending] = useState<'preview' | 'save' | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const keys = useIdempotencyKeys();
  const hasStarted = useRef(false);

  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
      hasStarted.current = false;
      onBusy(false);
    },
    [onBusy],
  );

  const rows = /^\d{1,3}$/.test(header) ? Number(header) : 0;
  const validHeader = rows >= 1 && rows <= 101;
  const csv = mappableStatement(file) === 'CSV';
  const base: TemplateDraft = {
    name: name.trim() || t('import.mapping.draftName'),
    fileFormat: csv ? 'CSV' : 'SPREADSHEET',
    ...(csv ? { delimiter, encoding } : {}),
    decimalSeparator: decimal,
    ...(thousands ? { thousandsSeparator: thousands } : {}),
    dateFormat: date,
    headerRowIndex: rows - 1,
    columnMapping: { bookingDate: '0', amount: '0' },
    currencyMode: 'FROM_ACCOUNT',
    ...(institution ? { institutionCatalogueId: institution } : {}),
  };
  const mapping = columns ? mappingRequest(base, columns.headerColumns, assignments) : null;
  const locked = disabled || pending !== null;
  const fieldsLocked = locked || saved !== null;
  const hideAmounts = useAmountsHidden();
  const examples = columns && !hideAmounts ? columnExamples(columns) : [];

  function settingsChanged(change: () => void, rereadColumns = false) {
    change();
    if (rereadColumns) {
      setColumns(null);
      setAssignments({});
    }
    setTested(null);
    setShowMissing(false);
    setError(null);
  }

  async function run(kind: 'preview' | 'save', action: (signal: AbortSignal) => Promise<void>) {
    if (disabled || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(kind);
    onBusy(true);
    setError(null);
    try {
      await action(controller.signal);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure);
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setPending(null);
        onBusy(false);
      }
    }
  }

  function preview() {
    if (!validHeader) return;
    if (mapping?.missing.length) {
      setShowMissing(true);
      return;
    }
    const draft = mapping?.body ?? base;
    setTested(null);
    void run('preview', async (signal) => {
      const result = await testStatementTemplate(file, draft, signal);
      if (signal.aborted) return;
      setColumns(result);
      if (mapping) setTested(result);
    });
  }

  const latestPreview = useRef(preview);
  useEffect(() => {
    latestPreview.current = preview;
  });
  useEffect(() => {
    if (disabled || hasStarted.current) return;
    hasStarted.current = true;
    latestPreview.current();
  }, [disabled]);

  function save() {
    if (saved) {
      void run('save', async () => {
        await onRead(saved);
      });
      return;
    }
    if (!name.trim() || !mapping || mapping.missing.length || !tested?.parsedRowCount) return;
    const draft = mapping.body;
    void run('save', async (signal) => {
      const template = await createStatementTemplate(draft, keys.keyFor(draft), signal);
      if (signal.aborted) return;
      keys.succeeded();
      setSaved(template.id);
      await onRead(template.id);
    });
  }

  const catalogueOptions =
    catalogue.data?.pages.flatMap((page) =>
      page.content.map(({ id, name: label }) => ({ value: id, label })),
    ) ?? [];
  const bankOptions = [
    { value: '', label: t('import.mapping.anyInstitution') },
    ...new Map(
      [...(chosenInstitution ? [chosenInstitution] : []), ...catalogueOptions].map((option) => [
        option.value,
        option,
      ]),
    ).values(),
  ];
  const fieldLabel = (field: (typeof MAPPING_FIELDS)[number]) => t(`import.mapping.field.${field}`);
  const errorKey = error ? importErrorMessageKey(error, false) : null;

  return (
    <View style={{ gap: Spacing.three }}>
      <Text numberOfLines={1} style={{ ...TypeScale.caption, color: theme.textSecondary }}>
        {file.name}
      </Text>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.headingSmall, color: theme.textPrimary }}
      >
        {t('import.mapping.title')}
      </Text>
      <View
        style={{
          flexDirection: desktop ? 'row' : 'column',
          flexWrap: desktop ? 'wrap' : 'nowrap',
          gap: Spacing.two,
        }}
      >
        <View style={{ width: desktop ? 94 : undefined }}>
          <TextField
            label={t('import.mapping.header')}
            value={header}
            keyboardType="number-pad"
            maxLength={3}
            editable={!fieldsLocked}
            error={validHeader ? undefined : t('import.mapping.headerInvalid')}
            onChangeText={(text) => settingsChanged(() => setHeader(text), true)}
          />
        </View>
        {csv ? (
          <>
            <SelectField
              label={t('import.mapping.delimiter')}
              value={delimiter}
              options={[
                { value: ',', label: t('import.mapping.comma') },
                { value: ';', label: t('import.mapping.semicolon') },
                { value: '\t', label: t('import.mapping.tab') },
                { value: '|', label: t('import.mapping.pipe') },
              ]}
              disabled={fieldsLocked}
              onChange={(value) => settingsChanged(() => setDelimiter(value), true)}
            />
            <SelectField
              label={t('import.mapping.encoding')}
              value={encoding}
              options={ENCODINGS.map((value) => ({ value, label: value }))}
              disabled={fieldsLocked}
              onChange={(value) => {
                const next = ENCODINGS.find((option) => option === value);
                if (next) settingsChanged(() => setEncoding(next), true);
              }}
            />
          </>
        ) : null}
        <SelectField
          label={t('import.mapping.decimal')}
          value={decimal}
          options={['.', ','].map((value) => ({ value, label: value }))}
          disabled={fieldsLocked}
          onChange={(value) =>
            settingsChanged(() => {
              setDecimal(value);
              if (value === thousands) setThousands('');
            })
          }
        />
        <SelectField
          label={t('import.mapping.thousands')}
          value={thousands}
          options={[
            { value: '', label: t('import.mapping.noThousands') },
            { value: ' ', label: t('import.mapping.space') },
            ...["'", '’', '.', ',']
              .filter((value) => value !== decimal)
              .map((value) => ({ value, label: value })),
          ]}
          disabled={fieldsLocked}
          onChange={(value) => settingsChanged(() => setThousands(value))}
        />
        <SelectField
          label={t('import.mapping.date')}
          value={date}
          options={DATE_FORMATS.map((value) => ({ value, label: value }))}
          disabled={fieldsLocked}
          onChange={(value) => settingsChanged(() => setDate(value))}
        />
      </View>
      {columns ? (
        <SectionCard>
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
            {t('import.mapping.required')}
          </Text>
          {desktop ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
              {['columnLabel', 'exampleLabel', 'meansLabel'].map((key, index) => (
                <Text
                  key={key}
                  style={{
                    flex: index === 2 ? 0.7 : 0.5,
                    ...TypeScale.overline,
                    color: theme.textSecondary,
                  }}
                >
                  {t(`import.mapping.${key}`)}
                </Text>
              ))}
            </View>
          ) : null}
          {columns.headerColumns.map((column, index) => {
            const meaning = MAPPING_FIELDS.find((field) => assignments[field] === index);
            const label = column.trim() || t('import.mapping.column', { number: index + 1 });
            return (
              <View
                key={index}
                style={{
                  flexDirection: desktop ? 'row' : 'column',
                  gap: Spacing.two,
                  alignItems: desktop ? 'center' : 'stretch',
                  paddingVertical: Spacing.one,
                  borderTopWidth: 1,
                  borderColor: theme.borderDefault,
                }}
              >
                <View
                  style={{
                    flex: desktop ? 1 : undefined,
                    minWidth: 0,
                    flexDirection: 'row',
                    gap: Spacing.one,
                  }}
                >
                  <Text style={{ flex: 1, color: theme.textPrimary }}>{label}</Text>
                  {examples[index] || desktop ? (
                    <Text
                      numberOfLines={1}
                      style={{ flex: 1, ...TypeScale.caption, color: theme.textSecondary }}
                    >
                      {desktop
                        ? examples[index]
                        : t('import.mapping.example', { value: examples[index] })}
                    </Text>
                  ) : null}
                </View>
                <View style={{ flex: desktop ? 0.7 : undefined, minWidth: 0 }}>
                  <SelectField
                    label={label}
                    hideLabel
                    value={meaning ?? ''}
                    options={[
                      { value: '', label: t('import.mapping.ignore') },
                      ...MAPPING_FIELDS.map((field) => ({
                        value: field,
                        label: fieldLabel(field),
                      })),
                    ]}
                    disabled={fieldsLocked}
                    onChange={(value) => {
                      setAssignments((current) =>
                        assignColumn(
                          current,
                          index,
                          MAPPING_FIELDS.find((field) => field === value),
                        ),
                      );
                      setTested(null);
                      setError(null);
                    }}
                  />
                </View>
              </View>
            );
          })}
        </SectionCard>
      ) : null}
      {showMissing && mapping?.missing.length ? (
        <ErrorBanner
          message={t('import.mapping.missing', {
            fields: mapping.missing.map(fieldLabel).join(', '),
          })}
        />
      ) : null}
      {tested ? (
        <>
          <Banner
            tone={tested.errorRowCount ? 'warning' : 'success'}
            accessibilityLiveRegion="polite"
          >
            <Text style={{ color: theme.textPrimary }}>
              {t('import.mapping.counts', {
                read: tested.parsedRowCount,
                errors: tested.errorRowCount,
                skipped: tested.skippedRowCount,
              })}
            </Text>
          </Banner>
          {!tested.parsedRowCount ? <ErrorBanner message={t('import.mapping.noRows')} /> : null}
        </>
      ) : null}
      {error ? <ErrorBanner error={error} message={errorKey ? t(errorKey) : undefined} /> : null}
      {!saved ? (
        <ActionButton
          variant="secondary"
          label={t(
            pending === 'preview'
              ? 'import.mapping.reading'
              : columns
                ? 'import.mapping.test'
                : 'import.mapping.readColumns',
          )}
          disabled={fieldsLocked || !validHeader}
          onPress={preview}
        />
      ) : null}
      {columns && !saved ? (
        <>
          <TextField
            label={t('import.mapping.bankSearch')}
            value={lookup}
            onChangeText={setLookup}
            editable={!fieldsLocked}
            autoCorrect={false}
          />
          <SelectField
            label={t('import.mapping.institution')}
            value={institution}
            options={bankOptions}
            disabled={fieldsLocked}
            onChange={(value) => {
              setInstitution(value);
              setChosenInstitution(
                value ? bankOptions.find((option) => option.value === value) : undefined,
              );
            }}
          />
          {catalogue.isError ? (
            <ErrorBanner error={catalogue.error} onRetry={() => void catalogue.refetch()} />
          ) : null}
          {catalogue.hasNextPage ? (
            <ActionButton
              variant="text"
              label={t('addPortfolio.loadMore')}
              disabled={fieldsLocked || catalogue.isFetchingNextPage}
              onPress={() => void catalogue.fetchNextPage()}
            />
          ) : null}
          <TextField
            label={t('import.mapping.name')}
            value={name}
            onChangeText={setName}
            maxLength={200}
            editable={!fieldsLocked}
          />
        </>
      ) : null}
      {saved ? readError : null}
      <View
        style={{
          flexDirection: desktop ? 'row' : 'column',
          justifyContent: 'flex-end',
          gap: Spacing.two,
        }}
      >
        {desktop ? (
          <ActionButton
            variant="text"
            label={t('import.mapping.cancel')}
            disabled={pending !== null}
            onPress={onCancel}
          />
        ) : null}
        {columns ? (
          <ActionButton
            label={t(
              pending === 'save'
                ? 'import.mapping.saving'
                : saved
                  ? 'import.mapping.readAgain'
                  : 'import.mapping.save',
            )}
            disabled={locked || (saved ? readWait > 0 : !name.trim() || !tested?.parsedRowCount)}
            onPress={save}
          />
        ) : null}
      </View>
    </View>
  );
}
