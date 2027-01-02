import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { Text, View } from 'react-native';

import { holdingsSnapshotQuery } from '@/api/queries/resources';
import { ActionButton, Banner, IconButton, SectionCard } from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { showToast } from '@/features/shell/toast';
import { formatDate, formatDayMonth } from '@/format/date';
import { useOnline } from '@/hooks/use-online';
import { useTheme } from '@/hooks/use-theme';

import { useSaveSnapshot } from './api';
import { CostBasisSheet } from './cost-basis-sheet';
import { dismissUnitsCheck, useDismissedUnitsChecks } from './dismissed';
import { needsUnitsCheck, unitsCorrected } from './model';
import { SaveError } from './parts';
import { UnitsCheckForm, UnitsCheckSheet, type DepotStatement } from './units-check-form';

/**
 * The depots whose newest statement nobody has compared with the broker, newest statement first.
 * A statement that cannot be read asks nothing: the positions themselves report the failure.
 */
function useStatements(depots: readonly DepotStatement[]) {
  const queries = useQueries({
    queries: depots.map(({ accountId, asOf }) => holdingsSnapshotQuery(accountId, asOf)),
  });
  return depots
    .flatMap((depot, index) => {
      const snapshot = queries[index].data;
      return snapshot ? [{ depot, snapshot }] : [];
    })
    .sort((a, b) => b.depot.asOf.localeCompare(a.depot.asOf));
}

/** M28, W16 and the depot page: asks once per imported statement whether the units are right. */
export function UnitsCheckCard({
  depots,
  named = false,
  onImport,
}: {
  depots: readonly DepotStatement[];
  /** Names the depot, where the screen lists several. */
  named?: boolean;
  onImport: (accountId: string) => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const online = useOnline();
  const save = useSaveSnapshot();
  const statements = useStatements(depots);
  const dismissed = useDismissedUnitsChecks(depots.map(({ accountId }) => accountId));
  const [sheet, setSheet] = useState<{ type: 'units' | 'costBasis'; depot: DepotStatement }>();
  const close = () => setSheet(undefined);

  const open = statements.find(
    ({ depot, snapshot }) =>
      needsUnitsCheck(snapshot) &&
      dismissed[depot.accountId] !== undefined &&
      dismissed[depot.accountId] !== snapshot.id,
  );
  // A confirmed check is gone, but a typing mistake in a correction must stay fixable.
  const reviewed = !open && !named ? statements[0] : undefined;
  const holdings = reviewed?.snapshot.holdings ?? [];
  const correctedUnits = holdings.filter(unitsCorrected).length;
  const enteredCosts = holdings.filter(({ correction }) => correction?.costBasisEntered).length;

  const confirm = async () => {
    if (!open || save.isPending) return;
    try {
      await save.mutateAsync({ snapshot: open.snapshot, writes: [], confirm: true });
    } catch {
      return; // `save.error` shows it.
    }
    showToast('units.done.confirmed');
  };

  return (
    <>
      {open ? (
        <Banner tone="info" testID="units-check-card">
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two }}>
            <Text
              accessibilityRole="header"
              style={{ ...TypeScale.labelMedium, color: theme.textPrimary, flex: 1 }}
            >
              {named
                ? msg(intl, 'units.titleOf', { depot: open.depot.name })
                : msg(intl, 'units.title')}
            </Text>
            <View style={{ margin: -Spacing.compact }}>
              <IconButton
                icon="x"
                outlined={false}
                label={msg(intl, 'units.dismiss')}
                onPress={() => void dismissUnitsCheck(open.depot.accountId, open.snapshot.id)}
              />
            </View>
          </View>
          <Text style={{ ...TypeScale.bodyMedium, color: theme.textPrimary }}>
            {msg(intl, 'units.question', {
              count: open.snapshot.holdings.length,
              date: formatDayMonth(open.depot.asOf, intl.locale),
            })}
          </Text>
          <SaveError error={save.error} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
            <ActionButton
              variant="secondary"
              label={msg(intl, 'units.allMatch')}
              disabled={save.isPending}
              disabledReason={online ? undefined : msg(intl, 'units.offline')}
              onPress={() => void confirm()}
            />
            <ActionButton
              label={msg(intl, 'units.compare')}
              disabled={save.isPending}
              onPress={() => setSheet({ type: 'units', depot: open.depot })}
            />
          </View>
        </Banner>
      ) : reviewed && (correctedUnits > 0 || enteredCosts > 0) ? (
        <View testID="units-corrected" style={{ gap: Spacing.one }}>
          <InfoText small>{msg(intl, 'units.corrected')}</InfoText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
            {correctedUnits > 0 ? (
              <ActionButton
                variant="text"
                label={msg(intl, 'units.corrected.units', { count: correctedUnits })}
                onPress={() => setSheet({ type: 'units', depot: reviewed.depot })}
              />
            ) : null}
            {enteredCosts > 0 ? (
              <ActionButton
                variant="text"
                label={msg(intl, 'units.corrected.costBasis', { count: enteredCosts })}
                onPress={() => setSheet({ type: 'costBasis', depot: reviewed.depot })}
              />
            ) : null}
          </View>
        </View>
      ) : null}
      {sheet?.type === 'units' ? (
        <UnitsCheckSheet
          depot={sheet.depot}
          onClose={close}
          onImport={() => onImport(sheet.depot.accountId)}
        />
      ) : sheet ? (
        <CostBasisSheet
          accountId={sheet.depot.accountId}
          accountName={sheet.depot.name}
          onClose={close}
        />
      ) : null}
    </>
  );
}

/** W18: the newest open units check beside the list. One hidden with × is still listed here. */
export function UnitsCheckPanel({
  depots,
  onImport,
}: {
  depots: readonly DepotStatement[];
  onImport: (accountId: string) => void;
}) {
  const intl = useIntl();
  const open = useStatements(depots).find(({ snapshot }) => needsUnitsCheck(snapshot));
  if (!open) return null;
  const { depot, snapshot } = open;
  return (
    <View role="complementary" testID="units-check-panel" style={{ flexBasis: 360, flexGrow: 1 }}>
      <SectionCard
        title={msg(intl, 'units.title')}
        description={depot.name + ' · ' + formatDate(depot.asOf, intl.locale)}
      >
        <UnitsCheckForm
          key={snapshot.id}
          snapshot={snapshot}
          onImport={() => onImport(depot.accountId)}
        />
      </SectionCard>
    </View>
  );
}
