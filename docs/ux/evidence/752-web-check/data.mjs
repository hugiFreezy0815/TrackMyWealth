// #752: the synthetic figures of the Figma frames M05 and W02. The case "gaps" has missing values
// and several accounts per section, which the frames do not draw.
const account = (id, name, accountType, balance, extra = {}) => ({
  accountId: id,
  name,
  accountType,
  nature: accountType === "CREDIT_CARD" ? "LIABILITY" : "ASSET",
  currency: "EUR",
  balance,
  valueInPortfolioCurrency: balance,
  valueKnown: true,
  valueStatus: "CURRENT",
  valueSourceDate: "2026-10-20",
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
  reconciliationStatus: "UNKNOWN",
  statementDate: null,
  ...extra,
});
const section = (name, subtotal, accounts, extra = {}) => ({
  section: name,
  subtotal,
  subtotalInWorkspaceCurrency: subtotal,
  complete: true,
  valueStatus: "CURRENT",
  accounts,
  ...extra,
});
const due = new Date(Date.now() + 8 * 86400000);
const dueDate = [due.getFullYear(), due.getMonth() + 1, due.getDate()]
  .map((part) => String(part).padStart(2, "0"))
  .join("-");
const depot = account("d1", "DKB Depot", "SECURITIES", "58930.20", {
  positionsCount: 3,
  positionsAsOf: "2026-09-30",
  totalReturn: "4866.40",
  totalReturnPercent: "9.00",
  reconciliationStatus: "RECONCILED",
});
const visa = account("c1", "Visa", "CREDIT_CARD", "-1284.30", {
  statementDate: "2026-10-28",
  dueDate,
});
const cash = [
  account("k1", "Girokonto", "CASH", "4210.55", {
    maskedIdentifier: "DE12 •••• 4471",
  }),
  account("k2", "Tagesgeld", "SAVINGS", "15000.00", {
    reconciliationStatus: "RECONCILED",
  }),
];
const view = {
  name: "DKB",
  institutionName: "DKB",
  portfolioCurrency: "EUR",
  workspaceCurrency: "CHF",
  total: "76856.45",
  totalInWorkspaceCurrency: "71953.01",
  conversionRate: "0.9362",
  conversionRateDate: "2026-10-20",
  lastImport: {
    fileFormat: "CSV",
    uploadedAt: "2026-10-18T10:00:00Z",
    committedAt: "2026-10-18T10:05:00Z",
    transactionCount: 41,
  },
  sections: [
    section("CASH_AND_SAVINGS", "19210.55", cash),
    section("DEPOT", "58930.20", [depot]),
    section("CARDS", "-1284.30", [visa]),
  ],
};
const gaps = {
  ...view,
  complete: false,
  valueStatus: "ESTIMATED",
  warnings: ["OPEN_RECONCILIATION_DIFFERENCE"],
  conversionRateCarriedForward: true,
  sections: [
    section(
      "CASH_AND_SAVINGS",
      "1234567.89",
      [
        {
          ...cash[0],
          balance: "1234567.89",
          name: "Gemeinschaftskonto Haushalt",
        },
        account("k3", "Dollar account", "CASH", "1500.00", {
          currency: "USD",
          valueInPortfolioCurrency: "1290.00",
        }),
        account("k4", "Old account", "CASH", null, {
          valueKnown: false,
          valueStatus: "UNKNOWN",
        }),
      ],
      { complete: false, valueStatus: "ESTIMATED" },
    ),
    section("DEPOT", "117860.40", [
      depot,
      account("d2", "Second depot", "SECURITIES", "58930.20", {
        positionsCount: 3,
        positionsAsOf: "2026-09-30",
        missingCostBasisCount: 2,
      }),
    ]),
    section("PROPERTY_AND_MORTGAGE", "-50000.00", [
      account("h1", "House", "CUSTOM_ASSET", "550000.00"),
      account("h2", "Mortgage", "MORTGAGE", "-600000.00", {
        linkedPropertyAccountId: "h1",
      }),
    ]),
    section("CARDS", "-1284.30", [
      visa,
      account("c2", "Amex", "CREDIT_CARD", "0.00"),
    ]),
  ],
};
const position = (id, displayName, isin, quantity, value, gain, percent) => ({
  securityId: id,
  displayName,
  isin,
  quantity,
  price: "98.43",
  priceCurrency: "EUR",
  value,
  valueInAccountCurrency: value,
  costBasis: "1.00",
  costBasisCurrency: "EUR",
  costBasisInAccountCurrency: null,
  costBasisEstimated: false,
  costBasisSource: "STATEMENT",
  unrealisedGain: gain,
  unrealisedGainPercent: percent,
  unrealisedGainCurrency: "EUR",
  unrealisedGainInAccountCurrency: gain,
  unrealisedGainInAccountCurrencyPercent: percent,
  valueStatus: "CURRENT",
});
export const positions = {
  currency: "EUR",
  asOf: "2026-09-30",
  source: "HOLDINGS_SNAPSHOT",
  complete: true,
  positions: [
    position(
      "s1",
      "iShares Core MSCI World",
      "IE00B4L5Y983",
      "310",
      "30512.55",
      "3069.10",
      "11.2",
    ),
    position(
      "s2",
      "Xtrackers MSCI EM",
      "IE00BTJRMP35",
      "520",
      "19338.80",
      "546.95",
      "2.9",
    ),
    position(
      "s3",
      "Vanguard FTSE All-World",
      "IE00B3RBWM25",
      "85",
      "9078.85",
      "1250.35",
      "16.0",
    ),
  ],
};

export const views = { frame: view, gaps };
export const historyChange = (name, history) => ({
  change: {
    ...history.change,
    amount: "1412.60",
    returnPercent: "1.90",
    returnFrom: "2026-10-17",
  },
  ...(name === "gaps" && {
    complete: false,
    warningCodes: ["VALUE_UNKNOWN", "ATTRIBUTION_PENDING_REVIEW"],
  }),
});
