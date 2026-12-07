import { type Href } from 'expo-router';
import { useIntl } from 'react-intl';
import { View } from 'react-native';

import { useWorkspace } from '@/api/queries/resources';
import { ErrorBanner, LoadingSkeleton } from '@/components/shared';
import { Spacing } from '@/constants/theme';
import { PortfolioForm } from '@/features/add-flow/portfolio-form';
import { leaveScreen } from '@/features/shell/leave';
import { ModalFormScreen } from '@/features/shell/modal-form-screen';
import { useDraftGuard } from '@/features/shell/use-draft-guard';
import { useAppRouter } from '@/features/shell/tab-routes';

export default function AddPortfolioRoute() {
  const router = useAppRouter();
  const intl = useIntl();
  const workspace = useWorkspace();
  const { onDraft, leave } = useDraftGuard();
  return (
    <ModalFormScreen title={intl.formatMessage({ id: 'addPortfolio.title' })}>
      <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', padding: Spacing.three }}>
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
      </View>
    </ModalFormScreen>
  );
}
