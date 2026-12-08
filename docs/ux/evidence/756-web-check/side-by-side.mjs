// Puts Figma frames and app screenshots side by side in one PNG, using Chrome as the canvas.
// Usage: NODE_PATH=… node side-by-side.mjs <out.png> <height> <caption=image.png>...
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(process.env.NODE_PATH + '/x.js');
const { chromium } = require('playwright-core');
const [out, height, ...items] = process.argv.slice(2);
const cells = items
  .map((item) => {
    const [caption, file] = item.split('=');
    const data = readFileSync(file).toString('base64');
    return `<figure><img src="data:image/png;base64,${data}"><figcaption>${caption}</figcaption></figure>`;
  })
  .join('');
const html = `<body style="margin:0;background:#fff;font:14px -apple-system,sans-serif">
<div id="row" style="display:inline-flex;gap:16px;padding:16px;align-items:flex-start">${cells}</div>
<style>figure{margin:0}img{height:${height}px;display:block;border:1px solid #ccc}figcaption{padding-top:6px;color:#333}</style></body>`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
await page.setContent(html);
await page.locator('#row').screenshot({ path: out });
await browser.close();
