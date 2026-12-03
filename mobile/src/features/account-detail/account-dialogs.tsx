import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Platform, Pressable, ScrollView, Text, useWindowDimensions } from 'react-native';

import type { TransactionSort } from '@/api/queries/resources';
import { ActionButton, BottomSheet, Dialog, valueStatusTexts, Icon } from '@/components/shared';
import { Spacing } from '@/constants/theme';
import { formatDate } from '@/format/date';
import { useTheme } from '@/hooks/use-theme';
import { dataWarningMessageIds } from '@/features/overview/overview-model';

import {
  categoryName,
  valueBasisExplanation,
  type AccountListItem,
  type AccountSummary,
  type Category,
} from './model';

const optionRow = {
  minHeight: 44,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: Spacing.two,
} as const;

export const SORTS: readonly { value: TransactionSort; messageId: string }[] = [
  { value: 'bookingDate,desc', messageId: 'account.newest' },
  { value: 'bookingDate,asc', messageId: 'account.oldest' },
  { value: 'amount,desc', messageId: 'account.largest' },
  { value: 'amount,asc', messageId: 'account.smallest' },
];

export const sortMessageId = (sort: TransactionSort) =>
  SORTS.find((choice) => choice.value === sort)?.messageId ?? 'account.newest';

/** ⋯ menu. Importing changes the account, so it is off while the account is archived. */
export function ActionsDialog({
  visible,
  archived,
  online,
  onClose,
  onImport,
  onArchive,
  onEditOpeningDate,
  pocketAction,
}: {
  visible: boolean;
  archived: boolean;
  online: boolean;
  onClose: () => void;
  onImport: () => void;
  onArchive: () => void;
  onEditOpeningDate?: () => void;
  /** #466 "Link savings pocket", when the account can have one. */
  pocketAction?: ReactNode;
}) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <Dialog
      visible={visible}
      title={intl.formatMessage({ id: 'account.actions' })}
      onClose={onClose}
    >
      <ActionButton
        variant="secondary"
        label={intl.formatMessage({ id: 'account.import' })}
        disabled={archived || !online}
        accessibilityHint={
          archived
            ? intl.formatMessage({ id: 'account.archivedReason' })
            : !online
              ? intl.formatMessage({ id: 'account.offlineImportDisabled' })
              : undefined
        }
        onPress={onImport}
      />
      {archived || !online ? (
        <Text style={{ color: theme.textSecondary }}>
          {intl.formatMessage({
            id: archived ? 'account.archivedReason' : 'account.offlineImportDisabled',
          })}
        </Text>
      ) : null}
      {pocketAction}
      {onEditOpeningDate ? (
        <ActionButton
          variant="secondary"
          label={intl.formatMessage({ id: 'account.openedAt.edit' })}
          // S3: an archived account's changing actions stay disabled until it is restored.
          disabled={archived || !online}
          accessibilityHint={
            archived ? intl.formatMessage({ id: 'account.archivedReason' }) : undefined
          }
          onPress={onEditOpeningDate}
        />
      ) : null}
      {!archived ? (
        <ActionButton
          variant="secondary"
          label={intl.formatMessage({ id: 'account.archive' })}
          disabled={!online}
          onPress={onArchive}
        />
      ) : null}
    </Dialog>
  );
}

export function SortDialog({
  visible,
  sort,
  onClose,
  onSort,
}: {
  visible: boolean;
  sort: TransactionSort;
  onClose: () => void;
  onSort: (sort: TransactionSort) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <Dialog visible={visible} title={intl.formatMessage({ id: 'account.sort' })} onClose={onClose}>
      {SORTS.map((choice) => (
        <Pressable
          key={choice.value}
          accessibilityRole="radio"
          aria-checked={sort === choice.value}
          onPress={() => onSort(choice.value)}
          style={optionRow}
        >
          <Text style={{ color: theme.textPrimary, flexShrink: 1 }}>
            {intl.formatMessage({ id: choice.messageId })}
          </Text>
          {sort === choice.value ? <Icon name="check" color={theme.brandLink} /> : null}
        </Pressable>
      ))}
    </Dialog>
  );
}

