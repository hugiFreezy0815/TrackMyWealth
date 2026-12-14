import { useIntl } from 'react-intl';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import {
  ActionButton,
  Amount,
  Banner,
  ChipGroup,
  CountTile,
  ErrorBanner,
  LoadingSkeleton,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { formatDate, formatDateTime } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';
import { usePortfolios } from '@/api/queries/resources';

import { useImportRows, useImportTemplate } from './api';
import {
  canCommit,
  FILTERS,
  filterCount,
  needsAccountConfirmation,
  statementPeriod,
  type Batch,
  type ImportRow,
  type RowFilter,
} from './model';
import { StatementRow } from './statement-row';
import { useText } from './statement-text';
import type { StatementImport } from './use-statement-import';

const UNREADABLE_BALANCE: readonly string[] = ['UNREADABLE', 'AMBIGUOUS', 'OUT_OF_RANGE'];

/** M34, W17: three tiles; Skipped keeps its chip and warnings stay on their rows (PO 2026-12-05). */
const TILES = [
  { filter: 'PARSED', tone: 'gain' },
  { filter: 'DUPLICATE', tone: 'info' },
  { filter: 'ERROR', tone: 'loss' },
] as const;

/** "Read as {templateName}", or "CAMT bank statement" for a CAMT file (no template). */
function useFormatName(batch: Batch): string | null {
  const t = useText();
  const template = useImportTemplate(batch.templateId);
  if (template.data) return t('statement.template.readAs', { name: template.data.name });
  if (!batch.templateId && batch.sourceKind === 'DOCUMENT') return t('statement.template.camt');
  return null;
}

/** M34: the context line over "Review N rows", then the file and anything to check first. */
function Heading({ flow, batch }: { flow: StatementImport; batch: Batch }) {
  const intl = useIntl();
  const t = useText();
  const theme = useTheme();
  const period = statementPeriod(batch);
  const format = useFormatName(batch);
  const account = flow.account.data;
  const portfolios = usePortfolios();
  const portfolio = portfolios.data?.find((candidate) => candidate.id === account?.portfolioId);
  return (
    <View style={{ gap: Spacing.one }}>
      <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
        {[portfolio?.name, account?.name, format].filter(Boolean).join(' · ')}
      </Text>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}
      >
        {t('statement.review.heading', { count: batch.counts.total })}
      </Text>
      <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
        {batch.sourceFileName}
        {period
          ? ` · ${t('statement.review.period', {
              from: formatDate(period.from, intl.locale),
              to: formatDate(period.to, intl.locale),
            })}`
          : ''}
      </Text>
    </View>
  );
}

/** What the member should know before importing: each as a banner, none when all is clear. */
function Notices({ flow, batch }: { flow: StatementImport; batch: Batch }) {
  const intl = useIntl();
  const t = useText();
  const theme = useTheme();
  const balance = batch.statementBalance;
  const account = flow.account.data;
  const text = { ...TypeScale.bodyMedium, color: theme.textPrimary };
  return (
    <>
      {batch.sameFileImportedIn ? (
        <Banner tone="warning" accessibilityRole="alert">
          <Text style={text}>
            {t('statement.sameFile', {
              date: formatDateTime(batch.sameFileImportedIn.committedAt, intl.locale),
            })}
          </Text>
        </Banner>
      ) : null}
      {needsAccountConfirmation(batch) ? (
        <Banner tone="warning">
          {/* Only the prompt is the alert: a button inside a live region is read out with it. */}
          <Text accessibilityRole="alert" style={text}>
            {t(
              batch.accountIdentification?.outcome === 'OTHER_ACCOUNT'
                ? 'statement.account.other'
                : 'statement.account.confirmPrompt',
            )}
          </Text>
          <ActionButton
            variant="secondary"
            label={t('statement.account.confirm')}
            disabled={!flow.online || flow.busy}
            onPress={flow.confirmAccount}
          />
        </Banner>
      ) : null}
      {balance?.outcome === 'FOUND' && balance.balance != null ? (
        <Banner tone={balance.snapshot === 'CONFLICTING' ? 'warning' : 'info'}>
          <Text style={text}>
            {t('statement.balance.found', {
              date: balance.date ? formatDate(balance.date, intl.locale) : '',
            })}
          </Text>
          <Amount
            value={balance.balance}
            currency={balance.currency ?? account?.nativeCurrency ?? ''}
          />
          {balance.snapshot === 'ALREADY_RECORDED' ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
              {t('statement.balance.recorded')}
            </Text>
          ) : null}
          {balance.snapshot === 'CONFLICTING' ? (
            <Text accessibilityRole="alert" style={text}>
              {t('statement.balance.conflict', {
                file: balance.existingSnapshot?.importFileName ?? '',
              })}
            </Text>
          ) : null}
        </Banner>
      ) : null}
      {balance && UNREADABLE_BALANCE.includes(balance.outcome) ? (
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {balance.explanation ?? t('statement.balance.unreadable')}
        </Text>
      ) : null}
    </>
  );
}

