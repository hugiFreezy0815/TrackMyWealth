import { screen } from '@testing-library/react-native';

import { renderWithIntl } from '@/i18n/test-utils';

import { syntheticRow } from './fake-import-server';
import { StatementRow } from './statement-row';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('@/features/privacy/amount-visibility', () => ({ useAmountsHidden: () => false }));
jest.mock('@/hooks/use-theme', () => ({
  useTheme: () => ({ textPrimary: 'primary', textSecondary: 'secondary' }),
}));

const colourOf = (text: string) => screen.getByText(text).props.style.color;

describe('StatementRow (M34)', () => {
  it('dims a row the server skipped and one the member switched off, not an included row', async () => {
    await renderWithIntl(
      <>
        <StatementRow row={syntheticRow(1, 'PARSED')} disabled={false} onSwitch={jest.fn()} />
        <StatementRow
          row={syntheticRow(2, 'PARSED', { included: false })}
          disabled={false}
          onSwitch={jest.fn()}
        />
        <StatementRow row={syntheticRow(3, 'SKIPPED')} disabled={false} onSwitch={jest.fn()} />
      </>,
    );
    expect(colourOf('Synthetic shop 1')).toBe('primary');
    expect(colourOf('Synthetic shop 2')).toBe('secondary');
    expect(colourOf('Synthetic shop 3')).toBe('secondary');
  });
});
