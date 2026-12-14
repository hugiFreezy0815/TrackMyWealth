import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAccounts, usePortfolios } from '@/api/queries/resources';
import {
  ActionButton,
  ChipGroup,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  SectionCard,
  Icon,
  IconText,
  type IconName,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { AccountForm } from '@/features/add-flow/account-form';
import { usePortfolio } from '@/features/add-flow/use-create';
import type { DraftState } from '@/features/shell/use-draft-guard';
import { useTheme } from '@/hooks/use-theme';

import { useFileDrop } from './file-drop';
import { FlowError } from './flow-error';
import {
  fileCardStatus,
  importableAccounts,
  isOpenBatch,
  proposalPortfolio,
  type AccountCandidate,
  type AccountProposal,
  type FileCardStatus,
  type StatementFile,
} from './model';
import { useText } from './statement-text';
import type { StatementImport } from './use-statement-import';

const STATUS_ICON: Record<FileCardStatus, IconName | null> = {
  READING: null,
  RECOGNISED: 'check',
  HOLDINGS: 'check',
  NEEDS_ACCOUNT: 'alert',
  NEEDS_FORMAT: 'alert',
  ERROR: 'x',
};

function useStatusColor(status: FileCardStatus): string {
  const theme = useTheme();
  switch (status) {
    case 'RECOGNISED':
    case 'HOLDINGS':
      return theme.statusGain;
    case 'NEEDS_ACCOUNT':
    case 'NEEDS_FORMAT':
      return theme.statusWarning;
    case 'ERROR':
      return theme.statusLoss;
    default:
      return theme.textSecondary;
  }
}

export function DropZone({ flow }: { flow: StatementImport }) {
  return (
    <StatementDropZone
      enabled={flow.canUpload && !flow.uploading && !flow.holdsOpenBatch}
      onPick={flow.chooseFile}
      onFile={(file) => void flow.dropFile(file)}
      fileError={flow.fileError}
    />
  );
}

export function StatementDropZone({
  enabled,
  onPick,
  onFile,
  onFiles,
  fileError,
}: {
  enabled: boolean;
  onPick: () => void;
  onFile?: (file: StatementFile) => void;
  onFiles?: (files: StatementFile[]) => void;
  fileError?: StatementImport['fileError'];
}) {
  const t = useText();
  const theme = useTheme();
  const { attach, hovering } = useFileDrop(enabled, onFile ?? (() => {}), onFiles);
  return (
    <View
      ref={attach as never}
      style={{
        alignItems: 'center',
        gap: Spacing.two,
        padding: Spacing.four,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderRadius: Radii.card,
        borderColor: hovering ? theme.brandPrimary : theme.borderStrong,
        backgroundColor: hovering ? theme.brandSubtle : theme.bgSurface,
      }}
    >
      <Icon name="upload" size={24} color={theme.brandPrimary} />
      <Text style={{ ...TypeScale.headingSmall, color: theme.textPrimary, textAlign: 'center' }}>
        {t(onFiles ? 'import.queue.drop' : 'import.drop.title')}
      </Text>
      <Text style={{ ...TypeScale.caption, color: theme.textSecondary, textAlign: 'center' }}>
        {t('import.drop.formats')}
      </Text>
      {/* M32: outlined, so the screen's one primary action stays the review's import. */}
      <ActionButton
        variant="secondary"
        label={t(onFiles ? 'import.queue.choose' : 'import.drop.choose')}
        disabled={!enabled}
        onPress={onPick}
      />
      {fileError ? <ErrorBanner message={t(`statement.file.${fileError}`)} /> : null}
    </View>
  );
}

/** "How it works" (M32): three static steps; step 3 states the PO rule. */
export function HowItWorks({ multiple = false }: { multiple?: boolean }) {
  const t = useText();
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.two }}>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.overline, color: theme.textSecondary, textTransform: 'uppercase' }}
      >
        {t('import.howItWorks.title')}
      </Text>
      <View
        style={{
          gap: Spacing.compact,
          padding: Spacing.three,
          borderRadius: Radii.card,
          borderWidth: 1,
          borderColor: theme.borderDefault,
          backgroundColor: theme.bgSurface,
        }}
      >
        {[1, 2, 3].map((step) => (
          <View key={step} style={{ flexDirection: 'row', gap: Spacing.compact }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: Radii.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: theme.brandSubtle,
              }}
            >
              <Text style={{ ...TypeScale.labelSmall, color: theme.brandPrimary }}>{step}</Text>
            </View>
            <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary, flex: 1 }}>
              {t(multiple && step === 1 ? 'import.queue.how' : `import.howItWorks.${step}`)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function PrivacyLine() {
  const t = useText();
  const theme = useTheme();
  return (
    <IconText icon="lock" color={theme.textSecondary} style={TypeScale.caption}>
      {t('import.privacy')}
    </IconText>
  );
}

function LinkAction({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}
    >
      <Text style={{ ...TypeScale.labelMedium, color: theme.brandLink }}>{label}</Text>
    </Pressable>
  );
}

