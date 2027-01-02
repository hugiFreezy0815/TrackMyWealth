import { useLocalSearchParams } from 'expo-router';
import { useIntl } from 'react-intl';

import { AddTransactionForm } from '@/features/add-transaction/add-transaction-form';
import { addTransactionOrigin } from '@/features/add-transaction/links';
import { PositionEntry } from '@/features/add-transaction/position-entry';
import { leaveScreen } from '@/features/shell/leave';
import { ModalFormScreen } from '@/features/shell/modal-form-screen';
import { useAppRouter } from '@/features/shell/tab-routes';
import { useDraftGuard } from '@/features/shell/use-draft-guard';

/** W21: narrower than the other add dialogs. */
const DIALOG_WIDTH = 560;

/** S16 Add a transaction, from an account (`account`) or a position (`security`). */
export default function AddTransactionRoute() {
  const intl = useIntl();
  const router = useAppRouter();
  const params = useLocalSearchParams<{
    account?: string;
    security?: string;
    depot?: string;
    from?: string;
  }>();
  const { onDraft, leave, draft } = useDraftGuard();
  const leaveTo = addTransactionOrigin(params);
  const form = {
    onDraft,
    onCancel: () => leaveScreen(router, leaveTo),
    onSaved: () => leave(() => leaveScreen(router, leaveTo)),
  };
  return (
    <ModalFormScreen
      kind="add"
      fill
      draft={draft}
      dialogWidth={DIALOG_WIDTH}
      title={intl.formatMessage({ id: 'addTransaction.title' })}
      leaveTo={leaveTo}
    >
      {params.security ? (
        <PositionEntry securityId={params.security} {...form} />
      ) : (
        <AddTransactionForm initialAccountId={params.account ?? null} {...form} />
      )}
    </ModalFormScreen>
  );
}
