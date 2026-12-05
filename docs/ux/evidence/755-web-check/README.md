# #755 web and native check: add portfolio, add account and import (S5–S7)

Run on 2026-12-05 against a local stack with a synthetic member, a DKB portfolio and the synthetic
statement `dkb-girokonto-synthetic.csv` (made-up rows, not a real statement).

## Web (Chrome, `entry-web.mjs`)

English and German, light and dark, at 320 (= 640 px at 200 % zoom), 390, 1024 and 1440 px. Six
screens each: S5, S5 with an entry picked, S6, S7 files, S7 with the file read, S7 review. All 96
combinations pass: nothing runs past the edge and there are no axe WCAG 2.1 AA findings. As in
[#745](../745-web-check/README.md) and [#753](../753-web-check/README.md), the axe rule
`label-content-name-mismatch` is off. Each run closes its import with × and discards it, so × →
"Discard" is checked on every width.

- `phone-m14-m17-vs-app.png`: M14, then the app with DKB picked (EN light, DE dark); M17, then S6
- `phone-m32-m34-vs-app.png`: M32 and M34, then the app
- `web-w11-vs-app.png`: W11, then the add portfolio dialog
- `web-w17-vs-app.png`: W17, then the import with its review
- `narrow-de-320.png`: S5, S6 and the review in German at 320 px, and S6 as a dialog at 1024 px

The web date field now uses the app's font; before, it fell back to a serif.

The remaining differences are in the specs in `docs/ux/screens/` ("Differences from Figma"):
no institution logos yet (the catalogue sends no `logoUrl`), the opening date in S6, "Back to
the file" on a phone, × on the desktop import, and no eye control (PO 2026-12-05).

## Native (release builds, English)

iPhone 17 simulator (iOS 27.2), driven by Maestro. The import was opened through the API and then
by deep link, since the file picker is not part of this change. Screens: `native-ios.png`.

| Point | Result |
| --- | --- |
| Header: × on the left, no eye control (S5, S6, S7) | Passed |
| S5: country cards, bottom bar with name, currency and Continue | Passed |
| Keyboard, S5: the focused name field and Continue stay above it | Passed after a fix (below) |
| Keyboard, S6: the focused field stays above it | Passed |
| Keyboard, S6: scrolling to "Add account" with the keyboard open | Not confirmed: Maestro hung on the loaded Mac; the form scrolls with `automaticallyAdjustKeyboardInsets` |
| S6: the type warning as a banner before "Add account" | Passed |
| S7 review: three tiles, amount and switch on the right | Passed |
| S7: × asks "Discard this import?", Discard returns to the screen below | Passed |

Found and fixed: in the iOS page sheet, `KeyboardAvoidingView` lifted the S5 bar too little, and
the catalogue and the bar shrank in proportion to their content. So Continue sat under the
keyboard. The form now pads by the keyboard overlap measured in window coordinates
(`useKeyboardOverlap`), and the catalogue takes only the space the bar leaves.

Not checked: Android. The emulator could not run on the shared Mac that day, so the Android check
of the #749 checklist is still open.
