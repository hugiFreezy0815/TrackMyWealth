import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { withIntl } from '@/i18n/test-utils';

import { MainAmount } from './main-amount';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
}));

it('is 32 px and shrinks only when its column is too narrow for the number', async () => {
  await render(withIntl(<MainAmount testID="main" value="1482406.00" currency="CHF" />));
  const fontSize = () => StyleSheet.flatten(screen.getByTestId('main').props.style).fontSize;
  const layout = (width: number) =>
    fireEvent(screen.getByTestId('main'), 'layout', { nativeEvent: { layout: { width } } });

  expect(fontSize()).toBe(32);
  await layout(700);
  expect(fontSize()).toBe(32);
  await layout(384);
  // 16 characters at 0.6 em and jest's font scale of 2.
  expect(fontSize()).toBeCloseTo(20);
});
