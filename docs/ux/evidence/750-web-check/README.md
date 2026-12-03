# #750 web and native check: shared components

Run on 2026-12-03 with synthetic demo data (`scripts/seed_demo.py`).

## Web (Chrome)

`node check.mjs <folder with demo.json> <en|de> <light|dark> "" <widths>`, run from a folder with
`playwright` and `axe-core` installed. It opens 14 pages per width.

| Run | Widths | axe WCAG 2.1 AA | Horizontal overflow |
|---|---|---|---|
| English, light | 320, 390, 1440 | No findings | None |
| German, light | 320, 390, 1440 | No findings | None |
| German, dark | 320, 390, 720 (1440 at 200 % zoom), 1440 | No findings | None |

Expo's own development toast is excluded. The German runs came before the last change, which moves
the header buttons and limits the main figure at large system text only. The one failed request (422
on a card's statement) is the API's answer for a card without a statement day.

Beside the Figma frames: `m05-portfolio-390.png`, `m25r-account-390.png`,
`w16-investments-1440.png`. Only the shared components are meant to match here; the layout of each
screen is #745 and #752–#756. Gallery: `gallery-390-light.png`, `gallery-390-dark.png`.

## Native (release builds, English)

iPhone 17 simulator (iOS 27.2) and Pixel 10 Pro emulator (Android 17): `ios-*.png`, `android-*.png`.
Android blocks screenshots while signed in, so the Android test build had that protection switched
off. The app keeps it.

| Checklist (`docs/ux/04-platform-guidelines.md`) | iOS | Android |
|---|---|---|
| Touch targets 44 pt / 48 dp (buttons, chips) | Pass | Pass |
| Text size (iOS accessibility-large, Android 200 %) | Pass for shared components | Pass for shared components |
| Safe areas | Pass | Pass |
| Dark mode | Pass | Pass, after the status bar fix |
| Keyboard, system back, reduced motion | Not checked, #751 | Not checked, #751 |

Found and fixed: white status bar icons on light screens (Android), titles and amounts breaking
inside a word or number at large text.

Left for the screen issues: at large text the portfolio tabs (#745) and position names (#754) are
shortened with "…".

iOS showed "You are offline" with the server reachable, the simulator problem known from #494.
