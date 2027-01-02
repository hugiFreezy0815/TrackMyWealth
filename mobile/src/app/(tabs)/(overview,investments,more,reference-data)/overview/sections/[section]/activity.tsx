import { Redirect, useLocalSearchParams } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { sectionFromSlug, sectionHref } from '@/features/section-view/model';
import { SectionActivityScreen } from '@/features/section-view/section-activity-screen';
import { leaveScreen, returnTo } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

/** S9 "See all": `/overview/sections/cash-and-savings/activity`. */
export default function SectionActivityRoute() {
  const router = useAppRouter();
  const identity = useIdentity();
  const params = useLocalSearchParams<{ section: string }>();
  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  const section = sectionFromSlug(params.section);
  if (!section) return <Redirect href={tabHref('/overview')} />;
  return (
    <SectionActivityScreen
      key={section}
      section={section}
      onBack={() => leaveScreen(router, sectionHref(section))}
      onOverview={() => returnTo(router, '/overview')}
      onTransaction={(accountId, transactionId) =>
        router.push({
          pathname: '/accounts/[accountId]/transactions/[transactionId]',
          params: { accountId, transactionId },
        })
      }
    />
  );
}
