# #754 web and native check: Investments (S11) and Performance (S13)

Run on 2026-12-05 with the synthetic figures of the Figma frames M28, M30 and W16 (`data.mjs`): three
depots, four positions in the Swissquote depot (one with a loss, one without a cost basis) and a Pillar 3a
depot.

## Web (Chrome, `invest-web.mjs`)

English and German, light and dark, at 320 (= 640 px at 200 % zoom), 390, 720 (= 1440 px at 200 %), 1024,
1100, 1280, 1366 and 1440 px, for "All depots" and one depot: all 64 combinations pass. Nothing runs past
the edge, no text runs out of its box, no amount is cut or wrapped, no table is wider than its card, and
there are no axe WCAG 2.1 AA findings. The axe rule `label-content-name-mismatch` is off, as in
[#745](../745-web-check/README.md).

The check found that at 1100 px the 360 px Performance rail cut off the positions table (the card hides
the overflow, so the first version of the check missed it). The rail now needs a 1340 px window; the
check reports a table wider than its card.

Keyboard (`sort-check.mjs`, 390 px): Enter on "Value ⌄" opens the sort dialog with the focus inside it,
a choice closes it, sorts the list and returns the focus to the button, which then names the new order.
The web table sorts by its column headers as before.

- `phone-m28-vs-app.png`: M28, then the app (EN light, DE dark)
- `phone-m30-vs-app.png`: M30, then the app with one line explained (`m30-capture.mjs`)
- `web-w16-vs-app.png`: W16, then the app at 1440 px
- `web-w16-breakdown-and-all-depots.png`: the breakdown in the rail; "All depots" in German, dark
- `narrow-de-320-and-1100.png`: the narrowest width, and 1100 px without the rail

The remaining differences are in [the spec](../../screens/investments.md#differences-from-figma).

## Native (release builds, English, `native-api.mjs`)

iPhone 17 simulator (iOS 27.2) and Medium Phone emulator (Android, API 37): `native-ios-android.png`
(one depot, the sort dialog, the performance sheet, "All depots"), and dark with large text (iOS
accessibility-large, Android 200 %) in `native-large-text-dark.png`.

Checklist of [UX-05](../../04-platform-guidelines.md):

| Point | Result |
| --- | --- |
| Text size, safe areas, dark mode | Passed |
| System back | Passed: the sort dialog and the performance sheet close with the Android back button |
| Sort menu, performance sheet, scope chips | Passed on both |
| Touch targets | Set in code (44 px rows, ⓘ and sort button), not measured on the device |
| Reduced motion | Not checked: no new animation |
| Keyboard | Not checked natively: no fields on this screen |
| Destructive actions | None on this screen |

Found and fixed: with Android at 200 % text, a short value stayed beside the name and the ISIN broke in
the middle. With large text the figures now take their own line, as on the other position lists.

Android blocks screenshots while signed in, so the Android test build had that protection switched off. The
app keeps it.
