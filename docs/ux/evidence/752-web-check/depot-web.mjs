// #752: captures the depot page (W03) and reports axe violations and horizontal overflow.
// Usage as portfolio-web.mjs. The figures are the synthetic ones of the Figma frame W03.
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
  widths = "390,1024,1100,1280,1440",
] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const AS_OF = "2026-09-30";
const position = (
  id,
  displayName,
  isin,
  quantity,
  price,
  value,
  cost,
  gain,
  percent,
) => ({
  securityId: id,
  displayName,
  isin,
  quantity,
  price,
  priceCurrency: "CHF",
  value,
  valueInAccountCurrency: value,
  costBasis: cost,
  costBasisCurrency: "CHF",
  costBasisInAccountCurrency: null,
  costBasisEstimated: false,
  costBasisSource: "STATEMENT",
  unrealisedGain: gain,
  unrealisedGainPercent: percent,
  unrealisedGainCurrency: "CHF",
  unrealisedGainInAccountCurrency: gain,
  unrealisedGainInAccountCurrencyPercent: percent,
  valueStatus: "CURRENT",
});
const positions = {
  accountId: "y1",
  currency: "CHF",
  asOf: AS_OF,
  source: "HOLDINGS_SNAPSHOT",
  complete: true,
  positions: [
    position(
      "1",
      "Vanguard FTSE All-World",
      "IE00B3RBWM25",
      "142",
      "114.20",
      "16216.40",
      "13695.90",
      "2520.50",
      "18.4",
    ),
    position(
      "2",
      "iShares Core SPI",
      "CH0237935652",
      "61",
      "158.35",
      "9659.35",
      "8853.65",
      "805.70",
      "9.1",
    ),
    position(
      "3",
      "UBS ETF MSCI EM",
      "LU0480132876",
      "210",
      "24.15",
      "5071.50",
      "4904.60",
      "166.90",
      "3.4",
    ),
    position(
      "4",
      "Novartis",
      "CH0012005267",
      "35",
      "92.40",
      "3234.00",
      "3045.20",
      "188.80",
      "6.2",
    ),
    position(
      "5",
      "Nestlé",
      "CH0038863350",
      "40",
      "79.12",
      "3164.80",
      "3580.00",
      "-415.20",
      "-11.6",
    ),
  ],
};
const snapshots = {
  content: [
    {
      id: "s1",
      accountId: "y1",
      snapshotDate: AS_OF,
      balance: "2065.65",
      currency: "CHF",
      holdings: [{ id: "h1" }],
      foreignCashBalances: [],
    },
  ],
  page: { number: 0, size: 20, totalElements: 1, totalPages: 1 },
};
const booking = (
  id,
  bookingDate,
  transactionType,
  counterpartyName,
  merchantDescription,
  amount,
) => ({
  id,
  accountId: "y1",
  bookingDate,
  transactionType,
  counterpartyName,
  merchantDescription,
  amount,
  currency: "CHF",
  categoryId: null,
  internalTransfer: false,
  warnings: [],
  version: 0,
});
const transactions = {
  content: [
    booking("t1", "2026-10-15", "DIVIDEND", "Novartis", "Dividend", "64.35"),
    booking(
      "t2",
      "2026-10-02",
      "BUY",
      "Vanguard FTSE All-World",
      "Buy 10 × CHF 112.80",
      "-1128.00",
    ),
    booking(
      "t3",
      "2026-09-12",
      "BUY",
      "Nestlé",
      "Buy 5 × CHF 80.10",
      "-400.50",
    ),
  ],
  page: { number: 0, size: 10, totalElements: 3, totalPages: 1 },
};
const item = {
  id: "y1",
  version: 1,
  name: "Yuh Depot",
  accountType: "SECURITIES",
  nature: "ASSET",
  portfolioId: "p2",
  portfolioName: "Yuh",
  currency: "CHF",
  archived: false,
  hasTransactions: true,
  balance: "39411.70",
  workspaceCurrency: "CHF",
  balanceInWorkspaceCurrency: "39411.70",
  valueKnown: true,
  valueStatus: "CURRENT",
  valueBasis: "LATEST_SNAPSHOT",
  asOf: "2026-10-20",
  valueSourceDate: AS_OF,
  warnings: [],
};
const summary = {
  ...item,
  nativeCurrency: "CHF",
  holdsPositions: true,
  status: "ACTIVE",
  archivedAt: null,
  openedAt: null,
  reconciliation: {
    status: "RECONCILED",
    reason: null,
    asOf: AS_OF,
    openDifference: null,
    currency: null,
  },
};
const row = {
  accountId: "y1",
  name: "Yuh Depot",
  accountType: "SECURITIES",
  nature: "ASSET",
  currency: "CHF",
  balance: "39411.70",
  valueInPortfolioCurrency: "39411.70",
  valueKnown: true,
  valueStatus: "CURRENT",
  valueSourceDate: AS_OF,
  warnings: [],
  positionsCount: 5,
  positionsAsOf: AS_OF,
  totalReturn: "3266.70",
  totalReturnPercent: "9.6",
  missingCostBasisCount: null,
  foreignCurrencyCostBasisCount: null,
  dueDate: null,
  linkedPropertyAccountId: null,
  maskedIdentifier: null,
  reconciliationStatus: "RECONCILED",
  statementDate: null,
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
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
    await page.route("**/api/v1/**", async (route) => {
      const { pathname } = new URL(route.request().url());
      const path = pathname.replace("/api/v1", "");
      const own = {
        "/accounts/y1": summary,
        "/accounts/y1/positions": positions,
        "/accounts/y1/snapshots": snapshots,
        "/accounts/y1/transactions": transactions,
      }[path];
      if (own && route.request().method() === "GET")
        return route.fulfill({
          json: own,
          headers: { "Access-Control-Allow-Origin": "*" },
        });
      if (
        !["/accounts", "/portfolios/p2/view", "/users/me"].includes(path) ||
        route.request().method() !== "GET"
      )
        return route.continue();
      const response = await route.fetch();
      const json = await response.json();
      if (path === "/accounts") json.content = [...json.content, item];
      else if (path === "/users/me") json.language = lang.toUpperCase();
      else
        json.sections = [
          {
            section: "DEPOT",
            subtotal: "39411.70",
            subtotalInWorkspaceCurrency: "39411.70",
            complete: true,
            valueStatus: "CURRENT",
            accounts: [row],
          },
        ];
      return route.fulfill({ response, json });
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
    await page.getByRole("tab", { name: "Yuh" }).click();
    await page
      .getByRole("button", { name: /^(Open depot|Depot öffnen)/ })
      .click();
    await page.getByText("Vanguard FTSE All-World").first().waitFor();
    for (const width of widths.split(",").map(Number)) {
      await page.setViewportSize({ width, height: width < 1000 ? 1800 : 1180 });
      await page.waitForTimeout(700);
      await page.screenshot({
        path: join(out, `w03-${lang}-${colorScheme}-${width}.png`),
      });
      // Off for the reason given in ../745-web-check/overview-web.mjs.
      await page.evaluate(axe);
      const { violations } = await page.evaluate(() =>
        window.axe.run(document, {
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          rules: { "label-content-name-mismatch": { enabled: false } },
        }),
      );
      const overflow = await page.evaluate(() =>
        Math.max(
          document.documentElement.scrollWidth - innerWidth,
          ...[
            ...document.querySelectorAll(
              "table, table *, input, [role=button]",
            ),
          ].map((e) =>
            Math.round(e.getBoundingClientRect().right - innerWidth),
          ),
        ),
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
          v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 200)}`),
        ),
      );
    }
    await context.close();
  }
await browser.close();
process.exit(failed ? 1 : 0);
