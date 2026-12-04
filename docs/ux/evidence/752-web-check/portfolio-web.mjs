// #752: captures the Portfolio View and reports axe violations and horizontal overflow.
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<folder with playwright and axe-core>/node_modules \
//     node portfolio-web.mjs <out directory> [langs] [schemes] [widths] [cases]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { historyChange, positions, views } from "./data.mjs";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [
  out,
  langs = "en,de",
  schemes = "light,dark",
  widths = "320,390,720,1100,1440",
  cases = "frame,gaps",
] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
for (const name of cases.split(","))
  for (const lang of langs.split(","))
    for (const colorScheme of schemes.split(",")) {
      const context = await browser.newContext({
        locale: lang === "de" ? "de-CH" : "en-GB",
        colorScheme,
        viewport: { width: 1440, height: 1300 },
      });
      const page = await context.newPage();
      page.on("pageerror", (e) =>
        console.log("page error", e.message.slice(0, 300)),
      );
      const merge = (pattern, change) =>
        page.route(pattern, async (route) => {
          const response = await route.fetch();
          const json = await response.json();
          await route.fulfill({ response, json: { ...json, ...change(json) } });
        });
      await merge("**/api/v1/users/me", () => ({
        language: lang.toUpperCase(),
      }));
      await merge("**/portfolios/p3/view", () => views[name]);
      await merge("**/portfolios/p3/history*", (json) =>
        historyChange(name, json),
      );
      await page.route("**/accounts/*/positions*", (route) =>
        route.fulfill({
          json: positions,
          headers: { "Access-Control-Allow-Origin": "*" },
        }),
      );
      await page.goto("http://localhost:8746/", { waitUntil: "networkidle" });
      await page
        .getByLabel(/^(Email|E-Mail)/)
        .first()
        .fill("anna@example.ch");
      await page.getByLabel(/^(Password|Passwort)$/).fill("synthetic-value");
      await page
        .getByRole("button", { name: /^(Sign in|Anmelden)/ })
        .last()
        .click();
      await page
        .getByTestId("overview-section-tiles")
        .waitFor({ timeout: 20000 });
      await page.getByRole("tab", { name: "DKB" }).click();
      await page.getByTestId("portfolio-section-subtotal").first().waitFor();
      for (const width of widths.split(",").map(Number)) {
        await page.setViewportSize({
          width,
          height: width < 1000 ? 2600 : 1500,
        });
        await page.waitForTimeout(700);
        await page.screenshot({
          path: join(out, `s2-${name}-${lang}-${colorScheme}-${width}.png`),
        });
        // Off for the reason given in ../745-web-check/overview-web.mjs.
        await page.evaluate(axe);
        const { violations } = await page.evaluate(() =>
          window.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            rules: { "label-content-name-mismatch": { enabled: false } },
          }),
        );
        // The screen scrolls in its own container, which clips what does not fit: measure the
        // elements. Only the tab strip may run past the edge.
        const overflow = await page.evaluate(() =>
          Math.max(
            document.documentElement.scrollWidth - innerWidth,
            ...[
              ...document.querySelectorAll(
                '[data-testid="portfolio-screen"] *',
              ),
            ]
              .filter((e) => !e.closest('[data-testid="overview-tabs"]'))
              .map((e) =>
                Math.round(e.getBoundingClientRect().right - innerWidth),
              ),
          ),
        );
        const bad = violations.length > 0 || overflow > 0;
        failed ||= bad;
        console.log(
          bad ? "FAIL" : "PASS",
          name,
          lang,
          colorScheme,
          width,
          "overflow",
          overflow,
          violations.flatMap((v) =>
            v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 200)}`),
          ),
        );
      }
      if (name === "gaps") {
        // Every reason in one sheet on a short screen: Close must be reachable.
        await page.setViewportSize({ width: 390, height: 500 });
        await page
          .getByRole("button", { name: /^(Not all values|Nicht alle Werte)/ })
          .first()
          .click();
        await page.waitForTimeout(500);
        await page.screenshot({
          path: join(out, `s2-sheet-${lang}-${colorScheme}.png`),
        });
        const { violations } = await page.evaluate(() =>
          window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] }),
        );
        failed ||= violations.length > 0;
        console.log(
          violations.length ? "FAIL" : "PASS",
          "sheet",
          lang,
          colorScheme,
          violations.map((v) => v.id),
        );
        await page
          .getByRole("button", { name: /^(Close|Schliessen|Schließen)$/ })
          .click({ timeout: 5000 });
        await page
          .getByTestId("shared-dialog-scroll")
          .waitFor({ state: "detached" });
      }
      await context.close();
    }
await browser.close();
process.exit(failed ? 1 : 0);
