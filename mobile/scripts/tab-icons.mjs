// Renders the native tab bar icons (#751) from the app's icon set as PNG at 1x, 2x and 3x.
// The tab bar tints them, so they are drawn in black on a clear background.
// Run after changing a tab icon: node scripts/tab-icons.mjs (needs Google Chrome).
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

import { ICON_PATHS } from '../src/components/shared/icon-paths.ts';

const ICONS = ['home', 'pie-chart', 'more', 'layers'];
const SIZE = 24;
const out = new URL('../assets/images/tabs/', import.meta.url);
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const scale of [1, 2, 3]) {
    const page = await browser.newPage({ deviceScaleFactor: scale });
    for (const name of ICONS) {
      const paths = ICON_PATHS[name]
        .map(
          (d) =>
            `<path d="${d}" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
        )
        .join('');
      await page.setContent(
        `<body style="margin:0;background:transparent"><svg id="i" width="${SIZE}" height="${SIZE}" viewBox="0 0 24 24">${paths}</svg></body>`,
      );
      const png = await page.locator('#i').screenshot({ omitBackground: true });
      await writeFile(new URL(`${name}${scale > 1 ? `@${scale}x` : ''}.png`, out), png);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
