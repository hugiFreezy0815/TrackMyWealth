import { useRouter, type Href } from 'expo-router';
import { useIntl } from 'react-intl';

import { useWorkspace } from '@/api/queries/resources';
import { ErrorBanner, LoadingSkeleton } from '@/components/shared';
import { PortfolioForm } from '@/features/add-flow/portfolio-form';
import { leaveScreen } from '@/features/shell/leave';
import { ModalFormScreen } from '@/features/shell/modal-form-screen';
import { useDraftGuard } from '@/features/shell/use-draft-guard';

export default function AddPortfolioRoute() {
  const router = useRouter();
  const intl = useIntl();
  const workspace = useWorkspace();
  const { onDraft, leave } = useDraftGuard();
  return (
    <ModalFormScreen kind="add" fill title={intl.formatMessage({ id: 'addPortfolio.title' })}>
      <>
        {workspace.isPending ? <LoadingSkeleton count={4} /> : null}
        {workspace.isError ? (
          <ErrorBanner error={workspace.error} onRetry={() => void workspace.refetch()} />
        ) : null}
        {workspace.data ? (
          <PortfolioForm
            workspaceCurrency={workspace.data.currency}
            onDraft={onDraft}
            onCancel={() => leaveScreen(router)}
            onCreated={(portfolio) =>
              leave(() =>
                router.replace({
                  pathname: '/portfolios/[portfolioId]/accounts/new',
                  params: { portfolioId: portfolio.id },
                } as Href),
              )
            }
          />
        ) : null}
      </>
    </ModalFormScreen>
  );
}
