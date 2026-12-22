# #747 W01 Composition comparison

The exported web app ran at a 1440 px viewport in Chrome against the mocked API in
[`../745-web-check/mock-server.mjs`](../745-web-check/mock-server.mjs). It used the
synthetic CHF figures of the #747 fixture (the W01 frame's own figures).
[`composition-web.mjs`](composition-web.mjs) captures the card and runs axe on it. Re-checked on
2026-12-18 after the spacing fix.

| Language and theme | Figma | Figma vs app | App crop |
|---|---|---|---|
| English, light | [29:309](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=29-309) | [en-light-w01-vs-app.png](en-light-w01-vs-app.png) | [en-light.png](en-light.png) |
| English, dark | [206:8936](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=206-8936) | [en-dark-w01-vs-app.png](en-dark-w01-vs-app.png) | [en-dark.png](en-dark.png) |
| German, light | [66:6804](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=66-6804) | [de-light-w01-vs-app.png](de-light-w01-vs-app.png) | [de-light.png](de-light.png) |
| German, dark | [206:11242](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=206-11242) | [de-dark-w01-vs-app.png](de-dark-w01-vs-app.png) | [de-dark.png](de-dark.png) |

## What matches

In all four variants, these were measured on the pixels of the Figma export and the app capture:

- **Size:** the card is 360 × 263 px, like the frame.
- **Vertical positions:** the header, donut (y 65–184), divider (y 201) and footer line (y 222) sit at the same heights.
- **Donut:** 120 px with a 18 px ring.
- **Legend:** the dots sit at x 161, labels at x 178, rows 26 px apart, and the shares are right-aligned at x 333.
- **Colours:** the title, the "By type" text, the footer label and the footer amount match. In dark mode, all four slice colours match too.

## Differences and their disposition

| # | Difference (app vs W01) | Disposition |
|---|---|---|
| 1 | Card 251 px tall: 12 px gaps, legend rows 22 px apart, 4 px from dot to label | **Fixed:** 16 px gaps, 26 px rows, 8 px from dot to label, so the card is 263 px |
| 2 | Light "By type" in `brand/link` #006D64 instead of #00857A | **Fixed:** uses `brand/primary` #00857A, which gives 4.53:1 on the white card (02-visual-foundations) |
| 3 | Light slice colours: Real estate #B7802A instead of #F2A93B, Investments #00A08F instead of #00A896 (dark matches) | **Accepted as better (PO 2026-12-22, #848); Figma updated.** This is the theme's WCAG 1.4.11 correction (3:1 for chart marks, [02-visual-foundations](../../02-visual-foundations.md)); Figma's #F2A93B gave 2.00:1 on white. The light values of the Figma variables `chart/1` and `chart/3` now hold #00A08F and #B7802A, so every chart in the file matches the app. |
| 4 | Footer label "Liabilities" / "Verbindlichkeiten" instead of "Mortgage & cards" / "Hypothek & Karten" | **Accepted as better (PO 2026-12-22, #848); Figma updated.** The amount is all debt (`totalLiabilities`), including loans that are neither mortgages nor cards. W01 now says "Liabilities" / "Verbindlichkeiten". |
| 5 | Footer amount "CHF 601'202.36" without "−" | **Decided:** liabilities are shown as magnitudes (DM-12, #488, PO 2026-11-09), as #747 states |
| 6 | Shares with one decimal (78.8 %) instead of none (79 %) | **Decided:** one decimal everywhere (#440, PO 2026-11-19), as #747 states |
| 7 | "Pillar 3a" / "Säule 3a" instead of "Pension" / "Vorsorge" for the 3a slice | **Per #747:** the classes are the section vocabulary (#481), where Pillar 3a is its own section |

A card in credit keeps its own "Card credit" slice (PO 2026-12-22, #848); the fixture has none, so it does not
appear in the captures.

axe (WCAG 2.1 A/AA) found nothing in the card in any variant. `overview-screen.test.tsx` covers the
phone width (no card at 390 px) and Hide amounts (only the liabilities amount is masked).
