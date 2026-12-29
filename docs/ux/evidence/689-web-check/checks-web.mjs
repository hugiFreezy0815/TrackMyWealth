// #689: captures Data checks (S15), Reconcile (M15), the Overview banner and the header button, and
// reports axe WCAG 2.1 AA findings and horizontal overflow. All data is synthetic.
//   EXPO_PUBLIC_API_URL=http://localhost:8745 npx expo export -p web --output-dir <web export>
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<folder with playwright and axe-core>/node_modules node checks-web.mjs <out> [langs] [schemes] [widths]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [out, langs = "en,de", schemes = "light,dark", widths = "320,390,720,1100,1440"] =
  process.argv.slice(2);
mkdirSync(out, { recursive: true });

const check = (kind, extra) => ({
  kind,
  severity: "LIMITS_DETAIL",
  affectedSections: [],
  accountId: "giro",
  accountName: "Girokonto",
  portfolioId: "p3",
  portfolioName: "DKB",
  securityId: null,
  securityName: null,
  count: 1,
  periodStart: null,
  asOf: "2026-10-30",
  differenceAmount: null,
  currency: null,
  missingUnits: null,
  probableCause: null,
  reconciliationId: null,
  importBatchIds: [],
  securityIds: [],
  transactionIds: [],
  missingFields: [],
  ...extra,
});
const checks = {
  open: [
    check("BALANCE_DIFFERS", {
      severity: "AFFECTS_TOTAL",
      affectedSections: ["CASH_AND_SAVINGS"],
      differenceAmount: "-42.10",
      currency: "EUR",
      probableCause: "DUPLICATE_ENTRY",
      reconciliationId: "r1",
    }),
    check("COST_BASIS_MISSING", { accountId: "sq", accountName: "Swissquote Depot" }),
    check("SECURITY_UNRESOLVED", { accountId: "yuh", accountName: "Yuh", asOf: "2026-10-03" }),
    check("UNCATEGORISED", { accountId: "pk", accountName: "Privatkonto", count: 3 }),
  ],
  resolved: [
    {
      kind: "BALANCE_DIFFERS",
      accountId: "pk",
      accountName: "Privatkonto",
      portfolioId: "p1",
      portfolioName: "PostFinance",
      asOf: "2026-09-30",
      differenceAmount: "5.00",
      currency: "CHF",
      reconciliationId: "r0",
      resolution: "DISMISSED",
      resolvedAt: "2026-10-05T09:00:00Z",
    },
  ],
};
const answers = {
  "/data-checks": checks,
  "/accounts/viac": {
    id: "viac",
    portfolioId: "none",
    name: "3a Global 100",
    accountType: "PILLAR_3A",
    nativeCurrency: "CHF",
    nature: "ASSET",
    hasTransactions: true,
    status: "ACTIVE",
    version: 1,
    warnings: [],
  },
  "/accounts/viac/reconciliations/r1": {
    id: "r1",
    accountId: "viac",
    snapshotId: "s1",
    asOf: "2026-09-30",
    differenceAmount: "-12.40",
    currency: "CHF",
    probableCause: "UNRECORDED_FEE",
    status: "OPEN",
    resolvedAt: null,
    createdAt: "2026-10-01T08:00:00Z",
    resolutionNote: null,
    resolutionTransactionId: null,
    version: 3,
    finalized: false,
  },
  "/accounts/viac/snapshots/s1": { id: "s1", balance: "48758.95" },
};
const SCREENS = {
  overview: ["/overview", /betrifft|affects/],
  checks: ["/checks", /Privatkonto/],
  reconcile: ["/accounts/viac/reconcile?result=r1", /3a Global 100/],
  investments: ["/investments", /Datenprüfung|Data checks|Investments|Anlagen/],
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
// One page per language and scheme, side by side.
const runs = langs.split(",").flatMap((lang) => schemes.split(",").map((scheme) => [lang, scheme]));
await Promise.all(
  runs.map(async ([lang, colorScheme]) => {
    const context = await browser.newContext({
      locale: lang === "de" ? "de-CH" : "en-GB",
      colorScheme,
      viewport: { width: 1440, height: 1100 },
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => {
      failed = true;
      console.log("page error", e.message.slice(0, 300));
    });
    await page.route("**/api/v1/**", async (route) => {
      const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
      const headers = { "Access-Control-Allow-Origin": "*" };
      if (route.request().method() !== "GET") return route.continue();
      if (answers[path]) return route.fulfill({ json: answers[path], headers });
      if (path !== "/users/me") return route.continue();
      const response = await route.fetch();
      return route.fulfill({
        response,
        json: { ...(await response.json()), language: lang.toUpperCase() },
      });
    });
    await page.goto("http://localhost:8746/", { waitUntil: "networkidle" });
    await page.getByLabel(/^(Email|E-Mail)/).first().fill("anna@example.ch");
    await page.getByLabel(/^(Password|Passwort)$/).fill("synthetic-value");
    await page.getByRole("button", { name: /^(Sign in|Anmelden)/ }).last().click();
    await page.getByTestId("overview-section-tiles").waitFor({ timeout: 20000 });
    for (const [name, [path, ready]] of Object.entries(SCREENS)) {
      await page.evaluate((to) => {
        history.pushState({}, "", to);
        dispatchEvent(new PopStateEvent("popstate"));
      }, path);
      for (const width of widths.split(",").map(Number)) {
        await page.setViewportSize({ width, height: width < 1000 ? 1300 : 900 });
        await page.getByText(ready).first().waitFor({ timeout: 10000 });
        await page.waitForTimeout(400);
        await page.screenshot({ path: join(out, `${name}-${lang}-${colorScheme}-${width}.png`) });
        await page.evaluate(axe);
        const { violations } = await page.evaluate(() =>
          window.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            // Off for the reason given in ../745-web-check/README.md.
            rules: { "label-content-name-mismatch": { enabled: false } },
          }),
        );
        const wide = await page.evaluate(() =>
          [...document.querySelectorAll("div, span")]
            .filter((e) => e.offsetParent && !e.children.length)
            .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
            // The Overview's portfolio tabs scroll sideways (M03).
            .filter((e) => {
              for (let p = e.parentElement; p; p = p.parentElement)
                if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth)
                  return p === document.scrollingElement;
              return true;
            })
            .map((e) => e.textContent.slice(0, 40)),
        );
        const bad = violations.length > 0 || wide.length > 0;
        failed ||= bad;
        const found = violations.flatMap((v) =>
          v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 200)}`),
        );
        console.log(bad ? "FAIL" : "PASS", name, lang, colorScheme, width, wide, found);
      }
    }
    await context.close();
  }),
);
await browser.close();
process.exit(failed ? 1 : 0);