export function TransactionActionsDialog({
  visible,
  onClose,
  onDismiss,
  onCategory,
  categoryDisabled,
  onDetails,
  onCopy,
}: {
  visible: boolean;
  onClose: () => void;
  onDismiss: () => void;
  onCategory?: () => void;
  categoryDisabled: boolean;
  onDetails?: () => void;
  onCopy?: () => void;
}) {
  const intl = useIntl();
  const Container = Platform.OS === 'web' ? Dialog : BottomSheet;
  return (
    <Container
      visible={visible}
      title={intl.formatMessage({ id: 'account.transactionActions' })}
      onClose={onClose}
      onDismiss={onDismiss}
    >
      {onCategory ? (
        <ActionButton
          variant="secondary"
          label={intl.formatMessage({ id: 'account.changeCategory' })}
          disabled={categoryDisabled}
          onPress={onCategory}
        />
      ) : null}
      {onDetails ? (
        <ActionButton
          variant="secondary"
          label={intl.formatMessage({ id: 'account.showDetails' })}
          onPress={onDetails}
        />
      ) : null}
      {onCopy ? (
        <ActionButton
          variant="secondary"
          label={intl.formatMessage({ id: 'account.copyPurpose' })}
          onPress={onCopy}
        />
      ) : null}
    </Container>
  );
}

export function CategoryPickerDialog({
  visible,
  categories,
  disabled,
  selectedCategoryId,
  onClose,
  onPick,
  onDismiss,
}: {
  visible: boolean;
  categories: Category[];
  disabled: boolean;
  selectedCategoryId: string | null;
  onClose: () => void;
  onPick: (categoryId: string) => void;
  onDismiss?: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const german = intl.locale.startsWith('de');
  const { height } = useWindowDimensions();
  return (
    <Dialog
      visible={visible}
      title={intl.formatMessage({ id: 'account.changeCategory' })}
      onClose={onClose}
      onDismiss={onDismiss}
    >
      {/* About 30 categories: the list scrolls so the title and Close stay on screen. */}
      <ScrollView testID="category-picker-list" style={{ maxHeight: Math.round(height * 0.6) }}>
        {categories
          .filter((category) => category.active && category.code !== 'UNCATEGORIZED')
          .map((category) => (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              aria-current={
                Platform.OS === 'web' && selectedCategoryId === category.id ? 'true' : undefined
              }
              aria-selected={Platform.OS === 'web' ? undefined : selectedCategoryId === category.id}
              disabled={disabled}
              onPress={() => onPick(category.id)}
              style={optionRow}
            >
              <Text style={{ color: theme.textPrimary, flexShrink: 1 }}>
                {categoryName(category, categories, german, true)}
              </Text>
              {selectedCategoryId === category.id ? (
                <Icon name="check" color={theme.brandLink} />
              ) : null}
            </Pressable>
          ))}
      </ScrollView>
    </Dialog>
  );
}

export function ArchiveDialog({
  visible,
  name,
  disabled,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  name: string;
  disabled: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  return (
    <Dialog
      visible={visible}
      title={intl.formatMessage({ id: 'account.archive' })}
      onClose={onClose}
    >
      <Text style={{ color: theme.textPrimary }}>
        {intl.formatMessage({ id: 'account.archiveConfirm' }, { name })}
      </Text>
      <ActionButton
        disabled={disabled}
        label={intl.formatMessage({ id: 'account.archive' })}
        onPress={onConfirm}
      />
    </Dialog>
  );
}

/** Tap on the value: its basis, dates, the status explanation and the warnings (loaded data). */
export function ValueExplanationSheet({
  visible,
  value,
  onClose,
}: {
  visible: boolean;
  summary: AccountSummary;
  value: AccountListItem | undefined;
  onClose: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  if (!value) return null;
  const status = valueStatusTexts(value.valueStatus, value.valueSourceDate, intl);
  const lines = [
    valueBasisExplanation(value.valueBasis, intl),
    intl.formatMessage({ id: 'account.asOf' }, { date: formatDate(value.asOf, intl.locale) }),
    value.valueSourceDate
      ? intl.formatMessage(
          { id: 'account.valueSourceDate' },
          { date: formatDate(value.valueSourceDate, intl.locale) },
        )
      : null,
    status?.label ?? null,
    status?.detail ?? null,
    ...dataWarningMessageIds(value.warnings).map((id) => intl.formatMessage({ id })),
  ].filter((line): line is string => line !== null);
  return (
    <BottomSheet
      visible={visible}
      title={intl.formatMessage({ id: 'account.explain' })}
      onClose={onClose}
    >
      {lines.map((line) => (
        <Text key={line} style={{ color: theme.textPrimary }}>
          {line}
        </Text>
      ))}
    </BottomSheet>
  );
}
