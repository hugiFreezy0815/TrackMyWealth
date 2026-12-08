// Route tests live outside src/app: Expo Router would treat a test file there as a route.
import { screen, waitFor } from '@testing-library/react-native';

import AddAccountRoute from '@/app/portfolios/[portfolioId]/accounts/new';
import { showToast } from '@/features/shell/toast';
import en from '@/i18n/en.json';
import { renderWithIntl } from '@/i18n/test-utils';

import { problem } from './test-fixtures';
import { usePortfolio } from './use-create';

const mockReplace = jest.fn();
const mockDismissTo = jest.fn();
const mockBack = jest.fn();
let mockFocused = true;
let mockRoutes = [{ name: 'portfolios/[portfolioId]/accounts/new' }];
jest.mock('@/global.css', () => ({}));
jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    dismissTo: mockDismissTo,
    back: mockBack,
    canGoBack: () => true,
  }),
  useSegments: () => ['portfolios', '[portfolioId]', 'accounts', 'new'],
  useIsFocused: () => mockFocused,
  useNavigation: () => ({ getState: () => ({ routes: mockRoutes }) }),
  usePreventRemove: () => () => undefined,
  useLocalSearchParams: () => ({ portfolioId: 'p-gone' }),
}));
jest.mock('@/features/shell/screen', () => ({
  ShellScreen: function ShellScreen({ children }: { children: React.ReactNode }) {
    return children;
  },
}));
jest.mock('@/features/shell/toast', () => ({ showToast: jest.fn(), ToastHost: () => null }));
jest.mock('./use-create', () => ({ usePortfolio: jest.fn() }));

function portfolioQuery(state: Record<string, unknown>) {
  return {
    isPending: false,
    isError: false,
    data: undefined,
    refetch: jest.fn(),
    ...state,
  } as never;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = true;
  mockRoutes = [{ name: 'portfolios/[portfolioId]/accounts/new' }];
});

describe('Add account route (#491)', () => {
  it('returns to the overview with a toast when the portfolio no longer exists', async () => {
    jest
      .mocked(usePortfolio)
      .mockReturnValue(portfolioQuery({ isError: true, error: problem(404, 'NOT_FOUND') }));
    await renderWithIntl(<AddAccountRoute />);
    await waitFor(() => expect(mockDismissTo).toHaveBeenCalledWith('/(tabs)/(overview)/overview'));
    expect(showToast).toHaveBeenCalledWith('addAccount.portfolioGone');
    expect(screen.queryByText(en['problem.NOT_FOUND'])).toBeNull();
  });

  it('returns to the import below it instead of hiding the overview behind its sheet', async () => {
    mockRoutes = [{ name: 'imports/new' }, ...mockRoutes];
    jest
      .mocked(usePortfolio)
      .mockReturnValue(portfolioQuery({ isError: true, error: problem(404, 'NOT_FOUND') }));
    await renderWithIntl(<AddAccountRoute />);
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(mockDismissTo).not.toHaveBeenCalled();
  });

  it('does not navigate from below another screen', async () => {
    mockFocused = false;
    jest
      .mocked(usePortfolio)
      .mockReturnValue(portfolioQuery({ isError: true, error: problem(404, 'NOT_FOUND') }));
    await renderWithIntl(<AddAccountRoute />);
    expect(showToast).not.toHaveBeenCalled();
    expect(mockDismissTo).not.toHaveBeenCalled();
  });

  it('offers a retry for other load failures and stays', async () => {
    jest
      .mocked(usePortfolio)
      .mockReturnValue(portfolioQuery({ isError: true, error: problem(500, 'INTERNAL') }));
    await renderWithIntl(<AddAccountRoute />);
    expect(screen.getByText(en['problem.INTERNAL'])).toBeTruthy();
    expect(screen.getByRole('button', { name: en['error.retry'] })).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockDismissTo).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });
});
