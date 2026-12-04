import { useWindowDimensions } from 'react-native';

/** Narrower than this (at normal text size), a name and its amount need a line each. */
const MIN_SIDE_BY_SIDE = 340;
const WIDE = 600;

/** How a section's header and rows fit: large text needs the room of a narrower screen. */
export function useRowLayout(): { stacked: boolean; wide: boolean } {
  const { width, fontScale } = useWindowDimensions();
  const room = width / Math.max(1, fontScale || 1);
  return { stacked: room < MIN_SIDE_BY_SIDE, wide: room >= WIDE };
}
