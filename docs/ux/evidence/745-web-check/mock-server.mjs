// #745: mocked API (port 8745) and the exported web app (port 8746) for the Overview check.
// All figures are the synthetic ones of the Figma frames M03 and W01.
//   node mock-server.mjs <web export directory>
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const root = process.argv[2];
const page = (content) => ({
  content,
  page: { number: 0, size: 100, totalElements: content.length, totalPages: 1 },
});
const DAY = 86400000;
const TO = "2026-10-20";
const DAYS = { "1W": 7, "1M": 30, YTD: 292, "1Y": 365, MAX: 700 };
const start = (period) =>
  new Date(Date.parse(TO) - DAYS[period] * DAY).toISOString().slice(0, 10);

// The curve of the frames, in thousands.
const CURVE = [
  468.3, 469.3, 468.6, 467.9, 467.9, 469.2, 469, 469.2, 470.7, 470.7, 471.5,
  472.7, 473.9, 473.8, 473.3, 473.5, 473.8, 474.5, 474.2, 475.6, 475, 476.3,
  475.5, 475.9, 476.4, 477.1, 477.8, 478.5, 479.1, 479.6, 478.16,
];
const change = (amount, returnPercent, from, extra = {}) => ({
  amount,
  percent: returnPercent,
  contributions: null,
  marketAndFx: null,
  capitalMovements: null,
  returnPercent,
  returnFrom: returnPercent ? from : null,
  ...extra,
});
const history = (period, currency, ch, scale = 1, sections = []) => ({
  currency,
  period,
  from: start(period),
  to: TO,
  points: CURVE.map((v, i) => ({
    date: new Date(
      Date.parse(start(period)) +
        Math.round((i * DAYS[period]) / (CURVE.length - 1)) * DAY,
    )
      .toISOString()
      .slice(0, 10),
    value: (v * 1000 * scale).toFixed(2),
    estimated: false,
  })).filter((p, i, all) => i === 0 || p.date !== all[i - 1].date),
  change: ch,
  sections,
  complete: true,
  warnings: [],
  warningCodes: [],
});

const portfolio = (
  id,
  name,
  type,
  country,
  n,
  currency,
  total,
  chf,
  ret,
  extra,
) => ({
  id,
  version: 1,
  name,
  catalogueInstitutionId: null,
  institutionName: null,
  institutionType: "BANK",
  country,
  logoUrl: null,
  portfolioType: type,
  portfolioTypeOverridden: false,
  personalAssetsDefault: false,
  activeAccountCount: n,
  portfolioCurrency: currency,
  total,
  workspaceCurrency: "CHF",
  totalInWorkspaceCurrency: chf,
  complete: true,
  valueStatus: "CURRENT",
  asOf: TO,
  change: {
    period: "1M",
    from: start("1M"),
    amount: "100.00",
    percent: ret,
    returnPercent: ret,
    returnFrom: ret && start("1M"),
  },
  ...extra,
});
const portfolios = [
  portfolio(
    "p1",
    "PostFinance",
    "MIXED",
    "CH",
    3,
    "CHF",
    "64820.40",
    "64820.40",
    "0.90",
  ),
  portfolio(
    "p2",
    "Yuh",
    "MIXED",
    "CH",
    2,
    "CHF",
    "42615.80",
    "42615.80",
    "2.60",
  ),
  portfolio(
    "p3",
    "DKB",
    "MIXED",
    "DE",
    4,
    "EUR",
    "76856.45",
    "71953.01",
    "0.80",
  ),
  portfolio(
    "p4",
    "VIAC 3a",
    "PILLAR_3A",
    "CH",
    1,
    "CHF",
    "48771.35",
    "48771.35",
    "2.10",
    {
      valueStatus: "UNRECONCILED",
    },
  ),
  portfolio(
    "p5",
    "Personal assets",
    "PERSONAL_ASSETS",
    null,
    2,
    "CHF",
    "250000.00",
    "250000.00",
    null,
    {
      personalAssetsDefault: true,
      institutionType: null,
    },
  ),
];
// Other periods get a different return, so the check sees the column follow the selection.
const FACTOR = { "1W": 0.25, "1M": 1, YTD: 3, "1Y": 4, MAX: 6 };

