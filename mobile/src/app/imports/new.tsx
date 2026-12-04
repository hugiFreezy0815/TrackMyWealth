import { useRouter, type Href } from 'expo-router';
import { useIntl } from 'react-intl';

import { StatementImportScreen } from '@/features/statement-import/statement-screen';
import { ModalFormScreen } from '@/features/shell/modal-form-screen';

export default function ImportRoute() {
  const intl = useIntl();
  const router = useRouter();
  return (
    <ModalFormScreen title={intl.formatMessage({ id: 'statement.title' })}>
      <StatementImportScreen
        guardNativeBack
        onExit={() => router.replace('/overview')}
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
