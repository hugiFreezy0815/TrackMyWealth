import { createIntl } from 'react-intl';

import de from '@/i18n/de.json';
import en from '@/i18n/en.json';

import { greeting } from './overview-text';

jest.mock('@/global.css', () => ({}));

const english = createIntl({ locale: 'en', messages: en });
const german = createIntl({ locale: 'de', messages: de });

describe('greeting', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each([
    [0, 'Good morning, Anna', 'Guten Morgen, Anna'],
    [11, 'Good morning, Anna', 'Guten Morgen, Anna'],
    [12, 'Good afternoon, Anna', 'Guten Tag, Anna'],
    [17, 'Good afternoon, Anna', 'Guten Tag, Anna'],
    [18, 'Good evening, Anna', 'Guten Abend, Anna'],
  ])('greets the member by name at %i:00 (#760)', (hour, inEnglish, inGerman) => {
    jest.setSystemTime(new Date(2026, 9, 20, hour));

    expect(greeting(english, 'Anna')).toBe(inEnglish);
    expect(greeting(german, 'Anna')).toBe(inGerman);
  });

  it.each([undefined, null, ''])('leaves the name out when there is none (%p)', (name) => {
    jest.setSystemTime(new Date(2026, 9, 20, 20));

    expect(greeting(english, name)).toBe('Good evening');
  });

  it('shows the name exactly as the server sends it', () => {
    jest.setSystemTime(new Date(2026, 9, 20, 20));

    expect(greeting(english, "<b>{O'Neil}</b>")).toBe("Good evening, <b>{O'Neil}</b>");
  });
});