function Counts({ flow, batch }: { flow: StatementImport; batch: Batch }) {
  const t = useText();
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
        {TILES.map(({ filter, tone }) => (
          <Pressable
            key={filter}
            accessibilityRole="button"
            aria-pressed={flow.filter === filter}
            onPress={() => flow.setFilter(filter)}
            style={{ flexGrow: 1, flexBasis: 0, minWidth: 96 }}
          >
            <CountTile
              tone={tone}
              label={t(`statement.filter.${filter}`)}
              count={filterCount(batch, filter)}
            />
          </Pressable>
        ))}
      </View>
      {/* An accepted difference (PO 2026-12-04): the chips filter the rows, Skipped included. */}
      <ChipGroup
        label={t('statement.filter.label')}
        selected={[flow.filter]}
        options={FILTERS.map((value) => ({
          value,
          label: `${t(`statement.filter.${value}`)} ${filterCount(batch, value)}`,
        }))}
        onSelect={(value) => flow.setFilter(value as RowFilter)}
      />
    </View>
  );
}

function Rows({
  flow,
  batch,
  rows,
}: {
  flow: StatementImport;
  batch: Batch;
  rows: ReturnType<typeof useImportRows>;
}) {
  const t = useText();
  const theme = useTheme();
  const loaded: ImportRow[] = rows.data?.pages.flatMap((page) => page.content) ?? [];
  return (
    <View style={{ gap: Spacing.two }}>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.overline, textTransform: 'uppercase', color: theme.textSecondary }}
      >
        {t('statement.rows.title')}
      </Text>
      <View
        style={{
          backgroundColor: theme.bgSurface,
          borderRadius: Radii.card,
          borderWidth: 1,
          borderColor: theme.borderDefault,
          paddingHorizontal: Spacing.three,
        }}
      >
        {rows.isPending ? <LoadingSkeleton count={4} /> : null}
        {rows.isError ? (
          <ErrorBanner error={rows.error} onRetry={() => void rows.refetch()} />
        ) : null}
        {loaded.map((row, index) => (
          <StatementRow
            key={row.rowNumber}
            row={row}
            divider={index > 0}
            disabled={!flow.online || flow.busy}
            onSwitch={flow.switchRow}
            account={flow.account.isError ? undefined : flow.account.data}
          />
        ))}
      </View>
      {rows.hasNextPage ? (
        <ActionButton
          variant="secondary"
          label={t('statement.rows.more')}
          disabled={rows.isFetchingNextPage}
          onPress={() => void rows.fetchNextPage()}
        />
      ) : null}
      {batch.counts.errors > 0 ? (
        <ActionButton
          variant="secondary"
          label={t('statement.errors.download')}
          onPress={() => void flow.downloadErrors(t('statement.errors.download'))}
        />
      ) : null}
    </View>
  );
}

/** M34: the button with the rollback note below; W17: both in a card, the button on the right. */
function Commit({
  flow,
  batch,
  unknownRow,
  blockCommit = false,
}: {
  flow: StatementImport;
  batch: Batch;
  unknownRow: boolean;
  blockCommit?: boolean;
}) {
  const t = useText();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const button = (
    <ActionButton
      label={t('statement.commit', { count: batch.counts.included })}
      disabled={!canCommit(batch, flow.busy, flow.online) || unknownRow || blockCommit}
      onPress={() => flow.commit(unknownRow)}
    />
  );
  const note = t('statement.commit.rollback');
  if (layoutFor(width) === 'desktop') {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Spacing.three,
          padding: Spacing.three,
          backgroundColor: theme.bgSurface,
          borderRadius: Radii.card,
          borderWidth: 1,
          borderColor: theme.borderDefault,
        }}
      >
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary, flex: 1 }}>{note}</Text>
        {button}
      </View>
    );
  }
  return (
    <View style={{ gap: Spacing.two }}>
      {button}
      <Text style={{ ...TypeScale.caption, color: theme.textSecondary, textAlign: 'center' }}>
        {note}
      </Text>
    </View>
  );
}

/** Step 2 (M34 / W17). Nothing is counted on the device: every figure is the server's. */
export function ReviewStep({
  flow,
  batch,
  rows,
  unknownRow,
  blockCommit = false,
}: {
  flow: StatementImport;
  batch: Batch;
  rows: ReturnType<typeof useImportRows>;
  unknownRow: boolean;
  blockCommit?: boolean;
}) {
  return (
    <>
      <Heading flow={flow} batch={batch} />
      <Notices flow={flow} batch={batch} />
      <Counts flow={flow} batch={batch} />
      <Rows flow={flow} batch={batch} rows={rows} />
      <Commit flow={flow} batch={batch} unknownRow={unknownRow} blockCommit={blockCommit} />
    </>
  );
}
