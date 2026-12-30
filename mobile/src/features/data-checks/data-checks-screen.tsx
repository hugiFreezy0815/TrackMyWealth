import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, RefreshControl, Text, useWindowDimensions, View } from 'react-native';

import { useDataChecks, useWorkspace } from '@/api/queries/resources';
import {
  ActionButton,
  ChipGroup,
  EmptyState,
  ErrorBanner,
  Icon,
  IconText,
  LoadingSkeleton,
  OfflineBanner,
  SectionCard,
} from '@/components/shared';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { isAccessFailure } from '@/features/account-detail/access';
import { msg } from '@/features/overview/overview-text';
import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { layoutFor } from '@/features/shell/navigation';
import { ShellScreen } from '@/features/shell/screen';
import { ScreenHeader } from '@/features/shell/screen-header';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { checkAffects, checkBody, checkTitle, resolvedTexts } from './check-text';
import {
  affectingTotal,
  CHECK_GROUPS,
  checkKey,
  fixFor,
  groupOf,
  inScope,
  type CheckFix,
  type CheckGroup,
  type CheckScope,
  type DataCheck,
  type ResolvedDataCheck,
} from './model';

type Props = {
  scope: CheckScope;
  onBack: () => void;
  onShowAll: () => void;
  onImport: () => void;
  onFix: (fix: CheckFix) => void;
};

/** S15 (M35, W18): one inbox for everything that makes a figure unreliable. */
export function DataChecksScreen({ scope, onBack, onShowAll, onImport, onFix }: Props) {
  const intl = useIntl();
  const online = useOnline();
  const { width } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && layoutFor(width) === 'desktop';
  const checks = useDataChecks();
  const workspace = useWorkspace();
  const title = msg(intl, 'checks.title');
  const overview = msg(intl, 'nav.overview');
  const data = isAccessFailure(checks.error) ? undefined : checks.data;
  const retry = () => void checks.refetch();

  return (
    <ShellScreen
      wide={desktop}
      refreshControl={
        Platform.OS === 'web' ? undefined : (
          <RefreshControl refreshing={checks.isRefetching} onRefresh={retry} />
        )
      }
    >
      <ScreenHeader
        title={title}
        context={desktop ? title : overview}
        trail={desktop ? [{ label: workspace.data?.name ?? overview, onPress: onBack }] : undefined}
        back={desktop ? undefined : { label: msg(intl, 'ui.back'), onPress: onBack }}
        actions={
          desktop ? (
            <ActionButton
              variant="secondary"
              label={msg(intl, 'import.entry')}
              disabledReason={online ? undefined : msg(intl, 'account.offlineImportDisabled')}
              onPress={onImport}
            />
          ) : undefined
        }
      />
      {!online ? (
        <OfflineBanner
          lastUpdated={
            checks.dataUpdatedAt ? new Date(checks.dataUpdatedAt).toISOString() : undefined
          }
        />
      ) : null}
      {checks.isError ? <ErrorBanner error={checks.error} onRetry={retry} /> : null}
      {data ? (
        <CheckList
          open={data.open}
          resolved={data.resolved}
          scope={scope}
          desktop={desktop}
          online={online}
          onShowAll={onShowAll}
          onFix={onFix}
        />
      ) : checks.isPending ? (
        <LoadingSkeleton count={4} />
      ) : null}
    </ShellScreen>
  );
}

