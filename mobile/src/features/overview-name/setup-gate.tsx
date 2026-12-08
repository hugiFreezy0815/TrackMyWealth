import { useEffect, useContext, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { usePortfolios, useWorkspace } from '@/api/queries/resources';
import { LoadingSkeleton } from '@/components/shared';
import { Spacing } from '@/constants/theme';
import { androidKeyboardPadding, useKeyboardOverlap } from '@/hooks/use-keyboard-overlap';
import { useOnline } from '@/hooks/use-online';

import { completeOverviewStep, hasCompletedOverviewStep, setupStepKey } from './device-step';
import { isFirstOverviewSetup } from './model';
import { OverviewNameEditor } from './overview-name-editor';

/** What the signed-in content area shows while it cannot decide yet what to show. */
export function ContentLoading() {
  return (
    <View style={{ padding: Spacing.four }}>
      <LoadingSkeleton count={3} height={36} />
    </View>
  );
}

/**
 * True when the latest result of a query is an error, also while that query fetches again (#567).
 * A failed query without data turns `pending` when it refetches; showing the skeleton then would
 * unmount the screen, whose remount refetches the failed query again - an endless request loop.
 */
function latestResultIsError(query: { errorUpdatedAt: number; dataUpdatedAt: number }): boolean {
  return query.errorUpdatedAt > query.dataUpdatedAt;
}

/** First-run step after sign-in/MFA, before financial routes are shown to a new member. */
export function OverviewSetupGate({ userId, children }: { userId: string; children: ReactNode }) {
  const workspace = useWorkspace();
  const portfolios = usePortfolios();
  const online = useOnline();
  // The step's frame, measured against the keyboard (Android, below).
  const frame = useRef<ComponentRef<typeof View>>(null);
  const keyboardPadding = androidKeyboardPadding(
    useKeyboardOverlap(frame),
    useContext(SafeAreaInsetsContext)?.bottom ?? 0,
  );
  const [record, setRecord] = useState<{ key: string; complete: boolean } | null>(null);
  const workspaceId = workspace.data?.id;
  const key = workspaceId ? setupStepKey(userId, workspaceId) : null;

  useEffect(() => {
    if (!workspaceId) return;
    const id = workspaceId;
    const currentKey = setupStepKey(userId, id);
    let mounted = true;
    void hasCompletedOverviewStep(userId, id).then((complete) => {
      if (mounted) setRecord({ key: currentKey, complete });
    });
    return () => {
      mounted = false;
    };
  }, [userId, workspaceId]);

  // Do not block an existing member when offline or an API is unavailable.
  // The ordinary screen owns its own per-card error and offline states.
  // `isError` repeats part of latestResultIsError, but TypeScript needs it to narrow `data` below.
  if (
    !online ||
    workspace.isError ||
    portfolios.isError ||
    latestResultIsError(workspace) ||
    latestResultIsError(portfolios)
  ) {
    return <>{children}</>;
  }
  if (workspace.isPending || portfolios.isPending || !key || record?.key !== key) {
    return <ContentLoading />;
  }

  if (!isFirstOverviewSetup(portfolios.data ?? [], record.complete)) return <>{children}</>;

  const finish = () => {
    // Update immediately even if device storage is inaccessible.
    setRecord({ key, complete: true });
    void completeOverviewStep(userId, workspace.data.id);
  };
  return (
    <View ref={frame} style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        // iOS moves the scroll insets by itself.
        automaticallyAdjustKeyboardInsets
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: Spacing.three,
          // Android draws edge to edge, so the window no longer shrinks for the keyboard: the part it
          // covers is added below, and Continue can scroll above the keyboard (#554, #756).
          paddingBottom: Spacing.five + keyboardPadding,
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
        }}
        testID="setup-scroll"
      >
        <OverviewNameEditor mode="setup" workspace={workspace.data} onFinished={finish} />
      </ScrollView>
    </View>
  );
}