const account = (
  id,
  name,
  nature,
  accountType,
  currency,
  balance,
  chf,
  portfolioId,
  extra,
) => ({
  id,
  version: 1,
  name,
  accountType,
  nature,
  portfolioId,
  portfolioName: portfolios.find((p) => p.id === portfolioId).name,
  currency,
  archived: false,
  hasTransactions: true,
  hasStatementCycle: false,
  hasAmortisation: false,
  savingsPocketAccountId: null,
  balance,
  workspaceCurrency: "CHF",
  balanceInWorkspaceCurrency: chf,
  valueKnown: true,
  valueStatus: "CURRENT",
  valueBasis: "LEDGER",
  asOf: TO,
  valueSourceDate: TO,
  warnings: [],
  ...extra,
});
const accounts = [
  account(
    "a1",
    "Private account",
    "ASSET",
    "CURRENT",
    "CHF",
    "24820.40",
    "24820.40",
    "p1",
  ),
  account(
    "a2",
    "3a account",
    "ASSET",
    "PILLAR_3A",
    "CHF",
    "48771.35",
    "48771.35",
    "p4",
    {
      valueStatus: "UNRECONCILED",
    },
  ),
  account(
    "a3",
    "Mortgage",
    "LIABILITY",
    "MORTGAGE",
    "CHF",
    "600000.00",
    "600000.00",
    "p5",
  ),
  account(
    "a4",
    "DKB Visa",
    "LIABILITY",
    "CREDIT_CARD",
    "EUR",
    "1284.30",
    "1202.36",
    "p3",
  ),
];
const valuation = (a) => ({
  accountId: a.id,
  name: a.name,
  nature: a.nature,
  nativeCurrency: a.currency,
  currency: "CHF",
  value: a.balanceInWorkspaceCurrency,
  conversionRate: a.currency === "CHF" ? null : "0.9362",
  conversionRateDate: a.currency === "CHF" ? null : TO,
  conversionRateCarriedForward: false,
  conversionRateStale: false,
  valueKnown: true,
  valueBasis: "LEDGER",
  valueSourceDate: TO,
  valueSourceStale: false,
  warnings: [],
});
const section = (name, subtotal, accountCount, valueStatus = "CURRENT") => ({
  section: name,
  subtotal,
  complete: true,
  valueStatus,
  accountCount,
});
const money = (amount) => [
  {
    currency: "CHF",
    amount,
    valueKnown: true,
    conversionRateStale: false,
    conversionRateCarriedForward: false,
  },
];

const json = {
  "POST /auth/login": {
    mfaRequired: false,
    mfaChallengeToken: null,
    tokens: {
      accessToken: "mock-access",
      refreshToken: "mock-refresh",
      tokenType: "Bearer",
      expiresInSeconds: 3600,
    },
  },
  "GET /workspace": {
    id: "w1",
    name: "My finances",
    currency: "CHF",
    version: 1,
  },
  "GET /portfolios": page(portfolios),
  "GET /accounts": page(accounts),
  "GET /categories": page([]),
  "GET /net-worth": {
    currency: "CHF",
    asOf: TO,
    totalAssets: "1079362.92",
    totalLiabilities: "601202.36",
    netWorth: "478160.56",
    complete: true,
    approximate: false,
    warnings: [],
    accounts: accounts.map(valuation),
    sections: [
      section("CASH_AND_SAVINGS", "50901.17", 4),
      section("DEPOT", "94582.15", 3),
      section("PILLAR_3A", "83879.60", 2, "UNRECONCILED"),
      section("PROPERTY_AND_MORTGAGE", "850000.00", 2, "ESTIMATED"),
    ],
    // #747: the W01 Composition card (gross assets, largest-remainder shares).
    composition: {
      assets: [
        {
          section: "PROPERTY_AND_MORTGAGE",
          grossValue: "850000.00",
          share: "78.75",
        },
        { section: "DEPOT", grossValue: "94582.15", share: "8.76" },
        { section: "PILLAR_3A", grossValue: "83879.60", share: "7.77" },
        { section: "CASH_AND_SAVINGS", grossValue: "50901.17", share: "4.72" },
      ],
      liabilities: "601202.36",
      complete: true,
    },
  },
  "GET /cash-flow": {
    month: "2026-10",
    complete: true,
    income: money("9850.00"),
    spending: money("6214.30"),
    saving: money("3635.70"),
    pendingReview: [],
  },
};
json["POST /auth/refresh"] = json["POST /auth/login"].tokens;

