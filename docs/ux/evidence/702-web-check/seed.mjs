// Seeds a fresh compose stack for the #702 web check (synthetic data only): admin, one member
// (EN), portfolios DKB, Sparkasse and Yuh linked to their catalogue entries; DKB "Giro" with the
// IBAN of the committed synthetic DKB CSV, DKB "Tagesgeld" without an identifier, two Sparkasse
// cards sharing the synthetic masked card number. Writes the member's credentials to <envFile>.
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const API = process.env.TMW_API ?? 'http://localhost:8080';
const envFile = process.argv[2];

async function call(method, path, body, token, version) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: 'Bearer ' + token } : {}),
      ...(version !== undefined ? { 'if-match': `"${version}"` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(json)}`);
  return json;
}

const password = () => randomBytes(18).toString('base64url');
const admin = { email: 'admin@example.test', password: password() };
const member = { email: 'member@example.test', password: password() };
writeFileSync(
  envFile,
  `TMW_ADMIN_PASSWORD=${admin.password}\nTMW_EMAIL=${member.email}\nTMW_PASSWORD=${member.password}\n`,
);

const setup = await call('POST', '/api/v1/setup/administrator', {
  ...admin,
  workspaceName: 'Synthetic household',
  currencyCode: 'EUR',
});
await call(
  'POST',
  '/api/v1/admin/users',
  { ...member, role: 'STANDARD_USER', language: 'EN' },
  setup.accessToken,
);
const token = (await call('POST', '/api/v1/auth/login', member)).tokens.accessToken;

async function catalogue(query, country) {
  const page = await call(
    'GET',
    `/api/v1/institutions/catalogue?query=${encodeURIComponent(query)}&country=${country}`,
    undefined,
    token,
  );
  const entry = page.content.find((item) => item.name.toLowerCase().includes(query.toLowerCase()));
  if (!entry) throw new Error('No catalogue entry for ' + query);
  return entry.id;
}

async function portfolio(name, query, country, currency) {
  return call(
    'POST',
    '/api/v1/portfolios',
    {
      name,
      catalogueInstitutionId: await catalogue(query, country),
      country,
      institutionType: 'BANK',
      portfolioCurrency: currency,
    },
    token,
  );
}

async function account(portfolioId, name, accountType, nativeCurrency, identifier) {
  const created = await call(
    'POST',
    '/api/v1/accounts',
    { portfolioId, name, accountType, nativeCurrency },
    token,
  );
  if (identifier) {
    await call(
      'PUT',
      `/api/v1/accounts/${created.id}/identifier`,
      { identifier },
      token,
      created.version,
    );
  }
  return created.id;
}

const dkb = await portfolio('DKB', 'DKB', 'DE', 'EUR');
const sparkasse = await portfolio('Sparkasse', 'Sparkasse', 'DE', 'EUR');
const yuh = await portfolio('Yuh', 'Yuh', 'CH', 'CHF');
const ids = {
  giro: await account(dkb.id, 'Giro', 'CASH', 'EUR', 'DE97 9999 9999 0000 0123 45'),
  tagesgeld: await account(dkb.id, 'Tagesgeld', 'SAVINGS', 'EUR'),
  card: await account(sparkasse.id, 'Karte', 'CREDIT_CARD', 'EUR', '1234********5678'),
  // #365: the bank's other cards are candidates beside the card the masked number names.
  partnerCard: await account(sparkasse.id, 'Partnerkarte', 'CREDIT_CARD', 'EUR'),
  yuhPortfolio: yuh.id,
};
console.log(JSON.stringify(ids));
