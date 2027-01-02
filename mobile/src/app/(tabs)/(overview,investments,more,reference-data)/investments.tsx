import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

import { isAdministrator } from '@/features/auth/session';
import { useIdentity } from '@/features/auth/use-identity';
import { InvestmentsScreen } from '@/features/investments/investments-screen';
import { positionDetailHref } from '@/features/position-detail/links';
import { homeFor } from '@/features/shell/navigation';
import { tabHref, useAppRouter } from '@/features/shell/tab-routes';

export default function InvestmentsRoute() {
  const identity = useIdentity();
  const router = useAppRouter();
  const { account, currency } = useLocalSearchParams<{
    account?: string | string[];
    currency?: string | string[];
  }>();
  if (isAdministrator(identity)) return <Redirect href={tabHref(homeFor(true))} />;
  // The Overview scope currency, so the subtotal matches the Depot tile that led here.
  const scopeCurrency =
    typeof currency === 'string' && /^[A-Z]{3}$/.test(currency) ? currency : undefined;

  return (
    <InvestmentsScreen
      accountId={typeof account === 'string' ? account : undefined}
      currency={scopeCurrency}
      onScope={(id) =>
        router.replace({
          pathname: '/investments',
          params: {
            ...(id ? { account: id } : {}),
            ...(scopeCurrency ? { currency: scopeCurrency } : {}),
          },
        })
      }
      onAddDepot={(portfolioId) =>
        router.push(
          portfolioId
            ? {
                pathname: '/portfolios/[portfolioId]/accounts/new',
                params: { portfolioId, from: 'investments' },
              }
            : { pathname: '/portfolios/new', params: { from: 'investments' } },
        )
      }
      positionHref={(securityId, accountId) =>
        tabHref(positionDetailHref(securityId, accountId), 'investments')
      }
      onImport={() => router.push('/imports/new' as Href)}
      onDataChecks={() => router.push('/checks')}
      onImportStatement={(accountId) =>
        router.push({ pathname: '/accounts/[accountId]/imports/new', params: { accountId } })
      }
      onAddCostBasis={(accountId) =>
        router.push({
          pathname: '/checks',
          params: { account: accountId, kind: 'COST_BASIS_MISSING' },
        })
      }
      onAccount={(accountId, tab) =>
        router.push({ pathname: '/accounts/[accountId]', params: { accountId, tab } })
      }
    />
  );
}
