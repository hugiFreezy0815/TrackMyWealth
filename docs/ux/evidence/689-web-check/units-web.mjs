// #689, part 2: the units check (M28 card, M36 sheet, W18 panel, depot page) and "Add cost basis".
// Reports axe WCAG 2.1 AA findings and horizontal overflow, and walks the flow once against a
// stateful mock that checks If-Match. All data is synthetic. Setup as in checks-web.mjs:
//   node units-web.mjs <out> [langs] [schemes] [widths]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { answers } from "./data.mjs";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [
  out,
  langs = "en,de",
  schemes = "light,dark",
  widths = "320,390,720,1100,1440",
] = process.argv.slice(2);
// Another port when a second check runs on the same computer.
const WEB = process.env.WEB_URL ?? "http://localhost:8746/";
mkdirSync(out, { recursive: true });

const DATE = "2026-10-31";
const FUNDS = [
  [
    "world",
    "Vanguard FTSE All-World",
    "312.5",
    "31204.10",
    "27083.80",
    "4120.30",
    "15.2",
  ],
  ["spi", "iShares Core SPI", "120", "18770.00", "16867.60", "1902.40", "11.3"],
  ["em", "Xtrackers MSCI EM", "140", "6120.30", "6331.00", "-210.70", "-3.3"],
  ["btc", "Bitcoin ETP", "52", "5110.00", null, null, null],
];
const newSnapshot = () => ({
  id: "snap",
  accountId: "sq",
  snapshotDate: DATE,
  balance: null,
  currency: "CHF",
  source: "DOCUMENT",
  openingBalance: false,
  createdAt: "2026-11-01T08:00:00Z",
  updatedAt: null,
  unitsConfirmedAt: null,
  version: 1,
  foreignCashBalances: [],
  holdings: FUNDS.map(([id, name, quantity, value, cost]) => ({
    id: "h-" + id,
    securityId: id,
    isin: null,
    securityDisplayName: name,
    quantity,
    reportedCostBasis: cost,
    reportedCostBasisCurrency: cost && "CHF",
    costBasisInAccountCurrency: null,
    costBasisIsEstimated: false,
    reportedPrice: null,
    reportedValue: value,
    reportedCurrency: "CHF",
    correction: null,
  })),
});
const depotRow = {
  accountId: "sq",
  name: "Swissquote Depot",
  accountType: "DEPOT",
  nature: "ASSET",
  currency: "CHF",
  balance: "61204.40",
  valueInPortfolioCurrency: "61204.40",
  valueKnown: true,
  valueStatus: "CURRENT",
  valueSourceDate: DATE,
  warnings: [],
  positionsCount: 4,
  positionsAsOf: DATE,
  totalReturn: "6738.40",
  totalReturnPercent: "13.4",
  missingCostBasisCount: 1,
  foreignCurrencyCostBasisCount: null,
  dueDate: null,
  linkedPropertyAccountId: null,
  maskedIdentifier: null,
  reconciliationStatus: "NOT_APPLICABLE",
  statementDate: null,
};
const page = (content) => ({
  content,
  page: { number: 0, size: 50, totalElements: content.length, totalPages: 1 },
});

