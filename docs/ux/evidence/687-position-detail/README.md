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

## Stock comparisons and zoom check

The signed-in stock check used a synthetic holding and a stale `?account=` value. The app
showed the depot that actually held the stock.

| Viewport | English | German |
| --- | --- | --- |
| 390 px | [M37 comparison](stock-phone-en.png) | [M37 comparison](stock-phone-de.png) |
| 1440 px | [W20 comparison](stock-web-en.png) | [W20 comparison](stock-web-de.png) |
| 200% reflow | [Stock at 2×](stock-zoom-en.png) | [Stock at 2×](stock-zoom-de.png) |

Firefox 159 used its built-in 200% page zoom in a 1440 × 900 window. The page reported a
720 × 450 CSS-pixel viewport. English and German in light and dark mode passed the horizontal
overflow, scrolling to the Details card, and keyboard operation checks for the explanation
sheet. All four axe WCAG 2.1 AA runs reported zero findings. Chromium also passed these layout
checks with 200% reflow emulation.

## Native checklist

Expo bundle exports passed for iOS and Android. No simulator, emulator or connected device was
available for runtime checks. The signed-in
[platform checklist](../../04-platform-guidelines.md#checklist) remains pending on both platforms,
including system back, 200% system text, safe areas, touch targets, reduced motion, dark mode,
and opening and closing the explanation sheet. S12 has no keyboard fields or destructive actions.
