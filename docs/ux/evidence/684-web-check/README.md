# #684: Section view (S9)

Checked on 2027-01-02. All data is synthetic (`data.mjs`).

| Check | Result |
|---|---|
| Web, EN + DE, light + dark, 320 / 390 / 720 / 1100 / 1339 / 1440 px: cash and savings, credit cards, "See all" (`section-web.mjs`) | 72 of 72 passed: no axe WCAG 2.1 AA finding, no horizontal overflow |
| Next to the Figma frames | `phone-m26-vs-app.png` (EN light, DE dark), `web-w15-vs-app.png` (EN); the differences are listed in [section-view.md](../../screens/section-view.md#differences-from-figma) |
| Credit cards, "See all", and 320 px in German | `phone-cards-see-all-320.png` |
| iOS and Android release builds | Both build, install and reach the sign-in screen. The flow (`flow-native.yaml`) has **not** run: see below |

The mock has no logos, so every institution shows initials. The frames are screenshots of Figma.

Not checked: 200 % browser zoom by hand (320 px width covers the reflow), a real phone, and the
platform checklist (#749) on the new screens. On the test machine the Android launcher stopped
responding over the app, and the iOS test driver did not start in time.

Found and fixed: too much space under "Accounts" without a sort menu, amounts too close to the edge
of the activity table, a status badge stretched over its table cell.

## Run it again

Web: see the head of `section-web.mjs`. Native: build from a clean `npm ci` with
`EXPO_PUBLIC_API_URL=http://localhost:8689`, start `../745-web-check/mock-server.mjs` and
`native-api.mjs`, for Android run `adb reverse tcp:8689 tcp:8689`, sign in, then
`maestro test -e APP=<package> flow-native.yaml`.