// S2 and S3 share changed components (card, badge, chart, tabs): enough data to open them.
const row = (a) => ({
  accountId: a.id,
  name: a.name,
  accountType: a.accountType,
  nature: a.nature,
  currency: a.currency,
  balance: a.balance,
  valueInPortfolioCurrency: a.balance,
  valueKnown: true,
  valueStatus: a.valueStatus,
  valueSourceDate: TO,
  warnings: [],
  positionsCount: null,
  positionsAsOf: null,
  totalReturn: null,
  totalReturnPercent: null,
  missingCostBasisCount: null,
  foreignCurrencyCostBasisCount: null,
  dueDate: null,
  linkedPropertyAccountId: null,
  maskedIdentifier: null,
  reconciliationStatus: "RECONCILED",
  statementDate: null,
});
const view = (p) => ({
  ...p,
  portfolioId: p.id,
  warnings: [],
  conversionRate: null,
  conversionRateDate: null,
  conversionRateCarriedForward: false,
  conversionRateStale: false,
  lastImport: null,
  sections: [
    {
      section: "CASH_AND_SAVINGS",
      subtotal: p.total,
      subtotalInWorkspaceCurrency: p.totalInWorkspaceCurrency,
      complete: true,
      valueStatus: p.valueStatus,
      accounts: accounts.filter((a) => a.portfolioId === p.id).map(row),
    },
  ],
});
const summary = (a) => ({
  id: a.id,
  portfolioId: a.portfolioId,
  name: a.name,
  accountType: a.accountType,
  nativeCurrency: a.currency,
  nature: a.nature,
  holdsPositions: false,
  hasTransactions: true,
  hasStatementCycle: false,
  hasAmortisation: false,
  hasContributionLimit: false,
  discretionary: false,
  manualValuation: false,
  countsAsSaving: false,
  savingsPocketAccountId: null,
  status: "ACTIVE",
  archivedAt: null,
  openedAt: null,
  closedAt: null,
  jurisdiction: null,
  version: 1,
  warnings: [],
  reconciliation: {
    status: "RECONCILED",
    reason: null,
    asOf: TO,
    openDifference: null,
    currency: null,
  },
});

function answer(method, path, query) {
  const [, kind, id, rest] = path.split("/");
  const owner = kind === "accounts" && accounts.find((a) => a.id === id);
  if (owner && !rest) return summary(owner);
  if (owner && rest === "transactions") return page([]);
  const viewed = rest === "view" && portfolios.find((x) => x.id === id);
  if (viewed) return view(viewed);
  if (path === "/users/me")
    return {
      userId: "u1",
      role: "STANDARD_USER",
      language: "EN",
      sessionId: "s1",
    };
  const period = query.get("period") ?? "1M";
  if (path === "/net-worth/history")
    return history(
      period,
      "CHF",
      change("6842.10", "0.70", start(period), {
        contributions: "3635.70",
        marketAndFx: "3206.40",
      }),
      1,
      [
        { section: "CASH_AND_SAVINGS", change: change("1240.00", null) },
        { section: "DEPOT", change: change("2576.00", "2.80", start(period)) },
        {
          section: "PILLAR_3A",
          change: change("1563.00", "1.90", start(period)),
        },
      ],
    );
  const p = portfolios.find((x) => path === `/portfolios/${x.id}/history`);
  if (p) {
    const base = p.change.returnPercent;
    const ret = base && (Number(base) * FACTOR[period]).toFixed(2);
    return history(
      period,
      p.portfolioCurrency,
      change("100.00", ret, start(period)),
      0.1,
    );
  }
  return json[`${method} ${path}`];
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    res.setHeader("Access-Control-Allow-Origin", req.headers.origin ?? "*");
    res.setHeader(
      "Access-Control-Allow-Headers",
      req.headers["access-control-request-headers"] ?? "*",
    );
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    const body = answer(
      req.method,
      url.pathname.replace("/api/v1", ""),
      url.searchParams,
    );
    if (!body) console.log("no mock:", req.method, req.url);
    res.writeHead(body ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body ?? { status: 404, code: "NOT_FOUND" }));
  })
  .listen(8745, "127.0.0.1");

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};
http
  .createServer((req, res) => {
    const path = normalize(
      decodeURIComponent(new URL(req.url, "http://x").pathname),
    );
    const file = [path, `${path}.html`, "/index.html"]
      .map((p) => join(root, p))
      .find((p) => existsSync(p) && statSync(p).isFile());
    res.writeHead(200, {
      "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    });
    res.end(readFileSync(file));
  })
  .listen(8746, "127.0.0.1", () => console.log("ready"));
