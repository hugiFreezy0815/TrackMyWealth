// #760: who is signed in, on the exported web app with the mocked API of the #745 check.
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<folder with playwright-core and axe-core>/node_modules node member-web.mjs <out directory>
// TMW_WEB is the app's address, http://localhost:8746 unless set.
// Per language, scheme and width: the greeting on both kinds of Overview tab, then the sidebar
// (desktop) or the card in More, each with axe and a check that nothing passes the screen's edge.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const require = createRequire(process.env.NODE_PATH + "/x.js");
const { chromium } = require("playwright-core");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const WEB = process.env.TMW_WEB ?? "http://localhost:8746";
const out = process.argv[2];
mkdirSync(out, { recursive: true });

const LONG = "maximiliane-alexandra.von-und-zu-hohenstein-wertheim";
const USERS = {
  member: { displayName: "Anna Meier", email: "anna@example.ch" },
  long: { displayName: LONG, email: `${LONG}@subdomain.example.ch` },
  admin: {
    displayName: null,
    email: "admin@example.ch",
    role: "SYSTEM_ADMINISTRATOR",
  },
  oldServer: {},
};
const SIZES = [
  { width: 320, height: 720 },
  { width: 390, height: 844 },
  { width: 640, height: 450, deviceScaleFactor: 2 }, // 1280 px at 200 % zoom
  { width: 1440, height: 940 },
];
const cases = [];
for (const lang of ["en", "de"])
  for (const scheme of ["light", "dark"])
    for (const size of SIZES)
      for (const user of ["member", "long"])
        cases.push({ lang, scheme, size, user });
for (const user of ["admin", "oldServer"])
  for (const size of [SIZES[1], SIZES[3]])
    cases.push({ lang: "en", scheme: "light", size, user });

const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = 0;

async function run({ lang, scheme, size, user }) {
  const { deviceScaleFactor = 1, ...viewport } = size;
  const name = `${user}-${lang}-${scheme}-${viewport.width}`;
  const problems = [];
  const expectThat = (ok, what) => ok || problems.push(what);
  const context = await browser.newContext({
    locale: lang === "de" ? "de-CH" : "en-GB",
    colorScheme: scheme,
    viewport,
    deviceScaleFactor,
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror", (e) => problems.push("page error " + e.message));
    await page.route("**/api/v1/users/me", async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      await route.fulfill({
        response,
        json: { ...body, language: lang.toUpperCase(), ...USERS[user] },
      });
    });
    // The #745 mock is older than the data checks.
    await page.route("**/api/v1/data-checks*", (route) =>
      route.fulfill({ json: { open: [], resolved: [] } }),
    );
    const check = async (step) => {
      const beyond = await page.evaluate(() =>
        [...document.querySelectorAll('[data-testid="signed-in-user"] *, [data-testid="screen-header"] *')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width && (r.right > innerWidth + 0.5 || r.left < -0.5);
          }).length,
      );
      expectThat(!beyond, `${step}: ${beyond} elements past the edge`);
      await page.evaluate(axe);
      const violations = await page.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            // Off as in #745, #753, #755 and #756.
            rules: { "label-content-name-mismatch": { enabled: false } },
          })
        ).violations.map((v) => `${v.id} ${v.nodes[0].html.slice(0, 120)}`),
      );
      violations.forEach((v) => problems.push(`${step}: axe ${v}`));
      await page.screenshot({ path: join(out, `${name}-${step}.png`) });
    };

    await page.goto(WEB, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/^(Email|E-Mail)/).first().fill("anna@example.ch");
    await page.getByLabel(/^(Password|Passwort)$/).fill("synthetic-value");
    await page.getByRole("button", { name: /^(Sign in|Anmelden)/ }).last().click();

    const { displayName, email } = USERS[user];
    const navigation = page.getByRole("navigation");
    await navigation.waitFor();
    if (user !== "admin") {
      const greeting = page.getByText(
        /^(Good (morning|afternoon|evening)|Guten (Morgen|Tag|Abend))/,
      );
      const named = async (step) => {
        await greeting.first().waitFor();
        const text = await greeting.first().textContent();
        expectThat(
          displayName ? text.endsWith(`, ${displayName}`) : !text.includes(","),
          `${step}: greeting "${text}"`,
        );
      };
      await page.getByTestId("overview-screen").waitFor();
      await page.waitForTimeout(600);
      await named("overview");
      await check("overview");
      await page.getByRole("tab").nth(1).click();
      await page.getByTestId("portfolio-screen").waitFor();
      await named("portfolio");
    }
    const desktop = viewport.width >= 1024;
    await navigation
      .getByRole("link", { name: desktop ? /Settings|Einstellungen/ : /More|Mehr/ })
      .click();
    await page.getByRole("button", { name: /^(Sign out|Abmelden)$/ }).waitFor();
    await page.waitForTimeout(300);
    const block = page.getByTestId("signed-in-user").filter({ visible: true });
    expectThat((await block.count()) === (email ? 1 : 0), "signed-in user count");
    if (email && (await block.count())) {
      const text = await block.innerText();
      expectThat(text.includes(email), "e-mail missing");
      if (displayName) expectThat(text.includes(displayName), "name missing");
    }
    if (desktop) {
      const sidebar = await page.getByTestId("shell-sidebar").boundingBox();
      expectThat(sidebar.width === 248, `sidebar is ${sidebar.width} px`);
      if (email) {
        const settings = await navigation.getByRole("link").last().boundingBox();
        const box = await block.boundingBox();
        expectThat(box.y >= settings.y + settings.height, "not below Settings");
        expectThat(box.y + box.height <= viewport.height, "below the window");
      }
    }
    await check(desktop ? "settings" : "more");
  } catch (e) {
    problems.push(e.message.split("\n")[0]);
  } finally {
    await context.close();
  }
  failed += problems.length > 0;
  console.log(problems.length ? "FAIL" : "PASS", name, problems.join(" | "));
}

// Three pages at a time: enough to finish in about a minute without loading the machine.
const queue = [...cases];
await Promise.all(
  [1, 2, 3].map(async () => {
    while (queue.length) await run(queue.shift());
  }),
);
await browser.close();
console.log(`${cases.length - failed} of ${cases.length} pass`);
process.exit(failed ? 1 : 0);
