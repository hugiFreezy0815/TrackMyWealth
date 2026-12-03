import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
const require = createRequire(process.cwd() + "/package.json");
const { chromium } = require("playwright");
const S = process.argv[2],
  API = "http://localhost:8290",
  APP = "http://localhost:8292";
const c = JSON.parse(readFileSync(`${S}/demo.json`));
const u = c.users.member;
import { createHmac } from "node:crypto";
import { writeFileSync, existsSync } from "node:fs";
let last = existsSync(`${S}/last`)
  ? +readFileSync(`${S}/last`)
  : Math.floor(Date.now() / 30000);
async function code() {
  while (Math.floor(Date.now() / 30000) <= last)
    await new Promise((r) => setTimeout(r, 1000));
  last = Math.floor(Date.now() / 30000);
  writeFileSync(`${S}/last`, String(last));
  const bits = [...u.totpSecret.replace(/=+$/, "")]
    .map((x) =>
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
        .indexOf(x)
        .toString(2)
        .padStart(5, "0"),
    )
    .join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((x) => parseInt(x, 2)));
  const m = Buffer.alloc(8);
  m.writeBigUInt64BE(BigInt(last));
  const h = createHmac("sha1", key).update(m).digest(),
    o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}
mkdirSync(`${S}/out`, { recursive: true });
const j = async (p, t) =>
  (
    await fetch(API + "/api/v1" + p, {
      headers: { Authorization: `Bearer ${t}` },
    })
  ).json();
const l = await (
  await fetch(API + "/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: u.email, password: u.password }),
  })
).json();
const v = await (
  await fetch(API + "/api/v1/auth/mfa/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      challengeToken: l.mfaChallengeToken,
      code: await code(),
    }),
  })
).json();
const t = v.accessToken;
const items = (x) => x.content ?? x.items ?? x;
const pf = items(await j("/portfolios", t)),
  ac = items(await j("/accounts?size=100", t));
console.log(
  pf.map((p) => p.name),
  ac.map((a) => `${a.accountType}:${a.name}`),
);
const by = (k) => ac.find((a) => a.accountType === k);
const cash = by("CASH") ?? ac[0],
  loan = by("MORTGAGE") ?? by("LOAN"),
  card = by("CREDIT_CARD");
const tx = items(await j(`/accounts/${cash.id}/transactions?size=20`, t))[0];
const dep = ac.find((a) => /SECUR|DEPOT|INVEST|BROKER/.test(a.accountType));
const routes = {
  "s1-overview": "/overview",
  "s2-portfolio": `/overview/${(dep ?? cash).portfolioId ?? pf[0].id}`,
  "s3-account": `/accounts/${cash.id}`,
  "s3-depot": dep && `/accounts/${dep.id}`,
  "s10-loan": loan && `/accounts/${loan.id}`,
  "s10-card": card && `/accounts/${card.id}`,
  "s4-transaction": `/accounts/${cash.id}/transactions/${tx.id}`,
  "s5-add-portfolio": "/portfolios/new",
  "s6-add-account": `/portfolios/${pf[0].id}/accounts/new`,
  "s7-import": "/imports/new",
  "s11-investments": "/investments",
  more: "/more",
  settings: "/settings",
};

routes.gallery = "/dev/components";
const only = process.argv[5]?.split(",");
const lang = process.argv[3] ?? "en",
  scheme = process.argv[4] ?? "light";
const widths = (process.argv[6] ?? "390,1440").split(",").map(Number);
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const b = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await b.newContext({
  viewport: { width: 390, height: 844 },
  locale: "en-GB",
  colorScheme: scheme,
});
const page = await ctx.newPage();
const errors = new Set();
page.on(
  "response",
  (r) =>
    r.status() >= 400 &&
    errors.add(
      `${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`,
    ),
);
page.on(
  "console",
  (m) => m.type() === "error" && errors.add(m.text().slice(0, 300)),
);
if (lang === "de")
  await page.route("**/api/v1/users/me", async (r) => {
    const x = await r.fetch();
    const y = await x.json();
    await r.fulfill({ response: x, json: { ...y, language: "DE" } });
  });
await page.goto(APP + "/", { waitUntil: "networkidle", timeout: 120000 });
await page
  .getByLabel(/^(Email|E-Mail)/)
  .first()
  .fill(u.email);
await page.getByLabel(/^(Password|Passwort)$/).fill(u.password);
await page
  .getByRole("button", { name: /^(Sign in|Anmelden)/ })
  .last()
  .click();
await page.waitForTimeout(2500);
await page
  .locator("input")
  .last()
  .fill(await code());
await page.keyboard.press("Enter");
await page.waitForTimeout(4000);
const cont = page.getByRole("button", {
  name: /^(Continue|Skip|Weiter|Überspringen)/,
});
if (await cont.count()) {
  await cont.first().click();
  await page.waitForTimeout(2000);
}
for (const w of widths) {
  await page.setViewportSize({ width: w, height: w < 600 ? 1500 : 1000 });
  for (const [n, r] of Object.entries(routes)) {
    if (!r || (only?.[0] && !only.includes(n))) continue;
    await page.evaluate((p) => {
      history.pushState({}, "", p);
      dispatchEvent(new PopStateEvent("popstate"));
    }, r);
    await page.waitForTimeout(2500);
    if (n === "gallery") await page.setViewportSize({ width: w, height: 4200 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${S}/out/${n}-${w}-${lang}-${scheme}.png` });
    if (await page.getByLabel(/^(Password|Passwort)$/).count())
      throw new Error(`signed out at ${w} ${n}`);
    await page.evaluate(axe);
    const res = await page.evaluate(() =>
      window.axe.run(document, {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      }),
    );
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    console.log(
      w,
      n,
      "overflow",
      over,
      res.violations
        .filter((x) => !x.nodes.every((y) => y.html.includes("ANPXsG")))
        .map(
          (x) => `${x.id}(${x.nodes.length}): ${x.nodes[0].html.slice(0, 160)}`,
        ),
    );
    if (n === "gallery")
      await page.setViewportSize({ width: w, height: w < 600 ? 1500 : 1000 });
  }
}
console.log([...errors]);
await b.close();
