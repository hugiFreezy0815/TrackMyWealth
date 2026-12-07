import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { PositionDetailScreen } from '@/features/position-detail/position-detail-screen';
import { leaveScreen } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { UnavailableScreen } from '@/features/shell/screen';

export default function PositionDetailRoute() {
  const { securityId, account } = useLocalSearchParams<{
    securityId?: string;
    account?: string | string[];
  }>();
  const router = useRouter();
  const identity = useIdentity();
  if (isAdministrator(identity)) return <Redirect href={homeFor(true)} />;
  if (typeof securityId !== 'string' || !securityId) return <UnavailableScreen />;

  const accountId = typeof account === 'string' ? account : undefined;
  return (
    <PositionDetailScreen
      key={securityId}
      securityId={securityId}
      accountId={accountId}
      onBack={() => leaveScreen(router, '/investments')}
      onInvestments={() => router.replace('/investments')}
      onImport={() => router.push('/imports/new')}
    />
  );
}
