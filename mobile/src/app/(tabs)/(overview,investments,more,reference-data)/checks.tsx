import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { DataChecksScreen } from '@/features/data-checks/data-checks-screen';
import type { CheckLink } from '@/features/data-checks/model';
import { leaveScreen } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

function hrefFor(fix: CheckLink): Href {
  const { accountId } = fix;
  switch (fix.type) {
    case 'reconcile':
      return {
        pathname: '/accounts/[accountId]/reconcile',
        params: { accountId, result: fix.reconciliationId },
      };
    case 'import':
      return { pathname: '/accounts/[accountId]/imports/new', params: { accountId } };
    case 'uncategorised':
      return { pathname: '/accounts/[accountId]', params: { accountId, filter: 'uncategorised' } };
    case 'transaction':
    default:
      return {
        pathname: '/accounts/[accountId]/transactions/[transactionId]',
        params: { accountId, transactionId: fix.transactionId },
      };
  }
}

const single = (value?: string | string[]) => (typeof value === 'string' ? value : undefined);

export default function DataChecksRoute() {
  const router = useAppRouter();
  const identity = useIdentity();
  const { account, kind } = useLocalSearchParams<{
    account?: string | string[];
    kind?: string | string[];
  }>();
  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  return (
    <DataChecksScreen
      scope={{ accountId: single(account), kind: single(kind) }}
      onBack={() => leaveScreen(router)}
      onShowAll={() => router.replace('/checks')}
      onImport={() => router.push('/imports/new')}
      onImportStatement={(accountId) => router.push(hrefFor({ type: 'import', accountId }))}
      onFix={(fix) => router.push(hrefFor(fix))}
    />
  );
}