function CheckList({
  open,
  resolved,
  scope,
  desktop,
  online,
  onShowAll,
  onFix,
}: {
  open: readonly DataCheck[];
  resolved: readonly ResolvedDataCheck[];
  scope: CheckScope;
  desktop: boolean;
  online: boolean;
  onShowAll: () => void;
  onFix: (fix: CheckFix) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const [chosen, setChosen] = useState<CheckGroup | 'all'>('all');
  const scoped = inScope(open, scope);
  const count = (group: CheckGroup) => scoped.filter((check) => groupOf(check) === group).length;
  // The last check of the chosen group was fixed: its chip is gone, so show the rest.
  const group = chosen !== 'all' && count(chosen) === 0 ? 'all' : chosen;
  const shown = group === 'all' ? scoped : scoped.filter((check) => groupOf(check) === group);
  const affecting = affectingTotal(scoped).length;
  const settled = scope.accountId
    ? resolved.filter(({ accountId }) => accountId === scope.accountId)
    : resolved;
  const narrowed = Boolean(scope.accountId || scope.kind);

  return (
    <>
      {affecting > 0 ? (
        <IconText
          icon="alert"
          color={theme.statusWarning}
          style={{ ...TypeScale.labelMedium, color: theme.statusWarning }}
        >
          {msg(intl, 'checks.affecting', { count: affecting })}
        </IconText>
      ) : null}
      {scoped.length > 0 ? (
        <ChipGroup
          label={msg(intl, 'checks.filter')}
          options={[
            { value: 'all', label: msg(intl, 'checks.filter.all', { count: scoped.length }) },
            ...CHECK_GROUPS.filter((value) => count(value) > 0).map((value) => ({
              value,
              label: msg(intl, 'checks.filter.' + value, { count: count(value) }),
            })),
          ]}
          selected={[group]}
          onSelect={(value) => setChosen(value as CheckGroup | 'all')}
        />
      ) : null}
      {narrowed ? (
        <View style={{ alignItems: 'flex-start' }}>
          <ActionButton variant="text" label={msg(intl, 'checks.showAll')} onPress={onShowAll} />
        </View>
      ) : null}
      {shown.length > 0 ? (
        <SectionCard padding={0}>
          <View>
            {shown.map((check, index) => (
              <IssueCard
                key={checkKey(check)}
                check={check}
                first={index === 0}
                desktop={desktop}
                online={online}
                onFix={onFix}
              />
            ))}
          </View>
        </SectionCard>
      ) : narrowed && open.length > 0 ? (
        // Other checks are open, so "All checks passed" would be wrong.
        <EmptyState title={msg(intl, 'checks.scopeEmpty')} />
      ) : (
        <EmptyState
          title={msg(intl, 'checks.empty')}
          description={msg(intl, 'checks.empty.detail')}
        />
      )}
      {settled.length > 0 ? <DoneRecently items={settled} onFix={onFix} /> : null}
    </>
  );
}

function IssueCard({
  check,
  first,
  desktop,
  online,
  onFix,
}: {
  check: DataCheck;
  first: boolean;
  desktop: boolean;
  online: boolean;
  onFix: (fix: CheckFix) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const warning = check.severity === 'AFFECTS_TOTAL';
  const body = checkBody(intl, check, hidden);
  const affects = checkAffects(intl, check);
  const fix = fixFor(check);
  const button = fix ? (
    <View style={{ alignSelf: desktop ? 'center' : 'flex-start' }}>
      <ActionButton
        label={msg(intl, 'checks.fix.' + fix.type)}
        accessibilityHint={checkTitle(intl, check)}
        variant={warning ? 'primary' : 'secondary'}
        disabledReason={
          fix.type === 'import' && !online ? msg(intl, 'account.offlineImportDisabled') : undefined
        }
        onPress={() => onFix(fix)}
      />
    </View>
  ) : null;
  return (
    <View
      testID={'check-' + check.kind}
      style={{
        flexDirection: 'row',
        alignItems: desktop ? 'center' : 'flex-start',
        gap: desktop ? Spacing.three : Spacing.compact,
        paddingHorizontal: desktop ? 20 : Spacing.three,
        paddingVertical: Spacing.three,
        borderTopWidth: first ? 0 : 1,
        borderColor: theme.borderDefault,
      }}
    >
      <View
        style={{
          padding: 7,
          borderRadius: 10,
          backgroundColor: warning ? theme.statusWarningSubtle : theme.statusInfoSubtle,
        }}
      >
        <Icon
          name={warning ? 'alert' : 'info'}
          size={18}
          color={warning ? theme.statusWarning : theme.statusInfo}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: desktop ? Spacing.one : 6 }}>
        <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
          {checkTitle(intl, check)}
        </Text>
        {body ? (
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{body}</Text>
        ) : null}
        {affects ? (
          <Text style={{ ...TypeScale.caption, color: theme.statusWarning }}>{affects}</Text>
        ) : null}
        {desktop ? null : button}
      </View>
      {desktop ? button : null}
    </View>
  );
}

function DoneRecently({
  items,
  onFix,
}: {
  items: readonly ResolvedDataCheck[];
  onFix: (fix: CheckFix) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const hidden = useAmountsHidden();
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={{ gap: Spacing.two }}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={expanded}
        onPress={() => setExpanded(!expanded)}
        style={{
          minHeight: TouchTarget,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: Spacing.one,
        }}
      >
        <Text
          style={{
            ...TypeScale.overline,
            color: theme.textSecondary,
            textTransform: 'uppercase',
            flexShrink: 1,
          }}
        >
          {msg(intl, 'checks.resolved')}
        </Text>
        <Icon
          name={expanded ? 'chevron-down' : 'chevron-right'}
          size={16}
          color={theme.textSecondary}
        />
      </Pressable>
      {expanded ? (
        <SectionCard>
          {items.map((item) => {
            const { title, body } = resolvedTexts(intl, item, hidden);
            return (
              // Opens M15, where an accepted or dismissed difference can be reopened.
              <Pressable
                key={item.reconciliationId}
                accessibilityRole="button"
                onPress={() =>
                  onFix({
                    type: 'reconcile',
                    accountId: item.accountId,
                    reconciliationId: item.reconciliationId,
                  })
                }
                style={{
                  minHeight: TouchTarget,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Spacing.two,
                }}
              >
                <View style={{ flex: 1, minWidth: 0, gap: Spacing.half }}>
                  <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}>
                    {title}
                  </Text>
                  <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>{body}</Text>
                </View>
                <Icon name="chevron-right" size={16} color={theme.textSecondary} />
              </Pressable>
            );
          })}
        </SectionCard>
      ) : null}
    </View>
  );
}
