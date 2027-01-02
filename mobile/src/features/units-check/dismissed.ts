import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * × on the "Check your units" card hides it for this statement, on this device only. The next
 * statement is another snapshot, so the card comes back. One entry per depot, so it never grows.
 */
export const dismissedKey = (accountId: string) => 'tmw.units-check-dismissed.' + accountId;

const listeners = new Set<() => void>();
let dismissed: Readonly<Record<string, string | null | undefined>> = {};

function update(accountId: string, snapshotId: string | null) {
  dismissed = { ...dismissed, [accountId]: snapshotId };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

async function restore(accountId: string) {
  const key = dismissedKey(accountId);
  let saved: string | null = null;
  try {
    saved =
      Platform.OS === 'web'
        ? (globalThis.localStorage?.getItem(key) ?? null)
        : await SecureStore.getItemAsync(key);
  } catch {
    // Without storage the card shows again: better than hiding an open check.
  }
  // A tap on × while the read was pending wins.
  if (dismissed[accountId] === undefined) update(accountId, saved);
}

export async function dismissUnitsCheck(accountId: string, snapshotId: string): Promise<void> {
  update(accountId, snapshotId);
  try {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(dismissedKey(accountId), snapshotId);
    } else await SecureStore.setItemAsync(dismissedKey(accountId), snapshotId);
  } catch {
    // The choice holds for this session.
  }
}

/** The dismissed snapshot per depot: null for none, undefined while the device is being read. */
export function useDismissedUnitsChecks(accountIds: readonly string[]) {
  const key = accountIds.join(' ');
  useEffect(() => {
    for (const accountId of key.split(' ')) {
      if (accountId && dismissed[accountId] === undefined) void restore(accountId);
    }
  }, [key]);
  return useSyncExternalStore(
    subscribe,
    () => dismissed,
    () => dismissed,
  );
}

/** Test support: forget the in-memory state. */
export function resetDismissedForTests() {
  dismissed = {};
}
