// #753: the synthetic figures of the Figma frames M25, M27, M27b and M21. The account "gaps" has long
// texts, large amounts and the states the frames do not draw.
const DAY = 86400000;
const iso = (daysAgo) => {
  const day = new Date(Date.now() - daysAgo * DAY);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
};
const page = (content, size = 50) => ({
  content,
  page: {
    number: 0,
    size,
    totalElements: content.length,
    totalPages: 1,
  },
});
const category = (id, code, nameEn, nameDe, parentId = null) => ({
  id,
  parentId,
  code,
  nameEn,
  nameDe,
  level: parentId ? 2 : 1,
  active: true,
  systemDefault: true,
  protectedCategory: false,
  customised: false,
  version: 0,
});
const categories = page([
  category("uncat", "UNCATEGORIZED", "Uncategorized", "Nicht kategorisiert"),
  category("food", "FOOD", "Food", "Essen"),
  category("groc", "GROCERIES", "Groceries", "Lebensmittel", "food"),
  category("mob", "TRANSPORT", "Transport", "Mobilität"),
  category("shop", "SHOPPING", "Shopping", "Einkäufe"),
  category("inc", "INCOME", "Income", "Einnahmen"),
]);
const account = (id, name, accountType, balance, extra = {}) => ({
  id,
  version: 1,
  name,
  accountType,
  nature: "ASSET",
  portfolioId: "p3",
  portfolioName: "DKB",
  currency: "EUR",
  archived: false,
  hasTransactions: true,
  hasStatementCycle: false,
  hasAmortisation: false,
  savingsPocketAccountId: null,
  balance,
  workspaceCurrency: "EUR",
  balanceInWorkspaceCurrency: balance,
  valueKnown: true,
  valueStatus: "CURRENT",
  valueBasis: "LEDGER",
  asOf: iso(0),
  valueSourceDate: null,
  warnings: [],
  ...extra,
});
const reconciled = (status, extra = {}) => ({
  status,
  reason: null,
  asOf: "2026-09-30",
  openDifference: null,
  currency: "EUR",
  ...extra,
});
export const accounts = [
  account("g1", "Girokonto", "CASH", "4210.55"),
  account("l1", "Home loan", "LOAN", "-52400.00", {
    nature: "LIABILITY",
    hasAmortisation: true,
    portfolioName: "Example Bank",
    hasTransactions: false,
  }),
  account("c1", "DKB Visa", "CREDIT_CARD", "-486.20", {
    nature: "LIABILITY",
    hasStatementCycle: true,
  }),
  account("x1", "Gemeinschaftskonto Haushalt", "CASH", "1234567.89", {
    workspaceCurrency: "CHF",
    balanceInWorkspaceCurrency: "1155802.46",
    valueStatus: "UNRECONCILED",
  }),
  account("e1", "Empty account", "CASH", "0.00"),
];
const states = {
  g1: reconciled("RECONCILED"),
  l1: reconciled("RECONCILED"),
  x1: reconciled("OPEN_DIFFERENCE", { openDifference: "1234.56" }),
};
const booking = (id, accountId, daysAgo, type, name, amount, extra = {}) => ({
  id,
  accountId,
  accountName: accounts.find((a) => a.id === accountId).name,
  portfolioId: "p3",
  portfolioName: "DKB",
  bookingDate: iso(daysAgo),
  transactionType: type,
  counterpartyName: name,
  merchantDescription: null,
  amount,
  currency: "EUR",
  categoryId: null,
  categoryAssignedBy: null,
  internalTransfer: false,
  amountInAccountCurrency: null,
  fxRateEstimated: false,
  voidedAt: null,
  voidReason: null,
  deletedAt: null,
  replacesTransactionId: null,
  correctsTransactionId: null,
  restoresTransactionId: null,
  reconciliationAdjustment: null,
  source: "CAMT",
  bankTransactionCode: "PMNT-CCRD-POSD",
  importBatch: {
    id: "b1",
    fileFormat: "CAMT.053",
    uploadedAt: "2026-10-21T07:10:00Z",
  },
  removal: "VOID",
  notes: null,
  unitPrice: null,
  feeAmount: null,
  grossAmount: null,
  taxWithheldAmount: null,
  netAmount: null,
  warnings: [],
  version: 0,
  ...extra,
});
const rows = [
  booking("t1", "g1", 0, "EXPENSE", "REWE Markt", "-84.35", {
    categoryId: "groc",
    merchantDescription: "Card payment 4021 synthetic reference 000000000000",
  }),
  booking("t2", "g1", 0, "EXPENSE", "Deutsche Bahn", "-52.00", {
    categoryId: "mob",
  }),
  booking("t3", "g1", 1, "TRANSFER", "Transfer to Tagesgeld", "-500.00", {
    internalTransfer: true,
  }),
  booking("t4", "g1", 1, "EXPENSE", "Bäckerei Müller", "-12.90", {
    categoryId: "uncat",
  }),
  booking("t5", "g1", 2, "INCOME", "Salary Example GmbH", "4850.00", {
    categoryId: "inc",
  }),
  booking("t6", "g1", 2, "SETTLEMENT", "DKB Visa settlement", "-1102.75", {
    internalTransfer: true,
  }),
  booking("t7", "g1", 2, "CREDIT_CARD_PURCHASE", "Amazon.de", "-42.00", {
    currency: "USD",
    amountInAccountCurrency: "-39.99",
    categoryId: "shop",
  }),
  booking("c1t", "c1", 2, "CREDIT_CARD_PURCHASE", "Amazon.de", "-39.99", {
    categoryId: "shop",
  }),
  booking("c2t", "c1", 4, "SETTLEMENT", "Payment from Girokonto", "420.10", {
    internalTransfer: true,
  }),
  booking(
    "x1t",
    "x1",
    0,
    "EXPENSE",
    "Donaudampfschifffahrtsgesellschaft Beispiel GmbH & Co. KG",
    "-1234567.89",
    {
      categoryId: "groc",
      merchantDescription:
        "Synthetic purpose text that is far longer than one line of the list\nand has a second line",
    },
  ),
  booking("x2t", "x1", 0, "INCOME", null, "1234567.89", {
    currency: "USD",
    amountInAccountCurrency: "1155802.46",
    fxRateEstimated: true,
    categoryId: "inc",
    merchantDescription: "Purpose only, without a counterparty",
  }),
  booking("x3t", "x1", 400, "EXPENSE", "Voided shop", "-84.35", {
    categoryId: "uncat",
    voidedAt: "2026-10-21T07:12:00Z",
    warnings: ["BOOKED_BEFORE_OPENING_BALANCE"],
  }),
];
const history = page([
  {
    kind: "CATEGORY_CHANGED",
    actorDisplayName: "Anna Meier",
    occurredAt: "2026-10-21T07:12:00Z",
    fromCategoryId: "uncat",
    toCategoryId: "groc",
    relatedTransactionId: null,
  },
  {
    kind: "IMPORTED",
    actorDisplayName: null,
    occurredAt: "2026-10-21T07:10:00Z",
    fromCategoryId: null,
    toCategoryId: null,
    importBatch: {
      id: "b1",
      fileFormat: "CAMT.053",
      uploadedAt: "2026-10-21T07:10:00Z",
    },
    relatedTransactionId: null,
  },
]);
const monthsAhead = (months) => {
  const day = new Date();
  return new Date(Date.UTC(day.getFullYear(), day.getMonth() + months, 28))
    .toISOString()
    .slice(0, 10);
};
const schedule = page(
  Array.from({ length: 95 }, (_, i) => ({
    id: `s${i}`,
    accountId: "l1",
    dueDate: monthsAhead(i + 1),
    amount: "650.00",
    principalComponent: "520.00",
    interestComponent: "130.00",
    remainingBalance: i === 94 ? "0.00" : (51880 - i * 551.9).toFixed(2),
    currency: "EUR",
  })),
  200,
);
const repayments = page(
  [35, 65].map((daysAgo, i) => ({
    id: `r${i}`,
    loanAccountId: "l1",
    bookingDate: iso(daysAgo),
    amount: "650.00",
    currency: "EUR",
    principalAmount: i ? "517.40" : "518.70",
    interestAmount: i ? "132.60" : "131.30",
    splitEstimated: i === 1,
    splitSource: i === 1 ? "SCHEDULE" : "STATEMENT",
    transactions: [],
  })),
  3,
);
repayments.page.totalPages = 4;
const yearly = {
  loanAccountId: "l1",
  currency: "EUR",
  years: [
    {
      year: new Date().getFullYear(),
      amountPaid: "6500.00",
      principalPaid: "5147.10",
      interestPaid: "1352.90",
      unknownSplitAmount: "0.00",
      paymentCount: 10,
      splitEstimated: true,
    },
  ],
};
const statement = {
  cardAccountId: "c1",
  currency: "EUR",
  periodStart: "2026-10-20",
  periodEnd: "2026-11-19",
  closingBalance: "486.20",
  dueDate: "2026-12-05",
  paid: false,
};

