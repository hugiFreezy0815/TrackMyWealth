import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { OverviewScreen } from '@/features/overview/overview-screen';
import { homeFor } from '@/features/shell/navigation';
import { ShellScreen } from '@/features/shell/screen';
import { GlobalImportAction } from '@/features/statement-import/import-action';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

/** Keep the merged #487 auth guard, app shell and persisted privacy toggle. */
export default function OverviewRoute() {
  const identity = useIdentity();
  const router = useAppRouter();
  const { portfolioMissing } = useLocalSearchParams<{ portfolioMissing?: string }>();
  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;

  return (
    <ShellScreen wide>
      <OverviewScreen
        actions={<GlobalImportAction onImport={() => router.push('/imports/new' as Href)} />}
        missingPortfolioNotice={portfolioMissing === '1'}
        onAddPortfolio={() => router.push('/portfolios/new' as Href)}
        onPortfolio={(portfolioId) =>
          router.push({
            pathname: '/overview/[portfolioId]',
            params: { portfolioId },
          })
        }
        onInvestments={(currency) =>
          router.push({ pathname: '/investments', params: { currency } })
        }
        onReviewAccount={(accountId) =>
          router.push({ pathname: '/accounts/[accountId]', params: { accountId } })
        }
      />
    </ShellScreen>
  );
}
