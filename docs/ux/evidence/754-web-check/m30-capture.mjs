// #754: the M30 breakdown (390 px sheet, 1440 px rail) with one line explained.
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

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width < 1000 ? 1400 : 1180 });
    await page.evaluate(() => {
      history.pushState({}, "", "/investments?account=sq");
      dispatchEvent(new PopStateEvent("popstate"));
    });
    await page
      .getByText(/Vanguard FTSE/)
      .first()
      .waitFor();
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: /^Performance/ }).click();
    await page.getByText("Realised gain", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Explain Realised gain" }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/m30-${width}.png` });
    console.log("m30", width);
    if (width === 390) await page.keyboard.press("Escape");
  }
  await context.close();
}
await browser.close();
