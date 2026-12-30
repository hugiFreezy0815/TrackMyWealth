import { Redirect, useLocalSearchParams } from 'expo-router';

import {
  AccountDetailLayout,
  useDesktopAccountLayout,
} from '@/features/account-detail/account-detail-layout';
import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { homeFor } from '@/features/shell/navigation';
import { tabHref } from '@/features/shell/tab-routes';

export default function AccountDetailRoute() {
  const {
    accountId = '',
    tab,
    filter,
  } = useLocalSearchParams<{
    accountId: string;
    tab?: string | string[];
    filter?: string | string[];
  }>();
  const initialTab = tab === 'positions' ? 'positions' : 'activity';
  const uncategorized = filter === 'uncategorised';
  const desktop = useDesktopAccountLayout();
  const identity = useIdentity();

  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  return (
    <AccountDetailLayout
      key={JSON.stringify([accountId, initialTab, uncategorized])}
      accountId={accountId}
      initialTab={initialTab}
      initialUncategorized={uncategorized}
      desktop={desktop}
    />
  );
}
