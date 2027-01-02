// #873: the synthetic figures of ../754-web-check/data.mjs with the server's merged positions and
// allocation. "iShares Core SPI" is held in two depots with costs in CHF and EUR.
import { answer as investments } from "../754-web-check/data.mjs";

const AS_OF = "2026-10-31";
const page = (content) => ({
  content,
  page: { number: 0, size: 100, totalElements: content.length, totalPages: 1 },
});
const merged = (
  securityId,
  displayName,
  isin,
  accountIds,
  quantity,
  value,
  share,
  costBasis,
  unrealisedGain,
  unrealisedGainPercent,
  extra = {},
) => ({
  securityId,
  displayName,
  isin,
  accountIds,
  asOf: AS_OF,
  quantity,
  value,
  share,
  costBasis,
  costBasisCurrency: costBasis && "CHF",
  costBasisEstimated: false,
  costBasisFromOrders: false,
  missingCostBasisCount: 0,
  unrealisedGain,
  unrealisedGainPercent,
  missingGainReason: null,
  valueStatus: "CURRENT",
  ...extra,
});
const noBasis = {
  missingGainReason: "COST_BASIS_MISSING",
  missingCostBasisCount: 1,
};
const all = [
  merged(
    "g",
    "VIAC Global 100",
    "CH0000000003",
    ["vi"],
    "320",
    "41260.00",
    "33.03",
    "37370.00",
    "3890.00",
    "10.4",
  ),
  merged(
    "v",
    "Vanguard FTSE All-World",
    "IE00B3RBWM25",
    ["sq"],
    "312.5",
    "31204.10",
    "24.98",
    "27083.80",
    "4120.30",
    "15.2",
  ),
  merged(
    "c",
    "iShares Core SPI",
    "CH0237935652",
    ["sq", "yu"],
    "160",
    "25026.80",
    "20.04",
    null,
    null,
    null,
    { missingGainReason: "COST_CURRENCY" },
  ),
  merged(
    "w",
    "iShares Core MSCI World",
    "IE00B4L5Y983",
    ["yu", "sq"],
    "180",
    "18420.00",
    "14.75",
    "17210.00",
    "1210.00",
    "7.0",
  ),
  merged(
    "x",
    "Xtrackers MSCI EM",
    "IE00BTJRMP35",
    ["sq"],
    "140",
    "6120.30",
    "4.90",
    "6331.00",
    "-210.70",
    "-3.3",
    { valueStatus: "STALE" },
  ),
  merged(
    "b",
    "Bitcoin ETP",
    "CH0454664001",
    ["sq"],
    "52",
    "2872.80",
    "2.30",
    null,
    null,
    null,
    noBasis,
  ),
  merged(
    "n",
    "Startup Ltd",
    null,
    ["yu"],
    "10",
    null,
    null,
    "1000.00",
    null,
    null,
    { missingGainReason: "VALUE_UNKNOWN", valueStatus: "UNKNOWN" },
  ),
];
const depot = [
  merged(
    "v",
    "Vanguard FTSE All-World",
    "IE00B3RBWM25",
    ["sq"],
    "312.5",
    "31204.10",
    "50.98",
    "27083.80",
    "4120.30",
    "15.2",
  ),
  merged(
    "c",
    "iShares Core SPI",
    "CH0237935652",
    ["sq"],
    "120",
    "18770.00",
    "30.67",
    "16867.60",
    "1902.40",
    "11.3",
  ),
  merged(
    "x",
    "Xtrackers MSCI EM",
    "IE00BTJRMP35",
    ["sq"],
    "140",
    "6120.30",
    "10.00",
    "6331.00",
    "-210.70",
    "-3.3",
  ),
  merged(
    "b",
    "Bitcoin ETP",
    "CH0454664001",
    ["sq"],
    "52",
    null,
    null,
    null,
    null,
    null,
    noBasis,
  ),
];
const group = (key, share, estimated = false) => ({
  key,
  value: "1.00",
  share,
  estimated,
});
const allocation = (one) => ({
  currency: "CHF",
  asOf: AS_OF,
  totalValue: "1.00",
  complete: one,
  valueStatus: one ? "CURRENT" : "STALE",
  pensionIncluded: !one,
  byAssetClass: one
    ? [group("EQUITY", "91.66"), group("CRYPTOCURRENCY", "8.34")]
    : [
        group("EQUITY", "72.10", true),
        group("FIXED_INCOME", "14.20"),
        group("CRYPTOCURRENCY", "2.30"),
        group("UNKNOWN", "11.40"),
      ],
  byCurrency: [group("USD", "64.63", true), group("CHF", "35.37")],
  byRegion: one
    ? [group("UNKNOWN", "100.00")]
    : [group("MIDDLE_EAST_AFRICA", "4.90"), group("UNKNOWN", "95.10")],
});
const booking = (
  id,
  bookingDate,
  transactionType,
  counterpartyName,
  merchantDescription,
  amount,
) => ({
  id,
  accountId: "sq",
  bookingDate,
  transactionType,
  counterpartyName,
  merchantDescription,
  amount,
  currency: "CHF",
  categoryId: null,
  internalTransfer: false,
  warnings: [],
  version: 0,
});

/** The answer for a GET, or undefined for the 745 mock server. */
export function answer(path, query) {
  const one = query.get("accountId") != null;
  if (path === "/positions")
    return {
      currency: "CHF",
      asOf: AS_OF,
      totalValue: "1.00",
      complete: one,
      valueStatus: one ? "CURRENT" : "STALE",
      positions: one ? depot : all,
    };
  if (path === "/positions/allocation") return allocation(one);
  const base = investments(path);
  if (path === "/accounts/sq") return { ...base, hasTransactions: true };
  if (path === "/accounts" && query.get("portfolioId") === "psq")
    return page([
      {
        id: "sq",
        version: 1,
        name: "Swissquote Depot",
        accountType: "SECURITIES",
        nature: "ASSET",
        portfolioId: "psq",
        portfolioName: "Swissquote",
        currency: "CHF",
        archived: false,
        hasTransactions: true,
        balance: "61204.40",
        workspaceCurrency: "CHF",
        balanceInWorkspaceCurrency: "61204.40",
        valueKnown: true,
        valueStatus: "CURRENT",
        valueBasis: "LATEST_SNAPSHOT",
        asOf: AS_OF,
        valueSourceDate: AS_OF,
        warnings: [],
      },
    ]);
  if (path === "/accounts/sq/snapshots")
    return page([
      {
        id: "s1",
        accountId: "sq",
        snapshotDate: AS_OF,
        createdAt: "2026-11-01T08:00:00Z",
        balance: "2065.65",
        currency: "CHF",
        holdings: [{ id: "h1" }],
        foreignCashBalances: [],
      },
    ]);
  if (path === "/accounts/sq/transactions")
    return page([
      booking("t1", "2026-10-15", "DIVIDEND", "Novartis", "Dividend", "64.35"),
      booking(
        "t2",
        "2026-10-02",
        "BUY",
        "Vanguard FTSE All-World",
        "Buy 10 × CHF 112.80",
        "-1128.00",
      ),
      booking(
        "t3",
        "2026-09-12",
        "BUY",
        "Nestlé",
        "Buy 5 × CHF 80.10",
        "-400.50",
      ),
    ]);
  return base;
}
