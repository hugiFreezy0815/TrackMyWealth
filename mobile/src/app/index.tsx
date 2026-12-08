import { Redirect } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { homeFor } from '@/features/shell/navigation';
import { tabHref } from '@/features/shell/tab-routes';

export default function IndexRoute() {
  const identity = useIdentity();
  return <Redirect href={tabHref(homeFor(isAdministrator(identity)))} />;
}
