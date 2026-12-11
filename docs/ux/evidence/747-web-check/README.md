# #747 W01 Composition comparison

Checked the exported app in Chromium at a 1440 px viewport against the W01 Figma
cards. The app used synthetic CHF values from the issue fixture.

| Language and theme | Figma | App crop | Result |
|---|---|---|---|
| English, light | [29:309](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=29-309) | [en-light.png](en-light.png) | The gold property slice uses the app's light chart token, which is darker than the reference. |
| English, dark | [206:8936](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=206-8936) | [en-dark.png](en-dark.png) | The card uses the existing dark surface, text and chart tokens. |
| German, light | [66:6804](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=66-6804) | [de-light.png](de-light.png) | The German heading and legend fit the same layout. The property slice uses the light chart token. |
| German, dark | [206:11242](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=206-11242) | [de-dark.png](de-dark.png) | The German text fits with the same dark tokens and spacing as the English card. |

All four variants show the card below Assets & liabilities in the 360 px right
column. The donut is 120 px. The app card is 251 px tall versus 263 px in Figma
because it uses shared card spacing. The legend displays the API allocation
with one decimal (#440) and identifies Pillar 3a separately. The footer uses
“Liabilities” or “Verbindlichkeiten” because it includes all debt. Its
CHF 601'202.36 is a positive magnitude (DM-12).

The card had zero axe WCAG 2.1 A/AA findings in each variant. Hide amounts masked
the liability amount while leaving the share visible. At 390 px the card was
absent in all variants.
