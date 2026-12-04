# #752 web and native check: Portfolio View (S2)

Run on 2026-12-03 with the synthetic figures of the Figma frames M05 and W02 (`data.mjs`). The case
"gaps" adds missing values and several accounts per section, which the frames do not draw.

## Web (Chrome, `portfolio-web.mjs`)

English and German, light and dark, at 320 (= 640 px at 200 % zoom), 390, 720, 1100 and 1440 px, both
cases: nothing runs past the edge, no axe WCAG 2.1 AA findings. The axe rule
`label-content-name-mismatch` is off, as in [#745](../745-web-check/README.md). The explanation sheet
was also checked on a 500 px high screen. The Overview check of #745 still passes.

- `phone-m05-vs-app.png`, `web-w02-vs-app.png`: the Figma frame, then the app (EN light, DE dark)
- `gaps-de-light-320.png`: the narrowest width with missing values

**Depot page (W03, `depot-web.mjs`, 2026-12-04):** same languages and colour schemes at 390, 1024, 1100,
1280 and 1440 px, same result. `depot-w03-vs-app.png` shows the frame, then the app.

The remaining differences are in `portfolio-view.md` and `account-detail.md` in `docs/ux/screens/`,
"Differences from Figma". The
mock has no logos, so every institution shows initials.

## Native (release builds, English, `native-api.mjs`)

iPhone 17 simulator (iOS 27.2) and Pixel 10 Pro emulator (Android 17): `native-ios-android.png`, and
dark with large text (iOS accessibility-large, Android 200 %) in `native-large-text-dark.png`.

Checklist of [UX-05](../../04-platform-guidelines.md):

| Point | Result |
| --- | --- |
| Text size, safe areas, dark mode | Passed |
| System back | Android passed. iOS has no swipe back yet: #751 |
| Touch targets | Set in code (`TouchTarget`), not measured on the device |
| Reduced motion | Not checked |
| Keyboard, destructive actions | The screen has none |

Found and fixed: "Close" was out of reach in the explanation sheet at large text, and position names
were cut off.

Android blocks screenshots while signed in, so the Android test build had that protection switched
off. The app keeps it.
