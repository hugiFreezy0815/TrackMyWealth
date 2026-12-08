// #756: walks sign-in (M22 / W10), the server card, the error banner, the two-factor step (M23),
// first-run setup (M02) and More / Settings (M13 / W09) on the web app, and reports axe WCAG 2.1 AA
// violations and horizontal overflow. Every run uses a fresh browser context, so the setup step
// shows each time. Members come from seed.mjs (synthetic, local stack only).
// Usage: NODE_PATH=<dir with playwright-core and axe-core> node auth-web.mjs <out> [langs] [schemes] [widths]
// A width "640@2" is a 1280 px window at 200 % zoom.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { totp } from './totp.mjs';

const require = createRequire(process.env.NODE_PATH + '/x.js');
const { chromium } = require('playwright-core');
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const [out, langs = 'en,de', schemes = 'light,dark', widths = '320,390,640@2,1440'] =
  process.argv.slice(2);
const APP = process.env.TMW_APP ?? 'http://localhost:8088';
const e = process.env;
mkdirSync(out, { recursive: true });

const L = {
  en: {
    locale: 'en-GB',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign in',
    change: 'Change, Server',
    use: 'Use this server',
    code: 'Authenticator code',
    codeTitle: 'Enter your code',
    back: 'Back to sign-in',
    setup: 'Name your overview',
    continue: 'Continue',
    signOut: 'Sign out',
    member: [e.TMW_EMAIL, e.TMW_PASSWORD],
  },
  de: {
    locale: 'de-CH',
    email: 'E-Mail',
    password: 'Passwort',
    signIn: 'Anmelden',
    change: 'Ändern, Server',
    use: 'Diesen Server verwenden',
    code: 'Authenticator-Code',
    codeTitle: 'Code eingeben',
    back: 'Zurück zur Anmeldung',
    setup: 'Benenne deine Übersicht',
    continue: 'Weiter',
    signOut: 'Abmelden',
    member: [e.TMW_DE_EMAIL, e.TMW_DE_PASSWORD],
  },
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
let failures = 0;
let checks = 0;

async function check(page, name) {
  await page.waitForTimeout(600);
  checks += 1;
  // The page itself, and any visible element past the screen's left or right edge: a
  // react-native-web ScrollView clips its content, so the page width alone misses it (#810 review).
  const overflow = await page.evaluate(() => {
    const page = document.scrollingElement.scrollWidth - window.innerWidth;
    let past = 0;
    for (const element of document.body.querySelectorAll('*')) {
      const box = element.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      past = Math.max(past, -box.left, box.right - window.innerWidth);
    }
    return Math.max(page, Math.ceil(past));
  });
  await page.evaluate(axe);
  const result = await page.evaluate(() =>
    window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      // As in #745, #753 and #755: react-native-web labels differ from the visible text by design.
      rules: { 'label-content-name-mismatch': { enabled: false } },
    }),
  );
  const violations = result.violations.map(
    (v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(' ')}`,
  );
  if (overflow > 0 || violations.length) {
    failures += 1;
    console.log(`FAIL ${name}: overflow ${overflow}px`, violations);
  }
  await page.screenshot({ path: `${out}/${name}.png` });
}

const go = (page, path) =>
  page.evaluate((p) => {
    history.pushState({}, '', p);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);

async function signIn(page, t, email, password) {
  await page.getByLabel(t.email, { exact: true }).fill(email);
  await page.getByLabel(t.password, { exact: true }).fill(password);
  await page.getByRole('button', { name: t.signIn, exact: true }).last().click();
}

for (const lang of langs.split(','))
  for (const colorScheme of schemes.split(','))
    for (const spec of widths.split(',')) {
      const [width, scale = 1] = spec.split('@').map(Number);
      const t = L[lang];
      const tag = `${lang}-${colorScheme}-${spec.replace('@', 'x')}`;
      const context = await browser.newContext({
        locale: t.locale,
        colorScheme,
        viewport: { width, height: 900 / scale },
        deviceScaleFactor: scale,
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => console.log('page error', error.message.slice(0, 300)));
      await page.goto(APP + '/', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: t.signIn, exact: true }).waitFor({ timeout: 30000 });
      await check(page, `m22-${tag}`);

      // The server card, then back to the row with the same address.
      await page.getByRole('button', { name: t.change }).click();
      await check(page, `m22-server-${tag}`);
      await page.getByRole('button', { name: t.use }).click();
      await page.getByRole('button', { name: t.change }).waitFor();

      // A failed sign-in: an unknown address gets the generic message, and no account locks.
      await signIn(page, t, 'nobody756@example.com', 'not-the-password-1');
      await page.getByRole('alert').waitFor({ timeout: 20000 });
      await check(page, `m22-error-${tag}`);

      // Two-factor step, with three digits typed; then back to sign-in.
      await signIn(page, t, e.TMW_MFA_EMAIL, e.TMW_MFA_PASSWORD);
      await page.getByText(t.codeTitle).waitFor({ timeout: 20000 });
      await check(page, `m23-${tag}`);
      await page.getByLabel(t.code).fill('123');
      await check(page, `m23-typed-${tag}`);
      await page.getByRole('button', { name: t.back }).click();
      await page.getByRole('button', { name: t.signIn, exact: true }).waitFor();

      // First-run setup (M02), then More / Settings (M13 / W09).
      await signIn(page, t, ...t.member);
      await page.getByText(t.setup).waitFor({ timeout: 30000 });
      await check(page, `m02-${tag}`);
      await page.getByRole('button', { name: t.continue, exact: true }).click();
      await page.getByText(t.setup).waitFor({ state: 'detached', timeout: 20000 });
      await go(page, width >= 1024 ? '/settings' : '/more');
      await page.getByRole('button', { name: t.signOut }).waitFor({ timeout: 20000 });
      await check(page, `m13-${tag}`);
      await context.close();
    }

// One full two-factor sign-in with a real code.
{
  const t = L.en;
  const context = await browser.newContext({ locale: t.locale, viewport: { width: 390, height: 900 } });
  const page = await context.newPage();
  await page.goto(APP + '/', { waitUntil: 'networkidle' });
  await signIn(page, t, e.TMW_MFA_EMAIL, e.TMW_MFA_PASSWORD);
  await page.getByLabel(t.code).fill(totp(e.TMW_TOTP_SECRET));
  await page.keyboard.press('Enter');
  await page.getByText(t.setup).waitFor({ timeout: 30000 });
  console.log('two-factor sign-in with Enter: passed');
  await context.close();
}
await browser.close();
console.log(`${checks} checks, ${failures} failed`);
process.exit(failures ? 1 : 0);
