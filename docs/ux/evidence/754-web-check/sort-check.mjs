// #754: the phone sort menu by keyboard at 390 px: Enter opens it, the focus is inside, a choice
// closes it, sorts the list and returns the focus to the button. Usage: node sort-check.mjs <out>.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { answer } from "./data.mjs";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright");
const [out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const lang = "en",
  colorScheme = "light";
{
  const context = await browser.newContext({
    locale: lang === "de" ? "de-CH" : "en-GB",
    colorScheme,
    viewport: { width: 390, height: 1400 },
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
  await page.getByTestId("overview-section-tiles").waitFor({ timeout: 20000 });

  await page.evaluate(() => {
    history.pushState({}, "", "/investments?account=sq");
    dispatchEvent(new PopStateEvent("popstate"));
  });
  await page
    .getByText(/Vanguard FTSE/)
    .first()
    .waitFor();
  await page.waitForTimeout(800);
  const names = () =>
    page
      .locator('[aria-label*=" units"]')
      .evaluateAll((els) =>
        els.map((e) => e.getAttribute("aria-label").split(",")[0]),
      );
  console.log("before", await names());
  const sortButton = page.getByRole("button", { name: /^Sort positions: / });
  await sortButton.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").waitFor();
  console.log(
    "radios",
    await page
      .getByRole("radio")
      .evaluateAll((els) =>
        els.map(
          (e) =>
            e.textContent +
            (e.getAttribute("aria-checked") === "true" ? " *" : ""),
        ),
      ),
  );
  await page.screenshot({ path: out + "/sort-dialog-390.png" });
  console.log(
    "focus in dialog",
    await page.evaluate(
      () => !!document.activeElement.closest("[role=dialog]"),
    ),
  );
  await page.getByRole("radio", { name: "Name, A to Z" }).focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(500);
  console.log("dialog gone", (await page.getByRole("dialog").count()) === 0);
  console.log(
    "focus",
    await page.evaluate(() =>
      document.activeElement.getAttribute("aria-label"),
    ),
  );
  console.log("label", await sortButton.getAttribute("aria-label"));
  console.log("after", await names());
  await context.close();
}
await browser.close();
