// #833: captures the global Import (files, review, column mapping) at 390 and 1440 px and runs axe
// on each state. Everything is synthetic: the API is the #745 mock server, and the import endpoints
// are mocked here (call order: recognised CSV, unknown CSV, scanned PDF).
//   node ../745-web-check/mock-server.mjs <web export> &
//   NODE_PATH=<folder with playwright and axe-core>/node_modules \
//     node capture-833.mjs <fixtures> <out> [en,de] [390,1440] [light,dark]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(process.env.NODE_PATH + '/x.js');
const { chromium } = require('playwright');
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const [fixtures, out, langs = 'en,de', widths = '390,1440', schemes = 'light'] =
  process.argv.slice(2);
mkdirSync(out, { recursive: true });
const APP = 'http://localhost:8746';
const BATCH = '00000000-0000-4000-8000-000000000833';
const ACCOUNT = 'a1';

const day = (d) => `2026-10-${String(d).padStart(2, '0')}`;
const shops = ['Migros', 'Coop', 'SBB CFF FFS', 'Swisscom', 'Digitec', 'Apotheke', 'Bäckerei'];
function row(rowNumber, status, c, extra = {}) {
  return {
    rowNumber,
    status,
    included: status === 'PARSED',
    rawData: {},
    canonical: c && {
      bookingDate: c.bookingDate,
      valueDate: null,
      amount: c.amount,
      currency: 'CHF',
      transactionType: Number(c.amount) < 0 ? 'EXPENSE' : 'INCOME',
      description: c.description,
      counterpartyName: null,
      externalId: null,
      mcc: null,
      iso20022BankTransactionCode: null,
      notes: null,
      originalAmount: null,
      originalCurrency: null,
      bankExchangeRate: null,
      valueDateAdjusted: false,
      groupReference: null,
      savingsPocket: false,
      savingsPocketOtherCurrency: false,
    },
    duplicateOfTransactionId: null,
    duplicateOf: null,
    error: null,
    warnings: [],
    resultingTransactionId: null,
    recheck: null,
    ...extra,
  };
}
function rows(de) {
  const list = [];
  for (let i = 1; i <= 4; i++)
    list.push(
      row(i, 'PARSED', {
        bookingDate: day(i * 3),
        amount: (-(7 + i * 3.35)).toFixed(2),
        description: `${shops[i % shops.length]} synthetic ${i}`,
      }),
    );
  list.push(row(5, 'PARSED', { bookingDate: day(1), amount: '2000.00', description: 'Deposit' }));
  list.push(
    row(
      6,
      'DUPLICATE',
      { bookingDate: day(3), amount: '-24.00', description: 'Custody fee Q3' },
      {
        duplicateOf: {
          bookingDate: day(3),
          amount: '-24.00',
          currency: 'CHF',
          merchantDescription: 'Custody fee Q3',
        },
      },
    ),
  );
  // The backend's own messages (messages.properties / messages_de.properties) for these codes.
  const dateMessage = de
    ? 'Spalte „Datum“: „31.09.2026“ ist kein Datum im Format dd.MM.yyyy.'
    : 'Column "Datum": "31.09.2026" is not a date in the format dd.MM.yyyy.';
  const amountMessage = de
    ? 'Spalte „Betrag“: „12,50“ ist kein Betrag mit dem Dezimal- und Tausendertrennzeichen dieser Vorlage.'
    : 'Column "Betrag": "12,50" is not an amount with this template’s decimal and thousands separators.';
  list.push(
    row(14, 'ERROR', null, {
      error: { code: 'IMPORT_ROW_DATE_UNPARSEABLE', message: dateMessage, field: 'bookingDate' },
    }),
  );
  list.push(
    row(21, 'ERROR', null, {
      error: { code: 'IMPORT_ROW_AMOUNT_UNPARSEABLE', message: amountMessage, field: 'amount' },
    }),
  );
  return list;
}
const batch = () => ({
  id: BATCH,
  accountId: ACCOUNT,
  status: 'PARSED',
  sourceKind: 'CSV',
  sourceFileName: '2026-10_privatkonto.csv',
  templateId: 't-pf',
  templateVersion: '1',
  counts: {
    total: 8,
    newRows: 5,
    duplicates: 1,
    errors: 2,
    skipped: 0,
    warnings: 0,
    included: 5,
    imported: 0,
  },
  sameFileImportedIn: null,
  templateCandidates: [],
  uploadedAt: '2026-11-09T12:00:00Z',
  parsedAt: '2026-11-09T12:01:00Z',
  committedAt: null,
  rolledBackAt: null,
  rollbackReason: null,
  accountIdentification: null,
  statementBalance: null,
  holdings: null,
  version: 4,
});
const routing = (changes) => ({
  outcome: 'NO_ACCOUNT',
  batch: null,
  accountCandidates: [],
  accountProposal: null,
  templateCandidates: [],
  ...changes,
});
const preview = (mapped) => ({
  headerColumns: ['Buchungstag', 'Valuta', 'Betrag', 'Verwendungszweck', 'Empfänger', 'Währung', 'Saldo'],
  parsedRowCount: mapped ? 41 : 0,
  errorRowCount: 0,
  skippedRowCount: mapped ? 2 : 0,
  rows: [
    {
      rawData: {
        Buchungstag: '03.10.2026',
        Valuta: '03.10.2026',
        Betrag: '-49.00',
        Verwendungszweck: 'Monthly bill',
        Empfänger: 'Example GmbH',
        Währung: 'EUR',
        Saldo: "1'204.55",
      },
    },
  ],
});
const pageOf = (content) => ({
  content,
  page: { number: 0, size: 50, totalElements: content.length, totalPages: 1 },
});

