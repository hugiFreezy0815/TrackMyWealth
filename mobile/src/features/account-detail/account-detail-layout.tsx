import { useRef, useState, type ComponentRef } from 'react';
import { Platform, RefreshControl, useWindowDimensions, View, type Text } from 'react-native';

import { useAccount } from '@/api/queries/resources';
import { Spacing } from '@/constants/theme';
import { addTransactionHref } from '@/features/add-transaction/links';
import { LiabilityDetail } from '@/features/liability-detail/liability-detail';
import { positionDetailHref } from '@/features/position-detail/links';
import { layoutFor } from '@/features/shell/navigation';
import { leaveScreen } from '@/features/shell/leave';
import { ShellScreen } from '@/features/shell/screen';
import { TransactionDetail } from '@/features/transaction-detail/transaction-detail';

import { isAccessFailure } from './access';
import { AccountDetail, useAccountRefresh, type AccountDetailProps } from './account-detail';
import {
  focusRowAfterNavigation,
  usePanelFocusReturn,
  useRowFocusAfterNavigation,
} from './panel-focus';
import { useAppRouter, useTabHref } from '@/features/shell/tab-routes';

type TransactionSelection = { accountId: string; transactionId: string };

export function useDesktopAccountLayout() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && layoutFor(width) === 'desktop';
}

export function AccountDetailLayout({
  accountId,
  initialTab,
  initialUncategorized,
  desktop,
  linkedTransaction,
  onCloseLinkedTransaction,
  onRelatedLinkedTransaction,
}: {
  accountId: string;
  initialTab?: AccountDetailProps['initialTab'];
  initialUncategorized?: boolean;
  desktop: boolean;
  linkedTransaction?: TransactionSelection;
  onCloseLinkedTransaction?: () => void;
  /** Opens a transaction in the URL; without an account it stays on the linked one's account. */
  onRelatedLinkedTransaction?: (transactionId: string, transactionAccountId?: string) => void;
}) {
  const router = useAppRouter();
  const tabLink = useTabHref();
  const { refreshing, refresh } = useAccountRefresh();
  const desktopAccount = useAccount(desktop ? accountId : '');
  const accountUnavailable = isAccessFailure(desktopAccount.error);
  const summary = accountUnavailable ? undefined : desktopAccount.data;
  const hasLiabilityPanels =
    desktop && summary && (summary.hasAmortisation || summary.hasStatementCycle);
  const [selection, setSelection] = useState<TransactionSelection | null>(null);
  const current = desktop ? (selection ?? linkedTransaction) : undefined;
  // Only a transaction on the unavailable account is hidden. A repayment's paying transaction lives
  // on another account, which the member may still read.
  const selected = accountUnavailable && current?.accountId === accountId ? undefined : current;
  const titleRef = useRef<ComponentRef<typeof Text>>(null);
  const panelFocus = usePanelFocusReturn(!!selection && !!selected, titleRef);
  // The activity row that opened the transaction the URL owns: closing that one leaves the screen.
  const routeOpener = useRef<string | null>(null);
  useRowFocusAfterNavigation(accountId, titleRef);

  const showTransaction = (
    transactionId: string,
    transactionAccountId: string,
    repayment: boolean,
  ) => {
    if (desktop) {
      panelFocus.rememberOpener();
      setSelection({ accountId: transactionAccountId, transactionId });
    } else {
      router.push({
        pathname: '/accounts/[accountId]/transactions/[transactionId]',
        params: {
          accountId: transactionAccountId,
          transactionId,
          ...(repayment ? { repaymentFromAccountId: accountId } : {}),
        },
      });
    }
  };
  const openActivity = (transactionId: string) => {
    if (desktop && onRelatedLinkedTransaction) {
      // The URL owns the open transaction on this route, so Back in the panel closes it. On a
      // repayment link the URL holds the paying account, so the row names its own account.
      setSelection(null);
      routeOpener.current = transactionId;
      onRelatedLinkedTransaction(transactionId, accountId);
    } else {
      showTransaction(transactionId, accountId, false);
    }
  };
  const openRepayment = (transactionId: string, transactionAccountId: string) =>
    showTransaction(transactionId, transactionAccountId, true);
  const closeTransaction = () => {
    if (selection) {
      panelFocus.returnFocusOnClose();
      setSelection(null);
    } else {
      if (routeOpener.current) focusRowAfterNavigation(accountId, routeOpener.current);
      routeOpener.current = null;
      onCloseLinkedTransaction?.();
    }
  };

  return (
    <ShellScreen
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
      detailWidth={400}
      wide={desktop && !!summary?.holdsPositions}
      virtualizedNative
      aside={
        selected || hasLiabilityPanels ? (
          <View style={{ gap: Spacing.three }}>
            {selected ? (
              <TransactionDetail
                key={JSON.stringify([selected.accountId, selected.transactionId])}
                accountId={selected.accountId}
                transactionId={selected.transactionId}
                inPanel
                onBack={closeTransaction}
                onRelatedTransaction={(transactionId) => {
                  if (selection) setSelection({ ...selection, transactionId });
                  else onRelatedLinkedTransaction?.(transactionId);
                }}
                onAccount={(id) =>
                  router.push({ pathname: '/accounts/[accountId]', params: { accountId: id } })
                }
              />
            ) : null}
            {hasLiabilityPanels ? (
              <LiabilityDetail account={summary} onTransaction={openRepayment} inAside />
            ) : null}
          </View>
        ) : undefined
      }
    >
      <AccountDetail
        accountId={accountId}
        initialTab={initialTab}
        initialUncategorized={initialUncategorized}
        titleRef={titleRef}
        refreshing={refreshing}
        onRefresh={() => void refresh()}
        onBack={() => leaveScreen(router)}
        onTransaction={openActivity}
        positionHref={(securityId) => tabLink(positionDetailHref(securityId, accountId, 'account'))}
        onRepaymentTransaction={openRepayment}
        liabilityInAside={desktop}
        desktop={desktop}
        onPortfolio={(portfolioId) =>
          router.push({ pathname: '/overview/[portfolioId]', params: { portfolioId } })
        }
        selectedTransactionId={selected?.accountId === accountId ? selected.transactionId : null}
        onReconcile={() =>
          router.push({ pathname: '/accounts/[accountId]/reconcile', params: { accountId } })
        }
        onAddTransaction={() => router.push(addTransactionHref({ account: accountId }))}
        onImport={() =>
          router.push({
            pathname: '/accounts/[accountId]/imports/new',
            params: { accountId },
          })
        }
      />
    </ShellScreen>
  );
}
