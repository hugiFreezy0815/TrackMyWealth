import { useEffect, useState, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import {
  ActionButton,
  Amount,
  Banner,
  ChipGroup,
  CountTile,
  ErrorBanner,
  Icon,
  IconButton,
  IconText,
  LoadingSkeleton,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { layoutFor } from '@/features/shell/navigation';
import { formatDate, formatDateTime } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';
import { usePortfolios } from '@/api/queries/resources';

import { useImportRows, useImportTemplate } from './api';
import { ChangeAccountPanel } from './file-card';
import {
  canCommit,
  FILTERS,
  filterCount,
  isOpenBatch,
  needsAccountConfirmation,
  type Batch,
  type ImportRow,
  type RowFilter,
} from './model';
import { RowDialog, type OpenRow } from './row-correction';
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

/** The template's name, or "CAMT bank statement" for a CAMT file (no template). */
function useFormatName(batch: Batch): string | null {
  const t = useText();
  const template = useImportTemplate(batch.templateId);
  if (template.data) return template.data.name;
  if (!batch.templateId && batch.sourceKind === 'DOCUMENT') return t('statement.template.camt');
  return null;
}

/**
 * M34/W17: the account over "Review N rows", then "{file} · {format}" (#833 item 15). In the
 * global import the account is a link: it opens "Import into another account" (#833 item 12).
 */
function Heading({ flow, batch }: { flow: StatementImport; batch: Batch }) {
  const t = useText();
  const theme = useTheme();
  const format = useFormatName(batch);
  const account = flow.account.data;
  const portfolios = usePortfolios();
  const portfolio = portfolios.data?.find((candidate) => candidate.id === account?.portfolioId);
  const accountName = [portfolio?.name, account?.name].filter(Boolean).join(' · ');
  const canChange = flow.routed && isOpenBatch(batch);
  return (
    <View style={{ gap: Spacing.one }}>
      {canChange && accountName ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('statement.review.changeAccount', { account: accountName })}
          aria-expanded={flow.panel === 'change'}
          disabled={!flow.canUpload}
          onPress={() => flow.openPanel('change')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            gap: Spacing.half,
            minHeight: 24,
            opacity: flow.canUpload ? 1 : 0.5,
          }}
        >
          <Text style={{ ...TypeScale.labelSmall, color: theme.brandLink }}>{accountName}</Text>
          <Icon name="chevron-right" size={14} color={theme.brandLink} />
        </Pressable>
      ) : accountName ? (
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{accountName}</Text>
      ) : null}
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.headingLarge, color: theme.textPrimary }}
      >
        {t('statement.review.heading', { count: batch.counts.total })}
      </Text>
      <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
        {[batch.sourceFileName, format].filter(Boolean).join(' · ')}
      </Text>
      <ChangeAccountPanel flow={flow} />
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
  rows,
  onOpen,
}: {
  flow: StatementImport;
  rows: ReturnType<typeof useImportRows>;
  onOpen: (open: OpenRow) => void;
}) {
  const t = useText();
  const theme = useTheme();
  // Failed rows have their own card below (#833 item 14).
  const loaded: ImportRow[] = (rows.data?.pages.flatMap((page) => page.content) ?? []).filter(
    (row) => row.status !== 'ERROR',
  );
  // The rows API takes one status, so "All" pages include the failed rows. A page of failed rows
  // only would leave this card empty above "More": the next page loads by itself instead.
  const lastPage = rows.data?.pages.at(-1)?.content;
  const onlyErrors =
    lastPage !== undefined &&
    lastPage.length > 0 &&
    lastPage.every((row) => row.status === 'ERROR');
  const loadOn =
    flow.filter !== 'ERROR' && onlyErrors && rows.hasNextPage && !rows.isFetchingNextPage;
  const { fetchNextPage } = rows;
  useEffect(() => {
    if (loadOn) void fetchNextPage();
  }, [loadOn, fetchNextPage]);
  if (flow.filter === 'ERROR') return null;
  return (
    <View style={{ gap: Spacing.two }}>
      <SectionTitle>{t('statement.review.cashBookings')}</SectionTitle>
      <RowCard>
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
            onCorrect={(edited) => onOpen({ row: edited, view: 'correct' })}
            onShowOriginal={(edited) => onOpen({ row: edited, view: 'original' })}
            account={flow.account.isError ? undefined : flow.account.data}
          />
        ))}
        {rows.isSuccess && loaded.length === 0 && !rows.hasNextPage ? (
          <Text
            style={{
              ...TypeScale.bodyMedium,
              color: theme.textSecondary,
              paddingVertical: Spacing.compact,
            }}
          >
            {t('statement.rows.none')}
          </Text>
        ) : null}
      </RowCard>
      {rows.hasNextPage ? (
        <ActionButton
          variant="secondary"
          label={t('statement.rows.more')}
          disabled={rows.isFetchingNextPage}
          onPress={() => void rows.fetchNextPage()}
        />
      ) : null}
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{ ...TypeScale.overline, textTransform: 'uppercase', color: theme.textSecondary }}
    >
      {children}
    </Text>
  );
}

