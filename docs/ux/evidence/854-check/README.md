# #854 correcting an import row: checks

All data is synthetic (`data.mjs`, API error texts from the backend).

| What                                                                   | Pictures                                                     |
| ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| Review beside Figma, 390 px (M34)                                      | [English](en-review-390.png) · [German](de-review-390.png)   |
| Review beside Figma, 1440 px (W17)                                     | [English](en-review-1440.png) · [German](de-review-1440.png) |
| Sheet, refused values, "Show original", unreadable row; German dark    | [Web, 390 px](web-sheet.png)                                 |
| Sheet, keyboard, corrected row, "Show original"; dark at 1.5 text size | [Android](android.png)                                       |

The Figma frames show other sample data and trade rows (#274). Figma does not draw the sheet. The
differences are in the
[screen spec](../../screens/import-statement.md#differences-from-figma-for-correcting-a-row).

## Web

`capture-854.mjs` opens a stored import, corrects a row (first with values the ledger refuses, then
with valid ones), resets a corrected row and opens an unreadable one. 84 of 84 checks passed: axe-core
(WCAG 2.0/2.1 A and AA) and horizontal overflow in five states, and the "Edited" mark after a
correction and after a reset, at 320, 390 and 1440 px, in English and German, light and dark.

## Android (emulator, Android release build)

`flow-native.yaml` with `native-api.mjs`: the type picker opens above the sheet, the last field stays
above the keyboard, the correction and the reset are sent with the current version. Passed in light
mode at normal text size, and in light and dark mode at 1.5 text size.

## iOS (iPhone 17 simulator, iOS 27.2, release build, 2026-12-30)

The same flow passed in English, light mode, normal text size: the type picker opens above the sheet,
[refused values](ios-refused.png) keep the sheet open, and the correction and the reset are sent with
the current version. The flow now taps the field `Type: …`; on iOS, `Type.*` matched the label above it.

Not run on iOS: German, dark mode and large text. Not run on a real phone.
