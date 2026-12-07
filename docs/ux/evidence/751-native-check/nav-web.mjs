// #751: on every route, exactly one navigation entry is current and it is the right one; also axe
// WCAG 2.1 AA and horizontal overflow. Data: ../745-web-check/mock-server.mjs plus the accounts and
// transactions of ../753-web-check/data.mjs.
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<folder with playwright + axe-core>/node_modules [TMW_APP=<app URL>] node nav-web.mjs <out> [langs] [schemes] [widths]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { accounts, answer } from "../753-web-check/data.mjs";
if (!process.env.NODE_PATH || process.argv.length < 3) {
  console.error(
    "Usage: NODE_PATH=<folder with playwright + axe-core>/node_modules [TMW_APP=<app URL>] node nav-web.mjs <out> [langs] [schemes] [widths]",
  );
  process.exit(2);
}
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [
  out,
  langs = "en,de",
  schemes = "light,dark",
  widths = "320,390,720,1024,1440",
] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
// The web app of the mock server; TMW_APP when another check already holds its port.
const APP = process.env.TMW_APP ?? "http://localhost:8746/";

// Route, the entry that must be current (phone/tablet, desktop), and what shows the screen is there.
// Each marker belongs to that screen only, so a route that fails to render cannot pass on the
// screen shown before it (text such as "DKB" is on the Overview as well).
const ROUTES = [
  [
    "overview",
    "/overview",
    ["/overview", "/overview"],
    { testId: "overview-section-tiles" },
  ],
  [
    "portfolio",
    "/overview/p3",
    ["/overview", "/overview"],
    { testId: "portfolio-screen" },
  ],
  [
    "account",
    "/accounts/g1",
    ["/overview", "/overview"],
    { testId: "account-detail" },
  ],
  [
    "transaction",
    "/accounts/g1/transactions/t1",
    ["/overview", "/overview"],
    { testId: "transaction-detail" },
  ],
  [
    "add-account",
    "/portfolios/p3/accounts/new",
    ["/overview", "/overview"],
    { heading: /^(Add account|Konto hinzufügen)$/ },
  ],
  [
    "add-portfolio",
    "/portfolios/new",
    ["/overview", "/overview"],
    { heading: /^(Add portfolio|Portfolio hinzufügen)$/ },
  ],
  [
    "import",
    "/imports/new",
    ["/overview", "/overview"],
    { heading: /^(Import statement|Kontoauszug importieren)$/ },
  ],
  [
    "investments",
    "/investments",
    ["/investments", "/investments"],
    { heading: /^(Investments|Anlagen)$/ },
  ],
  ["more", "/more", ["/more", null], { heading: /^(More|Mehr)$/ }],
  [
    "settings",
    "/settings",
    ["/more", "/settings"],
    { heading: /^(Settings|Einstellungen)$/ },
  ],
];

const LABELS = {
  en: {
    "/overview": "Overview",
    "/investments": "Investments",
    "/more": "More",
    "/settings": "Settings",
  },
  de: {
    "/overview": "Übersicht",
    "/investments": "Anlagen",
    "/more": "Mehr",
    "/settings": "Einstellungen",
  },
};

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
    await page.route("**/api/v1/**", async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname.replace("/api/v1", "");
      if (route.request().method() !== "GET") return route.continue();
      const json = answer(path, url.searchParams);
      if (json)
        return route.fulfill({
          json,
          headers: { "Access-Control-Allow-Origin": "*" },
        });
      // The add forms read one portfolio and the bank catalogue, which the mock server lacks.
      if (path === "/institutions/catalogue")
        return route.fulfill({
          json: {
            content: [],
            page: { number: 0, size: 50, totalElements: 0, totalPages: 0 },
          },
        });
      const one = /^\/portfolios\/([^/]+)$/.exec(path);
      if (one) {
        const list = await (
          await route.fetch({ url: url.origin + "/api/v1/portfolios" })
        ).json();
        const portfolio = list.content.find(({ id }) => id === one[1]);
        if (!portfolio)
          return route.fulfill({
            status: 404,
            json: {
              status: 404,
              code: "PORTFOLIO_NOT_FOUND",
              title: "Not found",
            },
          });
        return route.fulfill({ json: portfolio, headers: { ETag: '"1"' } });
      }
      if (!["/accounts", "/users/me"].includes(path)) return route.continue();
      const response = await route.fetch();
      const body = await response.json();
      if (path === "/accounts") body.content = accounts;
      else body.language = lang.toUpperCase();
      return route.fulfill({ response, json: body });
    });
    await page.goto(APP, { waitUntil: "networkidle" });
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
    for (const width of widths.split(",").map(Number))
      for (const [name, path, [compact, desktop], ready] of ROUTES) {
        const expected = width >= 1024 ? desktop : compact;
        // /more is the phone and tablet page; on a desktop Settings sits in the sidebar instead.
        if (expected === null) continue;
        await page.setViewportSize({
          width,
          height: width < 1000 ? 1500 : 1000,
        });
        await page.evaluate((to) => {
          history.pushState({}, "", to);
          dispatchEvent(new PopStateEvent("popstate"));
        }, path);
        const shown = ready.testId
          ? page.getByTestId(ready.testId).last()
          : page.getByRole("heading", { name: ready.heading }).first();
        if (
          !(await shown.waitFor({ timeout: 15000 }).then(
            () => true,
            () => false,
          ))
        ) {
          failed = true;
          await page.screenshot({
            path: join(
              out,
              `MISSING-${name}-${lang}-${colorScheme}-${width}.png`,
            ),
          });
          console.log(
            "FAIL",
            name,
            lang,
            colorScheme,
            width,
            "screen did not show",
          );
          continue;
        }
        await page.waitForTimeout(700);
        await page.screenshot({
          path: join(out, `${name}-${lang}-${colorScheme}-${width}.png`),
        });
        const current = await page.evaluate(() =>
          [...document.querySelectorAll('[aria-current="page"]')]
            // Not offsetParent: it is null for a visible position: fixed bar or sidebar.
            .filter((e) => e.checkVisibility())
            .map((e) => (e.getAttribute("aria-label") ?? e.textContent).trim()),
        );
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        );
        await page.evaluate(axe);
        // Off for the reason given in ../745-web-check/overview-web.mjs.
        const { violations } = await page.evaluate(() =>
          window.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            rules: { "label-content-name-mismatch": { enabled: false } },
          }),
        );
        const wrongTab =
          current.length !== 1 || current[0] !== LABELS[lang][expected];
        const bad = wrongTab || overflow || violations.length > 0;
        failed ||= bad;
        console.log(
          bad ? "FAIL" : "PASS",
          name,
          lang,
          colorScheme,
          width,
          `current=${current.join("|") || "none"}`,
          overflow ? "overflow" : "",
          violations.flatMap((v) =>
            v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)}`),
          ),
        );
      }
    await context.close();
  }
await browser.close();
process.exit(failed ? 1 : 0);
