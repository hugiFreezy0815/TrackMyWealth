// #745: captures the Overview and reports axe violations and horizontal overflow.
//   node mock-server.mjs <web export> &
//   NODE_PATH=<mobile>/node_modules node overview-web.mjs <out directory> [langs] [schemes] [widths]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [
  out,
  langs = "en,de",
  schemes = "light,dark",
  widths = "320,390,720,1100,1440",
] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
for (const lang of langs.split(","))
  for (const colorScheme of schemes.split(",")) {
    const context = await browser.newContext({
      locale: lang === "de" ? "de-CH" : "en-GB",
      colorScheme,
      viewport: { width: 1440, height: 1200 },
    });
    const page = await context.newPage();
    page.on("pageerror", (e) =>
      console.log("page error", e.message.slice(0, 300)),
    );
    page.on(
      "console",
      (m) =>
        m.type() === "error" && console.log("console", m.text().slice(0, 300)),
    );
    await page.route("**/api/v1/users/me", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        json: { ...(await response.json()), language: lang.toUpperCase() },
      });
    });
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
    for (const width of widths.split(",").map(Number)) {
      await page.setViewportSize({ width, height: width < 1000 ? 2400 : 1250 });
      await page.waitForTimeout(700);
      await page.screenshot({
        path: join(out, `s1-${lang}-${colorScheme}-${width}.png`),
      });
      // Off: the app speaks amounts in words ("478160.56 Swiss francs") and logo initials are decorative,
      // so labels differ from the visible text on purpose (default in axe 4.14, experimental before).
      await page.evaluate(axe);
      const { violations } = await page.evaluate(() =>
        window.axe.run(document, {
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          rules: { "label-content-name-mismatch": { enabled: false } },
        }),
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      const bad = violations.length > 0 || overflow > 0;
      failed ||= bad;
      console.log(
        bad ? "FAIL" : "PASS",
        lang,
        colorScheme,
        width,
        "overflow",
        overflow,
        violations.flatMap((v) =>
          v.nodes.map(
            (n) =>
              `${v.id}: ${n.html.slice(0, 150)} ${(n.any[0] ?? n.all[0] ?? n.none[0])?.message ?? ""}`,
          ),
        ),
      );
    }
    // The return column follows the selected period; S2 and S3 share changed components.
    if (colorScheme === "light") {
      await page.setViewportSize({ width: 1440, height: 1250 });
      await page.getByRole("radio", { name: /^(1Y|1J)/ }).click();
      await page.waitForTimeout(700);
      const table = await page.getByTestId("portfolios-table").innerText();
      console.log(
        "1Y column",
        lang,
        /[+]3\.6%/.test(table) && !/[+]0\.9%/.test(table),
      );
      for (const path of [
        "/overview/p4",
        "/accounts/a2",
        "/accounts/a3",
        "/investments",
      ])
        for (const width of [390, 1440]) {
          await page.setViewportSize({
            width,
            height: width < 1000 ? 1400 : 1000,
          });
          await page.evaluate((to) => {
            history.pushState({}, "", to);
            dispatchEvent(new PopStateEvent("popstate"));
          }, path);
          await page.waitForTimeout(1200);
          await page.screenshot({
            path: join(
              out,
              `shared${path.replaceAll("/", "-")}-${lang}-${width}.png`,
            ),
          });
        }
    }
    await context.close();
  }
await browser.close();
process.exit(failed ? 1 : 0);
