// #754: the synthetic figures of the Figma frames M28 and W16 (three depots, four positions in
// Swissquote), for the routes of the Investments screen. Everything else comes from
// ../745-web-check/mock-server.mjs.
const AS_OF = "2026-10-31";
const page = (content) => ({
  content,
  page: { number: 0, size: 100, totalElements: content.length, totalPages: 1 },
});
const row = (id, name, accountType, balance, extra = {}) => ({
  accountId: id,
  name,
  accountType,
  nature: "ASSET",
  currency: "CHF",
  balance,
  valueInPortfolioCurrency: balance,
  valueKnown: true,
  valueStatus: "CURRENT",
  valueSourceDate: AS_OF,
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
  ...extra,
});
const depots = {
  sq: row("sq", "Swissquote Depot", "SECURITIES", "61204.40", {
    positionsCount: 4,
    positionsAsOf: AS_OF,
    totalReturn: "6738.40",
    totalReturnPercent: "13.4",
    missingCostBasisCount: 1,
  }),
  yu: row("yu", "Yuh", "SECURITIES", "18420.00", {
    positionsCount: 1,
    positionsAsOf: AS_OF,
    totalReturn: "1210.00",
    totalReturnPercent: "7.0",
  }),
  vi: row("vi", "VIAC 3a", "PILLAR_3A", "41260.00", {
    positionsCount: 1,
    positionsAsOf: AS_OF,
    totalReturn: "3890.00",
    totalReturnPercent: "10.4",
  }),
};
const portfolios = [
  ["psq", "Swissquote", "sq", "DEPOT"],
  ["pyu", "Yuh", "yu", "DEPOT"],
  ["pvi", "VIAC", "vi", "PILLAR_3A"],
];
const view = ([id, name, depot, section]) => ({
  portfolioId: id,
  name,
  institutionName: name,
  portfolioCurrency: "CHF",
  workspaceCurrency: "CHF",
  total: depots[depot].balance,
  totalInWorkspaceCurrency: depots[depot].balance,
  complete: true,
  valueStatus: "CURRENT",
  warnings: [],
  conversionRate: null,
  conversionRateDate: null,
  conversionRateCarriedForward: false,
  conversionRateStale: false,
  lastImport: null,
  sections: [
    {
      section,
      subtotal: depots[depot].balance,
      subtotalInWorkspaceCurrency: depots[depot].balance,
      complete: true,
      valueStatus: "CURRENT",
      accounts: [depots[depot]],
    },
  ],
});
const portfolio = ([id, name]) => ({
  id,
  name,
  institutionName: name,
  portfolioCurrency: "CHF",
  total: null,
  totalInWorkspaceCurrency: null,
});
const position = (
  id,
  displayName,
  isin,
  quantity,
  price,
  value,
  cost,
  gain,
  percent,
) => ({
  securityId: id,
  displayName,
  isin,
  quantity,
  price,
  priceCurrency: "CHF",
  value,
  valueInAccountCurrency: value,
  costBasis: cost,
  costBasisCurrency: cost && "CHF",
  costBasisInAccountCurrency: cost,
  costBasisEstimated: false,
  costBasisSource: cost ? "STATEMENT" : null,
  unrealisedGain: gain,
  unrealisedGainPercent: percent,
  unrealisedGainCurrency: gain && "CHF",
  unrealisedGainInAccountCurrency: gain,
  unrealisedGainInAccountCurrencyPercent: percent,
  valueStatus: "CURRENT",
});
const holdings = {
  sq: [
    position(
      "v",
      "Vanguard FTSE All-World",
      "IE00B3RBWM25",
      "312.5",
      "99.85",
      "31204.10",
      "27083.80",
      "4120.30",
      "15.2",
    ),
    position(
      "c",
      "iShares Core SPI",
      "CH0237935652",
      "120",
      "156.42",
      "18770.00",
      "16867.60",
      "1902.40",
      "11.3",
    ),
    position(
      "x",
      "Xtrackers MSCI EM",
      "IE00BTJRMP35",
      "140",
      "43.72",
      "6120.30",
      "6331.00",
      "-210.70",
      "-3.3",
    ),
    position(
      "b",
      "Bitcoin ETP",
      "CH0454664001",
      "52",
      "98.27",
      "5110.00",
      null,
      null,
      null,
    ),
  ],
  yu: [
    position(
      "w",
      "iShares Core MSCI World",
      "IE00B4L5Y983",
      "180",
      "102.33",
      "18420.00",
      "17210.00",
      "1210.00",
      "7.0",
    ),
  ],
  vi: [
    position(
      "g",
      "VIAC Global 100",
      "CH0000000003",
      "320",
      "128.94",
      "41260.00",
      "37370.00",
      "3890.00",
      "10.4",
    ),
  ],
};
const summary = (account, portfolioId) => ({
  id: account.accountId,
  portfolioId,
  name: account.name,
  accountType: account.accountType,
  nativeCurrency: "CHF",
  nature: "ASSET",
  holdsPositions: true,
  hasTransactions: false,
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
    asOf: AS_OF,
    openDifference: null,
    currency: null,
  },
});

/** The answer for a GET, or undefined for the 745 mock server. */
export function answer(path) {
  if (path === "/portfolios") return page(portfolios.map(portfolio));
  const [, kind, id, rest] = path.split("/");
  const p = portfolios.find((x) => x[0] === id);
  if (kind === "portfolios" && p && rest === "view") return view(p);
  const own = portfolios.find((x) => x[2] === id);
  if (kind === "accounts" && own && !rest) return summary(depots[id], own[0]);
  if (kind === "accounts" && own && rest === "positions")
    return {
      accountId: id,
      currency: "CHF",
      asOf: AS_OF,
      source: "HOLDINGS_SNAPSHOT",
      complete: true,
      positions: holdings[id],
    };
  return undefined;
}
