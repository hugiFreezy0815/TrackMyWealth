// Web check for #702 (S7 v2 global Import) against a seeded compose stack (seed.mjs), with
// synthetic fixtures only. Usage: TMW_EMAIL=... TMW_PASSWORD=... node global-import.mjs <fixtures> <out>
import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const [fixtures, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const APP = process.env.TMW_APP ?? 'http://localhost:8081';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = {};
const log = (key, value) => {
  results[key] = value;
  console.log(key, JSON.stringify(value));
};

async function newPage(width, height = 900) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB' });
  const page = await context.newPage();
  const requests = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith('/api/v1/') && r.method() !== 'GET' && r.method() !== 'OPTIONS') {
      requests.push(`${r.method()} ${url.pathname.replace(/[0-9a-f-]{36}/g, '{id}')}${url.search}`);
    }
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(APP + '/', { waitUntil: 'networkidle' });
  await page.getByLabel(/^(Email|E-Mail)$/).fill(process.env.TMW_EMAIL);
  await page.getByLabel(/^(Password|Passwort)$/).fill(process.env.TMW_PASSWORD);
  await page.getByRole('button', { name: /^(Sign in|Anmelden)$/ }).last().click();
  await page.getByText(/Good (morning|afternoon|evening)/).first().waitFor({ timeout: 30000 });
  return { page, requests, errors, context };
}

async function openImport(page) {
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.getByText('Drop a file or choose').waitFor();
}

async function choose(page, name) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose file' }).click();
  await (await chooser).setFiles(`${fixtures}/${name}`);
}

const status = (page, text) => page.getByText(text, { exact: true }).waitFor({ timeout: 30000 });

async function shot(page, name) {
  await page.addStyleTag({
    content: '* { overflow: visible !important; } html, body, #root { height: auto !important; }',
  });
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
}

async function axe(page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return r.violations.map((v) => `${v.id}(${v.impact}) x${v.nodes.length}`);
}

const hScroll = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('*')].some(
      (el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible',
    )
      ? 'overflow'
      : document.documentElement.scrollWidth > window.innerWidth + 1
        ? 'page h-scroll'
        : 'fits',
  );

// 1. Desktop: recognised CSV, Change, commit, then the same file again (duplicates).
if (process.env.PART !== 'phone') {
  const { page, requests, errors, context } = await newPage(1280);
  await openImport(page);
  await shot(page, 'w17-step1-desktop');
  await choose(page, 'dkb-girokonto-synthetic.csv');
  await status(page, '✓ Recognised');
  log('csv.card', await page.getByText('DKB · Giro', { exact: true }).isVisible());
  log('csv.requests', requests.splice(0));
  await page.getByRole('button', { name: 'Review' }).click();
  await page.getByRole('button', { name: /^Import \d+ transactions?$/ }).waitFor();
  log(
    'csv.formatOrAccountQuestion',
    await page.getByText(/Choose statement format|Choose the account|Import into another/).count(),
  );
  await shot(page, 'w17-recognised-review-desktop');

  await page.getByRole('button', { name: 'Change' }).click();
  await page.getByRole('radio', { name: 'DKB · Tagesgeld' }).click();
  await page.getByText('DKB · Tagesgeld', { exact: true }).waitFor({ timeout: 30000 });
  log('change.requests', requests.splice(0));
  await page.getByRole('button', { name: 'Change' }).click();
  await page.getByRole('radio', { name: 'DKB · Giro' }).click();
  await page.getByText('DKB · Giro', { exact: true }).waitFor({ timeout: 30000 });
  log('changeBack.requests', requests.splice(0));

  await page.getByRole('button', { name: 'Review' }).click();
  const commit = page.getByRole('button', { name: /^Import \d+ transactions?$/ });
  await commit.waitFor();
  log('commit.label', await commit.textContent());
  await commit.click();
  await page.getByRole('button', { name: 'Import another file' }).waitFor({ timeout: 30000 });
  await shot(page, 'w17-done-desktop');
  await page.getByRole('button', { name: 'Import another file' }).click();
  requests.splice(0);
  await choose(page, 'dkb-girokonto-synthetic.csv');
  await status(page, '✓ Recognised');
  await page.getByRole('button', { name: 'Review' }).click();
  const again = page.getByRole('button', { name: /^Import \d+ transactions?$/ });
  await again.waitFor();
  log('duplicate.commitLabel', await again.textContent());
  log('duplicate.commitDisabled', await again.getAttribute('aria-disabled'));
  await shot(page, 'w17-second-upload-duplicates-desktop');
  log('desktop.errors', errors);
  await context.close();
}

