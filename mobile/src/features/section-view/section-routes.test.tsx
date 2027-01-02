import { act, renderRouter, screen } from 'expo-router/testing-library';
import { Stack } from 'expo-router';
import { Text } from 'react-native';

import SectionRoute from '@/app/(tabs)/(overview,investments,more,reference-data)/overview/sections/[section]';
import SectionActivityRoute from '@/app/(tabs)/(overview,investments,more,reference-data)/overview/sections/[section]/activity';
import { useIdentity } from '@/features/auth/use-identity';
import { inTabs } from '@/features/shell/route-test-utils';
import { withIntl } from '@/i18n/test-utils';

import type { SectionScreenProps } from './section-screen';

jest.mock('@/global.css', () => ({}));
jest.mock('@/features/auth/use-identity', () => ({ useIdentity: jest.fn(() => null) }));
let mockProps: SectionScreenProps;
jest.mock('./section-screen', () => ({
  SectionScreen: (props: SectionScreenProps) => {
    mockProps = props;
    return null;
  },
}));
jest.mock('./section-activity-screen', () => ({ SectionActivityScreen: () => null }));

const Nothing = () => <Text>Page</Text>;
const open = (initialUrl: string) =>
  renderRouter(
    inTabs({
      _layout: () => withIntl(<Stack />),
      overview: Nothing,
      investments: Nothing,
      'overview/sections/[section]/index': SectionRoute,
      'overview/sections/[section]/activity': SectionActivityRoute,
      'accounts/[accountId]/index': Nothing,
      'accounts/[accountId]/transactions/[transactionId]': Nothing,
      'accounts/[accountId]/reconcile': Nothing,
    }),
    { initialUrl },
  );

afterEach(() => jest.mocked(useIdentity).mockReturnValue(null));

describe('S9 routes', () => {
  it('opens the section of the address in the currency of the Overview', async () => {
    await open('/overview/sections/cash-and-savings?currency=EUR');
    expect(mockProps).toMatchObject({ section: 'CASH_AND_SAVINGS', currency: 'EUR' });
    await act(() => mockProps.onAllActivity());
    expect(screen).toHavePathname('/overview/sections/cash-and-savings/activity');
  });

  it('ignores a currency that is none, and opens an account and a booking', async () => {
    await open('/overview/sections/cards?currency=euro');
    expect(mockProps).toMatchObject({ section: 'CARDS', currency: undefined });
    await act(() => mockProps.onAccount('a1'));
    expect(screen).toHavePathname('/accounts/a1');
    await act(() => mockProps.onTransaction('a1', 't1'));
    expect(screen).toHavePathname('/accounts/a1/transactions/t1');
  });

  it.each([
    ['/overview/sections/depot', '/investments'],
    ['/overview/sections/unknown', '/overview'],
    ['/overview/sections/unknown/activity', '/overview'],
  ])('leads %s to %s', async (from, to) => {
    await open(from);
    expect(screen).toHavePathname(to);
  });

  it('keeps an administrator out', async () => {
    jest.mocked(useIdentity).mockReturnValue({ role: 'SYSTEM_ADMINISTRATOR' } as never);
    await open('/overview/sections/cash-and-savings');
    expect(screen).toHavePathname('/reference-data');
  });
});
