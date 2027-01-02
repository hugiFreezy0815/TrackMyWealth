# #689: Data checks (S15), Reconcile (M15) and the units check (M36)

## Part 1: Data checks and Reconcile

Checked on 2026-12-29. All data is synthetic (`data.mjs`).

| Check | Result |
|---|---|
| Web, EN + DE, light + dark, 320 / 390 / 720 / 1100 / 1440 px: Overview banner, Data checks, Reconcile, Reconcile with the refused empty reason, Import, Investments (`checks-web.mjs`) | 120 of 120 passed: no axe WCAG 2.1 AA finding, no horizontal overflow |
| Next to the Figma frames | `phone-m35-m15-vs-app.png`, `web-w18-vs-app.png`; the differences are listed in [data-checks.md](../../screens/data-checks.md#differences-from-figma) |
| Android release build, Pixel 10 Pro emulator (API 37), EN: banner → list → Reconcile → back → dismiss with a reason → list without the check (`flow-native.yaml`) | Passed in dark mode at 1.5 text size (`android-dark-large-text.png`) |
| iOS release build, iPhone 18 Pro simulator (iOS 27.2), EN, 2026-12-30: the same flow (`flow-native.yaml`) | Passed in light mode, and in dark mode with larger text (`xxxLarge`, `ios-dark-large-text.png`) |

Found and fixed: on Android the keyboard covered the reason field. Reconcile now uses the same
`KeyboardFrame` as the import (#804). The light run at normal text size was made before this fix;
it passed the same steps.

Changed after these runs and covered by unit tests only: the import header hides "Data checks" while
an import is unfinished, and a failed read after a booked fee no longer offers the fee again.

Not checked on iOS: adding the fee, accepting the statement figure, and German.

Not checked: 200 % browser zoom by hand (320 px width covers the reflow) and a real phone. The test
build has the screenshot protection switched off, in a separate copy only.

## Part 2: units check and "Add cost basis"

Checked on 2027-01-02. All data is synthetic (`units-web.mjs`).

| Check | Result |
|---|---|
| Web, EN + DE, light + dark, 320 / 390 / 720 / 1100 / 1440 px: card on Investments, depot page, Data checks with the W18 panel, M36 sheet, cost basis sheet | 100 of 100 passed: no axe WCAG 2.1 AA finding, no horizontal overflow |
| Flow at 390 px against a mock that checks `If-Match`: correct one position, confirm, enter a cost basis | Passed: three writes, each with the version before it |
| Next to the Figma frame | `phone-m36-vs-app.png` (frame on the left); `web-units-check.png` shows the web without a frame |

Not checked: iOS and Android, a real backend, 200 % browser zoom by hand.

## Run it again

Web: see the head of `checks-web.mjs` and `units-web.mjs`. Android: build with `EXPO_PUBLIC_API_URL=http://localhost:8689`,
start `../745-web-check/mock-server.mjs` and `native-api.mjs`, run `adb reverse tcp:8689 tcp:8689`,
sign in, then `maestro test -e APP=<package> flow-native.yaml`. iOS needs no `adb reverse`.
`native-api.mjs` keeps the dismissed state: restart it before each run.
