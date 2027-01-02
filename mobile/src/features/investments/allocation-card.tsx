import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { useIntl, type IntlShape } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import { labelFor } from '@/api/enum-label';
import type { components } from '@/api/schema';
import {
  Badge,
  ErrorBanner,
  Icon,
  LoadingSkeleton,
  SectionCard,
  ValueStatusBadge,
  figureTexts,
} from '@/components/shared';
import { Spacing, TypeScale } from '@/constants/theme';
import { isAccessFailure } from '@/features/account-detail/access';
import { InfoText, msg } from '@/features/overview/overview-text';
import { ShareBar } from '@/features/portfolio-view/share-bar';
import { useTheme } from '@/hooks/use-theme';

import { ChoiceMenu } from './choice-menu';

type Allocation = components['schemas']['AllocationResponse'];
type Group = components['schemas']['AllocationShareResponse'];

const GROUPINGS = ['byAssetClass', 'byCurrency', 'byRegion'] as const;
type Grouping = (typeof GROUPINGS)[number];

const UNKNOWN = 'investments.allocation.unknown';
const ASSET_CLASS_LABELS: Record<string, string> = {
  EQUITY: 'positionDetail.asset.EQUITY',
  FIXED_INCOME: 'positionDetail.asset.FIXED_INCOME',
  CASH_EQUIVALENT: 'positionDetail.asset.CASH_EQUIVALENT',
  REAL_ESTATE: 'positionDetail.asset.REAL_ESTATE',
  COMMODITY: 'positionDetail.asset.COMMODITY',
  PRECIOUS_METAL: 'positionDetail.asset.PRECIOUS_METAL',
  CRYPTOCURRENCY: 'positionDetail.asset.CRYPTOCURRENCY',
  ALTERNATIVES: 'positionDetail.asset.ALTERNATIVES',
  MULTI_ASSET: 'positionDetail.asset.MULTI_ASSET',
  DERIVATIVES: 'positionDetail.asset.DERIVATIVES',
  OTHER: 'positionDetail.asset.OTHER',
  UNKNOWN,
};
const REGION_LABELS: Record<string, string> = {
  EUROPE: 'investments.region.EUROPE',
  NORTH_AMERICA: 'investments.region.NORTH_AMERICA',
  LATIN_AMERICA: 'investments.region.LATIN_AMERICA',
  ASIA_PACIFIC: 'investments.region.ASIA_PACIFIC',
  MIDDLE_EAST_AFRICA: 'investments.region.MIDDLE_EAST_AFRICA',
  UNKNOWN,
};

function groupName(intl: IntlShape, grouping: Grouping, key: string): string {
  if (grouping === 'byCurrency') return key === 'UNKNOWN' ? msg(intl, UNKNOWN) : key;
  const labels = grouping === 'byRegion' ? REGION_LABELS : ASSET_CLASS_LABELS;
  return msg(intl, labelFor(labels, key, 'investments.allocation.other'));
}

/** Whether the card has something to say: groups, a failure, or groups on their way. */
export function showsAllocation(query: UseQueryResult<Allocation>, error: unknown = query.error) {
  const groups = isAccessFailure(query.error) ? undefined : query.data?.byAssetClass;
  return Boolean(groups?.length || error || (query.isPending && !query.isPaused));
}

/**
 * M28 / W16 / W03: what the positions are made of, in the server's groups, order and shares.
 * Nothing shows without positions. The shares stay visible in privacy mode, as on the Overview.
 */
export function AllocationCard({
  query,
  error = query.error,
  allDepots = false,
}: {
  query: UseQueryResult<Allocation>;
  /** Null while the page's shared banner reports the failure. */
  error?: unknown;
  allDepots?: boolean;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const [grouping, setGrouping] = useState<Grouping>('byAssetClass');
  const [explained, setExplained] = useState(false);
  const data = isAccessFailure(query.error) ? undefined : query.data;
  const loading = query.isPending && !query.isPaused;
  const empty = !data || data.byAssetClass.length === 0;
  if (!showsAllocation(query, error)) return null;

  const title = msg(intl, 'investments.allocation');
  const current = msg(intl, `investments.allocation.${grouping}`);
  return (
    <SectionCard testID="allocation-card">
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: Spacing.two,
          // The 44 px targets reach into the card's padding, so the title stays where M28 has it.
          marginVertical: empty ? 0 : -Spacing.compact,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          <Text
            accessibilityRole="header"
            style={{
              ...TypeScale.overline,
              color: theme.textSecondary,
              textTransform: 'uppercase',
              flexShrink: 1,
            }}
          >
            {title}
          </Text>
          {!empty ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={msg(intl, 'investments.explain', { label: title })}
              aria-expanded={explained}
              onPress={() => setExplained(!explained)}
              style={{
                minWidth: 44,
                minHeight: 44,
                paddingStart: Spacing.two,
                justifyContent: 'center',
              }}
            >
              <Icon name="info" size={16} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        {!empty ? (
          <ChoiceMenu
            title={msg(intl, 'investments.allocation.choose')}
            text={current}
            accessibilityLabel={msg(intl, 'investments.allocation.current', { grouping: current })}
            options={GROUPINGS.map((value) => ({
              value,
              label: msg(intl, `investments.allocation.${value}`),
            }))}
            selected={grouping}
            onSelect={setGrouping}
          />
        ) : null}
      </View>
      {loading ? <LoadingSkeleton count={2} /> : null}
      {error ? (
        <ErrorBanner
          error={error}
          message={data ? msg(intl, 'positionDetail.refreshFailed') : undefined}
          onRetry={() => void query.refetch()}
        />
      ) : null}
      {data && !empty ? (
        <>
          {explained ? (
            <InfoText>{msg(intl, `investments.allocation.explanation.${grouping}`)}</InfoText>
          ) : null}
          <ValueStatusBadge status={data.valueStatus} />
          {data[grouping].map((group) => (
            <AllocationRow key={group.key} group={group} grouping={grouping} />
          ))}
          {!data.complete ? (
            <InfoText warning>{msg(intl, 'investments.allocation.incomplete')}</InfoText>
          ) : null}
          <InfoText small>
            {msg(
              intl,
              !allDepots
                ? 'investments.allocation.noCash'
                : data.pensionIncluded
                  ? 'investments.allocation.noCashWithPension'
                  : 'investments.allocation.noCashNoPension',
            )}
          </InfoText>
        </>
      ) : null}
    </SectionCard>
  );
}

function AllocationRow({ group, grouping }: { group: Group; grouping: Grouping }) {
  const intl = useIntl();
  const theme = useTheme();
  const name = groupName(intl, grouping, group.key);
  const share = figureTexts(intl, { value: group.share, kind: 'percent' });
  const estimated = group.estimated ? msg(intl, 'valueStatus.estimated') : null;
  return (
    <View
      accessible
      accessibilityLabel={[name, share.label, estimated].filter(Boolean).join(', ')}
      style={{ gap: Spacing.one }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
        <View
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: Spacing.two,
          }}
        >
          <Text style={{ ...TypeScale.labelMedium, color: theme.textPrimary, flexShrink: 1 }}>
            {name}
          </Text>
          {estimated ? <Badge tone="info" label={estimated} /> : null}
        </View>
        <Text
          style={{
            ...TypeScale.labelMedium,
            color: theme.textPrimary,
            fontVariant: ['tabular-nums'],
          }}
        >
          {share.display}
        </Text>
      </View>
      <ShareBar share={group.share} />
    </View>
  );
}
