import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import {
  ActionButton,
  Amount,
  LoadingSkeleton,
  ValueStatusBadge,
  Banner,
  Icon,
} from '@/components/shared';
import { Radii, Spacing, TypeScale } from '@/constants/theme';
import { formatDate, formatInstantDate } from '@/format/date';
import { MainAmount } from '@/components/shared/main-amount';
import { useTheme } from '@/hooks/use-theme';

import { reconciliationLine, type AccountListItem, type AccountSummary } from './model';

type HeaderProps = {
  summary: AccountSummary;
  value: AccountListItem | undefined;
  valuePending: boolean;
  valueFeedback: ReactNode;
  onExplainValue: () => void;
};

/** S3 header card: value, conversion, status and as-of line (rows 3–7). */
export function AccountHeaderCard({
  summary,
  value,
  valuePending,
  valueFeedback,
  onExplainValue,
}: HeaderProps) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <View
      style={{
        padding: 20,
        backgroundColor: theme.bgSurface,
        borderRadius: Radii.card,
        borderWidth: 1,
        borderColor: theme.borderDefault,
        gap: Spacing.two,
      }}
    >
      <Text
        style={{ ...TypeScale.overline, color: theme.textSecondary, textTransform: 'uppercase' }}
      >
        {intl.formatMessage({
          id:
            summary.nature === 'LIABILITY'
              ? 'account.owed'
              : summary.holdsPositions
                ? 'account.marketValue'
                : summary.manualValuation
                  ? 'account.value'
                  : 'account.balance',
        })}
      </Text>
      {value ? (
        <Pressable
          testID="account-value"
          onPress={onExplainValue}
          accessibilityRole="button"
          accessibilityHint={intl.formatMessage({ id: 'account.explain' })}
          style={{ minHeight: 44, justifyContent: 'center', gap: Spacing.one }}
        >
          <MainAmount
            value={value.balance}
            currency={value.currency}
            valueKnown={value.valueKnown}
          />
          {value.currency !== value.workspaceCurrency &&
          value.balanceInWorkspaceCurrency !== null ? (
            <Amount
              value={value.balanceInWorkspaceCurrency}
              currency={value.workspaceCurrency}
              approx
              style={{ color: theme.textSecondary }}
            />
          ) : null}
          <ValueStatusBadge
            status={value.valueStatus}
            valueSourceDate={value.valueSourceDate}
            interactive={false}
          />
          <Text style={{ ...TypeScale.caption, color: theme.textSecondary }}>
            {intl.formatMessage(
              { id: 'account.asOf' },
              { date: formatDate(value.asOf, intl.locale) },
            )}
          </Text>
        </Pressable>
      ) : valuePending ? (
        <LoadingSkeleton count={2} />
      ) : (
        valueFeedback
      )}
    </View>
  );
}

/** M25: the reconciliation below the value card, as a banner where it needs attention or passed. */
export function ReconciliationBanner({
  summary,
  onReview,
}: {
  summary: AccountSummary;
  /** Opens M15 for an open difference. */
  onReview?: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const line = reconciliationLine(summary.reconciliation);
  if (!line) return null;
  if (line.tone === 'neutral') return <ReconciliationText summary={summary} />;
  return (
    <Banner tone={line.tone}>
      {line.tone === 'success' ? (
        <View testID="account-reconciliation">
          <Text style={{ ...TypeScale.labelMedium, color: theme.statusGain }}>
            {intl.formatMessage({ id: 'account.reconciled.title' })}
          </Text>
          <Text style={{ ...TypeScale.caption, color: theme.textPrimary }}>
            {intl.formatMessage(
              { id: 'account.reconciled.detail' },
              { date: line.date ? formatDate(line.date, intl.locale) : '–' },
            )}
          </Text>
        </View>
      ) : (
        <View style={{ alignItems: 'flex-start' }}>
          <ReconciliationText summary={summary} icon={false} />
          {onReview ? (
            <ActionButton
              variant="text"
              label={intl.formatMessage({ id: 'overview.warning.review' })}
              onPress={onReview}
            />
          ) : null}
        </View>
      )}
    </Banner>
  );
}

export function ReconciliationText({
  summary,
  icon = true,
}: {
  summary: AccountSummary;
  /** False inside a banner, which has its own icon. */
  icon?: boolean;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const line = reconciliationLine(summary.reconciliation);
  if (!line) return null;
  const color = !icon
    ? theme.textPrimary
    : line.tone === 'success'
      ? theme.statusGain
      : line.tone === 'warning'
        ? theme.statusWarning
        : theme.textSecondary;
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.one }}>
      {icon && line.icon ? <Icon name={line.icon} color={color} /> : null}
      <Text testID="account-reconciliation" style={{ color, flexShrink: 1 }}>
        {intl.formatMessage(
          { id: line.messageId },
          {
            date: line.date ? formatDate(line.date, intl.locale) : '–',
            // The privacy-aware amount, so masking also hides the difference.
            amount: line.difference ? (
              <Amount
                key="difference"
                value={line.difference.value}
                currency={line.difference.currency}
                style={{ color }}
              />
            ) : (
              '–'
            ),
          },
        )}
      </Text>
    </View>
  );
}

/** Archived state: the banner, the reason changing actions are off, and Restore. */
export function ArchivedBanner({
  archivedAt,
  disabled,
  onRestore,
}: {
  archivedAt: string | null;
  disabled: boolean;
  onRestore: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <Banner tone="warning" testID="account-archived">
      <Text style={{ color: theme.textPrimary }}>
        {intl.formatMessage(
          { id: 'account.archived' },
          { date: archivedAt ? formatInstantDate(archivedAt, intl.locale) : '–' },
        )}
      </Text>
      <Text style={{ color: theme.textSecondary }}>
        {intl.formatMessage({ id: 'account.archivedReason' })}
      </Text>
      <ActionButton
        variant="secondary"
        label={intl.formatMessage({ id: 'account.restore' })}
        disabled={disabled}
        onPress={onRestore}
      />
    </Banner>
  );
}
