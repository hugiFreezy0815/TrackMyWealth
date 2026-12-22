// Side by side: the Figma frame (left) and the web capture (right), at the same width.
//   NODE_PATH=<folder with playwright>/node_modules node compose.mjs <figma.png> <capture.png> <out.png> <label>
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(process.env.NODE_PATH + '/x.js');
const { chromium } = require('playwright');
const [figma, web, out, label] = process.argv.slice(2);
const uri = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64');
const width = readFileSync(figma).readUInt32BE(16) > 600 ? 1035 : 390;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: width * 2 + 20, height: 400 } });
await page.setContent(`<html><body style="margin:0;background:#fff;font:16px -apple-system,Helvetica,sans-serif;color:#1a1f2b">
<div style="display:flex;gap:20px;padding-bottom:10px;align-items:flex-start">
 <div style="width:${width}px"><div style="padding:10px 12px">Figma</div><img src="${uri(figma)}" style="width:${width}px;display:block"></div>
 <div style="width:${width}px"><div style="padding:10px 12px">${label}</div><img src="${uri(web)}" style="width:${width}px;display:block"></div>
</div></body></html>`);
await page.waitForLoadState('load');
await page.screenshot({ path: out, fullPage: true });
await browser.close();