/** "{portfolio} · {account}" of the batch's account: the institution is the portfolio. */
function useAccountTitle(flow: StatementImport): string | null {
  const portfolios = usePortfolios();
  const account = flow.account.data;
  if (!account) return null;
  const portfolio = portfolios.data?.find((item) => item.id === account.portfolioId);
  return portfolio ? `${portfolio.name} · ${account.name}` : account.name;
}

function candidateLabel(candidate: AccountCandidate): string {
  const masked = candidate.maskedIdentifier ? ` · ${candidate.maskedIdentifier}` : '';
  return `${candidate.portfolioName} · ${candidate.accountName}${masked}`;
}

/** The accounts to choose from: the server's candidates, or all importable accounts. */
function AccountChoice({
  flow,
  title,
  candidates,
}: {
  flow: StatementImport;
  title: string;
  candidates?: AccountCandidate[];
}) {
  const t = useText();
  const theme = useTheme();
  const accounts = useAccounts(undefined, { enabled: candidates === undefined });
  const options = candidates
    ? candidates.map((candidate) => ({
        value: candidate.accountId,
        label: candidateLabel(candidate),
      }))
    : importableAccounts(accounts.data ?? [])
        .filter((account) => account.id !== flow.batch?.accountId)
        .map((account) => ({
          value: account.id,
          label: `${account.portfolioName} · ${account.name}`,
        }));
  return (
    <View style={{ gap: Spacing.two }}>
      {candidates === undefined && accounts.isPending ? <LoadingSkeleton count={2} /> : null}
      {candidates === undefined && accounts.isError ? (
        <ErrorBanner error={accounts.error} onRetry={() => void accounts.refetch()} />
      ) : null}
      {candidates === undefined && accounts.isSuccess && options.length === 0 ? (
        <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
          {t('statement.account.none')}
        </Text>
      ) : null}
      {options.length ? (
        <ChipGroup
          label={title}
          selected={[]}
          options={options}
          disabled={!flow.canUpload}
          onSelect={(id) => void flow.chooseAccount(id)}
        />
      ) : null}
    </View>
  );
}

/** "Needs account": the candidates the server named, the other accounts, and a new account. */
function NeedsAccount({ flow }: { flow: StatementImport }) {
  const t = useText();
  const theme = useTheme();
  const routing = flow.routing;
  if (!routing) return null;
  const candidates = routing.accountCandidates;
  return (
    <View style={{ gap: Spacing.compact }}>
      {candidates.length ? (
        <>
          <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
            {t('import.card.candidates')}
          </Text>
          <AccountChoice flow={flow} title={t('import.card.candidates')} candidates={candidates} />
        </>
      ) : null}
      {routing.accountProposal ? (
        <LinkAction
          label={t('import.card.create')}
          disabled={!flow.canUpload}
          onPress={() => flow.openPanel('create')}
        />
      ) : null}
      <LinkAction
        label={t(candidates.length ? 'import.card.otherAccount' : 'import.card.existingAccount')}
        disabled={flow.busy}
        onPress={() => flow.openPanel('change')}
      />
    </View>
  );
}

/** "Needs format": the existing choose-format step, sent to the routing again (#365). */
function NeedsFormat({ flow, onMap }: { flow: StatementImport; onMap?: () => void }) {
  const t = useText();
  const candidates = flow.routing?.templateCandidates ?? [];
  const mappingAction = onMap ? (
    <ActionButton
      variant="secondary"
      label={t(candidates.length ? 'import.mapping.none' : 'import.mapping.map')}
      disabled={!flow.canUpload}
      onPress={onMap}
    />
  ) : null;
  if (!candidates.length) {
    return (
      mappingAction ?? (
        <EmptyState title={t('statement.template.missing')} description={t('import.card.report')} />
      )
    );
  }
  const selected = flow.selectedTemplate || candidates[0].template.id;
  return (
    <View style={{ gap: Spacing.two }}>
      <ChipGroup
        label={t('statement.template.choose')}
        selected={[selected]}
        options={candidates.map((candidate) => ({
          value: candidate.template.id,
          label: `${candidate.template.name} · ${candidate.match}`,
        }))}
        disabled={flow.busy}
        onSelect={flow.selectTemplate}
      />
      <ActionButton
        label={t('statement.template.parse')}
        disabled={!flow.canUpload}
        onPress={() => void flow.chooseFormat(selected)}
      />
      {mappingAction}
    </View>
  );
}

