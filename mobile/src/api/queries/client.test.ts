import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';

import { getApiBaseUrl, setApiBaseUrl } from '../client';
import { configureQueryEnvironment } from './client';

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(), configure: jest.fn() },
}));
const mockedAddEventListener = jest.mocked(NetInfo.addEventListener);

describe('query environment (iOS/Android)', () => {
  afterEach(() => {
    onlineManager.setOnline(true);
    // Only this mock: resetAllMocks would also strip jest-expo's AppState mock.
    mockedAddEventListener.mockReset();
  });

  it('pauses queries while NetInfo reports no internet and resumes when it is back', () => {
    const unsubscribeNetInfo = jest.fn();
    let listener: (state: NetInfoState) => void = () => undefined;
    mockedAddEventListener.mockImplementation((callback) => {
      listener = callback;
      return unsubscribeNetInfo;
    });

    const stop = configureQueryEnvironment();
    listener({ isConnected: true, isInternetReachable: false } as NetInfoState);
    expect(onlineManager.isOnline()).toBe(false);
    listener({ isConnected: false, isInternetReachable: null } as NetInfoState);
    expect(onlineManager.isOnline()).toBe(false);
    listener({ isConnected: true, isInternetReachable: null } as NetInfoState);
    expect(onlineManager.isOnline()).toBe(true);

    stop();
    expect(unsubscribeNetInfo).toHaveBeenCalledTimes(1);
  });

  it('asks the configured server whether it is reachable, also after the address changes', async () => {
    const initial = getApiBaseUrl();
    const unsubscribeFirst = jest.fn();
    mockedAddEventListener.mockReturnValueOnce(unsubscribeFirst).mockReturnValue(jest.fn());
    const configure = jest.mocked(NetInfo.configure);
    configure.mockClear();

    const stop = configureQueryEnvironment();
    setApiBaseUrl('https://wealth.example.com');

    expect(configure.mock.calls.map(([options]) => options.reachabilityUrl)).toEqual([
      `${initial}/actuator/health`,
      'https://wealth.example.com/actuator/health',
    ]);
    // Any answer counts, and the system's own internet check does not.
    const options = configure.mock.calls[1][0];
    expect(await options.reachabilityTest?.({ status: 503 } as Response)).toBe(true);
    expect(options.useNativeReachability).toBe(false);
    expect(unsubscribeFirst).toHaveBeenCalledTimes(1);
    expect(mockedAddEventListener).toHaveBeenCalledTimes(2);

    stop();
    setApiBaseUrl(initial);
    expect(configure).toHaveBeenCalledTimes(2);
  });

  it('subscribes once even when the root layout mounts twice', () => {
    mockedAddEventListener.mockReturnValue(jest.fn());
    const stopFirst = configureQueryEnvironment();
    const stopSecond = configureQueryEnvironment();
    expect(mockedAddEventListener).toHaveBeenCalledTimes(1);
    stopSecond();
    stopFirst();
  });
});
