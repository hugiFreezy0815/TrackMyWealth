// #754: captures Investments (all depots and one depot) and reports axe violations, horizontal
// overflow, text that runs out of its box and cut amounts. Usage as ../752-web-check/portfolio-web.mjs.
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
  widths = "320,390,720,1024,1100,1440",
  screens = "all,sq",
] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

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
      const url = new URL(route.request().url());
      const path = url.pathname.replace("/api/v1", "");
      if (route.request().method() !== "GET") return route.continue();
      const json = answer(path);
      if (json)
        return route.fulfill({
          json,
          headers: { "Access-Control-Allow-Origin": "*" },
        });
      if (path !== "/users/me") return route.continue();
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
    await page
      .getByTestId("overview-section-tiles")
      .waitFor({ timeout: 20000 });
    for (const screen of screens.split(",")) {
      for (const width of widths.split(",").map(Number)) {
        await page.setViewportSize({
          width,
          height: width < 1000 ? 2000 : 1180,
        });
        await page.evaluate(
          (path) => {
            history.pushState({}, "", path);
            dispatchEvent(new PopStateEvent("popstate"));
          },
          screen === "all" ? "/investments" : `/investments?account=${screen}`,
        );
        await page
          .getByText(/Vanguard FTSE/)
          .first()
          .waitFor();
        await page.waitForTimeout(900);
        await page.screenshot({
          path: join(out, `${screen}-${lang}-${colorScheme}-${width}.png`),
        });
        // Off for the reason given in ../745-web-check/overview-web.mjs.
        await page.evaluate(axe);
        const { violations } = await page.evaluate(() =>
          window.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            rules: { "label-content-name-mismatch": { enabled: false } },
          }),
        );
        const cut = await page.evaluate(() => {
          const shown = [...document.querySelectorAll("div, span, td")].filter(
            (e) => e.offsetParent && !e.children.length,
          );
          const amount = /^[+−]?[A-Z]{3} [\d'’.]+$/;
          // A table wider than its card is cut by the card's overflow: hidden (1100 px, #754).
          const clipped = [...document.querySelectorAll("table")]
            .filter(
              (table) =>
                table.getBoundingClientRect().right >
                table.parentElement.getBoundingClientRect().right + 1,
            )
            .map(() => "table wider than its card");
          return clipped.concat(
            shown
              .filter((e) => {
                const box = e.getBoundingClientRect();
                const line = parseFloat(getComputedStyle(e).lineHeight);
                return (
                  box.right > innerWidth + 1 ||
                  // Text that runs out of its badge or button.
                  (getComputedStyle(e).overflowX === "visible" &&
                    e.clientWidth > 0 &&
                    e.scrollWidth > e.clientWidth + 1) ||
                  (amount.test(e.textContent.replace(/ /g, " ")) &&
                    (box.height > line * 1.5 ||
                      e.scrollWidth > e.clientWidth + 1))
                );
              })
              .map((e) => e.textContent.slice(0, 40)),
          );
        });
        const bad = violations.length > 0 || cut.length > 0;
        failed ||= bad;
        console.log(
          bad ? "FAIL" : "PASS",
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
    await context.close();
  }
await browser.close();
process.exit(failed ? 1 : 0);
