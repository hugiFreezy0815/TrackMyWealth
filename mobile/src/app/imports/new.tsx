import { type Href } from 'expo-router';
import { useIntl } from 'react-intl';

import { StatementImportScreen } from '@/features/statement-import/statement-screen';
import { leaveScreen } from '@/features/shell/leave';
import { ModalFormScreen } from '@/features/shell/modal-form-screen';
import { useAppRouter } from '@/features/shell/tab-routes';

export default function ImportRoute() {
  const intl = useIntl();
  const router = useAppRouter();
  return (
    <ModalFormScreen kind="import" title={intl.formatMessage({ id: 'statement.title' })}>
      <StatementImportScreen
        guardNativeBack
        onExit={() => leaveScreen(router)}
        onAddPortfolio={() => router.push('/portfolios/new' as Href)}
        onShowAccount={(id) =>
          router.replace({
            pathname: '/accounts/[accountId]',
            params: { accountId: id },
          })
        }
      />
    </ModalFormScreen>
  );
}
