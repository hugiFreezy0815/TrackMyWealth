import { useCallback, useEffect, useRef } from 'react';
import { useIsFocused, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { useIntl } from 'react-intl';
import { Platform, View } from 'react-native';

import { ErrorBanner, LoadingSkeleton } from '@/components/shared';
import { Spacing } from '@/constants/theme';
import { AccountForm } from '@/features/add-flow/account-form';
import { isNotFound } from '@/features/add-flow/model';
import { usePortfolio } from '@/features/add-flow/use-create';
import { leaveScreen, returnTo } from '@/features/shell/leave';
import { ModalFormScreen } from '@/features/shell/modal-form-screen';
import { showToast } from '@/features/shell/toast';
import { useDraftGuard } from '@/features/shell/use-draft-guard';
import { useAppRouter } from '@/features/shell/tab-routes';

/** S6 Add account. Native closes on the screen that opened it, web on the overview. */
export default function AddAccountRoute() {
  const intl = useIntl();
  const router = useAppRouter();
  const { portfolioId } = useLocalSearchParams<{ portfolioId: string }>();
  const portfolio = usePortfolio(portfolioId ?? '');
  const gone = portfolio.isError && isNotFound(portfolio.error);

  const focused = useIsFocused();
  const navigation = useNavigation();
  const { onDraft, leave } = useDraftGuard();

  // Opened from an import (native): that import waits below with its file, so the form always
  // returns to it. Any other screen would end up behind the import's sheet.
  const aboveImport = useCallback(
    () =>
      Platform.OS !== 'web' &&
      !!navigation.getState()?.routes.some((route) => route.name === 'imports/new'),
    [navigation],
  );
  // The portfolio was removed meanwhile: back to S1 with a toast (add-account.md).
  // Once: both the load and the save can report it, and a second back would close the screen below.
  const left = useRef(false);
  const leaveRemovedPortfolio = useCallback(() => {
    if (left.current) return;
    left.current = true;
    showToast('addAccount.portfolioGone');
    leave(() => (aboveImport() ? router.back() : returnTo(router, '/overview')));
  }, [aboveImport, leave, router]);
  useEffect(() => {
    if (gone && focused) leaveRemovedPortfolio();
  }, [focused, gone, leaveRemovedPortfolio]);

  return (
    <ModalFormScreen title={intl.formatMessage({ id: 'addAccount.title' })}>
      <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', padding: Spacing.three }}>
        {portfolio.isPending ? <LoadingSkeleton count={4} /> : null}
        {portfolio.isError && !gone ? (
          <ErrorBanner error={portfolio.error} onRetry={() => void portfolio.refetch()} />
        ) : null}
        {portfolio.data ? (
          <AccountForm
            portfolio={portfolio.data}
            onDraft={onDraft}
            onCancel={() => leaveScreen(router)}
            onFinished={() => leave(() => leaveScreen(router))}
            onPortfolioGone={leaveRemovedPortfolio}
            onImport={(accountId) =>
              leave(() =>
                aboveImport()
                  ? router.back()
                  : router.replace({
                      pathname: '/accounts/[accountId]/imports/new',
                      params: { accountId },
                    } as Href),
              )
            }
          />
        ) : null}
      </View>
    </ModalFormScreen>
  );
}
