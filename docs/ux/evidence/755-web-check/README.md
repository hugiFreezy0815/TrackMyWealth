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

Run again on 2026-12-06 on the branch with both review rounds: an iPhone 17 simulator (iOS 27.2)
and an Android emulator (Medium Phone, API 37), both driven by Maestro. The import was opened
through the API and then by deep link, since the file picker is not part of this change.

iOS screens: `native-ios.png`. The app sets FLAG_SECURE while signed in (#487), so Android
screenshots come out black. The Android results are therefore Maestro assertions plus the element
bounds from `uiautomator dump`, compared with the keyboard's top edge from `dumpsys window
InputMethod`, which is y = 1517 of 2400 px.

| Point | iOS | Android |
| --- | --- | --- |
| Header: × on the left, no eye control (S5, S6, S7) | Passed | Passed |
| S5: country cards, bottom bar with name, currency and Continue | Passed | Passed |
| Keyboard, S5 opened on its own: the name field and Continue stay above it | Passed | Passed |
| Keyboard, S5 opened over S6 (a second sheet): the same | Passed after a fix (below) | Passed: name field 795–919, Continue 1287–1413 |
| Keyboard, S6: the focused IBAN field stays above it | Passed | Passed: 1336–1454 |
| Keyboard, S6: "Add account" can be scrolled into view with the keyboard open | Passed | Passed: 1265–1391 |
| S6: the type warning as a banner before "Add account" | Passed | Passed |
| S7 review: three tiles, amount and switch on the right | Passed | Passed (tile labels asserted) |
| System back on S6 with entries asks "Discard your entries?" | – | Passed |
| System back on S7 asks "Discard this import?" | – | Passed |
| S7: × asks "Discard this import?"; Discard returns to the screen below | Passed | Passed; the batch is DISCARDED on the server |

Found and fixed on day 1: in the iOS page sheet, `KeyboardAvoidingView` lifted the S5 bar too
little, and the catalogue and the bar shrank in proportion to their content, so Continue sat under
the keyboard. The form now pads by the keyboard overlap (`useKeyboardOverlap`), and the catalogue
takes only the space the bar leaves.

Found and fixed on day 2: when S5 opens over another sheet, such as Add account, iOS window
coordinates start at that sheet, while the keyboard's position comes in screen coordinates. The
overlap came out about 70 pt short, and Continue sat under the keyboard again. The hook now
measures the form against its frame (`useFormRoot`), which reaches the bottom of the screen. S5
and S6 both use it.

Still open: a check on a real device. The S7 "Create account from this statement" panel scrolls
inside the import's own scroll view, which has no keyboard handling on either platform. That has
been so since #702, and this change leaves it as it is.