/** The response of a GET, or undefined where the shared mock of #745 answers. */
export function answer(path, query) {
  if (path === "/categories") return categories;
  const match = /^\/accounts\/([^/]+)(\/.*)?$/.exec(path);
  const item = match && accounts.find(({ id }) => id === match[1]);
  if (!item) return undefined;
  const own = rows.filter((row) => row.accountId === item.id);
  const part = match[2] ?? "";
  if (part === "")
    return {
      ...item,
      nativeCurrency: item.currency,
      holdsPositions: false,
      manualValuation: false,
      status: "ACTIVE",
      archivedAt: null,
      openedAt: null,
      reconciliation: states[item.id] ?? reconciled("NEVER", { asOf: null }),
    };
  if (part === "/balance")
    return {
      accountId: item.id,
      nature: item.nature,
      currency: query.get("currency"),
      // As the API: what is owed, without a sign.
      value: item.balance.replace("-", ""),
      valueKnown: true,
      warnings: [],
    };
  if (part === "/amortisation-schedule") return schedule;
  if (part === "/repayments") return repayments;
  if (part === "/repayments/yearly-totals") return yearly;
  if (part === "/statement") return statement;
  if (part === "/transactions")
    return page(
      query.get("uncategorized") === "true"
        ? own.filter((row) => row.categoryId === "uncat")
        : own,
    );
  if (part.endsWith("/history")) return history;
  return own.find(({ id }) => part === `/transactions/${id}`);
}
