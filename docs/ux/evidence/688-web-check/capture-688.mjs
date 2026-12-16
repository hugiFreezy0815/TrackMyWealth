// #688: desktop (1440 px) captures of the import queue, review and column mapping.
// Sign-in, shell and account are real (seeded compose stack); the import endpoints are mocked
// with synthetic data. Usage: node capture-688.mjs <creds.json> <fixtures> <out> <en|de> <review|mapping>
// <creds.json> is the credentials file of scripts/seed_demo.py. Like the seed script, this script
// writes the last used TOTP step back into it and keeps it private (chmod 600).
// The mapping steps use English labels: `de mapping` is not supported.
import { chromium } from 'playwright-core';
import { createHmac } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [credsFile, fixtures, out, lang, state] = process.argv.slice(2);
if (!['en', 'de'].includes(lang) || !['review', 'mapping'].includes(state)) {
  throw new Error('Usage: node capture-688.mjs <creds.json> <fixtures> <out> <en|de> <review|mapping>');
}
if (lang === 'de' && state === 'mapping') {
  throw new Error('The mapping steps use English labels; the German mapping is not supported.');
}
mkdirSync(out, { recursive: true });
const APP = 'http://localhost:8747';
const API = 'http://localhost:8091';
const creds = JSON.parse(readFileSync(credsFile, 'utf8'));
const member = creds.users.member;

function base32(text) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of text.replace(/=+$/, '').toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}
async function totp() {
  // The API consumes each step: wait for one after the last used.
  let step = Math.floor(Date.now() / 30000);
  while (step <= (member.lastStep ?? 0)) {
    await new Promise((r) => setTimeout(r, 1000));
    step = Math.floor(Date.now() / 30000);
  }
  member.lastStep = step;
  writeFileSync(credsFile, JSON.stringify(creds, null, 2), { mode: 0o600 });
  // `mode` applies only when the file is created: keep an existing file private as well.
  chmodSync(credsFile, 0o600);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', base32(member.totpSecret)).update(counter).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}

const de = lang === 'de';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  locale: de ? 'de-CH' : 'en-GB',
  viewport: { width: 1440, height: 900 },
});
const page = await context.newPage();
page.on('pageerror', (e) => console.log('page error', e.message.slice(0, 200)));

let account = null;
async function realAccount(auth) {
  if (account) return account;
  const res = await fetch(`${API}/api/v1/accounts?size=100`, { headers: { authorization: auth } });
  const body = await res.json();
  const accounts = body.content ?? body;
  if (!Array.isArray(accounts) || accounts.length === 0) {
    throw new Error(`The member has no accounts (GET /accounts answered ${res.status}); seed the stack first.`);
  }
  account = accounts.find((a) => a.accountType === 'CASH' && !a.archived) ?? accounts[0];
  console.log('account', account.accountType, account.currency);
  return account;
}