/** The mock's answer, or undefined to let the shared mock server answer. */
function answer(state, method, path, headers, body) {
  const { snapshot } = state;
  if (method !== "GET") {
    if (!path.startsWith("/accounts/sq/snapshots/snap/")) return undefined;
    state.writes.push([method, path, headers["if-match"], body]);
    if (headers["if-match"] !== `"${snapshot.version}"`)
      return { status: 412, code: "VERSION_CONFLICT" };
    snapshot.version += 1;
    if (path.endsWith("/units-confirmation"))
      snapshot.unitsConfirmedAt = "2026-11-02T08:00:00Z";
    else {
      const row = snapshot.holdings.find(
        ({ securityId }) => path.split("/")[6] === securityId,
      );
      row.correction = {
        correctedAt: "2026-11-02T08:00:00Z",
        costBasisEntered: body.costBasis != null,
        statementQuantity: row.quantity,
        statementValue: row.reportedValue,
        statementCostBasis: row.reportedCostBasis,
        statementCostBasisCurrency: row.reportedCostBasisCurrency,
      };
      row.quantity = body.quantity ?? row.quantity;
      row.reportedCostBasis = body.costBasis ?? null;
      row.reportedCostBasisCurrency = body.costBasisCurrency ?? null;
    }
    return snapshot;
  }
  if (path === "/portfolios/p1/view")
    return {
      portfolioId: "p1",
      name: "Swissquote",
      portfolioType: "MIXED",
      portfolioTypeOverridden: false,
      personalAssetsDefault: false,
      portfolioCurrency: "CHF",
      workspaceCurrency: "CHF",
      asOf: DATE,
      total: "61204.40",
      totalInWorkspaceCurrency: "61204.40",
      complete: true,
      valueStatus: "CURRENT",
      warnings: [],
      institutionName: null,
      logoUrl: null,
      conversionRate: null,
      conversionRateDate: null,
      conversionRateCarriedForward: false,
      conversionRateStale: false,
      lastImport: null,
      sections: [
        {
          section: "DEPOT",
          subtotal: "61204.40",
          subtotalInWorkspaceCurrency: "61204.40",
          complete: true,
          valueStatus: "CURRENT",
          accounts: [depotRow],
        },
      ],
    };
  if (path === "/accounts/sq/snapshots") return page([snapshot]);
  if (path === "/accounts/sq/positions")
    return {
      accountId: "sq",
      currency: "CHF",
      asOf: DATE,
      source: "HOLDINGS_SNAPSHOT",
      complete: true,
      positions: snapshot.holdings.map((row, index) => ({
        securityId: row.securityId,
        displayName: row.securityDisplayName,
        isin: null,
        quantity: row.quantity,
        quantityCorrected: row.correction != null,
        price: null,
        priceCurrency: "CHF",
        value: row.reportedValue,
        valueInAccountCurrency: row.reportedValue,
        costBasis: row.reportedCostBasis,
        costBasisCurrency: row.reportedCostBasisCurrency,
        costBasisInAccountCurrency: null,
        costBasisEstimated: false,
        costBasisSource: row.reportedCostBasis && "STATEMENT",
        unrealisedGain: row.reportedCostBasis && FUNDS[index][5],
        unrealisedGainPercent: row.reportedCostBasis && FUNDS[index][6],
        unrealisedGainCurrency: row.reportedCostBasisCurrency,
        unrealisedGainInAccountCurrency:
          row.reportedCostBasis && FUNDS[index][5],
        unrealisedGainInAccountCurrencyPercent:
          row.reportedCostBasis && FUNDS[index][6],
        valueStatus: "CURRENT",
      })),
    };
  if (path === "/accounts/sq")
    return {
      ...answers["/accounts/viac"],
      id: "sq",
      portfolioId: "p1",
      name: "Swissquote Depot",
      accountType: "DEPOT",
      holdsPositions: true,
      hasTransactions: false,
      reconciliation: {
        status: "NOT_APPLICABLE",
        reason: null,
        asOf: null,
        openDifference: null,
        currency: null,
      },
    };
  return answers[path];
}

const compare = /^(Compare|Vergleichen)$/;
const dialog = (p) => p.getByTestId("shared-dialog-overlay");
const openSheet = async (p) => {
  await p.getByRole("button", { name: compare }).click();
  await p
    .getByRole("radio", { name: /^(Matches|Stimmt), Vanguard/ })
    .last()
    .click();
  await p
    .getByRole("radio", { name: /^(Differs|Weicht ab), Xtrackers/ })
    .last()
    .click();
  await p
    .getByLabel(/^(What does your broker show|Was zeigt dein Broker)/)
    .last()
    .fill("150");
};
const openCost = (p) =>
  p
    .getByRole("button", { name: /^(Add cost basis|Einstandswert erfassen)$/ })
    .click();
