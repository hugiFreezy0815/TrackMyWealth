import type { Href, useRouter } from 'expo-router';
import { Platform } from 'react-native';

type Router = ReturnType<typeof useRouter>;

/** Closes a screen: native returns to the screen that opened it; web keeps its fixed target. */
export function leaveScreen(router: Router, fallback: Href = '/overview') {
  if (Platform.OS !== 'web' && router.canGoBack()) router.back();
  else router.replace(fallback);
}

/** Goes to a screen that may already be open below, so native never stacks a second copy. */
export function returnTo(router: Router, href: Href) {
  if (Platform.OS === 'web') router.replace(href);
  else router.dismissTo(href);
}

/** Native: one screen is left, `home`. Nothing of the earlier history stays mounted below it. */
export function resetTo(router: Router, home: Href) {
  if (Platform.OS === 'web') {
    router.replace(home);
    return;
  }
  if (router.canDismiss()) router.dismissAll();
  router.replace(home);
}

/** Native tab press: the stack is always the home tab, with at most the chosen tab above it. */
export function openTab(router: Router, pathname: string, href: Href, home: Href) {
  if (Platform.OS === 'web' || pathname === href) {
    router.navigate(href);
    return;
  }
  if (router.canDismiss()) router.dismissAll();
  // Keeps an open home tab, and replaces a deep-linked first screen.
  router.dismissTo(home);
  if (href !== home) router.push(href);
}
