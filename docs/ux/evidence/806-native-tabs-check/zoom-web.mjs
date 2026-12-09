// #806: Position detail at real 200 % and 400 % browser zoom (1440×900 → 720×450, 1280×1024 → 320×256
// CSS px), EN/DE, light/dark: horizontal overflow, cut text and amounts, axe WCAG 2.1 AA, and keyboard
// Back (Tab to Back, Enter) landing on the page the detail was opened from.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const { answer } = await import(process.argv[3] ?? "../754-web-check/data.mjs");
const out = process.argv[2];
mkdirSync(out, { recursive: true });

const security = (id, p) => ({
  id, displayName: p.displayName, legalName: p.displayName, isin: p.isin, syntheticKey: null,
  denominationCurrency: "CHF", instrumentType: "ETF", assetClass: "EQUITY", securityCountry: null,
  issuerCountry: "IE", state: "ACTIVE", completeness: { complete: true, missingFields: [] },
});
function own(path) {
  const base = answer(path);
  if (path === "/accounts/yu/positions" && base) {
    const v = answer("/accounts/sq/positions").positions.find((p) => p.securityId === "v");
    return { ...base, positions: [...base.positions, { ...v, valueInAccountCurrency: "4000.00", value: "4000.00" }] };
  }
  const m = /^\/securities\/([^/]+)$/.exec(path);
  if (m) for (const a of ["sq", "yu", "vi"]) {
    const p = answer(`/accounts/${a}/positions`).positions.find((x) => x.securityId === m[1]);
    if (p) return security(m[1], p);
  }
  return base;
}

const ZOOMS = [
  { name: "200", width: 720, height: 450, scale: 2 },
  { name: "400", width: 320, height: 256, scale: 4 },
];
const CASES = [
  { name: "two-depots", url: "/investments/securities/v", back: "/investments", text: /Vanguard FTSE/ },
  { name: "from-account", url: "/investments/securities/c?account=sq&from=account", back: "/accounts/sq", text: /iShares Core SPI/ },
];
const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
for (const lang of ["en", "de"])
  for (const colorScheme of ["light", "dark"])
    for (const zoom of ZOOMS) {
      const context = await browser.newContext({
        locale: lang === "de" ? "de-CH" : "en-GB", colorScheme,
        viewport: { width: zoom.width, height: zoom.height }, deviceScaleFactor: zoom.scale,
      });
      const page = await context.newPage();
      page.on("pageerror", (e) => console.log("page error", e.message.slice(0, 200)));
      await page.route("**/api/v1/**", async (route) => {
        const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
        if (route.request().method() !== "GET") return route.continue();
        const json = own(path);
        if (json) return route.fulfill({ json, headers: { "Access-Control-Allow-Origin": "*" } });
        if (path !== "/users/me") return route.continue();
        const response = await route.fetch();
        const body = await response.json();
        body.language = lang.toUpperCase();
        return route.fulfill({ response, json: body });
      });
      await page.goto("http://localhost:8746/", { waitUntil: "networkidle" });
      await page.getByLabel(/^(Email|E-Mail)/).first().fill("anna@example.ch");
      await page.getByLabel(/^(Password|Passwort)$/).fill("synthetic-value");
      await page.getByRole("button", { name: /^(Sign in|Anmelden)/ }).last().click();
      await page.waitForURL(/overview/, { timeout: 20000 });
      for (const c of CASES) {
        const tag = `${c.name}-${lang}-${colorScheme}-${zoom.name}`;
        await page.evaluate((u) => { history.pushState({}, "", u); dispatchEvent(new PopStateEvent("popstate")); }, c.url);
        await page.getByRole("heading", { name: c.text }).first().waitFor({ timeout: 20000 });
        await page.waitForTimeout(900);
        await page.screenshot({ path: join(out, `${tag}.png`), fullPage: true });
        await page.evaluate(axe);
        const { violations } = await page.evaluate(() => window.axe.run(document, {
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          rules: { "label-content-name-mismatch": { enabled: false } },
        }));
        const problems = await page.evaluate(() => {
          const found = [];
          if (document.documentElement.scrollWidth > innerWidth + 1)
            found.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${innerWidth})`);
          const amount = /^[+−-]?[A-Z]{3} [\d'’.]+$/;
          for (const e of document.querySelectorAll("div, span")) {
            if (!e.offsetParent || e.children.length) continue;
            const box = e.getBoundingClientRect();
            const line = parseFloat(getComputedStyle(e).lineHeight);
            const text = e.textContent.replace(/ /g, " ");
            if (box.right > innerWidth + 1) found.push(`past the edge: ${text.slice(0, 40)}`);
            else if (getComputedStyle(e).overflowX === "visible" && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1)
              found.push(`runs out of its box: ${text.slice(0, 40)}`);
            else if (amount.test(text) && box.height > line * 1.5) found.push(`amount wraps: ${text}`);
          }
          return found;
        });
        // Keyboard: Tab from the top of the page to Back, then Enter.
        await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
        let onBack = false;
        for (let i = 0; i < 15 && !onBack; i++) {
          await page.keyboard.press("Tab");
          onBack = await page.evaluate(() => /^(Back|Zurück)$/.test(document.activeElement?.getAttribute("aria-label") ?? ""));
        }
        let backOk = false;
        if (onBack) {
          await page.keyboard.press("Enter");
          backOk = await page.waitForURL((u) => u.pathname === c.back, { timeout: 5000 }).then(() => true, () => false);
        }
        const ok = !violations.length && !problems.length && backOk;
        if (!ok) failed = true;
        console.log(ok ? "PASS" : "FAIL", tag,
          violations.map((v) => v.id).join(" "), problems.join(" | "),
          onBack ? (backOk ? "" : `Back went to ${new URL(page.url()).pathname}`) : "Back not reached by Tab");
      }
      await context.close();
    }
await browser.close();
process.exit(failed ? 1 : 0);
