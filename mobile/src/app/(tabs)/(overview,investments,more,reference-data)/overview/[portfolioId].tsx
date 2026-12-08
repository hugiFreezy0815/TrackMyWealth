import { Redirect, useIsFocused, useLocalSearchParams, type Href } from 'expo-router';

import { useWorkspace } from '@/api/queries/resources';
import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { PortfolioScreen } from '@/features/portfolio-view/portfolio-screen';
import { returnTo } from '@/features/shell/leave';
import { homeFor } from '@/features/shell/navigation';
import { ShellScreen } from '@/features/shell/screen';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

/** S2 remains inside Overview; the shell owns financial-data screen protection. */
export default function PortfolioRoute() {
  const router = useAppRouter();
  const identity = useIdentity();
  const workspace = useWorkspace();
  const focused = useIsFocused();
  const { portfolioId } = useLocalSearchParams<{ portfolioId: string }>();
  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  return (
    <ShellScreen wide>
      <PortfolioScreen
        portfolioId={portfolioId ?? ''}
        overviewName={workspace.data?.name ?? null}
        focused={focused}
        onOverview={() => returnTo(router, '/overview')}
        onMissing={() =>
          returnTo(router, { pathname: '/overview', params: { portfolioMissing: '1' } } as Href)
        }
        onPortfolio={(id) =>
          router.replace({
            pathname: '/overview/[portfolioId]',
            params: { portfolioId: id },
          })
        }
        onAddPortfolio={() => router.push('/portfolios/new' as Href)}
        onAddAccount={(id) =>
          router.push({
            pathname: '/portfolios/[portfolioId]/accounts/new',
            params: { portfolioId: id },
          } as Href)
        }
        // S7 v2 (#702): the file finds its account, as from the global Import.
        onImport={() => router.push('/imports/new' as Href)}
        onInvestments={(account) => router.push({ pathname: '/investments', params: { account } })}
        onAccount={(id, tab) =>
          router.push({
            pathname: '/accounts/[accountId]',
            params: { accountId: id, ...(tab ? { tab } : {}) },
          } as Href)
        }
      />
    </ShellScreen>
  );
}
