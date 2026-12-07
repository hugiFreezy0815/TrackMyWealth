import { fireEvent, screen } from '@testing-library/react-native';
import { useIntl } from 'react-intl';

import { renderWithIntl } from '@/i18n/test-utils';
import { portfolioReturn, type Portfolio, type ValueHistory } from './overview-model';
import type { PortfoliosViewProps } from './portfolios-view-props';
import { PortfoliosView } from './portfolios-view.web';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/features/privacy/amount-visibility', () => ({ useAmountsHidden: () => false }));
const mockWindow = { width: 1440, height: 900, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const portfolio: Portfolio = {
  id: 'dkb',
  version: 1,
  name: 'DKB',
  catalogueInstitutionId: null,
  institutionType: 'BANK',
  country: 'DE',
  logoUrl: null,
  portfolioType: 'MIXED',
  portfolioTypeOverridden: false,
  personalAssetsDefault: false,
  activeAccountCount: 4,
  portfolioCurrency: 'EUR',
  total: '76856.45',
  workspaceCurrency: 'CHF',
  totalInWorkspaceCurrency: '71953.01',
  complete: true,
  valueStatus: 'UNRECONCILED',
  asOf: '2026-10-20',
  institutionName: null,
  change: null,
};

function View(props: Partial<PortfoliosViewProps>) {
  return (
    <PortfoliosView
      items={[portfolio]}
      hidden={false}
      intl={useIntl()}
      period="1Y"
      returns={{ dkb: '0.81' }}
      {...props}
    />
  );
}

describe('portfolio table (W01)', () => {
  beforeEach(() => {
    mockWindow.width = 1440;
  });

  it('shows type, accounts, value and the return under the selected period', async () => {
    await renderWithIntl(<View />);
    for (const text of ['Portfolio', 'Type', 'Accounts', 'Value', '1Y', 'Mixed · DE', '4']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.getByText(/≈/)).toBeTruthy();
    // Status and return have their own places here, so one never hides the other.
    expect(screen.getByText('+0.8%')).toBeTruthy();
  });

  it('shows "–" when a portfolio has no return for the period', async () => {
    await renderWithIntl(<View returns={{ dkb: null }} />);
    expect(screen.getByText('–')).toBeTruthy();
  });

  it('shows a dash for one month of tracking and a percentage for five full years', async () => {
    const full = { ...portfolio, id: 'full', name: 'Full history' };
    const history = (returnFrom: string): ValueHistory => ({
      currency: 'EUR',
      period: '5Y',
      from: '2021-12-02',
      to: '2026-12-02',
      change: {
        amount: '10.00',
        percent: '10.00',
        contributions: null,
        marketAndFx: null,
        capitalMovements: null,
        returnPercent: '10.00',
        returnFrom,
      },
      points: [],
      sections: [],
      complete: true,
      warnings: [],
      warningCodes: [],
    });

    await renderWithIntl(
      <View
        items={[portfolio, full]}
        period="5Y"
        returns={{
          [portfolio.id]: portfolioReturn(portfolio, '5Y', history('2026-11-02')),
          [full.id]: portfolioReturn(full, '5Y', history('2021-12-02')),
        }}
      />,
    );

    expect(screen.getByText('5Y')).toBeTruthy();
    expect(screen.getByText('–')).toBeTruthy();
    expect(screen.getAllByText('+10.0%')).toHaveLength(1);
  });

  it('opens a portfolio from its name', async () => {
    const open = jest.fn();
    await renderWithIntl(<View onPortfolio={open} />);
    await fireEvent.press(screen.getByRole('link', { name: 'DKB' }));
    expect(open).toHaveBeenCalledWith('dkb');
  });

  it('falls back to the phone list in a narrow window', async () => {
    mockWindow.width = 800;
    await renderWithIntl(<View />);
    expect(screen.queryByText('Accounts')).toBeNull();
    expect(screen.getByText('4 accounts · EUR')).toBeTruthy();
  });
});
