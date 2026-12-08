import { Redirect, useLocalSearchParams, useNavigation } from 'expo-router';
import { Platform } from 'react-native';

import {
  AccountDetailLayout,
  useDesktopAccountLayout,
} from '@/features/account-detail/account-detail-layout';
import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { leaveScreen } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { ShellScreen } from '@/features/shell/screen';
import { TransactionDetail } from '@/features/transaction-detail/transaction-detail';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

export default function TransactionDetailRoute() {
  const {
    accountId = '',
    transactionId = '',
    repaymentFromAccountId,
  } = useLocalSearchParams<{
    accountId: string;
    transactionId: string;
    repaymentFromAccountId?: string | string[];
  }>();
  const repaymentOrigin =
    typeof repaymentFromAccountId === 'string' && repaymentFromAccountId
      ? repaymentFromAccountId
      : undefined;
  const parentAccountId = repaymentOrigin ?? accountId;
  const router = useAppRouter();
  const identity = useIdentity();
  const desktop = useDesktopAccountLayout();
  const navigation = useNavigation();
  /** Native: an account below, not only the tab's first screen as after a deep link. */
  const accountBelow = () => {
    const state = navigation.getState();
    const below = state?.routes[state.index - 1];
    return below?.name === 'accounts/[accountId]/index';
  };
  const parent = () => {
    const href = {
      pathname: '/accounts/[accountId]' as const,
      params: { accountId: parentAccountId },
    };
    // On a phone the account is the screen below; the desktop panel closes onto its account.
    if (!desktop && Platform.OS !== 'web') {
      if (accountBelow()) leaveScreen(router, href);
      else router.replace(href);
    } else if (repaymentOrigin) router.dismissTo(href);
    else router.replace(href);
  };
  const openRelated = (id: string, transactionAccountId = accountId) => {
    const params = {
      accountId: transactionAccountId,
      transactionId: id,
      // Kept also for a row of the loan itself: Back then dismisses to the loan route below
      // instead of adding a second one.
      ...(repaymentOrigin ? { repaymentFromAccountId: repaymentOrigin } : {}),
    };
    // On desktop the account stays on screen, so the route keeps its screen: the side column's
    // repayment history and the opening row survive the URL change.
    if (desktop) router.setParams(params);
    else router.replace({ pathname: '/accounts/[accountId]/transactions/[transactionId]', params });
  };

  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  if (desktop) {
    return (
      <AccountDetailLayout
        key={parentAccountId}
        accountId={parentAccountId}
        desktop
        linkedTransaction={{ accountId, transactionId }}
        onCloseLinkedTransaction={parent}
        onRelatedLinkedTransaction={openRelated}
      />
    );
  }
  return (
    <ShellScreen>
      <TransactionDetail
        key={JSON.stringify([accountId, transactionId])}
        accountId={accountId}
        transactionId={transactionId}
        onRelatedTransaction={openRelated}
        onBack={parent}
        onAccount={(id) =>
          router.push({ pathname: '/accounts/[accountId]', params: { accountId: id } })
        }
      />
    </ShellScreen>
  );
}
