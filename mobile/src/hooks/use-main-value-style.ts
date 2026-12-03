import { useWindowDimensions } from 'react-native';

import { TypeScale } from '@/constants/theme';

/** The main figure of a screen (32 px, M05/M25r). Very narrow windows step it down to fit. */
export function useMainValueStyle() {
  const { width } = useWindowDimensions();
  return width < 360 ? TypeScale.headingLarge : TypeScale.displayMedium;
}
