import { renderHook } from '@testing-library/react-native';
import { useWindowDimensions } from 'react-native';

import { useMainValueStyle } from './use-main-value-style';

jest.mock('@/global.css', () => ({}));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

async function fontSize(width: number, fontScale: number) {
  jest.mocked(useWindowDimensions).mockReturnValue({ width, height: 800, scale: 2, fontScale });
  const { result } = await renderHook(() => useMainValueStyle());
  return result.current.fontSize;
}

it('steps down on very narrow windows and stops growing with large system text', async () => {
  expect(await fontSize(390, 1)).toBe(32);
  expect(await fontSize(320, 1)).toBe(24);
  expect(await fontSize(390, 1.3)).toBe(32);
  // Drawn at 2 × 20.8 = 41.6, the same as at 1.3.
  expect(await fontSize(390, 2)).toBeCloseTo(20.8);
});
