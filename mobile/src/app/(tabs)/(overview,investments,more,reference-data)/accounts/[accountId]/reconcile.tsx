import { Redirect, useLocalSearchParams } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { ReconcileScreen } from '@/features/reconcile/reconcile-screen';
import { leaveScreen } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

export default function ReconcileRoute() {
  const router = useAppRouter();
  const identity = useIdentity();
  const { accountId = '', result } = useLocalSearchParams<{
    accountId: string;
    result?: string | string[];
  }>();
  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  const resultId = typeof result === 'string' ? result : undefined;
  return (
    <ReconcileScreen
      key={JSON.stringify([accountId, resultId])}
      accountId={accountId}
      resultId={resultId}
      onNewest={() =>
        router.replace({ pathname: '/accounts/[accountId]/reconcile', params: { accountId } })
      }
      // Web has no history to go back to: the inbox named the result, the account did not.
      onBack={() =>
        leaveScreen(
          router,
          resultId ? '/checks' : { pathname: '/accounts/[accountId]', params: { accountId } },
        )
      }
    />
  );
}
