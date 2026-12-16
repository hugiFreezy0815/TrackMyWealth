// Side by side: the Figma frame (left) and the web capture (right), each 1035 px wide.
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const [figma, web, out] = process.argv.slice(2);
const uri = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 2090, height: 400 }, deviceScaleFactor: 1 });
await page.setContent(`<html><body style="margin:0;background:#fff;font:18px -apple-system,Helvetica,sans-serif;color:#1a1f2b">
<div style="display:flex;gap:20px;padding:0 0 10px 0;align-items:flex-start">
 <div style="width:1035px"><div style="padding:12px 14px">Figma</div><img src="${uri(figma)}" style="width:1035px;display:block"></div>
 <div style="width:1035px"><div style="padding:12px 14px">Web at 1440 px</div><img src="${uri(web)}" style="width:1035px;display:block"></div>
</div></body></html>`);
await page.waitForLoadState('load');
await page.screenshot({ path: out, fullPage: true });
await browser.close();
