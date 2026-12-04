# #753 web and native check: account, loan, card and transaction detail (S3, S10, S4)

Run on 2026-12-04 with the synthetic figures of the Figma frames M25, M27, M27b and M21 (`data.mjs`). One
more account has long names, purposes and amounts, and one has no transactions.

## Web (Chrome, `detail-web.mjs`)

English and German, light and dark, at 320 (= 640 px at 200 % zoom), 390, 720, 1024, 1100 and 1440 px:
all 168 combinations pass. Nothing runs past the edge, no text runs out of its badge, no amount is cut
or wrapped, and there are no axe WCAG 2.1 AA findings. The axe rule `label-content-name-mismatch` is off, as in
[#745](../745-web-check/README.md).

Keyboard at 1440 and 1024 px: the arrow keys move between rows, Enter opens a transaction, and closing it
returns the focus to its row, also when the table became a list meanwhile.

- `phone-m25-vs-app.png`: M25, then the app (EN light, DE dark)
- `phone-m27-m27b-m21-vs-app.png`: each frame, then the app
- `web-w06-vs-app.png`: W06, then the app with an open transaction
- `long-texts-de-320.png`: the narrowest width in German

The remaining differences are in the specs in `docs/ux/screens/`, "Differences from Figma".

## Native (release builds, English, `native-api.mjs`)

iPhone 17 simulator (iOS 27.2) and Medium Phone emulator (Android, API 37): `native-ios-android.png`, and
dark with large text (iOS accessibility-large, Android 200 %) in `native-large-text-dark.png`.

Checklist of [UX-05](../../04-platform-guidelines.md):

| Point | Result |
| --- | --- |
| Text size, safe areas, dark mode | Passed |
| System back | Passed: swipe on iOS, back button on Android |
| Long press on a row, tap on a category | Passed |
| Touch targets | Set in code (`TouchTarget`), not measured on the device |
| Reduced motion | Not checked |
| Keyboard | Not checked: nothing in the fields changed |
| Destructive actions | Not checked: only their look changed |

Found and fixed: with large text, categories and labels broke in the middle of a word.

Android blocks screenshots while signed in, so the Android test build had that protection switched off. The
app keeps it.
