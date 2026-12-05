import { AppState, type AppStateStatus } from 'react-native';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';

import { getApiBaseUrl, setApiBaseUrl } from '../client';
import { configureQueryEnvironment } from './client';

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { addEventListener: jest.fn(), configure: jest.fn() },
}));
const mockedAddEventListener = jest.mocked(NetInfo.addEventListener);

type Answer = { resolve: () => void; reject: () => void; url: string };

describe('query environment (iOS/Android)', () => {
  let answers: Answer[];
  let listener: (state: NetInfoState) => void;
  let unsubscribeNetInfo: jest.Mock;
  const originalFetch = global.fetch;

  let appStateListeners: ((state: AppStateStatus) => void)[];
  const network = (
    isConnected: boolean | null,
    isInternetReachable: boolean | null = null,
    type = 'wifi',
    ipAddress = '192.168.1.20',
  ) => listener({ isConnected, isInternetReachable, type, details: { ipAddress } } as NetInfoState);
  const appState = (state: AppStateStatus) => appStateListeners.forEach((item) => item(state));
  // Lets the awaited fetch settle and the watch apply its answer.
  const settle = async () => {
    for (let i = 0; i < 3; i += 1) await Promise.resolve();
  };
  const answer = async (ok: boolean) => {
    const pending = answers.shift();
    if (!pending) throw new Error('no server check is running');
    if (ok) pending.resolve();
    else pending.reject();
    await settle();
  };

  beforeEach(() => {
    jest.useFakeTimers();
    answers = [];
    unsubscribeNetInfo = jest.fn();
    listener = () => undefined;
    appStateListeners = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, callback) => {
      appStateListeners.push(callback);
      return {
        remove: () => {
          appStateListeners = appStateListeners.filter((item) => item !== callback);
        },
      } as ReturnType<typeof AppState.addEventListener>;
    });
    mockedAddEventListener.mockImplementation((callback) => {
      listener = callback;
      return unsubscribeNetInfo;
    });
    global.fetch = jest.fn(
      (url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((resolve, reject) => {
          const entry: Answer = {
            url: String(url),
            resolve: () => resolve({ status: 503 } as Response),
            reject: () => reject(new TypeError('Network request failed')),
          };
          init?.signal?.addEventListener('abort', () => {
            answers = answers.filter((item) => item !== entry);
            reject(new Error('aborted'));
          });
          answers.push(entry);
        }),
    ) as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
    onlineManager.setOnline(true);
    // Only these mocks: resetAllMocks would also strip jest-expo's AppState mock.
    mockedAddEventListener.mockReset();
    jest.mocked(NetInfo.configure).mockClear();
    jest.mocked(AppState.addEventListener).mockRestore();
  });

  it('never runs the system or Google internet check', () => {
    const stop = configureQueryEnvironment();
    expect(NetInfo.configure).toHaveBeenCalledTimes(1);
    const [options] = jest.mocked(NetInfo.configure).mock.calls[0];
    expect(options.reachabilityShouldRun?.()).toBe(false);
    expect(options.useNativeReachability).toBe(false);
    stop();
  });

  it('is online when its own server answers with any status, and offline without a network', async () => {
    const stop = configureQueryEnvironment();
    network(true);
    expect(answers.map((item) => item.url)).toEqual([`${getApiBaseUrl()}/actuator/health`]);
    await answer(true);
    expect(onlineManager.isOnline()).toBe(true);

    network(false);
    expect(onlineManager.isOnline()).toBe(false);
    expect(answers).toHaveLength(0);

    stop();
    expect(unsubscribeNetInfo).toHaveBeenCalledTimes(1);
  });

  it('ignores the system saying the network has no internet while the server answers', async () => {
    const stop = configureQueryEnvironment();
    network(true, false);
    await answer(true);
    // Android repeats its own verdict with every capability change (#751).
    network(true, false);
    network(true, false);
    expect(onlineManager.isOnline()).toBe(true);
    expect(answers).toHaveLength(0);
    stop();
  });

  it('goes offline while the server does not answer and back online once it does', async () => {
    const stop = configureQueryEnvironment();
    network(true);
    await answer(false);
    expect(onlineManager.isOnline()).toBe(false);

    jest.advanceTimersByTime(5_000);
    await answer(false);
    expect(onlineManager.isOnline()).toBe(false);

    jest.advanceTimersByTime(5_000);
    await answer(true);
    expect(onlineManager.isOnline()).toBe(true);

    // Then it checks again only after a minute.
    jest.advanceTimersByTime(59_000);
    expect(answers).toHaveLength(0);
    jest.advanceTimersByTime(1_000);
    expect(answers).toHaveLength(1);
    stop();
    expect(answers).toHaveLength(0);
  });

  it('checks at once when the network comes back, and stays offline until the server answers', async () => {
    const stop = configureQueryEnvironment();
    network(true);
    await answer(true);
    network(false);
    network(true);
    // A network that blocks the server must not let paused queries fire first.
    expect(onlineManager.isOnline()).toBe(false);
    expect(answers).toHaveLength(1);
    await answer(false);
    expect(onlineManager.isOnline()).toBe(false);
    jest.advanceTimersByTime(5_000);
    await answer(true);
    expect(onlineManager.isOnline()).toBe(true);
    stop();
  });

  it('lets a running check and its retry delay finish while the same network repeats itself', async () => {
    const stop = configureQueryEnvironment();
    network(true);
    await answer(false);
    expect(onlineManager.isOnline()).toBe(false);

    // Android repeats capability updates every few seconds (#751).
    network(true, false);
    network(true, true);
    expect(answers).toHaveLength(0);
    jest.advanceTimersByTime(5_000);
    expect(answers).toHaveLength(1);
    const running = answers[0];
    network(true, false);
    expect(answers).toEqual([running]);
    await answer(true);
    expect(onlineManager.isOnline()).toBe(true);
    stop();
  });

  it('checks again when the device moves to another network without losing the connection', async () => {
    const stop = configureQueryEnvironment();
    network(true);
    await answer(true);

    network(true, null, 'cellular', '');
    expect(answers).toHaveLength(1);
    await answer(false);
    expect(onlineManager.isOnline()).toBe(false);

    network(true, null, 'wifi', '192.168.1.20');
    await answer(true);
    // Another Wi-Fi: same type, other address.
    network(true, null, 'wifi', '10.0.0.7');
    expect(answers).toHaveLength(1);
    await answer(false);
    expect(onlineManager.isOnline()).toBe(false);
    stop();
  });

  it('does not ask the server in the background and asks at once back in the foreground', async () => {
    const stop = configureQueryEnvironment();
    network(true);
    await answer(false);

    appState('background');
    jest.advanceTimersByTime(60_000);
    expect(answers).toHaveLength(0);
    // A new network in the background waits for the foreground too.
    network(true, null, 'cellular', '');
    expect(answers).toHaveLength(0);
    appState('inactive');
    expect(answers).toHaveLength(0);

    appState('active');
    expect(answers).toHaveLength(1);
    await answer(true);
    expect(onlineManager.isOnline()).toBe(true);
    // Already active: no extra check.
    appState('active');
    expect(answers).toHaveLength(0);
    stop();
    expect(appStateListeners).toHaveLength(0);
  });

  it('drops a check that a newer one replaced', async () => {
    const stop = configureQueryEnvironment();
    network(true);
    const first = answers[0];
    network(false);
    network(true);
    first.resolve();
    await settle();
    expect(onlineManager.isOnline()).toBe(false);
    await answer(true);
    expect(onlineManager.isOnline()).toBe(true);
    stop();
  });

  it('gives up on a server that does not answer within 15 seconds', async () => {
    const stop = configureQueryEnvironment();
    network(true);
    jest.advanceTimersByTime(15_000);
    await settle();
    expect(onlineManager.isOnline()).toBe(false);
    stop();
  });

  it('asks the new server once the address changes', async () => {
    const initial = getApiBaseUrl();
    const stop = configureQueryEnvironment();
    network(true);
    await answer(true);

    setApiBaseUrl('https://wealth.example.com');
    expect(answers.map((item) => item.url)).toEqual(['https://wealth.example.com/actuator/health']);
    await answer(false);
    expect(onlineManager.isOnline()).toBe(false);

    stop();
    setApiBaseUrl(initial);
    expect(answers).toHaveLength(0);
  });

  it('subscribes once even when the root layout mounts twice', () => {
    const stopFirst = configureQueryEnvironment();
    const stopSecond = configureQueryEnvironment();
    expect(mockedAddEventListener).toHaveBeenCalledTimes(1);
    stopSecond();
    stopFirst();
  });
});
