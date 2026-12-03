import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useIntl } from 'react-intl';

import { TypeScale } from '@/constants/theme';

import { Amount, amountTexts, type AmountProps } from './amount';

/** Width of one bold tabular character, as a share of the font size (rounded up). */
const CHARACTER_WIDTH = 0.6;

/**
 * The main figure of a screen (32 px, M05/M25r). It shrinks to its column, so that large text or a
 * narrow column never breaks "1'234'567.00" inside the number.
 */
export function MainAmount({ style, ...props }: AmountProps) {
  const intl = useIntl();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState<number>();
  const { display } = amountTexts(intl, props);
  const { fontSize, lineHeight, fontWeight } = TypeScale.displayMedium;
  const fitting =
    width && width > 0 ? width / (display.length * CHARACTER_WIDTH * (fontScale || 1)) : fontSize;
  const factor = Math.min(1, fitting / fontSize);
  return (
    <Amount
      {...props}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[
        {
          alignSelf: 'stretch',
          fontSize: fontSize * factor,
          lineHeight: lineHeight * factor,
          fontWeight,
        },
        style,
      ]}
    />
  );
}
