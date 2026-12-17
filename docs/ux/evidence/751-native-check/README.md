# #751 web and native check: native navigation (US-01-20)

The device checks ran on 2026-12-04 (iOS simulator) and 2026-12-05 (Android emulator); their
findings were fixed in #785 and #787. The board comparisons below come from Release builds of `main`
after those fixes (committed with this evidence on 2026-12-06). The web check last ran on 2026-12-07 against `main`
f2ca5b45 (after #755).

## Web (Chrome, `nav-web.mjs`)

Data: the mocked API of [#745](../745-web-check/README.md) with the accounts and transactions of
[#753](../753-web-check/data.mjs). Ten routes: Overview, portfolio, account, transaction, add account,
add portfolio, import, Investments, More and Settings.

English and German, light and dark, at 320 (= 640 px at 200 % zoom), 390, 720, 1024 and 1440 px: all
192 combinations pass (2026-12-07, `main` f2ca5b45). Each route waits for a marker only its own screen
has (a test ID or its heading), so a route that does not render cannot pass on the screen shown before
it. Run it with `TMW_APP=<app URL>` when another check holds the mock server's ports.

- On every route exactly one navigation entry is current, and it is the right one: Overview on
  portfolio, account, transaction, add and import pages; More on Settings below 1024 px; Settings in
  the desktop sidebar.
- Nothing runs past the edge of the page.
- axe finds no WCAG 2.1 AA problems. The rule `label-content-name-mismatch` is off, as in #745.

Images (from the first web run, before #755):

- `web-m25-vs-app.png`: Figma M25 (`115:2999`), then the app in EN light and DE dark at 390 px
- `web-current-entry-390.png` and `web-current-entry-1440.png`: the current entry on import,
  transaction, Investments and Settings
- `web-320-de.png`: the narrowest width in German

The header buttons on the account screen differ from M25. They are covered by #753.

## Native (Release builds, English)

iPhone 17 simulator (iOS 27.2) and Pixel 10 Pro emulator (Android), with the synthetic demo data of
`scripts/seed_demo.py`. Android blocks screenshots while signed in, so the Android test build had that
protection switched off. The app keeps it.

Each image shows the iOS board, the iOS app, the Android board and the Android app. The boards are in
the section "📐 Platform patterns (#749)" on the Figma page "📱 Mobile (EN | DE)".

| Image                        | Boards                | Result                                                                                                                                                                                                               |
| ---------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `native-tab-bar.png`         | `229:174` / `229:439` | Differs: one full-width bar on both platforms. No floating bar on iOS and no pill behind the selected icon. The selected tab is teal on both.                                                                        |
| `native-header.png`          | `229:204` / `229:467` | Differs: the same header on both platforms, with a `‹` chevron, a left-aligned title and bordered `⋯` and eye buttons. The boards have a round back button with a centred title on iOS, and `←` with `⋮` on Android. |
| `native-modal-form.png`      | `229:227` / `229:483` | Matches: a page sheet on iOS, full screen on Android, Close in the header, no tab bar. The header has the same difference as above.                                                                                  |
| `native-bottom-sheet.png`    | `229:258` / `229:506` | Matches: a sheet with a grabber, which closes by dragging or by system back.                                                                                                                                         |
| `native-dark-large-text.png` | –                     | Dark mode on both. Large text: iOS "accessibility large", Android 200 %. Nothing is cut off; long titles wrap.                                                                                                       |

The eye button stays on detail headers by a PO decision (#750). The other differences are in the spec
`docs/ux/screens/native-navigation.md`, "Differences from Figma".

## Platform checklist ([UX-05](../../04-platform-guidelines.md#checklist))

From the device checks on 2026-12-04 (iOS simulator) and 2026-12-05 (Android emulator). The problems
they found were fixed in #785 and #787.

| Point               | Result                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Touch targets       | Set in code (`TouchTarget`); not measured on the device                                                                                                                 |
| Text size           | Passed: see `native-dark-large-text.png`                                                                                                                                |
| Safe areas          | Passed: nothing under the status bar, cut-out, home indicator or Android navigation bar, also with 3-button navigation                                                  |
| Keyboard            | Not part of this story                                                                                                                                                  |
| System back         | Passed: edge swipe on iOS; back button and both edge swipes on Android. Open sheets and questions close first, unsaved input asks first, and the scroll position stays. |
| Reduced motion      | Passed: sheets and screens appear without sliding                                                                                                                       |
| Dark mode           | Passed                                                                                                                                                                  |
| Destructive actions | Not changed by this story                                                                                                                                               |

Also checked on the Android emulator: the offline banner appears in airplane mode and clears within
3 seconds after reconnecting (#787). With the app switcher, the screen stays covered (iOS blur,
Android blank card).

Not checked: a real device, an iPad, a toast inside an open sheet, and going back while a form saves.
