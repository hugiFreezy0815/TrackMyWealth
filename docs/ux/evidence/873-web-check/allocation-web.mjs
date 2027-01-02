// #873: captures Investments (all depots, one depot) and the depot page (W03), and reports axe WCAG
// 2.1 AA findings, overflow and cut amounts. Then the menu by keyboard. All data is synthetic.
//   EXPO_PUBLIC_API_URL=http://localhost:8745 npx expo export -p web --output-dir <web export>
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<folder with playwright and axe-core>/node_modules \
//     node allocation-web.mjs <out> [langs] [schemes] [widths] [screens]
// APP_URL replaces http://localhost:8746, for a mock server on other ports.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { answer } from "./data.mjs";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const [
  out,
  langs = "en,de",
  schemes = "light,dark",
  widths = "320,390,720,1024,1280,1440",
  screens = "all,one,w03",
] = process.argv.slice(2);
const APP = process.env.APP_URL ?? "http://localhost:8746";
const PATHS = {
  all: "/investments",
  one: "/investments?account=sq",
  w03: "/accounts/sq?tab=positions",
};
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = false;
const report = (bad, ...details) => {
  failed ||= bad;
  console.log(bad ? "FAIL" : "PASS", ...details);
};

async function run(lang, colorScheme) {
  const context = await browser.newContext({
    locale: lang === "de" ? "de-CH" : "en-GB",
    colorScheme,
    viewport: { width: 1440, height: 1300 },
  });
  const page = await context.newPage();
  page.on("pageerror", (e) =>
    report(true, "page error", e.message.slice(0, 300)),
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
    if (path !== "/users/me") return route.continue();
    const response = await route.fetch();
    const body = await response.json();
    return route.fulfill({
      response,
      json: { ...body, language: lang.toUpperCase() },
    });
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
  await page.getByTestId("overview-section-tiles").waitFor({ timeout: 20000 });
  const open = async (screen) => {
    await page.evaluate((path) => {
      history.pushState({}, "", path);
      dispatchEvent(new PopStateEvent("popstate"));
    }, PATHS[screen]);
    await page
      .getByText(/Vanguard FTSE/)
      .first()
      .waitFor();
  };

  for (const screen of screens.split(",")) {
    await open(screen);
    for (const width of widths.split(",").map(Number)) {
      await page.setViewportSize({ width, height: width < 1000 ? 2300 : 1180 });
      await page.waitForTimeout(500);
      const wide = width >= 1024;
      // The depot page has the card on the desktop web only.
      if (screen !== "w03" || wide)
        await page.getByTestId("allocation-card").waitFor();
      await page.screenshot({
        path: join(out, `${screen}-${lang}-${colorScheme}-${width}.png`),
      });
      await page.evaluate(axe);
      const { violations } = await page.evaluate(() =>
        window.axe.run(document, {
          runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          // Off for the reason given in ../745-web-check/overview-web.mjs.
          rules: { "label-content-name-mismatch": { enabled: false } },
        }),
      );
      const cut = await page.evaluate(() => {
        const amount = /^[+−]?[A-Z]{3} [\d'’.]+$/;
        const clipped = [...document.querySelectorAll("table")]
          .filter(
            (table) =>
              table.getBoundingClientRect().right >
              table.parentElement.getBoundingClientRect().right + 1,
          )
          .map(() => "table wider than its card");
        return clipped.concat(
          [...document.querySelectorAll("div, span, td")]
            .filter((e) => e.offsetParent && !e.children.length)
            .filter((e) => {
              const box = e.getBoundingClientRect();
              const line = parseFloat(getComputedStyle(e).lineHeight);
              return (
                box.right > innerWidth + 1 ||
                (getComputedStyle(e).overflowX === "visible" &&
                  e.clientWidth > 0 &&
                  e.scrollWidth > e.clientWidth + 1) ||
                (amount.test(e.textContent.replace(/\u00a0/g, " ")) &&
                  (box.height > line * 1.5 ||
                    e.scrollWidth > e.clientWidth + 1))
              );
            })
            .map((e) => e.textContent.slice(0, 40)),
        );
      });
      report(
        violations.length > 0 || cut.length > 0,
        screen,
        lang,
        colorScheme,
        width,
        cut,
        violations.flatMap((v) =>
          v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)}`),
        ),
      );
    }
  }

  // The menu by keyboard: focus moves into the dialog, a choice closes it and returns the focus.
  await page.setViewportSize({ width: 390, height: 2300 });
  await open("all");
  const menu = page.getByRole("button", { name: /^(Allocation|Aufteilung): / });
  await menu.focus();
  await page.keyboard.press("Enter");
  const option = page.getByRole("radio", { name: /^(By region|Nach Region)$/ });
  await option.waitFor();
  const inside = await page.evaluate(
    () =>
      document.activeElement?.closest('[role="dialog"], [aria-modal="true"]') !=
      null,
  );
  await option.focus();
  await page.keyboard.press("Enter");
  await option.waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  const name = await page.evaluate(() =>
    document.activeElement?.getAttribute("aria-label"),
  );
  report(
    !inside || !/(By region|Nach Region)$/.test(name ?? ""),
    "keyboard",
    lang,
    colorScheme,
    name,
  );
  await page
    .getByRole("button", { name: /^(Explain Allocation|Aufteilung erklären)/ })
    .click();
  await page.screenshot({
    path: join(out, `region-${lang}-${colorScheme}-390.png`),
  });
  await context.close();
}

await Promise.all(
  langs
    .split(",")
    .flatMap((lang) => schemes.split(",").map((scheme) => run(lang, scheme))),
);
await browser.close();
process.exit(failed ? 1 : 0);
