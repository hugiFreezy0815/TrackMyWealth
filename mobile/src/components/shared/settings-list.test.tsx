import { fireEvent, render, screen } from '@testing-library/react-native';

import { SettingsGroup, SettingsRow } from './settings-list';

jest.mock('@/global.css', () => ({}));
jest.mock('react-native-svg', () => ({ __esModule: true, default: 'Svg', Path: 'Path' }));
const mockWindow = { width: 390, height: 844, scale: 2, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

/** The column a text sits in (its host Text's parent View). */
const columnOf = (text: string) => screen.getByText(text).parent?.parent;

describe('SettingsRow (M13)', () => {
  beforeEach(() => {
    mockWindow.fontScale = 1;
  });

  it('reads its value with its label and shows it beside the label on one line', async () => {
    const onPress = jest.fn();
    await render(
      <SettingsGroup title="Preferences">
        <SettingsRow
          icon="home"
          label="Name of your overview"
          value="All portfolios"
          onPress={onPress}
        />
      </SettingsGroup>,
    );

    const row = screen.getByRole('button', { name: 'Name of your overview, All portfolios' });
    expect(screen.getByText('All portfolios').props.numberOfLines).toBe(1);
    expect(columnOf('All portfolios')).not.toBe(columnOf('Name of your overview'));
    await fireEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('puts the value under the label at 200 % text, unclipped', async () => {
    mockWindow.fontScale = 2;
    await render(
      <SettingsRow
        icon="home"
        label="Name of your overview"
        value="All portfolios"
        onPress={() => {}}
      />,
    );

    const value = screen.getByText('All portfolios');
    expect(value.props.numberOfLines).toBeUndefined();
    expect(columnOf('All portfolios')).toBe(columnOf('Name of your overview'));
  });
});
