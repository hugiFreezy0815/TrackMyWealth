import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

import { addTransactionHref } from '@/features/add-transaction/links';
import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { PositionDetailScreen } from '@/features/position-detail/position-detail-screen';
import { leaveScreen } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { UnavailableScreen } from '@/features/shell/screen';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

export default function PositionDetailRoute() {
  const { securityId, account, from } = useLocalSearchParams<{
    securityId?: string;
    account?: string | string[];
    from?: string | string[];
  }>();
  const router = useAppRouter();
  const identity = useIdentity();
  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  if (typeof securityId !== 'string' || !securityId) return <UnavailableScreen />;

  const accountId = typeof account === 'string' ? account : undefined;
  // Web has no history to go back to, so Back opens the page the detail was opened from.
  const backTarget: Href =
    from === 'account' && accountId
      ? { pathname: '/accounts/[accountId]', params: { accountId, tab: 'positions' } }
      : '/investments';
  return (
    <PositionDetailScreen
      key={securityId}
      securityId={securityId}
      accountId={accountId}
      onBack={() => leaveScreen(router, backTarget)}
      onInvestments={() => router.replace('/investments')}
      onImport={() => router.push('/imports/new')}
      onAddTransaction={() =>
        router.push(
          addTransactionHref({
            security: securityId,
            ...(accountId ? { depot: accountId } : {}),
            ...(from === 'account' ? { from } : {}),
          }),
        )
      }
    />
  );
}
