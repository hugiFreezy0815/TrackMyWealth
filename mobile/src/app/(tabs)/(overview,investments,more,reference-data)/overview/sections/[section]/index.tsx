import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { checkFixHref } from '@/features/data-checks/links';
import { sectionActivityHref, sectionFromSlug } from '@/features/section-view/model';
import { SectionScreen } from '@/features/section-view/section-screen';
import { leaveScreen } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

/** S9: `/overview/sections/cash-and-savings`, with the Overview's `currency`. */
export default function SectionRoute() {
  const router = useAppRouter();
  const identity = useIdentity();
  const params = useLocalSearchParams<{
    section: string;
    currency?: string | string[];
  }>();
  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  const section = sectionFromSlug(params.section);
  const currency =
    typeof params.currency === 'string' && /^[A-Z]{3}$/.test(params.currency)
      ? params.currency
      : undefined;
  if (!section) return <Redirect href={tabHref('/overview')} />;
  // Investments (S11) is the page of the depots.
  if (section === 'DEPOT') {
    return (
      <Redirect
        href={tabHref({ pathname: '/investments', params: currency ? { currency } : {} } as Href)}
      />
    );
  }
  return (
    <SectionScreen
      key={section}
      section={section}
      currency={currency}
      onBack={() => leaveScreen(router)}
      onAccount={(accountId) =>
        router.push({ pathname: '/accounts/[accountId]', params: { accountId } })
      }
      onTransaction={(accountId, transactionId) =>
        router.push({
          pathname: '/accounts/[accountId]/transactions/[transactionId]',
          params: { accountId, transactionId },
        })
      }
      onAllActivity={() => router.push(sectionActivityHref(section))}
      onAddAccount={(portfolioId) =>
        router.push(
          (portfolioId
            ? { pathname: '/portfolios/[portfolioId]/accounts/new', params: { portfolioId } }
            : '/portfolios/new') as Href,
        )
      }
      onImport={() => router.push('/imports/new' as Href)}
      onDataChecks={() => router.push('/checks')}
      onFix={(fix) => router.push(checkFixHref(fix))}
    />
  );
}
