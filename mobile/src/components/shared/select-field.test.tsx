import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithIntl } from '@/i18n/test-utils';

import { ChoiceField } from './fields';
import { SelectField, filterOptions } from './select-field';

jest.mock('@/global.css', () => ({}));

const options = [
  { value: 'CHF', label: 'CHF · Swiss Franc' },
  { value: 'EUR', label: 'EUR · Euro' },
  { value: 'ZAR', label: 'ZAR · South African Rand' },
];

describe('SelectField (#491)', () => {
  it('filters by label or code, ignoring case and accents', () => {
    expect(filterOptions(options, ' euro ').map((o) => o.value)).toEqual(['EUR']);
    expect(filterOptions(options, 'zar').map((o) => o.value)).toEqual(['ZAR']);
    expect(filterOptions([{ value: 'ZH', label: 'Zürich' }], 'zur')).toHaveLength(1);
    expect(filterOptions(options, '')).toHaveLength(3);
  });

  it('shows the choice, opens a searchable radio list and closes on a pick', async () => {
    const onChange = jest.fn();
    await renderWithIntl(
      <SelectField label="Currency" value="CHF" options={options} onChange={onChange} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Currency: CHF · Swiss Franc' }));
    expect(screen.getByRole('radio', { name: 'CHF · Swiss Franc' })).toBeChecked();
    await fireEvent.changeText(screen.getByLabelText('Search'), 'rand');
    expect(screen.queryByRole('radio', { name: 'EUR · Euro' })).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'ZAR · South African Rand' }));
    expect(onChange).toHaveBeenCalledWith('ZAR');
    expect(screen.queryByLabelText('Search')).toBeNull();
  });

  it('says when nothing matches', async () => {
    await renderWithIntl(
      <SelectField label="Currency" value={null} options={options} onChange={jest.fn()} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Currency: Choose' }));
    await fireEvent.changeText(screen.getByLabelText('Search'), 'xyz');
    expect(screen.getByText('No match for “xyz”.')).toBeTruthy();
  });

  it('does not open while disabled', async () => {
    await renderWithIntl(
      <SelectField label="Currency" value="EUR" options={options} onChange={jest.fn()} disabled />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Currency: EUR · Euro' }));
    expect(screen.queryByLabelText('Search')).toBeNull();
  });
});

describe('SelectField as a chip and with a server search (#833)', () => {
  it('shows a compact chip with its label and short value, named in full', async () => {
    await renderWithIntl(
      <SelectField
        variant="chip"
        label="Separator"
        chipValue=";"
        value=";"
        options={[{ value: ';', label: 'Semicolon (;)' }]}
        onChange={jest.fn()}
      />,
    );
    // The name starts with the visible text, then names the full choice (WCAG 2.5.3).
    const chip = screen.getByRole('button', { name: 'Separator ;, Semicolon (;)' });
    expect(screen.getByText(';')).toBeTruthy();
    await fireEvent.press(chip);
    expect(screen.getByRole('radio', { name: 'Semicolon (;)' })).toBeChecked();
  });

  it('hands the typed text to the parent and shows its options unfiltered', async () => {
    const onQueryChange = jest.fn();
    const onEndReached = jest.fn();
    await renderWithIntl(
      <SelectField
        label="Save as format for"
        value=""
        options={[
          { value: '', label: 'Any institution' },
          { value: 'pf', label: 'PostFinance' },
        ]}
        hint="Type to search all institutions"
        onQueryChange={onQueryChange}
        onEndReached={onEndReached}
        onChange={jest.fn()}
      />,
    );
    expect(screen.getByText('Type to search all institutions')).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Save as format for: Any institution' }),
    );
    await fireEvent.changeText(screen.getByLabelText('Search'), 'zkb');
    expect(onQueryChange).toHaveBeenLastCalledWith('zkb');
    // The server filters: the options the parent sent stay as they are.
    expect(screen.getByRole('radio', { name: 'PostFinance' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'PostFinance' }));
    expect(onQueryChange).toHaveBeenLastCalledWith('');
  });
});

describe('ChoiceField (#491)', () => {
  it('announces an error under its chips', async () => {
    await renderWithIntl(
      <ChoiceField
        label="Scheme"
        value={null}
        options={[{ value: 'A', label: 'A' }]}
        onChange={jest.fn()}
        error="Please check this field."
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Please check this field.');
    expect(screen.getByRole('radio', { name: 'A' })).not.toBeChecked();
  });
});