function subtitleKey(flow: StatementImport, status: FileCardStatus): string | null {
  const routing = flow.routing;
  switch (status) {
    case 'NEEDS_FORMAT':
      return 'import.card.formatUnknown';
    case 'NEEDS_ACCOUNT':
      if (flow.reassigning) return 'import.card.chooseAccount';
      // Candidates: existing accounts may fit, even when a new card is proposed as well (#365).
      if (routing?.accountCandidates.length) return 'import.card.accountAmbiguous';
      return routing?.accountProposal?.institutionName
        ? 'import.card.newAccount'
        : 'import.card.accountUnknown';
    case 'READING':
      return 'import.card.reading';
    default:
      return null;
  }
}

/**
 * S7 v2 `FileCard` (M32/W17): the file, where it goes and its next action.
 */
export function FileCard({
  flow,
  onReview = flow.review,
  onRemove = flow.removeFile,
  onMap,
  queued = false,
  highlighted = flow.reviewing,
}: {
  flow: StatementImport;
  onReview?: () => void;
  onRemove?: () => void;
  onMap?: () => void;
  queued?: boolean;
  highlighted?: boolean;
}) {
  const t = useText();
  const theme = useTheme();
  const accountTitle = useAccountTitle(flow);
  const [showFormats, setShowFormats] = useState(false);
  const status = fileCardStatus({
    uploading: flow.uploading,
    batch: flow.batch,
    routing: flow.routing,
    failed: flow.fileFailed,
  });
  const color = useStatusColor(status ?? 'READING');
  const name = flow.batch?.sourceFileName ?? flow.file?.name;
  if (!status || !name) return null;
  const imported = queued && flow.batch?.status === 'COMMITTED';
  const proposal = flow.routing?.accountProposal ?? null;
  const key = subtitleKey(flow, status);
  const subtitle =
    status === 'RECOGNISED' || status === 'HOLDINGS'
      ? accountTitle
      : key
        ? t(key, {
            institution: proposal?.institutionName ?? '',
            identifier: proposal?.maskedIdentifier ? `· ${proposal.maskedIdentifier}` : '',
          }).trim()
        : null;
  const extension = name.split('.').pop()?.toUpperCase().slice(0, 4) ?? '';
  const open = flow.batch !== null && isOpenBatch(flow.batch);
  // In the queue the format choice folds away; a file with nothing to choose shows its message.
  const formatChoice = (flow.routing?.templateCandidates.length ?? 0) > 0 || onMap !== undefined;
  const showFormat = !queued || showFormats || !formatChoice;

  return (
    <View
      style={{
        gap: Spacing.compact,
        padding: Spacing.three,
        borderRadius: queued ? 0 : Radii.card,
        borderWidth: queued ? 0 : 1,
        borderColor: theme.borderDefault,
        backgroundColor: highlighted ? theme.brandSubtle : queued ? 'transparent' : theme.bgSurface,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.compact }}>
        <View
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{
            width: 36,
            height: 36,
            borderRadius: Radii.control,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.bgSubtle,
          }}
        >
          <Text style={{ ...TypeScale.overline, color }}>{extension}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: Spacing.half }}>
          <Text numberOfLines={1} style={{ ...TypeScale.headingSmall, color: theme.textPrimary }}>
            {name}
          </Text>
          {subtitle ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{subtitle}</Text>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}>
            {STATUS_ICON[status] ? (
              <Icon name={STATUS_ICON[status]} size={14} color={color} />
            ) : null}
            <Text
              accessibilityLiveRegion="polite"
              style={{ ...TypeScale.labelSmall, color, flexShrink: 1 }}
            >
              {t(imported ? 'import.queue.imported' : `import.card.status.${status}`)}
            </Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          {status === 'READING' ? (
            <LinkAction label={t('statement.file.cancelUpload')} onPress={flow.cancelUpload} />
          ) : null}
          {(status === 'RECOGNISED' || status === 'HOLDINGS') && (!flow.reviewing || queued) ? (
            <LinkAction
              label={t(imported ? 'import.queue.summary' : 'import.card.review')}
              disabled={flow.busy}
              onPress={onReview}
            />
          ) : null}
          {(status === 'RECOGNISED' || status === 'HOLDINGS') && open ? (
            <LinkAction
              label={t('import.card.change')}
              disabled={!flow.canUpload}
              onPress={() => flow.openPanel('change')}
            />
          ) : null}
          {queued && status === 'NEEDS_FORMAT' && formatChoice ? (
            <LinkAction
              label={t('import.mapping.choose')}
              disabled={flow.busy}
              onPress={() => setShowFormats((value) => !value)}
            />
          ) : null}
          {status === 'ERROR' || status === 'NEEDS_ACCOUNT' || status === 'NEEDS_FORMAT' ? (
            <LinkAction label={t('import.card.remove')} disabled={flow.busy} onPress={onRemove} />
          ) : null}
        </View>
      </View>
      {status === 'READING' && flow.slowUpload ? (
        <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
          {t('statement.file.slow')}
        </Text>
      ) : null}
      {status === 'ERROR' ? <FlowError flow={flow} /> : null}
      {status === 'NEEDS_FORMAT' && showFormat ? <NeedsFormat flow={flow} onMap={onMap} /> : null}
      {status === 'NEEDS_ACCOUNT' ? <NeedsAccount flow={flow} /> : null}
      {flow.panel === 'change' ? (
        <View style={{ gap: Spacing.two }}>
          <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
            {t('import.card.changeTitle')}
          </Text>
          {open ? (
            <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
              {t('import.card.changeHint')}
            </Text>
          ) : null}
          <AccountChoice flow={flow} title={t('import.card.changeTitle')} />
        </View>
      ) : null}
    </View>
  );
}

