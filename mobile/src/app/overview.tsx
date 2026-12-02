import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useIntl } from 'react-intl';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { OverviewScreen } from '@/features/overview/overview-screen';
import { homeFor } from '@/features/shell/navigation';
import { ShellScreen } from '@/features/shell/screen';
import { GlobalImportAction } from '@/features/statement-import/import-action';

/** Keep the merged #487 auth guard, app shell and persisted privacy toggle. */
export default function OverviewRoute() {
  const intl = useIntl();
  const identity = useIdentity();
  const router = useRouter();
  const { portfolioMissing } = useLocalSearchParams<{ portfolioMissing?: string }>();
  if (isAdministrator(identity)) return <Redirect href={homeFor(true)} />;

  return (
    <ShellScreen
      title={intl.formatMessage({ id: 'nav.overview' })}
      actions={<GlobalImportAction onImport={() => router.push('/imports/new' as Href)} />}
    >
      <OverviewScreen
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
