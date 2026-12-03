import { useIntl } from 'react-intl';

import { IconButton } from '@/components/shared';

import { setAmountsHidden, useAmountsHidden } from './amount-visibility';

/** The eye control (M03): one tap hides or shows every amount on every screen. */
export function AmountVisibilityToggle() {
  const intl = useIntl();
  const hidden = useAmountsHidden();
  return (
    <IconButton
      role="switch"
      icon={hidden ? 'eye-off' : 'eye'}
      // The name states the effect; the switch state says whether it is on.
      label={intl.formatMessage({ id: 'privacy.hideAmounts' })}
      checked={hidden}
      onPress={() => void setAmountsHidden(!hidden)}
    />
  );
}
