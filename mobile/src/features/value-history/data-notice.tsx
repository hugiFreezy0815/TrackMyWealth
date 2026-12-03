import { useIntl } from 'react-intl';
import { Pressable, Text, View } from 'react-native';

import {
  Icon,
  ValueStatusBadge,
  recognizedValueStatus,
  type ValueStatus,
} from '@/components/shared';
import { Spacing, TouchTarget, TypeScale } from '@/constants/theme';
import { InfoText, msg } from '@/features/overview/overview-text';
import { useTheme } from '@/hooks/use-theme';

import type { ValueHistory } from './value-chart';
import { historyReasonIds } from './warnings';

/**
 * What the member should know about the value above: its status badge and, for missing data, one
 * line that opens the explanation sheet with every reason (PO 2026-12-03). Nothing for a current,
 * complete value.
 */
export function DataNotice({
  status,
  complete,
  history,
  hidden = false,
  onExplain,
}: {
  /** The value's own status; leave out when a badge elsewhere shows it. */
  status?: ValueStatus;
  /** `complete` of the total or subtotal the line stands under. */
  complete: boolean;
  history?: ValueHistory;
  hidden?: boolean;
  onExplain: () => void;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const missing = !complete || historyReasonIds(history, hidden).length > 0;
  if (!missing && recognizedValueStatus(status) === 'CURRENT') return null;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: Spacing.compact,
        // The touch areas reach into the space around the line.
        marginVertical: -Spacing.two,
      }}
    >
      <ValueStatusBadge status={status} />
      {missing ? (
        <View role="status" accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityHint={msg(intl, 'overview.explain')}
            onPress={onExplain}
            style={{
              minHeight: TouchTarget,
              flexDirection: 'row',
              alignItems: 'center',
              gap: Spacing.one,
            }}
          >
            <Icon name="alert" size={16} color={theme.statusWarning} />
            <Text style={{ ...TypeScale.bodyMedium, color: theme.statusWarning, flexShrink: 1 }}>
              {msg(intl, complete ? 'history.notice' : 'total.incomplete')}
            </Text>
            <Icon name="info" size={16} color={theme.statusWarning} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

/** The history's reasons in the explanation sheet. */
export function HistoryReasons({ history, hidden }: { history?: ValueHistory; hidden: boolean }) {
  const intl = useIntl();
  const theme = useTheme();
  const reasons = historyReasonIds(history, hidden);
  if (reasons.length === 0) return null;
  return (
    <>
      <Text
        accessibilityRole="header"
        style={{ ...TypeScale.labelMedium, color: theme.textPrimary }}
      >
        {msg(intl, 'history.reasons')}
      </Text>
      {reasons.map((id) => (
        <InfoText key={id} warning>
          {msg(intl, id)}
        </InfoText>
      ))}
    </>
  );
}