const SCREENS = {
  card: ["/investments?account=sq", compare],
  depot: ["/accounts/sq?tab=positions", compare],
  checks: ["/checks", /Girokonto/],
  sheet: ["/investments?account=sq", compare, openSheet],
  costBasis: ["/checks?kind=COST_BASIS_MISSING", /Swissquote/, openCost],
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
const fail = (...text) => {
  failed = true;
  console.log("FAIL", ...text);
};

async function signedIn(lang, colorScheme, width) {
  const context = await browser.newContext({
    locale: lang === "de" ? "de-CH" : "en-GB",
    colorScheme,
    viewport: { width, height: 1100 },
  });
  const p = await context.newPage();
  const state = { snapshot: newSnapshot(), writes: [] };
  p.on("pageerror", (e) => fail("page error", e.message.slice(0, 300)));
  await p.route("**/api/v1/**", async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.continue();
    const path = new URL(request.url()).pathname.replace("/api/v1", "");
    const json = answer(
      state,
      request.method(),
      path,
      request.headers(),
      request.postDataJSON?.(),
    );
    if (json)
      return route.fulfill({
        json,
        status: json.code ? json.status : 200,
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    if (path !== "/users/me") return route.continue();
    const response = await route.fetch();
    return route.fulfill({
      response,
      json: { ...(await response.json()), language: lang.toUpperCase() },
    });
  });
  await p.goto(WEB, { waitUntil: "networkidle" });
  await p
    .getByLabel(/^(Email|E-Mail)/)
    .first()
    .fill("anna@example.ch");
  await p.getByLabel(/^(Password|Passwort)$/).fill("synthetic-value");
  await p
    .getByRole("button", { name: /^(Sign in|Anmelden)/ })
    .last()
    .click();
  await p.getByTestId("overview-section-tiles").waitFor({ timeout: 20000 });
  return { p, state, context };
}
const go = (p, to) =>
  p.evaluate((url) => {
    history.pushState({}, "", url);
    dispatchEvent(new PopStateEvent("popstate"));
  }, to);

async function capture(lang, scheme) {
  const { p, context } = await signedIn(lang, scheme, 1440);
  for (const [name, [path, ready, act]] of Object.entries(SCREENS)) {
    for (const width of widths.split(",").map(Number)) {
      await p.setViewportSize({ width, height: width < 1000 ? 1300 : 900 });
      await go(p, path);
      await p.getByText(ready).first().waitFor({ timeout: 10000 });
      // Opened at each width: crossing a layout breakpoint closes a sheet.
      if (act) {
        await act(p);
        await dialog(p).waitFor({ timeout: 5000 });
      }
      await p.waitForTimeout(400);
      await p.screenshot({
        path: join(out, `${name}-${lang}-${scheme}-${width}.png`),
      });
      await p.evaluate(axe);
      const { violations } = await p.evaluate(() =>
        window.axe.run(document, {
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          // Off for the reason given in ../745-web-check/README.md.
          rules: { "label-content-name-mismatch": { enabled: false } },
        }),
      );
      const wide = await p.evaluate(() =>
        [...document.querySelectorAll("div, span, input")]
          .filter((e) => e.offsetParent && !e.children.length)
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
          .map((e) => e.textContent.slice(0, 40)),
      );
      const found = violations.flatMap((v) =>
        v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 200)}`),
      );
      const text = [name, lang, scheme, width];
      if (found.length || wide.length) fail(...text, wide, found);
      else console.log("PASS", ...text);
      if (act) {
        await p.keyboard.press("Escape");
        await dialog(p).waitFor({ state: "detached", timeout: 5000 });
      }
    }
  }
  await context.close();
}

/** Correct one position, confirm, then enter the missing cost basis: four rows, three writes. */
async function flow() {
  const { p, state, context } = await signedIn("en", "light", 390);
  await go(p, SCREENS.sheet[0]);
  await openSheet(p);
  for (const name of ["iShares", "Bitcoin"])
    await dialog(p)
      .getByRole("radio", { name: new RegExp("^Matches, " + name) })
      .click();
  await dialog(p).getByRole("button", { name: "Done" }).click();
  await p.getByTestId("units-corrected").waitFor({ timeout: 10000 });
  if (await p.getByTestId("units-check-card").count()) fail("card still open");
  await p.screenshot({ path: join(out, "flow-corrected.png") });
  await go(p, SCREENS.costBasis[0]);
  await openCost(p);
  await dialog(p)
    .getByLabel(/^Total cost, Bitcoin/)
    .fill("4'800.00");
  await dialog(p).getByRole("button", { name: "Save" }).click();
  await dialog(p).waitFor({ state: "detached", timeout: 10000 });
  const sent = JSON.stringify(
    state.writes.map(([method, path, version, body]) => [
      method,
      path.split("/").slice(5).join("/"),
      version,
      body,
    ]),
  );
  const expected = JSON.stringify([
    ["PUT", "holdings/em/correction", '"1"', { quantity: "150" }],
    ["PUT", "units-confirmation", '"2"', null],
    [
      "PUT",
      "holdings/btc/correction",
      '"3"',
      {
        costBasis: "4800.00",
        costBasisCurrency: "CHF",
        costBasisIsEstimated: false,
      },
    ],
  ]);
  if (sent === expected) console.log("PASS flow");
  else fail("flow", sent);
  await context.close();
}

const runs = langs
  .split(",")
  .flatMap((lang) =>
    schemes.split(",").map((scheme) => () => capture(lang, scheme)),
  );
for (const result of await Promise.allSettled([flow, ...runs].map((r) => r())))
  if (result.status === "rejected") fail(String(result.reason).slice(0, 600));
await browser.close();
process.exit(failed ? 1 : 0);
