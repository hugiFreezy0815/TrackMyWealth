import { useWindowDimensions } from 'react-native';

import { TypeScale } from '@/constants/theme';

/** The figure is large already: growing further would break "1'234'567.00" inside the number. */
const MAX_FONT_SCALE = 1.3;

/** The main figure of a screen (32 px, M05/M25r). Very narrow windows step it down to fit. */
export function useMainValueStyle() {
  const { width, fontScale } = useWindowDimensions();
  const style = width < 360 ? TypeScale.headingLarge : TypeScale.displayMedium;
  if (!(fontScale > MAX_FONT_SCALE)) return style;
  const factor = MAX_FONT_SCALE / fontScale;
  return { ...style, fontSize: style.fontSize * factor, lineHeight: style.lineHeight * factor };
}
