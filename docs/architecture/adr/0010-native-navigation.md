# ADR 0010: Native navigation for iOS and Android

## Status

Accepted. Native stack from the first pass of
[#751](https://github.com/hugiFreezy0815/TrackMyWealth/issues/751); native tabs chosen after the
tab trial (2026-12-07).

## Stack

The native shell uses the Expo Router stack so a pushed detail screen can return to its original
screen with that screen still mounted. Add and import routes use a modal on iOS and a fullscreen
modal on Android. Import route removal waits for the existing discard flow. The shell gates the
stack's rendered content while sign-in identity verification and first-run setup run, so the
navigator retains the incoming deep link. Web keeps its current navigator and URLs.

## Tab trial

Trial the SDK 58 native tabs on both platforms. Use the same public route URLs and preserve the
member's source history, especially when opening an account from Investments or a portfolio.
Check the required Overview selection on account routes, role-specific destinations, and that add
and import modals cover the entire tab bar. Compare the system bar and label scaling with the
approved boards in [the platform guidelines](../../ux/04-platform-guidelines.md).

If native tabs cannot meet these criteria within the trial, use Expo Router's JavaScript tabs.

## Decision

Use `expo-router/native-tabs` (Expo Router 58.0.33) on iOS and Android. It draws the system tab
bar of each platform, which is what the boards show: the floating bar on iOS 26 (`229:174`) and
the Material navigation bar with a pill behind the selected tab on Android (`229:439`). Each tab
keeps its own history, as in other apps on the phone.

### Trial result (2026-12-07)

Checked with Release builds on the iPhone 17 simulator (iOS 26) and the Pixel 10 Pro emulator.

| Criterion | iOS | Android |
| --- | --- | --- |
| System bar as on the boards | Floating glass bar (`229:174`) | Material bar with pill (`229:439`) |
| Account opened from Investments keeps Investments, Back returns there | Header Back and edge swipe | Header `←` and system Back |
| A tab keeps its open screen when switching tabs | Yes | Yes |
| Add and import forms cover the tab bar | Page sheet | Full screen |
| Settings opens inside More | Yes | Yes, Back returns to More |
| Dark mode, largest accessibility text | Bar labels keep the system size; the back header puts the title below its buttons | Bar labels grow with the font scale and fit at 2× |
| Role-specific tabs | Jest (`app-shell.test.tsx`) | Jest |

Not yet checked on a physical phone; the device checklist is in the pull request.

### Route structure

```
src/app/
  _layout.tsx                 root: providers, app shell with the root stack
  (tabs)/_layout.tsx          native tabs; on the web a plain navigator
  (tabs)/(overview,investments,more,reference-data)/
    _layout.tsx               one stack per tab, anchored at the tab's root screen
    overview.tsx, investments.tsx, more.tsx, settings.tsx, reference-data.tsx
    overview/[portfolioId].tsx
    accounts/[accountId]/index.tsx, accounts/[accountId]/transactions/[transactionId].tsx
  imports/new.tsx, portfolios/...   forms: modals in the root stack, above the tab bar
  +native-intent.tsx          links from outside the app open in the right tab
```

The array group gives every tab its own copy of the detail screens. An account opened from
Investments is pushed in the Investments stack, and Back returns there.

### Tab-qualified links

An Expo Router URL without its group always resolves to the first group, so `/investments` or
`/accounts/1` would open in the Overview tab. On native, every link names its tab group:

- `useAppRouter()` and `tabHref()` in `features/shell/tab-routes.ts` qualify hrefs: tab roots go to
  their own tab (Settings to More), detail screens to the tab they are opened from, or to Overview
  when opened outside Overview and Investments (a form, a deep link).
- `+native-intent.tsx` does the same for links from outside the app.

The web keeps its plain URLs and its sidebar or bottom row of links. Its layouts in `(tabs)` are
plain navigators without anchors, so a link opens without a page below it, as before.

### Consequences

- **Selected tab (PO 2026-12-07):** on native a detail screen keeps the tab it was opened from. An
  account opened from Investments shows Investments as selected. This replaces the earlier rule
  that account screens keep Overview selected (#751 N4). Deep links and screens opened from a form
  open in Overview. On the web Overview stays current on detail URLs.
- **Administrator:** the tabs are Reference data and More. A member's link to Reference data opens
  Overview.
- **Deep links:** a tab stack is anchored at its root screen, so Back from a deep-linked account goes
  to Overview. A deep-linked transaction goes back to its account.
- **Toast:** the system bar draws over the tab screens, so the shell raises the toast by
  `SYSTEM_TAB_BAR_HEIGHT` plus the bottom safe area.
- **Tab icons** are PNGs rendered from the app's icon set by `mobile/scripts/tab-icons.mjs`, drawn
  as templates in the tab colours.
- **Tests:** `inTabs()` in `features/shell/route-test-utils.tsx` places a test's routes in this
  structure. The test renderer mounts every tab's root screen, so a test renders one real screen per
  run.

### Why not JavaScript tabs

They need the same route structure and tab-qualified links, and they would draw a bar that only
imitates the system bars of the boards.
