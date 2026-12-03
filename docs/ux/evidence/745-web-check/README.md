# #745 web and native check: Overview (S1)

Run on 2026-12-03. `mock-server.mjs` serves the synthetic figures of the Figma frames M03 and W01.

## Web (Chrome, `overview-web.mjs`)

English and German, light and dark, at 320 (= 640 px at 200 % zoom), 390, 720, 1100 and 1440 px:
no horizontal overflow, no axe WCAG 2.1 AA findings. The axe rule `label-content-name-mismatch` is
off: amounts are spoken in words and logo initials are decorative, so those labels differ from the
visible text on purpose. The return column follows the selected period (checked with 1Y).

- `phone-m03-vs-app.png`, `web-w01-vs-app.png`: the Figma frame, then the app (EN light, DE dark)
- `s1-en-light-320.png`: the narrowest width

The remaining differences are in `docs/ux/screens/overview.md`, "Differences from Figma".
The mock has no logos, so every institution shows initials.

Portfolio View, account detail and Investments share changed components. They were opened at 390
and 1440 px and looked at; Investments and the transaction lists were empty.

## Native (release builds, English)

iPhone 17 simulator (iOS 27.2) and Pixel 10 Pro emulator (Android 17), against the same mock:
`native-android-ios.png`, and dark with large text (iOS accessibility-large, Android 200 %) in
`native-large-text-dark.png`. The tab strip scrolls and its icons show on both.

Found and fixed: one tile per row on Android, cut-off tile amounts and broken portfolio names at
large text.

Android blocks screenshots while signed in, so the Android test build had that protection switched
off. The app keeps it.