const day = (d) => `2026-10-${String(d).padStart(2, '0')}`;
const shops = ['Migros', 'Coop', 'SBB CFF FFS', 'Swisscom', 'Digitec', 'Apotheke', 'Bäckerei', 'Landi', 'Manor', 'Denner'];
function rows(currency) {
  const list = [];
  for (let i = 1; i <= 19; i++)
    list.push(row(i, 'PARSED', { bookingDate: day(1 + (i % 28)), amount: (-(7 + i * 3.35)).toFixed(2), description: `${shops[i % shops.length]} synthetic ${i}` }, currency));
  list.push(row(20, 'DUPLICATE', { bookingDate: day(3), amount: '-24.00', description: 'Custody fee Q3' }, currency, {
    duplicateOf: { bookingDate: day(3), amount: '-24.00', currency, merchantDescription: 'Custody fee Q3' },
  }));
  list.push(row(21, 'DUPLICATE', { bookingDate: day(25), amount: '-89.90', description: 'Insurance premium' }, currency, {
    duplicateOf: { bookingDate: day(25), amount: '-89.90', currency, merchantDescription: 'Insurance premium' },
  }));
  // The backend's own messages (messages.properties / messages_de.properties) for these codes.
  const dateMessage = de
    ? 'Spalte „Buchungstag“: „31.09.2026“ ist kein Datum im Format dd.MM.yyyy.'
    : 'Column "Buchungstag": "31.09.2026" is not a date in the format dd.MM.yyyy.';
  const amountMessage = de
    ? 'Spalte „Betrag“: „12,5O“ ist kein Betrag mit dem Dezimal- und Tausendertrennzeichen dieser Vorlage.'
    : 'Column "Betrag": "12,5O" is not an amount with this template’s decimal and thousands separators.';
  list.push(row(22, 'ERROR', null, currency, { error: { code: 'IMPORT_ROW_DATE_UNPARSEABLE', message: dateMessage, field: 'bookingDate' } }));
  list.push(row(23, 'ERROR', null, currency, { error: { code: 'IMPORT_ROW_AMOUNT_UNPARSEABLE', message: amountMessage, field: 'amount' } }));
  return list;
}
function row(rowNumber, status, c, currency, extra = {}) {
  return {
    rowNumber, status, included: status === 'PARSED', rawData: {},
    canonical: c && {
      bookingDate: c.bookingDate, valueDate: null, amount: c.amount, currency,
      transactionType: Number(c.amount) < 0 ? 'EXPENSE' : 'INCOME', description: c.description,
      counterpartyName: null, externalId: null, mcc: null, iso20022BankTransactionCode: null, notes: null,
      originalAmount: null, originalCurrency: null, bankExchangeRate: null, valueDateAdjusted: false,
      groupReference: null, savingsPocket: false, savingsPocketOtherCurrency: false,
    },
    duplicateOfTransactionId: null, duplicateOf: null, error: null, warnings: [],
    resultingTransactionId: null, recheck: null, ...extra,
  };
}
function batch(acc) {
  return {
    id: '00000000-0000-4000-8000-000000000688', accountId: acc.id, status: 'PARSED', sourceKind: 'CSV',
    sourceFileName: '2026-10_privatkonto.csv', templateId: 't-pf', templateVersion: '1',
    counts: { total: 23, newRows: 19, duplicates: 2, errors: 2, skipped: 0, warnings: 0, included: 19, imported: 0 },
    sameFileImportedIn: null, templateCandidates: [], uploadedAt: '2026-11-09T12:00:00Z',
    parsedAt: '2026-11-09T12:01:00Z', committedAt: null, rolledBackAt: null, rollbackReason: null,
    accountIdentification: null, statementBalance: null, holdings: null, version: 4,
  };
}
const routing = (changes) => ({ outcome: 'NO_ACCOUNT', batch: null, accountCandidates: [], accountProposal: null, templateCandidates: [], ...changes });
const preview = (mapped) => ({
  headerColumns: ['Buchungstag', 'Valuta', 'Betrag', 'Verwendungszweck', 'Empfänger', 'Währung', 'Saldo'],
  parsedRowCount: mapped ? 41 : 0, errorRowCount: 0, skippedRowCount: mapped ? 2 : 0,
  rows: [{ rawData: { Buchungstag: '03.10.2026', Valuta: '03.10.2026', Betrag: '-49.00', Verwendungszweck: 'Monthly bill', 'Empfänger': 'Example GmbH', 'Währung': 'CHF', Saldo: '1204.55' } }],
});

let routed = 0;
const cors = (req) => ({ 'access-control-allow-origin': req.headers().origin ?? APP, 'access-control-expose-headers': 'ETag, Retry-After' });
await page.route(`${API}/api/v1/**`, async (route) => {
  const req = route.request();
  const path = new URL(req.url()).pathname.replace('/api/v1', '');
  const method = req.method();
  const json = (body, status = 200, type = 'application/json') =>
    route.fulfill({ status, headers: { ...cors(req), 'content-type': type }, body: JSON.stringify(body) });
  if (method === 'POST' && path === '/imports') {
    const acc = await realAccount(req.headers().authorization);
    routed += 1;
    if (routed === 1) return json(routing({ outcome: 'BATCH_CREATED', batch: batch(acc) }));
    if (routed === 2) return json(routing({ outcome: 'NO_TEMPLATE' }));
    return json({ type: 'about:blank', title: 'IMPORT_PDF_NO_TEXT', status: 422, code: 'IMPORT_PDF_NO_TEXT' }, 422, 'application/problem+json');
  }
  if (method === 'POST' && path === '/import-templates/test') {
    const body = req.postDataBuffer()?.toString('latin1') ?? '';
    return json(preview(/bookingDate/.test(body) && /"amount"/.test(body)));
  }
  if (method === 'GET' && path === '/users/me') {
    const response = await route.fetch();
    const body = await response.json();
    body.language = de ? 'DE' : 'EN';
    return route.fulfill({ response, json: body });
  }
  const acc = account;
  if (acc && method === 'GET' && path.endsWith('/imports/00000000-0000-4000-8000-000000000688'))
    return json(batch(acc));
  if (acc && method === 'GET' && path.endsWith('/imports/00000000-0000-4000-8000-000000000688/rows')) {
    const all = rows(acc.currency);
    const status = new URL(req.url()).searchParams.get('status');
    const content = status ? all.filter((r) => r.status === status) : all;
    return json({ content, page: { number: 0, size: 50, totalElements: content.length, totalPages: 1 } });
  }
  return route.fallback();
});

