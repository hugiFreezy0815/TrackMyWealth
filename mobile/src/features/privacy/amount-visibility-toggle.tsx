import { useIntl } from 'react-intl';

import { IconButton } from '@/components/shared';

import { setAmountsHidden, useAmountsHidden } from './amount-visibility';

/**
 * The eye control (M03): one tap hides or shows every amount on every screen. `inline` is the small
 * eye beside a card label; its touch target stays full size.
 */
export function AmountVisibilityToggle({ inline = false }: { inline?: boolean }) {
  const intl = useIntl();
  const hidden = useAmountsHidden();
  return (
    <IconButton
      role="switch"
      outlined={!inline}
      iconSize={inline ? 18 : undefined}
      icon={hidden ? 'eye-off' : 'eye'}
      // The name states the effect; the switch state says whether it is on.
      label={intl.formatMessage({ id: 'privacy.hideAmounts' })}
      checked={hidden}
      onPress={() => void setAmountsHidden(!hidden)}
    />
  );
}
