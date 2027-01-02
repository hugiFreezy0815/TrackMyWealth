import { Redirect, useLocalSearchParams } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { DataChecksScreen } from '@/features/data-checks/data-checks-screen';
import { checkFixHref } from '@/features/data-checks/links';
import { leaveScreen } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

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
      onFix={(fix) => router.push(checkFixHref(fix))}
    />
  );
}