await page.goto(APP + '/', { waitUntil: 'networkidle' });
await page.getByLabel(/^(Email|E-Mail)/).first().fill(member.email);
await page.getByLabel(/^(Password|Passwort)$/).fill(member.password);
await page.getByRole('button', { name: /^(Sign in|Anmelden)$/ }).last().click();
await page.getByText(/Enter your code|Code eingeben/).first().waitFor({ timeout: 20000 });
const code = await totp();
await page.locator('input').first().click();
await page.keyboard.type(code, { delay: 60 });
await page.getByRole('button', { name: /^(Verify|Bestätigen|Prüfen)$/ }).click();
await page.getByText(/Enter your code|Code eingeben/).first().waitFor({ state: 'hidden', timeout: 20000 });
await page.waitForURL((url) => !/sign-in|login|mfa/.test(url.pathname), { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(2500);
await page.evaluate(() => {
  history.pushState({}, '', '/imports/new');
  dispatchEvent(new PopStateEvent('popstate'));
});
const chooseFiles = page.getByRole('button', { name: de ? 'Dateien auswählen' : 'Choose files' });
await chooseFiles.waitFor({ timeout: 20000 }).catch(async (e) => {
  await page.screenshot({ path: `${out}/debug-${lang}.png` });
  console.log('url', page.url());
  throw e;
});
const chooser = page.waitForEvent('filechooser');
await chooseFiles.click();
await (await chooser).setFiles(['2026-10_privatkonto.csv', 'export(3).csv', 'scan.pdf'].map((n) => `${fixtures}/${n}`));
await page.getByText(de ? /keinen lesbaren Text/ : /no readable text/).first().waitFor({ timeout: 30000 });
await page.waitForTimeout(800);
// The routing mock answers by call order (Chromium does not expose the uploaded file to the route),
// and the queue reads the files one at a time in the order chosen. Check that each answer reached
// its file: the batch's card is named 2026-10_privatkonto.csv, the others keep their own names.
if (routed !== 3) throw new Error(`Expected 3 routing calls, got ${routed}.`);
for (const name of ['2026-10_privatkonto.csv', 'export(3).csv', 'scan.pdf']) {
  const count = await page.getByText(name, { exact: true }).count();
  if (count !== 1) throw new Error(`Expected one card named ${name}, found ${count}: answers reached the wrong files.`);
}
await page.getByText(de ? 'Erkannt' : 'Recognised', { exact: true }).first().waitFor({ timeout: 5000 });
await page.getByText(de ? 'Format nicht erkannt' : 'Format not recognised', { exact: true }).waitFor({ timeout: 5000 });

async function shot(name) {
  // RN-web scrolls inside its own container, so a full-page screenshot stops at the window. Grow
  // the window until nothing scrolls any more, then capture the page as rendered (no CSS changes).
  await page.waitForTimeout(1200);
  for (let round = 0; round < 5; round++) {
    const needed = await page.evaluate(() => {
      let height = window.innerHeight;
      for (const el of document.querySelectorAll('*')) {
        const style = getComputedStyle(el);
        if (!/(auto|scroll)/.test(style.overflowY) || el.scrollHeight <= el.clientHeight + 1) continue;
        height = Math.max(height, window.innerHeight + el.scrollHeight - el.clientHeight);
      }
      return Math.ceil(height);
    });
    if (needed <= page.viewportSize().height) break;
    await page.setViewportSize({ width: 1440, height: needed });
    await page.waitForTimeout(800);
  }
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log('saved', name);
}

if (state === 'review') {
  await page.getByRole('button', { name: de ? 'Prüfen' : 'Review', exact: true }).first().click();
  await page.getByText(de ? /Mögliche Duplikate/ : /Possible duplicates/).first().waitFor({ timeout: 20000 });
  await shot(`${lang}-review-1440`);
} else {
  await page.getByRole('button', { name: de ? 'Format wählen' : 'Choose format', exact: true }).first().click();
  await page.getByRole('button', { name: de ? /Spalten zuordnen/ : /Map columns/ }).first().click();
  await page.getByText('Monthly bill').first().waitFor({ timeout: 20000 });
  // The file's own settings: semicolons and dd.MM.yyyy dates, then read the columns again.
  const pick = async (field, option) => {
    await page.getByRole('button', { name: new RegExp(`^${field}:`) }).first().click();
    await page.getByRole('radio', { name: option, exact: true }).last().click();
    await page.waitForTimeout(400);
  };
  await pick('Separator', 'Semicolon (;)');
  await pick('Date format', 'dd.MM.yyyy');
  const reread = page.getByRole('button', { name: /^(Read columns|Test again)$/ });
  await reread.click();
  await page.getByText('Monthly bill').first().waitFor({ timeout: 20000 });
  const assign = async (column, meaning) => {
    await page.getByRole('button', { name: new RegExp(`^${column}:`) }).first().click();
    await page.getByRole('radio', { name: meaning, exact: true }).last().click();
    await page.waitForTimeout(400);
  };
  await assign('Buchungstag', 'Booking date *');
  await assign('Valuta', 'Value date');
  await assign('Betrag', 'Amount (signed) *');
  await assign('Verwendungszweck', 'Description');
  await assign('Empfänger', 'Counterparty');
  await assign('Währung', 'Currency');
  await page.getByLabel('Name of the format').fill('PostFinance CSV');
  await page.getByRole('button', { name: 'Test again' }).click();
  await page.getByText(/Preview: 41 rows read/).waitFor({ timeout: 20000 });
  await shot(`${lang}-mapping-1440`);
}
await browser.close();
