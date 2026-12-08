# #806 checks: Position detail in the native tabs, and browser zoom

Run on 2026-12-08 with release builds of `ce2cb470` against a mocked API with synthetic data
(`native-api.mjs`: the #754 depots, a `/securities/{id}` answer, and the Vanguard fund also held in
Yuh so that "Held in 2 depots" shows). Start `../745-web-check/mock-server.mjs` (port 8745), then
`node native-api.mjs` (port 8806), and build with `EXPO_PUBLIC_API_URL=http://localhost:8806`
(Android also `adb reverse tcp:8806 tcp:8806`). The Maestro steps are in `flow-ios.yaml` and, for
the deep link (after `xcrun simctl openurl booted trackmywealth://investments/securities/c`),
`flow-deep-link.yaml`. Android ran the same steps as short flows one after another, with the system
Back (`back`) in place of the header Back, and the deep link sent with
`adb shell am start -a android.intent.action.VIEW -d trackmywealth://investments/securities/c`.

iPhone 17 simulator (iOS 27.2) and Pixel 10 Pro emulator (Android, API 37), English:
`ios-position-detail-tabs.png` and `android-position-detail-tabs.png`.

| Step | iOS | Android |
| --- | --- | --- |
| Position opened from Investments stays in the Investments tab | Passed | Passed |
| "Held in" → Yuh opens the account in the same tab; Back returns to the position | Passed (header Back) | Passed (system Back) |
| Header Back from the position returns to Investments | Passed | Passed |
| Position opened from an account in the Overview tab stays in Overview; Back returns to the account | Passed | Passed |
| Deep link `trackmywealth://investments/securities/{id}` opens in Investments; Back goes to Investments | Passed | Passed |

Not caused by this change:

- The market value on the account pages shows "Something went wrong": the mock has no
  `/accounts/{id}/balance` answer.
- The iOS simulator reported "You are offline" now and then while the mock was reachable, as in
  the #751 check. A relaunch cleared it.
- The context line reads "Investments · {depot}" also when the position is open in Overview.
  That line is the spec's S12 header, not the tab.

Android blocks screenshots while signed in, so the Android test build had that protection switched
off. The app keeps it.

## Browser zoom (web, `zoom-web.mjs`)

Run on 2026-12-08 against the web export of `a41a2dd2` (`../745-web-check/mock-server.mjs <export>`
serves it on 8746; `node zoom-web.mjs <out>` with Playwright and Chrome). Real page zoom: 200 % of
1440 × 900 (720 × 450 CSS px at 2×) and 400 % of 1280 × 1024 (320 × 256 CSS px at 4×), English and
German, light and dark, for "Held in 2 depots" and a single holding opened from an account
(`from=account`): all 16 combinations pass. Nothing scrolls sideways or runs past the edge, no text
runs out of its box, no amount wraps, axe WCAG 2.1 AA reports nothing, and Tab reaches Back, whose
Enter opens Investments or the account's Positions tab.

- `web-zoom-200-en.png`: 200 %, two depots
- `web-zoom-400-de-dark.png`: 400 %, German, dark; at 256 px height the content scrolls below the
  header and the tab bar
