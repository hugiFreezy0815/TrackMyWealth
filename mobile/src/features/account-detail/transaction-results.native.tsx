import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { SectionList, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLocalDay } from '@/hooks/use-local-day';

import { groupedTransactions, type RowContext, type Transaction } from './model';
import { nextPageTrigger } from './pagination';
import { DayHeading } from './transaction-days';
import { TransactionLine } from './transaction-line';

export type TransactionResultsProps = {
  transactions: Transaction[];
  context: RowContext;
  byDate: boolean;
  onOpen?: (id: string) => void;
  onCategory?: (transaction: Transaction) => void;
  onActions?: (transaction: Transaction) => void;
  selectedTransactionId?: string | null;
  onEndReached?: () => void;
  /** The account controls are part of the same virtualized scroll content, not a parent ScrollView. */
  listHeader?: ReactNode;
  listFooter?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
};

/** Native transactions use a single virtualized SectionList even after 1,000+ rows. */
export function TransactionResults({
  transactions,
  context,
  byDate,
  onOpen,
  onCategory,
  onActions,
  selectedTransactionId,
  onEndReached,
  listHeader,
  listFooter,
  refreshing = false,
  onRefresh,
}: TransactionResultsProps) {
  // "Today" moves on at midnight.
  useLocalDay();
  const loadMore = useRef(onEndReached);
  const lastTriggered = useRef<string | null>(null);
  const ids = useMemo(() => transactions.map((item) => item.id), [transactions]);
  const idsRef = useRef(ids);
  useEffect(() => {
    loadMore.current = onEndReached;
    idsRef.current = ids;
  }, [onEndReached, ids]);
  const viewabilityConfig = useMemo(() => ({ itemVisiblePercentThreshold: 1 }), []);
  const [onViewableItemsChanged] = useState(
    () =>
      ({ viewableItems }: { viewableItems: { isViewable: boolean; item: unknown }[] }) => {
        if (!loadMore.current) return;
        const visibleIds = viewableItems
          .filter((token) => token.isViewable && token.item)
          .map((token) => (token.item as Transaction).id);
        const tail = nextPageTrigger(idsRef.current, visibleIds, lastTriggered.current);
        if (!tail) return;
        lastTriggered.current = tail;
        loadMore.current();
      },
  );
  const sections = useMemo(
    () =>
      groupedTransactions(transactions, byDate).map((group) => ({
        key: group.day ?? 'amount',
        day: group.day,
        data: group.rows,
      })),
    [transactions, byDate],
  );
  return (
    <SectionList
      testID="account-transaction-list"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 24 }}
      sections={sections}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={listHeader ? <View style={{ gap: 12 }}>{listHeader}</View> : undefined}
      ListFooterComponent={
        listFooter ? (
          <View style={{ gap: 12, paddingTop: Spacing.three }}>{listFooter}</View>
        ) : undefined
      }
      renderSectionHeader={({ section }) => (section.day ? <DayHeading day={section.day} /> : null)}
      renderItem={({ item, index, section }) => (
        <TransactionLine
          transaction={item}
          context={context}
          byDate={byDate}
          first={index === 0}
          last={index === section.data.length - 1}
          selected={item.id === selectedTransactionId}
          onOpen={onOpen}
          onCategory={onCategory}
          onActions={onActions}
        />
      )}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig}
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={7}
      stickySectionHeadersEnabled={false}
      refreshing={refreshing}
      onRefresh={onRefresh}
      keyboardShouldPersistTaps="handled"
    />
  );
}
