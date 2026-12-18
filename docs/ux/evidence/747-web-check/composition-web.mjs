// #747: captures the W01 Composition card at 1440 px and reports axe violations in it.
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<folder with playwright and axe-core>/node_modules \
//     node composition-web.mjs <out directory> [langs] [schemes]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [out, langs = "en,de", schemes = "light,dark"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
for (const lang of langs.split(","))
  for (const colorScheme of schemes.split(",")) {
    const context = await browser.newContext({
      locale: lang === "de" ? "de-CH" : "en-GB",
      colorScheme,
      viewport: { width: 1440, height: 1180 },
    });
    const page = await context.newPage();
    page.on("pageerror", (e) =>
      console.log("page error", e.message.slice(0, 300)),
    );
    // The member's language decides the app's language after sign-in.
    await page.route("**/api/v1/users/me", async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      body.language = lang.toUpperCase();
      return route.fulfill({ response, json: body });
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
    const card = page.getByTestId("overview-composition");
    await card.waitFor({ timeout: 20000 });
    await page.waitForTimeout(900);
    const box = await card.boundingBox();
    await card.screenshot({ path: join(out, `${lang}-${colorScheme}.png`) });
    await page.evaluate(axe);
    const { violations } = await page.evaluate(() =>
      window.axe.run("[data-testid=overview-composition]", {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      }),
    );
    failed ||= violations.length > 0;
    console.log(
      violations.length ? "FAIL" : "PASS",
      lang,
      colorScheme,
      `${Math.round(box.width)}x${Math.round(box.height)}`,
      violations.flatMap((v) =>
        v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)}`),
      ),
    );
    await context.close();
  }
await browser.close();
process.exit(failed ? 1 : 0);