async function mockImports(page, de) {
  let routed = 0;
  await page.route('http://localhost:8745/api/v1/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace('/api/v1', '');
    const method = req.method();
    const json = (body, status = 200, type = 'application/json') =>
      route.fulfill({
        status,
        headers: {
          'access-control-allow-origin': req.headers().origin ?? APP,
          'access-control-expose-headers': 'ETag, Retry-After',
          'content-type': type,
          etag: '"4"',
        },
        body: JSON.stringify(body),
      });
    if (method === 'POST' && path === '/imports') {
      routed += 1;
      if (routed === 1) return json(routing({ outcome: 'BATCH_CREATED', batch: batch() }));
      if (routed === 2) return json(routing({ outcome: 'NO_TEMPLATE' }));
      return json(
        { type: 'about:blank', title: 'IMPORT_PDF_NO_TEXT', status: 422, code: 'IMPORT_PDF_NO_TEXT' },
        422,
        'application/problem+json',
      );
    }
    if (method === 'POST' && path === '/import-templates/test') {
      const body = req.postDataBuffer()?.toString('latin1') ?? '';
      return json(preview(/bookingDate/.test(body) && /"amount"/.test(body)));
    }
    if (method === 'GET' && path === '/import-templates/t-pf')
      return json({ id: 't-pf', name: 'PostFinance CSV' });
    if (method === 'GET' && path === '/institutions/catalogue')
      return json(
        pageOf([
          { id: 'pf', name: 'PostFinance' },
          { id: 'zkb', name: 'Zürcher Kantonalbank' },
        ]),
      );
    if (method === 'GET' && path === `/accounts/${ACCOUNT}/imports/${BATCH}`) return json(batch());
    if (method === 'GET' && path === `/accounts/${ACCOUNT}/imports/${BATCH}/rows`) {
      const all = rows(de);
      const status = url.searchParams.get('status');
      return json(pageOf(status ? all.filter((r) => r.status === status) : all));
    }
    if (method === 'GET' && path === `/accounts/${ACCOUNT}/imports`) return json(pageOf([]));
    if (method === 'GET' && path === '/users/me') {
      const response = await route.fetch();
      const body = await response.json();
      body.language = de ? 'DE' : 'EN';
      return route.fulfill({ response, json: body });
    }
    return route.fallback();
  });
  return () => routed;
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
let failed = false;
for (const lang of langs.split(','))
  for (const width of widths.split(',').map(Number))
    for (const colorScheme of schemes.split(',')) {
      const de = lang === 'de';
      const context = await browser.newContext({
        locale: de ? 'de-CH' : 'en-GB',
        colorScheme,
        viewport: { width, height: 900 },
      });
      const page = await context.newPage();
      page.on('pageerror', (e) => console.log('page error', e.message.slice(0, 300)));
      const routed = await mockImports(page, de);
      const label = `${lang}-${width}-${colorScheme}`;

      async function shot(name) {
        // RN-web scrolls inside its own container: grow the window until nothing scrolls, then
        // capture the page as rendered (no CSS changes).
        await page.waitForTimeout(1000);
        for (let round = 0; round < 5; round++) {
          const needed = await page.evaluate(() => {
            let height = window.innerHeight;
            for (const el of document.querySelectorAll('*')) {
              const style = getComputedStyle(el);
              if (!/(auto|scroll)/.test(style.overflowY) || el.scrollHeight <= el.clientHeight + 1)
                continue;
              height = Math.max(height, window.innerHeight + el.scrollHeight - el.clientHeight);
            }
            return Math.ceil(height);
          });
          if (needed <= page.viewportSize().height) break;
          await page.setViewportSize({ width, height: needed });
          await page.waitForTimeout(600);
        }
        if (colorScheme === 'light') await page.screenshot({ path: join(out, `${lang}-${name}-${width}.png`) });
        await page.evaluate(axe);
        const { violations } = await page.evaluate(() =>
          window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }),
        );
        failed ||= violations.length > 0;
        console.log(
          violations.length ? 'FAIL' : 'PASS',
          label,
          name,
          violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 140)}`)),
        );
        await page.setViewportSize({ width, height: 900 });
      }

      await page.goto(APP + '/', { waitUntil: 'networkidle' });
      await page.getByLabel(/^(Email|E-Mail)/).first().fill('anna@example.ch');
      await page.getByLabel(/^(Password|Passwort)$/).fill('synthetic-value');
      await page.getByRole('button', { name: /^(Sign in|Anmelden)/ }).last().click();
      await page.waitForTimeout(2500);
      await page.evaluate(() => {
        history.pushState({}, '', '/imports/new');
        dispatchEvent(new PopStateEvent('popstate'));
      });
      const chooseFiles = page.getByRole('button', { name: de ? 'Dateien auswählen' : 'Choose files' });
      await chooseFiles.waitFor({ timeout: 20000 });
      const chooser = page.waitForEvent('filechooser');
      await chooseFiles.click();
      await (await chooser).setFiles(
        ['2026-10_privatkonto.csv', 'export(3).csv', 'scan.pdf'].map((n) => join(fixtures, n)),
      );
      await page.getByText(de ? /Kein lesbarer Text/ : /No readable text/).first().waitFor({ timeout: 30000 });
      if (routed() !== 3) throw new Error(`Expected 3 routing calls, got ${routed()}.`);
      for (const name of ['2026-10_privatkonto.csv', 'export(3).csv', 'scan.pdf']) {
        const count = await page.getByText(name, { exact: true }).count();
        if (count !== 1) throw new Error(`Expected one card named ${name}, found ${count}.`);
      }
      if (width < 600) await shot('files');

      // Review (M34 / W17).
      await page.getByRole('button', { name: de ? 'Prüfen' : 'Review', exact: true }).first().click();
      await page.getByText(de ? /Zeile 14 · nicht importiert/ : /Row 14 · not imported/).waitFor({ timeout: 20000 });
      await shot('review');
      if (width < 600)
        await page.getByRole('button', { name: de ? 'Zurück zu den Dateien' : 'Back to files' }).click();

      // Column mapping (M33 / W17b).
      await page.getByRole('button', { name: de ? 'Format wählen' : 'Choose format', exact: true }).first().click();
      await page.getByRole('button', { name: de ? 'Spalten zuordnen' : 'Map columns', exact: true }).first().click();
      await page.getByText('Monthly bill').first().waitFor({ timeout: 20000 });
      const pick = async (field, option) => {
        await page.getByRole('button', { name: new RegExp(`^${field}[: ]`) }).first().click();
        await page.getByRole('radio', { name: option, exact: true }).last().click();
        await page.waitForTimeout(400);
      };
      await pick(de ? 'Trennzeichen' : 'Separator', de ? 'Semikolon (;)' : 'Semicolon (;)');
      await pick(de ? '(Datumsformat|Datum)' : '(Date format|Date)', 'dd.MM.yyyy');
      await pick(de ? 'Tausender' : 'Thousands', "'");
      await page.getByRole('button', { name: de ? /^Spalten einlesen$/ : /^Read columns$/ }).click();
      await page.getByText('Monthly bill').first().waitFor({ timeout: 20000 });
      const meanings = de
        ? [
            ['Buchungstag', 'Buchungsdatum *'],
            ['Valuta', 'Valutadatum'],
            ['Betrag', 'Betrag (mit Vorzeichen) *'],
            ['Verwendungszweck', 'Beschreibung'],
            ['Empfänger', 'Gegenpartei'],
            ['Währung', 'Währung'],
          ]
        : [
            ['Buchungstag', 'Booking date *'],
            ['Valuta', 'Value date'],
            ['Betrag', 'Amount (signed) *'],
            ['Verwendungszweck', 'Description'],
            ['Empfänger', 'Counterparty'],
            ['Währung', 'Currency'],
          ];
      for (const [column, meaning] of meanings) await pick(column, meaning);
      await pick(de ? 'Als Format speichern für' : 'Save as format for', 'PostFinance');
      await page.getByLabel(de ? 'Name des Formats' : 'Name of the format').fill('PostFinance CSV');
      await page.getByRole('button', { name: de ? 'Testen' : 'Test', exact: true }).click();
      await page.getByText(de ? /Vorschau: 41 Zeilen gelesen/ : /Preview: 41 rows read/).waitFor({ timeout: 20000 });
      await shot('mapping');
      await context.close();
    }
await browser.close();
process.exit(failed ? 1 : 0);
