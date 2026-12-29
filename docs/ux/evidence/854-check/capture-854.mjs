// #854: captures the review with ⋯ and "Edited", the correction sheet and "Show original", walks
// the acceptance checks, and runs axe on each state. All data is synthetic (data.mjs).
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<folder with playwright and axe-core>/node_modules node capture-854.mjs <out> [en,de] [light,dark] [widths]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { importApi, BATCH } from "./data.mjs";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [out, langs = "en,de", schemes = "light,dark", widths = "320,390,1440"] =
  process.argv.slice(2);
mkdirSync(out, { recursive: true });
const APP = "http://localhost:8746";
const T = {
  en: {
    resume: "Continue an earlier import",
    open: "Continue",
    correct: "Correct Synthetic grocery",
    save: "Save",
    refused: "INCOME must have a positive amount.",
    type: "Type",
    income: "Income",
    fee: "Fee",
    expense: "Expense",
    amount: "Amount",
    edited: "Edited · Show original: Synthetic railway",
    reset: "Use the file's value",
    error: "Correct row 14",
    close: "Close",
    row14: /Row 14 · not imported/,
    sheet: "Correct row",
    dup: "Possible duplicate",
  },
  de: {
    correct: "Synthetic grocery korrigieren",
    save: "Speichern",
    refused: "INCOME must have a positive amount.",
    type: "Art",
    income: "Einnahme",
    fee: "Gebühr",
    expense: "Ausgabe",
    amount: "Betrag",
    edited: "Bearbeitet · Original anzeigen: Synthetic railway",
    reset: "Wert der Datei verwenden",
    error: "Zeile 14 korrigieren",
    close: "Schliessen",
    row14: /Zeile 14 · nicht importiert/,
    sheet: "Zeile korrigieren",
    dup: "Mögliches Duplikat",
  },
};
const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
const report = (ok, ...rest) => {
  failed ||= !ok;
  console.log(ok ? "PASS" : "FAIL", ...rest);
};

async function run(lang, colorScheme, width) {
  const t = T[lang];
  const label = `${lang}-${width}-${colorScheme}`;
  const context = await browser.newContext({
    locale: lang === "de" ? "de-CH" : "en-GB",
    colorScheme,
    viewport: { width, height: 900 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) =>
    report(false, label, "page error", e.message.slice(0, 300)),
  );
  const api = importApi(lang === "de");
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace("/api/v1", "");
    if (req.method() === "OPTIONS") return route.fallback();
    if (path === "/users/me") {
      const response = await route.fetch();
      return route.fulfill({
        response,
        json: { ...(await response.json()), language: lang.toUpperCase() },
      });
    }
    const answer = api(
      req.method(),
      path,
      url.searchParams,
      req.headers()["if-match"],
      req.postDataJSON?.(),
    );
    if (!answer) return route.fallback();
    return route.fulfill({
      status: answer.status,
      json: answer.body,
      headers: { "access-control-allow-origin": APP },
      contentType:
        answer.status < 400 ? "application/json" : "application/problem+json",
    });
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const state = async (name) => {
    await page.waitForTimeout(500);
    const size = page.viewportSize();
    const needed = await page.evaluate(() =>
      Math.max(
        innerHeight,
        ...[...document.querySelectorAll("*")]
          .filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY))
          .map((e) => innerHeight + e.scrollHeight - e.clientHeight),
      ),
    );
    await page.setViewportSize({ width, height: Math.ceil(needed) });
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(out, `${name}-${label}.png`) });
    await page.evaluate(axe);
    const { violations } = await page.evaluate(() =>
      window.axe.run(document, {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      }),
    );
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll("div, span")]
        .filter(
          (e) =>
            e.offsetParent &&
            !e.children.length &&
            e.getBoundingClientRect().right > innerWidth + 1,
        )
        .map((e) => e.textContent.slice(0, 40)),
    );
    report(
      !violations.length && !wide.length,
      label,
      name,
      wide,
      violations.flatMap((v) =>
        v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)}`),
      ),
    );
    await page.setViewportSize(size);
  };
  const choose = async (field, option) => {
    await page
      .getByRole("button", { name: new RegExp(`^${field}`) })
      .last()
      .click();
    await page.getByRole("radio", { name: option, exact: true }).last().click();
  };
  await page.goto(APP + "/", { waitUntil: "networkidle" });
  await page
    .getByLabel(/^(Email|E-Mail)/)
    .first()
    .fill("anna@example.ch");
  await page.getByLabel(/^(Password|Passwort)$/).fill("synthetic-value");
  await page
    .getByRole("button", { name: /^(Sign in|Anmelden)/ })
    .last()
    .click();
  await page.getByTestId("overview-section-tiles").waitFor();
  await page.evaluate((batch) => {
    history.pushState({}, "", `/accounts/a1/imports/new?batchId=${batch}`);
    dispatchEvent(new PopStateEvent("popstate"));
  }, BATCH);
  await page.waitForTimeout(1200);
  if (!(await page.getByText(t.row14).count())) {
    await page
      .getByRole("button", {
        name: /(earlier|open|offene|früher|Continue|fortsetzen|Weiter)/i,
      })
      .first()
      .click();
    await page
      .getByRole("button", { name: /^(Continue|Fortsetzen|Weiter)/ })
      .last()
      .click();
  }
  await page.getByText(t.row14).waitFor();
  await state("review");
  await button(t.correct).click();
  await state("correct");
  // Refused by the ledger: the sheet keeps the input and names the reason.
  await choose(t.type, t.income);
  await button(t.save).click();
  await page.getByText(t.refused).waitFor();
  await state("refused");
  await choose(t.type, t.fee);
  await button(t.save).click();
  await page.getByText(t.sheet, { exact: true }).waitFor({ state: "detached" });
  report(
    (await page.getByText(/Edited|Bearbeitet/).count()) === 2,
    label,
    "the corrected row is marked",
  );
  await button(t.edited).click();
  await state("original");
  await button(t.reset).click();
  await page.waitForTimeout(800);
  report(
    (await page.getByText(/Edited|Bearbeitet/).count()) === 1,
    label,
    "the reset row is not",
  );
  await button(t.error).click();
  await state("error-row");
  await context.close();
}
for (const width of widths.split(",").map(Number))
  await Promise.all(
    langs
      .split(",")
      .flatMap((l) =>
        schemes
          .split(",")
          .map((c) =>
            run(l, c, width).catch((e) =>
              report(false, l, c, width, e.message.slice(0, 500)),
            ),
          ),
      ),
  );
await browser.close();
process.exit(failed ? 1 : 0);
