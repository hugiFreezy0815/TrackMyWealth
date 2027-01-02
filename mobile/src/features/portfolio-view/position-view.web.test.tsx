import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { useAmountsHidden } from '@/features/privacy/amount-visibility';
import { renderWithIntl } from '@/i18n/test-utils';
import type { Position } from './model';
import { PositionView } from './position-view.web';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('@/features/privacy/amount-visibility', () => ({
  useAmountsHidden: jest.fn(() => false),
}));
const mockWindow = { width: 1280, height: 800, scale: 1, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));
jest.mock('@/hooks/use-theme', () => ({
  useTheme: () => ({
    textPrimary: '#0B1C3F',
    textSecondary: '#53627A',
    brandLink: '#006D64',
    borderDefault: '#E1E7EC',
    statusGain: '#007D55',
    statusLoss: '#C42F37',
    statusWarning: '#8F5200',
    statusWarningSubtle: '#FFF4E5',
    statusInfo: '#006EA6',
    statusInfoSubtle: '#E7F4F9',
    bgSubtle: '#ECF1F4',
  }),
}));

const positions: Position[] = [
  {
    securityId: 's-1',
    displayName: 'iShares Core MSCI World',
    isin: 'IE00B4L5Y983',
    quantity: '310.000000',
    price: '98.43',
    priceCurrency: 'EUR',
    value: '30512.55',
    valueInAccountCurrency: '30512.55',
    costBasis: '27439.00',
    costBasisCurrency: 'EUR',
    costBasisInAccountCurrency: null,
    costBasisEstimated: false,
    costBasisSource: 'ORDERS',
    unrealisedGain: '3073.55',
    unrealisedGainPercent: '11.20',
    unrealisedGainCurrency: 'EUR',
    unrealisedGainInAccountCurrency: '3073.55',
    unrealisedGainInAccountCurrencyPercent: '11.20',
    valueStatus: 'CURRENT',
  },
  {
    securityId: 's-2',
    displayName: 'Apple',
    isin: null,
    quantity: '5',
    price: '230.00',
    priceCurrency: 'USD',
    value: '1150.00',
    valueInAccountCurrency: '1061.20',
    costBasis: '900.00',
    costBasisCurrency: null,
    costBasisInAccountCurrency: null,
    costBasisEstimated: false,
    costBasisSource: null,
    unrealisedGain: null,
    unrealisedGainPercent: null,
    unrealisedGainCurrency: null,
    unrealisedGainInAccountCurrency: null,
    unrealisedGainInAccountCurrencyPercent: null,
    valueStatus: 'ESTIMATED',
  },
];

type JsonNode = {
  type: string;
  props: Record<string, unknown>;
  children: (JsonNode | string)[] | null;
};

/** Host elements of one type (RNTL 14 has no UNSAFE_root: walk the rendered JSON). */
function host(type: string): JsonNode[] {
  const found: JsonNode[] = [];
  const walk = (node: unknown): void => {
    if (node == null || typeof node === 'string') return;
    if (Array.isArray(node)) return node.forEach(walk);
    const element = node as JsonNode;
    if (element.type === type) found.push(element);
    element.children?.forEach(walk);
  };
  walk(screen.toJSON());
  return found;
}
const textOf = (node: JsonNode): string =>
  (node.children ?? [])
    .map((child) => (typeof child === 'string' ? child : textOf(child)))
    .join('');

async function renderTable() {
  const onOpen = jest.fn();
  await renderWithIntl(
    <PositionView positions={positions} currency="EUR" accountName="DKB Depot" onOpen={onOpen} />,
  );
  return onOpen;
}

beforeEach(() => {
  mockWindow.width = 1280;
  jest.mocked(useAmountsHidden).mockReturnValue(false);
});

