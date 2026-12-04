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

/**
 * Online means: the member's own server answers, with any status. NetInfo would otherwise ask
 * Google (and Android its own check), so a network that blocks those showed the app as offline.
 */
function watchServer(): () => void {
  let stop: () => void = () => undefined;
  const watch = () => {
    // `configure` drops existing listeners, so a new server address subscribes again.
    stop();
    NetInfo.configure({
      reachabilityUrl: `${getApiBaseUrl()}/actuator/health`,
      reachabilityTest: async () => true,
      useNativeReachability: false,
    });
    stop = NetInfo.addEventListener((state) =>
      onlineManager.setOnline(Boolean(state.isConnected) && state.isInternetReachable !== false),
    );
  };
  watch();
  const unsubscribe = subscribeApiBaseUrl(watch);
  return () => {
    unsubscribe();
    stop();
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
