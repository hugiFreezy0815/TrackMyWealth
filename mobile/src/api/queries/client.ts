import { AppState, Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';

import { getApiBaseUrl, subscribeApiBaseUrl } from '../client';
import { retryDelay, shouldRetry } from './retry';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: shouldRetry, retryDelay, staleTime: 30_000 },
    mutations: { retry: false },
  },
});

const CHECK_TIMEOUT_MS = 15_000;
const RECHECK_ONLINE_MS = 60_000;
const RECHECK_OFFLINE_MS = 5_000;

/**
 * Online means: the device has a network and the member's own server answers, with any status.
 * NetInfo only says whether there is a network. Its internet check would ask Google, and on
 * Android it reports the system's own validation with every network change (even with
 * `useNativeReachability: false`), so a network that blocks those stayed "offline" (#751).
 */
function watchServer(): () => void {
  let connected: boolean | null = null;
  let run = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abort: AbortController | undefined;

  const cancel = () => {
    run += 1;
    clearTimeout(timer);
    abort?.abort();
  };

  const check = async () => {
    cancel();
    const current = run;
    const controller = new AbortController();
    abort = controller;
    const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
    let reachable: boolean;
    try {
      await fetch(`${getApiBaseUrl()}/actuator/health`, {
        method: 'HEAD',
        cache: 'no-store',
        signal: controller.signal,
      });
      reachable = true;
    } catch {
      reachable = false;
    } finally {
      clearTimeout(timeout);
    }
    // A newer check, a lost network or the end of the watch replaced this one.
    if (current !== run) return;
    onlineManager.setOnline(reachable);
    timer = setTimeout(() => void check(), reachable ? RECHECK_ONLINE_MS : RECHECK_OFFLINE_MS);
  };

  // The system's and Google's checks never run; only "is there a network" is taken from NetInfo.
  NetInfo.configure({ reachabilityShouldRun: () => false, useNativeReachability: false });
  const stopNetInfo = NetInfo.addEventListener((state) => {
    const now = state.isConnected !== false;
    if (!now) {
      connected = false;
      cancel();
      onlineManager.setOnline(false);
      return;
    }
    // Capability updates repeat while connected; a new network, or none answering yet, checks again.
    if (connected !== true || !onlineManager.isOnline()) {
      if (connected === false) onlineManager.setOnline(true);
      connected = true;
      void check();
    }
  });
  const unsubscribe = subscribeApiBaseUrl(() => {
    if (connected !== false) void check();
  });
  return () => {
    unsubscribe();
    stopNetInfo();
    cancel();
  };
}

let started = false;
export function configureQueryEnvironment(): () => void {
  if (started) return () => undefined;
  started = true;
  let unsubscribe: () => void;
  if (Platform.OS === 'web') {
    const onOnline = () => onlineManager.setOnline(true);
    const onOffline = () => onlineManager.setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    onlineManager.setOnline(navigator.onLine);
    unsubscribe = () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  } else {
    unsubscribe = watchServer();
  }
  const appSubscription = AppState.addEventListener('change', (state) => {
    focusManager.setFocused(state === 'active');
  });
  return () => {
    unsubscribe();
    appSubscription.remove();
    started = false;
  };
}
