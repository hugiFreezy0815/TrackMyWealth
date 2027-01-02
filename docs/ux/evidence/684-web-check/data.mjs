// #684: synthetic answers for the Section view (S9), with the figures of M26/W15 and a credit card.
const page = (content, size = 50, totalElements = content.length) => ({
  content,
  page: {
    number: 0,
    size,
    totalElements,
    totalPages: Math.ceil(totalElements / size),
  },
});
const portfolio = (id, name) => ({
  id,
  name,
  institutionId: null,
  institutionType: "BANK",
  personalAssetsDefault: false,
  currency: "CHF",
  version: 1,
});
const portfolios = [
  portfolio("p1", "PostFinance"),
  portfolio("p2", "Yuh"),
  portfolio("p3", "DKB"),
];

const account = (
  id,
  name,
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
  nature: "ASSET",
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
  asOf: "2026-11-20",
  valueSourceDate: "2026-11-20",
  warnings: [],
  maskedIdentifier: null,
  requestedCurrency: "CHF",
  balanceInRequestedCurrency: chf,
  requestedValueStatus: "CURRENT",
  statementDate: null,
  dueDate: null,
  ...extra,
});
const ACCOUNTS = {
  CASH_AND_SAVINGS: [
    account(
      "pk",
      "Privatkonto",
      "CASH",
      "CHF",
      "12480.30",
      "12480.30",
      "p1",
      { maskedIdentifier: "•••• 4021" },
    ),
    account(
      "sp",
      "Savings pocket",
      "SAVINGS",
      "CHF",
      "8900.00",
      "8900.00",
      "p2",
    ),
    account("giro", "Girokonto", "CASH", "EUR", "3210.55", "3005.12", "p3", {
      maskedIdentifier: "•••• 7730",
    }),
    account(
      "tg",
      "Tagesgeld",
      "SAVINGS",
      "EUR",
      "25000.00",
      "23400.68",
      "p3",
      {
        maskedIdentifier: "•••• 7731",
        valueStatus: "STALE",
        requestedValueStatus: "STALE",
        valueSourceDate: "2026-10-31",
      },
    ),
  ],
  CARDS: [
    account(
      "visa",
      "DKB Visa",
      "CREDIT_CARD",
      "EUR",
      "-486.20",
      "-455.18",
      "p3",
      {
        nature: "LIABILITY",
        hasStatementCycle: true,
        maskedIdentifier: "•••• 9914",
        statementDate: "2026-11-19",
        dueDate: "2026-12-05",
      },
    ),
  ],
};

const booking = (
  id,
  date,
  accountId,
  accountName,
  type,
  amount,
  currency,
  text,
  extra,
) => ({
  id,
  version: 1,
  accountId,
  accountName,
  transactionType: type,
  bookingDate: date,
  valueDate: date,
  amount,
  currency,
  counterpartyName: text,
  merchantDescription: null,
  description: text,
  internalTransfer: false,
  categoryId: null,
  warnings: [],
  replacesTransactionId: null,
  amountInAccountCurrency: amount,
  fxRateEstimated: false,
  ...extra,
});
const BOOKINGS = {
  CASH_AND_SAVINGS: [
    booking(
      "t1",
      "2026-11-19",
      "pk",
      "Privatkonto",
      "INCOME",
      "6420.00",
      "CHF",
      "Salary Example AG",
      { categoryId: "c1" },
    ),
    booking(
      "t2",
      "2026-11-18",
      "pk",
      "Privatkonto",
      "EXPENSE",
      "-1850.00",
      "CHF",
      "Rent November",
      { categoryId: "c2" },
    ),
    booking(
      "t3",
      "2026-11-15",
      "giro",
      "Girokonto",
      "TRANSFER",
      "-500.00",
      "EUR",
      "Transfer to Tagesgeld",
      { internalTransfer: true },
    ),
  ],
  CARDS: [
    booking(
      "t4",
      "2026-11-18",
      "visa",
      "DKB Visa",
      "EXPENSE",
      "-42.00",
      "USD",
      "Example Books",
      { categoryId: "c3", amountInAccountCurrency: "-39.99" },
    ),
  ],
};
const category = (id, code, nameEn, nameDe) => ({
  id,
  code,
  nameEn,
  nameDe,
  parentId: null,
  active: true,
});
const check = (extra) => ({
  kind: "BALANCE_DIFFERS",
  severity: "AFFECTS_TOTAL",
  affectedSections: ["CASH_AND_SAVINGS"],
  accountId: "giro",
  accountName: "Girokonto",
  portfolioId: "p3",
  portfolioName: "DKB",
  securityId: null,
  securityName: null,
  count: 1,
  periodStart: null,
  asOf: "2026-10-30",
  differenceAmount: "-42.10",
  currency: "EUR",
  missingUnits: null,
  probableCause: "DUPLICATE_ENTRY",
  reconciliationId: "r1",
  importBatchIds: [],
  securityIds: [],
  transactionIds: [],
  missingFields: [],
  ...extra,
});
const section = (name, subtotal, accountCount, valueStatus) => ({
  section: name,
  subtotal,
  complete: true,
  valueStatus,
  accountCount,
});

/** The answer for a path (without /api/v1) and its query, or undefined for the mock server's. */
export function answer(path, query) {
  const name = query.get("section");
  switch (path) {
    case "/accounts":
      return name ? page(ACCOUNTS[name] ?? [], 200) : undefined;
    case "/transactions":
      return page(BOOKINGS[name] ?? []);
    case "/portfolios":
      return page(portfolios);
    case "/categories":
      return page([
        category("c1", "INCOME", "Income", "Einkommen"),
        category("c2", "HOUSING", "Housing", "Wohnen"),
        category("c3", "SHOPPING", "Shopping", "Einkaufen"),
      ]);
    case "/data-checks":
      return { open: [check({})], resolved: [] };
    case "/net-worth":
      return {
        currency: "CHF",
        asOf: "2026-11-20",
        totalAssets: "47786.10",
        totalLiabilities: "455.18",
        netWorth: "47330.92",
        complete: true,
        approximate: true,
        warnings: [],
        accounts: [],
        sections: [
          section("CASH_AND_SAVINGS", "47786.10", 4, "ESTIMATED"),
          section("CARDS", "-455.18", 1, "CURRENT"),
        ],
        composition: null,
      };
    case "/net-worth/history":
      return {
        currency: "CHF",
        period: "1M",
        points: [],
        warningCodes: [],
        change: {
          amount: "1204.50",
          returnPercent: null,
          contributions: null,
          marketAndFx: null,
          since: "2026-10-20",
        },
        sections: [
          {
            section: "CASH_AND_SAVINGS",
            change: {
              amount: "1204.50",
              returnPercent: null,
              contributions: null,
              marketAndFx: null,
              since: "2026-10-20",
            },
          },
        ],
      };
    default:
      return undefined;
  }
}
