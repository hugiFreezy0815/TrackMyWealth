// #755: walks S5 add portfolio, S6 add account and S7 import (file, review) on the web app and
// reports axe WCAG 2.1 AA violations and horizontal overflow. Runs against a local stack with a
// synthetic member (TMW_EMAIL, TMW_PASSWORD) who has a DKB portfolio (DKB_ID), and imports the
// synthetic file next to this script. Every import it opens is discarded again through ×.
// Usage: NODE_PATH=<dir with playwright-core and axe-core> node entry-web.mjs <out> [langs] [schemes] [widths]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright-core");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [
  out,
  langs = "en,de",
  schemes = "light,dark",
  widths = "320,390,1024,1440",
] = process.argv.slice(2);
const APP = process.env.TMW_APP ?? "http://localhost:8086";
const DKB = process.env.DKB_ID;
const FILE = fileURLToPath(
  new URL("./dkb-girokonto-synthetic.csv", import.meta.url),
);
mkdirSync(out, { recursive: true });

const L = {
  en: {
    savings: "Savings account",
    choose: /^Choose file/,
    recognised: "Recognised",
    review: "Review",
    close: /^Close$/,
    discard: "Discard",
    commit: /^Import \d+ transactions?$/,
  },
  de: {
    savings: "Sparkonto",
    choose: /^Datei auswählen/,
    recognised: "Erkannt",
    review: "Prüfen",
    close: /^Schlie(ß|ss)en$/,
    discard: "Verwerfen",
    commit: /^\d+ Buchung(en)? importieren$/,
  },
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failures = 0;
let checks = 0;

async function check(page, name) {
  await page.waitForTimeout(600);
  checks += 1;
  const overflow = await page.evaluate(
    () => document.scrollingElement.scrollWidth - window.innerWidth,
  );
  await page.evaluate(axe);
  const result = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
      // As in #745 and #753: react-native-web labels differ from the visible text by design.
      rules: { "label-content-name-mismatch": { enabled: false } },
    }),
  );
  const violations = result.violations.map(
    (v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(" ")}`,
  );
  if (overflow > 0 || violations.length) {
    failures += 1;
    console.log(`FAIL ${name}: overflow ${overflow}px`, violations);
  }
  await page.screenshot({ path: `${out}/${name}.png` });
}

const go = (page, path) =>
  page.evaluate((p) => {
    history.pushState({}, "", p);
    dispatchEvent(new PopStateEvent("popstate"));
  }, path);

for (const lang of langs.split(","))
  for (const colorScheme of schemes.split(",")) {
    const t = L[lang];
    const context = await browser.newContext({
      locale: lang === "de" ? "de-CH" : "en-GB",
      colorScheme,
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    page.on("pageerror", (e) =>
      console.log("page error", e.message.slice(0, 300)),
    );
    // The member's language decides the app's language.
    await page.route("**/api/v1/users/me", async (route) => {
      if (route.request().method() !== "GET") return route.continue();
      const response = await route.fetch();
      const body = await response.json();
      body.language = lang.toUpperCase();
      return route.fulfill({ response, json: body });
    });
    await page.goto(APP + "/", { waitUntil: "networkidle" });
    await page.getByLabel(/^(Email|E-Mail)$/).fill(process.env.TMW_EMAIL);
    await page
      .getByLabel(/^(Password|Passwort)$/)
      .fill(process.env.TMW_PASSWORD);
    await page
      .getByRole("button", { name: /^(Sign in|Anmelden)$/ })
      .last()
      .click();
    await page
      .getByText(/Good (morning|afternoon|evening)|Guten/)
      .first()
      .waitFor({ timeout: 30000 });

    for (const width of widths.split(",").map(Number)) {
      const tag = `${lang}-${colorScheme}-${width}`;
      await page.setViewportSize({ width, height: width < 1000 ? 900 : 900 });
      await go(page, "/portfolios/new");
      await page
        .getByText("DKB", { exact: true })
        .first()
        .waitFor({ timeout: 20000 });
      await check(page, `s5-${tag}`);
      await page.getByText("DKB", { exact: true }).first().click();
      await check(page, `s5-picked-${tag}`);

      await go(page, `/portfolios/${DKB}/accounts/new`);
      await page.getByText(t.savings).first().waitFor({ timeout: 20000 });
      await page.getByText(t.savings).first().click();
      await check(page, `s6-${tag}`);

      await go(page, "/imports/new");
      await page
        .getByRole("button", { name: t.choose })
        .first()
        .waitFor({ timeout: 20000 });
      await check(page, `s7-${tag}`);
      const chooser = page.waitForEvent("filechooser");
      await page.getByRole("button", { name: t.choose }).first().click();
      await (await chooser).setFiles(FILE);
      await page
        .getByText(t.recognised, { exact: true })
        .first()
        .waitFor({ timeout: 30000 });
      await check(page, `s7-file-${tag}`);
      await page.getByRole("button", { name: t.review, exact: true }).click();
      await page
        .getByRole("button", { name: t.commit })
        .waitFor({ timeout: 30000 });
      await check(page, `s7-review-${tag}`);
      // × asks before the open import goes; Discard removes it, so every run starts clean.
      await page.getByRole("button", { name: t.close }).first().click();
      await page
        .getByRole("button", { name: t.discard, exact: true })
        .last()
        .click();
      await page.waitForURL((url) => !url.pathname.startsWith("/imports"), {
        timeout: 20000,
      });
    }
    await context.close();
  }
await browser.close();
console.log(`${checks} checks, ${failures} failed`);
process.exit(failures ? 1 : 0);
