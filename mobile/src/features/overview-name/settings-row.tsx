import { useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';

import { useWorkspace } from '@/api/queries/resources';
import {
  BottomSheet,
  ErrorBanner,
  LoadingSkeleton,
  SectionCard,
  SettingsRow,
} from '@/components/shared';
import { Spacing } from '@/constants/theme';

import { OverviewNameEditor } from './overview-name-editor';

/** M13 Preferences: the first tab's name as a row; tapping it opens the edit sheet. */
export function OverviewNameRow() {
  const intl = useIntl();
  const workspace = useWorkspace();
  const [open, setOpen] = useState(false);
  const title = intl.formatMessage({ id: 'settings.overviewName' });
  const fallback = intl.formatMessage({ id: 'overview.tab.allPortfolios' });

  if (workspace.isPending) {
    return (
      <View style={{ padding: Spacing.three }}>
        <LoadingSkeleton count={1} />
      </View>
    );
  }
  if (workspace.isError) {
    return (
      <View style={{ padding: Spacing.three }}>
        <ErrorBanner error={workspace.error} onRetry={() => void workspace.refetch()} />
      </View>
    );
  }
  return (
    <>
      <SettingsRow
        icon="home"
        label={title}
        value={workspace.data.name ?? fallback}
        onPress={() => setOpen(true)}
        testID="overview-name-row"
      />
      <BottomSheet title={title} visible={open} onClose={() => setOpen(false)}>
        {open ? (
          <OverviewNameEditor
            key={workspace.data.id}
            mode="settings"
            workspace={workspace.data}
            onFinished={() => setOpen(false)}
          />
        ) : null}
      </BottomSheet>
    </>
  );
}

/** W09 "Overview name": the same field in a card, saved in place. */
export function OverviewNameCard() {
  const intl = useIntl();
  const workspace = useWorkspace();
  const [saved, setSaved] = useState(0);
  return (
    <SectionCard title={intl.formatMessage({ id: 'settings.overviewName.card' })}>
      {workspace.isPending ? <LoadingSkeleton count={1} /> : null}
      {workspace.isError ? (
        <ErrorBanner error={workspace.error} onRetry={() => void workspace.refetch()} />
      ) : null}
      {workspace.data ? (
        <OverviewNameEditor
          // A fresh editor after each save starts from the saved name.
          key={`${workspace.data.id}-${saved}`}
          mode="settings"
          workspace={workspace.data}
          onFinished={() => setSaved((count) => count + 1)}
        />
      ) : null}
    </SectionCard>
  );
}
