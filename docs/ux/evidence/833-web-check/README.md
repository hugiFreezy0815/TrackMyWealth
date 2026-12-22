# #833 import screens: Figma beside the web app

Each comparison puts the Figma frame on the left and the Expo web capture on the right. They
replace the #688 comparisons. All data is synthetic, and the files are in `fixtures/`.

| State | Figma frame (EN / DE) | English | German |
|---|---|---|---|
| Files at 390 px | M32 194:662 / 194:1003 | [Comparison](en-files-390.png) | [Comparison](de-files-390.png) |
| Map the columns at 390 px | M33 194:782 / 194:1120 | [Comparison](en-mapping-390.png) | [Comparison](de-mapping-390.png) |
| Review at 390 px | M34 194:903 / 194:1237 | [Comparison](en-review-390.png) | [Comparison](de-review-390.png) |
| Review at 1440 px | W17 200:1479 / 200:1927 | [Comparison](en-review-1440.png) | [Comparison](de-review-1440.png) |
| Map the columns at 1440 px | W17b 202:1807 / 202:2340 | [Comparison](en-mapping-1440.png) | [Comparison](de-mapping-1440.png) |

The Figma frames show sample content that differs from the app's data: a second file
(Swissquote), trade rows, and other amounts. Compare the layout, the controls and the copy,
not the figures. The remaining gaps and the accepted differences are listed in the
[screen spec](../../screens/import-statement.md#differences-from-figma-after-833).

## How the captures were made

- `capture-833.mjs` serves the API with the #745 mock server (`../745-web-check/mock-server.mjs`)
  and mocks the import endpoints. Uploads are answered in call order: a recognised CSV, an
  unknown CSV, then a scanned PDF. The row errors use the backend's own messages. The script
  stops if an answer reaches the wrong file.
- The script chooses the three files, opens the review, then maps the unknown CSV: separator,
  date format, thousands, six columns, the institution and the format name, then Test. The
  English and German runs use the labels of their own language.
- The web app scrolls inside its own container. The script therefore grows the window until
  nothing scrolls and captures the page as rendered, with no CSS changes. That is why some
  captures are taller than their Figma frames.
- `compose.mjs` places each Figma frame beside its capture at the same width.

## Accessibility

axe-core (WCAG 2.0/2.1 A and AA) reported no violations for the files, review and mapping states
at 390 and 1440 px, in English and German, in light and dark mode (20 runs).