// 2. Phone width 320 px: each card state, fit, axe.
{
  const { page, requests, errors, context } = await newPage(320, 800);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.getByText('Drop a file or choose').waitFor();
  log('phone.step1.fit', await hScroll(page));
  log('phone.step1.axe', await axe(page));
  await shot(page, 'm32-step1-320');

  await choose(page, 'sparkasse-card-synthetic.csv');
  await status(page, '⚠ Needs account');
  log(
    'card.candidates',
    await page.getByRole('radio').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))),
  );
  log('card.subtitle', await page.getByText('Several of your accounts may fit').isVisible());
  log('card.fit', await hScroll(page));
  log('card.axe', await axe(page));
  await shot(page, 'm32-needs-account-cards-320');
  await page.getByRole('radio', { name: /Partnerkarte/ }).click();
  await status(page, '✓ Recognised');
  log('card.chosen', await page.getByText('Sparkasse · Partnerkarte', { exact: true }).isVisible());
  log('card.requests', requests.splice(0));
  await page.getByRole('button', { name: 'Review' }).click();
  await page.getByRole('button', { name: /^Import \d+ transactions?$/ }).waitFor();
  log('card.review.fit', await hScroll(page));
  await shot(page, 'm32-card-review-320');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Discard' }).last().click();
  await page.getByText(/Good (morning|afternoon|evening)/).first().waitFor({ timeout: 30000 });

  await openImport(page);
  await choose(page, 'export(3).csv');
  await status(page, '⚠ Needs format');
  log('unknownCsv.fit', await hScroll(page));
  await shot(page, 'm32-needs-format-320');
  await page.getByRole('button', { name: 'Remove' }).click();

  // A PDF no template reads: the server answers NO_TEMPLATE without candidates.
  await choose(page, 'scan.pdf');
  await status(page, '⚠ Needs format');
  log('junkPdf.text', await page.getByText("We can't read this file yet.").isVisible());
  await page.getByRole('button', { name: 'Remove' }).click();

  await choose(page, 'notification-camt054.xml');
  await status(page, '✕ Error');
  log('camt054.message', await page.getByText(/ISO 20022|CAMT|camt/).allTextContents());
  log('error.fit', await hScroll(page));
  await shot(page, 'm32-error-320');
  await page.getByRole('button', { name: 'Remove' }).click();

  requests.splice(0);
  await choose(page, 'camt053-synthetic.xml');
  await status(page, '⚠ Needs account');
  await page.getByRole('button', { name: 'Import into an existing account' }).click();
  await page.getByRole('radio', { name: 'DKB · Tagesgeld' }).click();
  await status(page, '✓ Recognised');
  log('camt.requests', requests.splice(0));
  await page.getByRole('button', { name: 'Review' }).click();
  await page.getByRole('button', { name: /^Import \d+ transactions?$/ }).waitFor();
  await shot(page, 'm32-camt-review-320');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Discard' }).last().click();
  await page.getByText(/Good (morning|afternoon|evening)/).first().waitFor({ timeout: 30000 });

  await openImport(page);
  await choose(page, 'yuh-synthetic.pdf');
  await status(page, '⚠ Needs account');
  log('pdf.subtitle', await page.getByText(/^New account: /).textContent());
  await page.getByRole('button', { name: 'Create account from this statement' }).click();
  await page.getByRole('button', { name: 'Add account' }).waitFor();
  log('pdf.portfolioQuestion', await page.getByRole('radiogroup', { name: /portfolio/ }).count());
  await shot(page, 'm32-create-account-320');
  requests.splice(0);
  await page.getByRole('button', { name: 'Add account' }).click();
  await status(page, '✓ Recognised');
  log('pdf.requests', requests.splice(0));
  log('pdf.card', await page.getByText(/^Yuh · /).allTextContents());
  log('phone.errors', errors);
  await context.close();
}

writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
await browser.close();
