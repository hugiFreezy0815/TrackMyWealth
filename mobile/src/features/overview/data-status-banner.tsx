import type { IntlShape } from 'react-intl';
import { Pressable, View } from 'react-native';

import { TouchTarget } from '@/constants/theme';

import { msg } from './overview-text';
import { StatusPill } from './status-pill';

/** The pill is 20 px high; its touch area reaches into the space around it. */
const OVERLAP = (TouchTarget - 20) / 2 - 4;

/** S1 #5: the checks that make a total uncertain + "Review" in one pill (M03, W01). Opens S15. */
export function DataStatusBanner({
  count,
  intl,
  onReview,
}: {
  count: number;
  intl: IntlShape;
  onReview: () => void;
}) {
  return (
    <View accessibilityRole="alert" style={{ marginVertical: -OVERLAP }}>
      <Pressable
        accessibilityRole="button"
        onPress={onReview}
        style={{ minHeight: TouchTarget, justifyContent: 'center', alignSelf: 'flex-start' }}
      >
        <StatusPill
          tone="warning"
          label={[
            msg(intl, 'overview.dataStatus.checks', { count }),
            msg(intl, 'overview.warning.review'),
          ].join(' · ')}
        />
      </Pressable>
    </View>
  );
}
