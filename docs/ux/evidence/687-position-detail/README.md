# Position detail first increment

The comparisons show the top of Figma M29 and W19 alongside the exported app, using a synthetic
ETF holding. Only the holding and security details have data in this increment. See the
[position detail spec](../../screens/position-detail.md#differences-from-figma) for the remaining blocks.

| Viewport | English | German |
| --- | --- | --- |
| 390 px | [M29 comparison](phone-en.png) | [M29 comparison](phone-de.png) |
| 1440 px | [W19 comparison](web-en.png) | [W19 comparison](web-de.png) |

Chromium smoke checks used a synthetic API in English and German, light and dark, at 320, 390,
720, 1024 and 1440 px. They covered direct links through sign-in, entry from Investments, amount
privacy, one and two depots, the selected depot link and page overflow. The eight axe WCAG 2.1 AA
runs at 390 and 1440 px reported zero findings.

Browser zoom and native iOS and Android checks are pending.
