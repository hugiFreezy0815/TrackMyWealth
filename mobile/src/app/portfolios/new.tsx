import { useLocalSearchParams, type Href } from 'expo-router';
import { useIntl } from 'react-intl';

import { useWorkspace } from '@/api/queries/resources';
import { ErrorBanner, LoadingSkeleton } from '@/components/shared';
import { PortfolioForm } from '@/features/add-flow/portfolio-form';
import { leaveScreen } from '@/features/shell/leave';
import { ModalFormScreen } from '@/features/shell/modal-form-screen';
import { useDraftGuard } from '@/features/shell/use-draft-guard';
import { useAppRouter } from '@/features/shell/tab-routes';

export default function AddPortfolioRoute() {
  const router = useAppRouter();
  const intl = useIntl();
  const workspace = useWorkspace();
  const { onDraft, leave, draft } = useDraftGuard();
  // The web keeps no stack: back to Investments when opened there, else the overview.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const leaveTo: Href = from === 'investments' ? '/investments' : '/overview';
  return (
    <ModalFormScreen
      kind="add"
      fill
      draft={draft}
      title={intl.formatMessage({ id: 'addPortfolio.title' })}
      leaveTo={leaveTo}
    >
      <>
        {workspace.isPending ? <LoadingSkeleton count={4} /> : null}
        {workspace.isError ? (
          <ErrorBanner error={workspace.error} onRetry={() => void workspace.refetch()} />
        ) : null}
        {workspace.data ? (
          <PortfolioForm
            workspaceCurrency={workspace.data.currency}
            onDraft={onDraft}
            onCancel={() => leaveScreen(router, leaveTo)}
            onCreated={(portfolio) =>
              leave(() =>
                router.replace({
                  pathname: '/portfolios/[portfolioId]/accounts/new',
                  params: { portfolioId: portfolio.id, ...(from ? { from } : {}) },
                } as Href),
              )
            }
          />
        ) : null}
      </>
    </ModalFormScreen>
  );
}