/** S6 on the portfolio the member picked, prefilled from the statement. */
function ProposalForm({
  flow,
  portfolioId,
  proposal,
  onDraft,
}: {
  flow: StatementImport;
  portfolioId: string;
  proposal: AccountProposal;
  onDraft?: (draft: DraftState) => void;
}) {
  const portfolio = usePortfolio(portfolioId);
  // A closed form, or one for another portfolio, holds no entries any more.
  useEffect(() => () => onDraft?.('clean'), [onDraft, portfolioId]);
  if (portfolio.isPending) return <LoadingSkeleton count={4} />;
  if (portfolio.isError) {
    return <ErrorBanner error={portfolio.error} onRetry={() => void portfolio.refetch()} />;
  }
  return (
    <AccountForm
      key={portfolioId}
      embedded
      portfolio={portfolio.data}
      initial={{
        // The contract names CREDIT_CARD for a card statement, otherwise CASH.
        accountType: proposal.suggestedAccountType === 'CREDIT_CARD' ? 'CREDIT_CARD' : 'CASH',
        currency: proposal.suggestedCurrency,
      }}
      onCreated={(account) => flow.accountCreated(account.id)}
      onFinished={() => flow.openPanel(null)}
      onCancel={() => flow.openPanel(null)}
      onPortfolioGone={() => void portfolio.refetch()}
      onDraft={onDraft}
    />
  );
}

/**
 * "Create account from this statement" → S6, prefilled from the proposal (#702). The one portfolio
 * of the statement's bank is used; with none or several the member picks (PO 2026-12-02).
 */
export function CreateAccountPanel({
  flow,
  portfolioId,
  onPortfolio,
  onAddPortfolio,
  onDraft,
}: {
  flow: StatementImport;
  portfolioId: string;
  onPortfolio: (id: string) => void;
  onAddPortfolio: () => void;
  /** What closing the import now would lose of the new account's entries. */
  onDraft?: (draft: DraftState) => void;
}) {
  const t = useText();
  const theme = useTheme();
  const portfolios = usePortfolios();
  const proposal = flow.routing?.accountProposal;
  if (flow.panel !== 'create' || !proposal) return null;
  const matched = proposalPortfolio(proposal, portfolios.data ?? []);
  // The bank's one portfolio wins; the member's pick only counts while the picker is shown.
  const chosen = matched?.id || portfolioId;
  return (
    <SectionCard title={t('import.card.create')}>
      <Text style={{ ...TypeScale.bodyMedium, color: theme.textSecondary }}>
        {t('import.card.createHint')}
      </Text>
      {portfolios.isPending ? <LoadingSkeleton count={2} /> : null}
      {portfolios.isError ? (
        <ErrorBanner error={portfolios.error} onRetry={() => void portfolios.refetch()} />
      ) : null}
      {portfolios.isSuccess && !matched ? (
        <View style={{ gap: Spacing.two }}>
          <ChipGroup
            label={t('import.card.choosePortfolio')}
            selected={chosen ? [chosen] : []}
            options={(portfolios.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
            disabled={flow.busy}
            onSelect={onPortfolio}
          />
          <LinkAction label={t('import.card.addPortfolio')} onPress={onAddPortfolio} />
        </View>
      ) : null}
      {chosen ? (
        <ProposalForm flow={flow} portfolioId={chosen} proposal={proposal} onDraft={onDraft} />
      ) : null}
    </SectionCard>
  );
}

export function WaitingFile({
  file,
  queued,
  onRemove,
}: {
  file: StatementFile;
  queued: boolean;
  onRemove: () => void;
}) {
  const t = useText();
  const theme = useTheme();
  return (
    <SectionCard title={file.name}>
      <Text accessibilityLiveRegion="polite" style={{ color: theme.textSecondary }}>
        {t(queued ? 'import.queue.waiting' : 'import.queue.canceled')}
      </Text>
      <ActionButton variant="secondary" label={t('import.card.remove')} onPress={onRemove} />
    </SectionCard>
  );
}
