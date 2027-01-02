// #769: walks the add-transaction form on the web, checks what it sends, and runs axe on each
// state. All data is synthetic.
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<mobile>/node_modules AXE=<axe.min.js> node capture-769.mjs <out> [en,de] [light,dark] [widths]
// APP overrides the app's address (default http://localhost:8746).
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(process.env.AXE, "utf8");
const [out, langs = "en,de", schemes = "light,dark", widths = "320,390,1440"] =
  process.argv.slice(2);
mkdirSync(out, { recursive: true });
const APP = process.env.APP ?? "http://localhost:8746";
const ISIN = "IE00B3RBWM25";
const T = {
  en: {
    open: /^Add( transaction)?$/,
    save: "Save transaction",
    amount: "Amount",
    description: "Description",
    account: "Account",
    required: "Required.",
    transfer: "Transfer",
    dividend: "Dividend",
    security: "Security",
    search: "Search by name or ISIN",
    add: "Add a new security",
    created: "New security",
    units: "Units",
    price: "Price per unit",
    fee: "Fee (optional)",
    total: "Total",
    settlement: "Settlement date",
    refused: "This is not possible with these entries.",
    cancel: "Cancel",
    back: "Back",
    discard: "Discard your entries?",
    keep: "Keep editing",
  },
  de: {
    open: /^(Transaktion )?[Hh]inzufügen$/,
    save: "Transaktion speichern",
    amount: "Betrag",
    description: "Beschreibung",
    account: "Konto",
    required: "Pflichtfeld.",
    transfer: "Übertrag",
    dividend: "Dividende",
    security: "Wertpapier",
    search: "Nach Name oder ISIN suchen",
    add: "Neues Wertpapier hinzufügen",
    created: "Neues Wertpapier",
    units: "Anteile",
    price: "Preis pro Anteil",
    fee: "Gebühr (optional)",
    total: "Total",
    settlement: "Valutadatum",
    refused: /Mit diesen Angaben ist die Aktion nicht möglich/,
    cancel: "Abbrechen",
    back: "Zurück",
    discard: "Eingaben verwerfen?",
    keep: "Weiter bearbeiten",
  },
};
const page = (content) => ({
  content,
  page: { number: 0, size: 100, totalElements: content.length, totalPages: 1 },
});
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
  const tab = await context.newPage();
  tab.setDefaultTimeout(10000);
  tab.on("pageerror", (e) => report(false, label, e.message.slice(0, 300)));
  const posts = [];
  let refuse = false;
  await tab.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname.replace("/api/v1", "");
    const reply = (json, status = 200) =>
      route.fulfill({
        status,
        json,
        headers: { "access-control-allow-origin": APP },
        contentType:
          status < 400 ? "application/json" : "application/problem+json",
      });
    if (req.method() === "OPTIONS") return route.fallback();
    if (req.method() === "POST" && path.endsWith("/transactions")) {
      posts.push({
        body: req.postDataJSON(),
        key: req.headers()["idempotency-key"],
      });
      return refuse
        ? reply(
            { status: 422, title: "Unprocessable", code: "UNPROCESSABLE" },
            422,
          )
        : reply({ id: "t1", version: 0 }, 201);
    }
    if (path === "/users/me" || path === "/accounts") {
      const json = await (await route.fetch()).json();
      if (path === "/users/me")
        return reply({ ...json, language: lang.toUpperCase() });
      const first = json.content[0];
      return reply(
        page([
          ...json.content,
          {
            ...first,
            id: "d1",
            name: "Synthetic depot",
            accountType: "SECURITIES",
          },
        ]),
      );
    }
    if (path === "/accounts/d1") {
      const url = req.url().replace("/accounts/d1", "/accounts/a1");
      const json = await (await route.fetch({ url })).json();
      return reply({
        ...json,
        id: "d1",
        name: "Synthetic depot",
        accountType: "SECURITIES",
        holdsPositions: true,
      });
    }
    if (path === "/positions")
      return reply({
        positions: [
          {
            securityId: "s1",
            displayName: "Synthetic World ETF",
            isin: "IE00B4L5Y983",
          },
        ],
      });
    if (path === "/securities")
      return reply(
        { status: 404, title: "Not found", code: "NOT_FOUND" },
        404,
      );
    return route.fallback();
  });
  const button = (name) => tab.getByRole("button", { name, exact: true });
  const field = (name) => tab.getByLabel(name, { exact: true });
  const state = async (name) => {
    await tab.waitForTimeout(300);
    const size = tab.viewportSize();
    const needed = await tab.evaluate(() =>
      Math.max(
        innerHeight,
        ...[...document.querySelectorAll("*")]
          .filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY))
          .map((e) => innerHeight + e.scrollHeight - e.clientHeight),
      ),
    );
    await tab.setViewportSize({ width, height: Math.ceil(needed) });
    await tab.waitForTimeout(200);
    await tab.screenshot({ path: join(out, `${name}-${label}.png`) });
    await tab.evaluate(axe);
    const { violations } = await tab.evaluate(() =>
      window.axe.run(document, {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      }),
    );
    const wide = await tab.evaluate(() =>
      [...document.querySelectorAll("div, span, input")]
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
        v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 200)}`),
      ),
    );
    await tab.setViewportSize(size);
  };
  const go = (path) =>
    tab.evaluate((to) => {
      history.pushState({}, "", to);
      dispatchEvent(new PopStateEvent("popstate"));
    }, path);

  await tab.goto(APP + "/", { waitUntil: "networkidle" });
  await tab
    .getByLabel(/^(Email|E-Mail)/)
    .first()
    .fill("anna@example.ch");
  await tab.getByLabel(/^(Password|Passwort)$/).fill("synthetic-value");
  await tab
    .getByRole("button", { name: /^(Sign in|Anmelden)/ })
    .last()
    .click();
  await tab.getByTestId("overview-section-tiles").waitFor();

  // An expense from the account's own button.
  await go("/accounts/a1");
  await tab.getByRole("button", { name: t.open }).waitFor();
  await state("account");
  await tab.getByRole("button", { name: t.open }).click();
  await button(t.save).click();
  await tab.getByText(t.required).first().waitFor();
  report(posts.length === 0, label, "nothing sent while fields are missing");
  await state("required");
  await field(t.amount).fill("84.35");
  await field(t.description).fill("Synthetic grocery");
  // Leaving asks first, and keeps the entries.
  await (width >= 1024 ? button(t.cancel) : button(t.back)).click();
  await tab.getByText(t.discard).waitFor();
  await button(t.keep).click();
  refuse = true;
  await button(t.save).click();
  await tab.getByText(t.refused).waitFor();
  await state("refused");
  refuse = false;
  await button(t.save).click();
  await tab.getByTestId("account-detail").waitFor();
  report(
    posts.length === 2 &&
      posts[1].body.amount === "-84.35" &&
      posts[0].key === posts[1].key,
    label,
    "expense sent with a minus and one key",
  );

  // A purchase in a depot.
  await go("/transactions/new?account=d1");
  await field(t.units).waitFor();
  await state("buy");
  await tab.getByRole("button", { name: new RegExp(`^${t.security}:`) }).click();
  await button("Synthetic World ETF").waitFor();
  await state("securities");
  await field(t.search).fill(ISIN);
  await button(t.add).click();
  await tab.getByRole("heading", { name: t.created, exact: true }).waitFor();
  await state("new-security");
  await button(t.back).last().click();
  await field(t.search).fill("");
  await button("Synthetic World ETF").click();
  await field(t.settlement).fill("2030-01-02");
  await field(t.units).fill("12.5");
  await field(t.price).fill("97.10");
  await field(t.fee).fill("9.00");
  await field(t.total).fill("1222.75");
  await state("buy-filled");
  for (const type of [t.dividend, t.transfer]) {
    await tab.getByRole("radio", { name: type, exact: true }).click();
    await state(type === t.dividend ? "dividend" : "transfer");
  }
  await context.close();
}

const runs = langs
  .split(",")
  .flatMap((lang) =>
    schemes
      .split(",")
      .flatMap((scheme) =>
        widths.split(",").map((width) => [lang, scheme, Number(width)]),
      ),
  );
// Six at a time: each run has its own browser context.
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let next = runs.shift(); next; next = runs.shift()) {
      await run(...next).catch((e) =>
        report(false, next.join("-"), e.message.slice(0, 400)),
      );
    }
  }),
);
await browser.close();
process.exit(failed ? 1 : 0);
