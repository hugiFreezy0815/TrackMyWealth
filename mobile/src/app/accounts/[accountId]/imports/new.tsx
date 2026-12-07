import { useLocalSearchParams, useRouter } from 'expo-router';
import { useIntl } from 'react-intl';

import { StatementImportScreen } from '@/features/statement-import/statement-screen';
import { leaveScreen, returnTo } from '@/features/shell/leave';
import { ModalFormScreen } from '@/features/shell/modal-form-screen';

export default function AccountImportRoute() {
  const intl = useIntl();
  const router = useRouter();
  const { accountId, batchId } = useLocalSearchParams<{ accountId: string; batchId?: string }>();
  return (
    <ModalFormScreen kind="import" title={intl.formatMessage({ id: 'statement.title' })}>
      <StatementImportScreen
        guardNativeBack
        accountId={accountId}
        initialBatchId={batchId}
        onExit={() => leaveScreen(router)}
        onShowAccount={(id) =>
          returnTo(router, {
            pathname: '/accounts/[accountId]',
            params: { accountId: id },
          })
        }
      />
    </ModalFormScreen>
  );
}