function RowCard({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.bgSurface,
        borderRadius: Radii.card,
        borderWidth: 1,
        borderColor: theme.borderDefault,
        paddingHorizontal: Spacing.three,
      }}
    >
      {children}
    </View>
  );
}

/**
 * M34/W17 "Errors · not imported" (#833 item 14): each failed row with its reason, then the
 * download of the error rows. Shown with All and with the Errors filter.
 */
function ErrorRows({
  flow,
  batch,
  onOpen,
}: {
  flow: StatementImport;
  batch: Batch;
  onOpen: (open: OpenRow) => void;
}) {
  const t = useText();
  const theme = useTheme();
  const shown = batch.counts.errors > 0 && (flow.filter === 'ALL' || flow.filter === 'ERROR');
  const rows = useImportRows(flow.accountId, shown ? batch.id : '', 'ERROR');
  if (!shown) return null;
  const loaded: ImportRow[] = rows.data?.pages.flatMap((page) => page.content) ?? [];
  return (
    <View style={{ gap: Spacing.two }}>
      <SectionTitle>{t('statement.review.errorRows')}</SectionTitle>
      <RowCard>
        {rows.isPending ? <LoadingSkeleton count={2} /> : null}
        {rows.isError ? (
          <ErrorBanner error={rows.error} onRetry={() => void rows.refetch()} />
        ) : null}
        {loaded.map((row, index) => (
          <View
            key={row.rowNumber}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Spacing.three,
              paddingVertical: Spacing.compact,
              borderTopWidth: index > 0 ? 1 : 0,
              borderTopColor: theme.borderDefault,
            }}
          >
            <View style={{ flex: 1, minWidth: 0, gap: Spacing.one }}>
              <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
                {t('statement.review.errorRow', { number: row.rowNumber })}
              </Text>
              {row.error ? (
                <IconText icon="x" color={theme.statusLoss}>
                  {row.error.message}
                </IconText>
              ) : null}
            </View>
            <View style={{ marginRight: -Spacing.compact }}>
              <IconButton
                icon="more"
                outlined={false}
                iconSize={20}
                label={t('statement.review.correctErrorRow', { number: row.rowNumber })}
                disabled={!flow.online || flow.busy}
                onPress={() => onOpen({ row, view: 'correct' })}
              />
            </View>
          </View>
        ))}
      </RowCard>
      {rows.hasNextPage ? (
        <ActionButton
          variant="secondary"
          label={t('statement.rows.more')}
          disabled={rows.isFetchingNextPage}
          onPress={() => void rows.fetchNextPage()}
        />
      ) : null}
      <View style={{ alignSelf: 'flex-start' }}>
        <ActionButton
          variant="secondary"
          label={t('statement.errors.download')}
          onPress={() => void flow.downloadErrors(t('statement.errors.download'))}
        />
      </View>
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
  // The row as it was opened: the lists reload behind the dialog and may no longer hold it.
  const [open, setOpen] = useState<OpenRow | null>(null);
  return (
    <>
      <Heading flow={flow} batch={batch} />
      <Notices flow={flow} batch={batch} />
      <Counts flow={flow} batch={batch} />
      <Rows flow={flow} rows={rows} onOpen={setOpen} />
      <ErrorRows flow={flow} batch={batch} onOpen={setOpen} />
      <Commit flow={flow} batch={batch} unknownRow={unknownRow} blockCommit={blockCommit} />
      <RowDialog flow={flow} open={open} onClose={() => setOpen(null)} />
    </>
  );
}