describe('Depot positions on web (ADR 0007, W02/W03)', () => {
  it('is a semantic table with a caption and four column headers', async () => {
    await renderTable();
    expect(host('table')).toHaveLength(1);
    expect(textOf(host('caption')[0])).toBe('Positions in DKB Depot');
    const headers = host('th');
    expect(headers.map((th) => th.props.scope)).toEqual(['col', 'col', 'col', 'col']);
    expect(headers.map(textOf)).toEqual(['Position', 'Units', 'Value', 'Unrealised gain']);
    expect(host('tr')).toHaveLength(3);
  });

  it('shows name + ISIN, units, value and the gain amount with its percentage', async () => {
    await renderTable();
    expect(screen.getByText('IE00B4L5Y983')).toBeTruthy();
    expect(screen.getByText('310')).toBeTruthy();
    expect(screen.getByText("EUR 30'512.55")).toBeTruthy();
    expect(screen.getByText("+EUR 3'073.55")).toBeTruthy();
    expect(screen.getByText('+11.2%')).toBeTruthy();
    // A holding priced in another currency has no gain (FR-PERF-018).
    expect(screen.getByText('Cost basis currency unknown')).toBeTruthy();
    // US-15-15: the first one's cost basis is calculated from its orders.
    expect(screen.getAllByText('Cost basis from orders')).toHaveLength(1);
  });

  it('lets only the Position cell break anywhere, never an amount or a unit count', async () => {
    await renderTable();
    const wraps = host('td').map(
      (td) => (td.props.style as { overflowWrap?: string }).overflowWrap,
    );
    expect(wraps).toEqual(
      ['anywhere', undefined, undefined, undefined].concat([
        'anywhere',
        undefined,
        undefined,
        undefined,
      ]),
    );
  });

  it('opens the depot from the focusable position link', async () => {
    const onOpen = await renderTable();
    await fireEvent.press(screen.getByRole('link', { name: /^iShares Core MSCI World,/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('masks units, values and gains while "Hide amounts" is on', async () => {
    jest.mocked(useAmountsHidden).mockReturnValue(true);
    await renderTable();
    expect(screen.queryByText('310')).toBeNull();
    expect(screen.queryByText('+11.2%')).toBeNull();
    expect(screen.getAllByText('••••').length).toBeGreaterThanOrEqual(6);
  });

  it('falls back to the list below 600 px, where four columns do not fit', async () => {
    mockWindow.width = 390;
    await renderTable();
    expect(host('table')).toHaveLength(0);
    expect(screen.getByText('310 units · IE00B4L5Y983')).toBeTruthy();
  });
});

it('shows the Investments cost-basis column and uses the snapshot date for a stale price', async () => {
  await renderWithIntl(
    <PositionView
      positions={[{ ...positions[0], valueStatus: 'STALE' }]}
      currency="EUR"
      accountName="DKB Depot"
      investments={{ asOf: '2026-11-21' }}
    />,
  );
  expect(host('th').map(textOf)).toEqual([
    'Security',
    'Units',
    'Cost basis',
    'Value',
    'Unrealised gain',
  ]);
  expect(screen.getByText("EUR 27'439.00")).toBeOnTheScreen();
  expect(screen.getByText('Price from 21 Nov 2026')).toBeOnTheScreen();
});

it('makes each Investments column sortable and announces the active sort direction', async () => {
  const onSort = jest.fn();
  await renderWithIntl(
    <PositionView
      positions={positions}
      currency="EUR"
      accountName="DKB Depot"
      investments={{
        asOf: '2026-11-21',
        sort: { key: 'value', direction: 'descending' },
        onSort,
      }}
    />,
  );
  expect(host('th').map((th) => th.props['aria-sort'])).toEqual([
    undefined,
    undefined,
    undefined,
    'descending',
    undefined,
  ]);
  expect(host('button').map((button) => textOf(button).trim())).toEqual([
    'Security',
    'Units',
    'Cost basis',
    'Value',
    'Unrealised gain',
  ]);
  await fireEvent(screen.getByText('Cost basis'), 'click');
  expect(onSort).toHaveBeenCalledWith('costBasis');
});

it('shows "–" in an Investments gain cell that has neither a gain nor a note', async () => {
  await renderWithIntl(
    <PositionView
      positions={[{ ...positions[1], costBasisCurrency: 'USD', valueStatus: 'UNKNOWN' }]}
      currency="EUR"
      accountName="DKB Depot"
      investments={{ asOf: '2026-11-21' }}
    />,
  );
  const gainCell = host('td')[4];
  expect(textOf(gainCell).trim()).toBe('–');
});

describe('the depot page table (W03)', () => {
  const renderDepot = () =>
    renderWithIntl(
      <PositionView
        positions={positions}
        currency="EUR"
        accountName="DKB Depot"
        depotPage={{
          asOf: '2026-09-30',
          cash: [
            { currency: 'EUR', amount: '2065.65' },
            { currency: 'USD', amount: '10.00' },
          ],
        }}
      />,
    );

  const layout = (width: number) =>
    fireEvent(screen.getByTestId('depot-positions'), 'layout', {
      nativeEvent: { layout: { width, height: 400, x: 0, y: 0 } },
    });

  it('adds price and cost columns and one row per cash currency', async () => {
    await renderDepot();
    await layout(952);
    expect(host('th').map(textOf)).toEqual([
      'Position',
      'Units',
      'Price',
      'Value',
      'Cost basis',
      'Unrealised gain',
    ]);
    const cash = host('tr').slice(-2).map(textOf);
    expect(cash[0]).toMatch(/EUR\s2'065\.65/);
    expect(cash[1]).toMatch(/USD\s10\.00/);
    for (const row of host('tr').slice(1)) {
      expect(row.children).toHaveLength(6);
    }
  });

  it('moves the price into the Position cell where six columns do not fit', async () => {
    await renderDepot();
    await layout(728);
    expect(host('th').map(textOf)).not.toContain('Price');
    expect(textOf(host('td')[0])).toContain('Price');
    expect(host('tr').at(-1)?.children).toHaveLength(5);
  });

  it('is a list in the room an open transaction leaves, whatever the window width', async () => {
    await renderDepot();
    await layout(528);
    expect(host('table')).toHaveLength(0);
    expect(screen.getByText('310 units · IE00B4L5Y983')).toBeTruthy();
  });

  it('says the same about a missing gain as it shows', async () => {
    await renderWithIntl(
      <PositionView
        positions={[{ ...positions[1], costBasis: null }]}
        currency="EUR"
        accountName="DKB Depot"
        depotPage={{ asOf: '2026-09-30', cash: [] }}
      />,
    );
    expect(screen.getByText('No cost basis yet')).toBeTruthy();
    expect(screen.getByLabelText(/^Apple,.*, No cost basis yet$/)).toBeTruthy();
  });

  it('colours a gain amount by its sign, but not while amounts are hidden', async () => {
    const colorOf = (node: { props: { style?: unknown } }) =>
      (StyleSheet.flatten(node.props.style as object) as { color: string }).color;
    await renderDepot();
    const shown = colorOf(screen.getByText("+EUR 3'073.55"));
    expect(shown).not.toBe(colorOf(screen.getByText("EUR 2'065.65")));
    jest.mocked(useAmountsHidden).mockReturnValue(true);
    await renderDepot();
    expect(screen.getAllByText('••••').map(colorOf)).not.toContain(shown);
  });
});

it('scrolls a framed table sideways inside its card instead of cutting off columns', async () => {
  await renderWithIntl(
    <PositionView
      positions={positions}
      currency="EUR"
      accountName="DKB Depot"
      investments={{ asOf: '2026-11-21' }}
    />,
  );
  const [scroller] = host('div').filter(
    ({ props }) => props['data-testid'] === 'positions-table-scroller',
  );
  expect(scroller.props.style).toEqual({ overflowX: 'auto' });
  expect(scroller.children?.map((child) => (child as JsonNode).type)).toEqual(['table']);
});

describe('the Investments gain (#754)', () => {
  const props = {
    positions: [positions[0]],
    currency: 'EUR',
    accountName: 'DKB Depot',
    investments: { asOf: '2026-11-21' },
  };
  afterEach(() => {
    mockWindow.width = 1280;
    mockWindow.fontScale = 1;
  });

  it('draws the W16 table gain without the arrow', async () => {
    await renderWithIntl(<PositionView {...props} />);
    expect(textOf(host('td')[4])).toContain('+11.2%');
    expect(screen.queryByTestId('icon-arrow-up-right', { includeHiddenElements: true })).toBeNull();
  });

  it('draws the M28 row gain with the arrow and leaves the depot to the list heading', async () => {
    mockWindow.width = 390;
    await renderWithIntl(<PositionView {...props} />);
    expect(screen.getByTestId('icon-arrow-up-right', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('iShares Core MSCI World').props.numberOfLines).toBe(2);
    expect(screen.queryByText('DKB Depot')).toBeNull();
  });

  it('puts the figures on their own line with large text, so the ISIN never breaks mid-word', async () => {
    mockWindow.width = 390;
    await renderWithIntl(<PositionView {...props} />);
    expect(StyleSheet.flatten(screen.getByTestId('position-figures').props.style).width).toBe(
      undefined,
    );
    mockWindow.fontScale = 2;
    await screen.unmount();
    await renderWithIntl(<PositionView {...props} />);
    expect(StyleSheet.flatten(screen.getByTestId('position-figures').props.style).width).toBe(
      '100%',
    );
  });
});

describe('an outdated position outside Investments (#872)', () => {
  const stale: Position[] = [{ ...positions[0], valueStatus: 'STALE' }];
  const summary = { onOpen: jest.fn() };
  const detail = { positionHref: () => '/' as const };

  afterEach(() => {
    mockWindow.width = 1280;
  });

  it.each([
    ['Portfolio View list', 390, summary],
    ['Account detail list', 390, detail],
    ['Portfolio View table', 1280, summary],
    ['depot page list', 390, { depotPage: { asOf: '2026-10-30', cash: [] } }],
  ])('shows and says the statement date: %s', async (_name, width, props) => {
    mockWindow.width = width;
    await renderWithIntl(
      <PositionView
        asOf="2026-10-30"
        currency="EUR"
        accountName="DKB Depot"
        {...props}
        positions={stale}
      />,
    );
    expect(screen.getByText('Price from 30 Oct 2026')).toBeTruthy();
    expect(
      screen.getByLabelText(/^iShares Core MSCI World, .*Price from 30 Oct 2026/),
    ).toBeTruthy();
  });

  it('says that the price is outdated when the statement date is unknown', async () => {
    mockWindow.width = 390;
    await renderWithIntl(
      <PositionView currency="EUR" accountName="DKB Depot" {...summary} positions={stale} />,
    );
    expect(screen.getByLabelText(/^iShares Core MSCI World, .*Price outdated/)).toBeTruthy();
  });

  it('adds no status to a current position', async () => {
    mockWindow.width = 390;
    await renderWithIntl(
      <PositionView
        currency="EUR"
        accountName="DKB Depot"
        {...summary}
        asOf="2026-10-30"
        positions={[positions[0]]}
      />,
    );
    expect(screen.getByLabelText(/^iShares Core MSCI World/)).toBeTruthy();
    expect(screen.queryByLabelText(/Price from|Price outdated/)).toBeNull();
  });
});

describe('Weight column of the depot page (#873, W03)', () => {
  const page = (weights?: ReadonlyMap<string, string | null>) => (
    <PositionView
      positions={positions}
      currency="EUR"
      accountName="Yuh Depot"
      depotPage={{ asOf: null, cash: [{ currency: 'EUR', amount: '10.00' }], weights }}
    />
  );

  const layout = (width: number) =>
    fireEvent(screen.getByTestId('depot-positions'), 'layout', {
      nativeEvent: { layout: { width, height: 400, x: 0, y: 0 } },
    });
  const headers = () => host('th').map(textOf);

  it.each([
    [1112, ['Price', 'Weight']],
    [952, ['Weight']],
    [728, []],
  ])('fits the table into %i px: weights give way before the table does', async (width, shown) => {
    await renderWithIntl(page(new Map([['s-1', '96.64']])));
    await layout(width);
    expect(headers().filter((name) => name === 'Price' || name === 'Weight')).toEqual(shown);
    expect(headers()).toContain('Cost basis');
  });

  it('shows the server share, also while amounts are hidden, and a dash without one', async () => {
    jest.mocked(useAmountsHidden).mockReturnValue(true);
    await renderWithIntl(page(new Map([['s-1', '96.64']])));
    await layout(1112);
    expect(textOf(host('th').at(-1)!)).toBe('Weight');
    const [first, second, cash] = host('tr').slice(1);
    const last = (row: JsonNode) => textOf(row.children!.at(-1) as JsonNode);
    expect(last(first)).toBe('96.6%');
    expect(last(second)).toBe('–');
    expect(last(cash)).toBe('');
    // Every row fills every column.
    expect(new Set(host('tr').map((row) => row.children!.length)).size).toBe(1);
  });

  it('has no column before the shares arrive', async () => {
    await renderWithIntl(page());
    await layout(1112);
    expect(headers()).not.toContain('Weight');
  });
});
