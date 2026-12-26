# S12 Position detail: one security across depots

**Figma:**

| Frame | EN | DE |
|---|---|---|
| M29 ETF, phone | 193:514 | 193:884 |
| M37 Stock, phone | 267:6651 | 267:7025 |
| W19 ETF, web | 260:6523 | 260:6838 |
| W20 Stock, web | 266:5875 | 266:6390 |

**Requirements:** EPIC 15 (positions, cost basis), FR-SEC (security master data),
NFR-UX-003/004, FR-API-010.
**Rules for every screen:** see [README](README.md#rules-for-every-screen).

## Purpose

"What do I hold of this security, where, what did I pay, and where does each figure come
from?" The member's own holding comes first. Below it, the page describes the security itself: its
price, its key figures and, for a fund, what it contains (PO 2026-12-04).

## Entry points

- A position row on [S11](investments.md), on an active S3 account’s Positions tab (including
  crypto), or an S15 issue about this security.
- Deep link `/investments/securities/{securityId}`; `?account={accountId}` preselects a depot.
- Native tabs (ADR 0010): S12 stays in the tab it is opened from (Overview or Investments) and
  Back returns there. A deep link, or a link from another tab, opens it in Investments. On
  phone-width web, Back goes to the account's Positions tab when opened from there
  (`from=account`), otherwise to Investments. Desktop web has no Back; its trail links to
  Investments.

## Layout

| # | Block | ETF or fund | Stock | Available |
|---|---|---|---|---|
| 1 | Logo, name, type line | ✓ | ✓ | Now; logo: #767, until then the first letter |
| 2 | Your holding | ✓ | ✓ | Now |
| 3 | Held in (several depots only) | ✓ | ✓ | Now |
| 4 | Price with chart | ✓ | ✓ | #767 |
| 5 | Activity | ✓ | ✓ | #692 |
| 6 | Dividends you received | ✓ | ✓ | #697 |
| 7 | Sectors, countries, largest holdings | ✓ | – | #768 |
| 8 | Fund facts | ✓ | – | #767 |
| 9 | Key figures | – | ✓ | #767 |
| 10 | 52-week range | ✓ | ✓ | #767 |
| 11 | Details | ✓ | ✓ | Now |
| 12 | About | ✓ | ✓ | #767 |

A block stays hidden until the API sends its data. The build starts with the blocks that are
available now (PO 2026-12-04).

- **Phone:** one column. Sectors and countries share one card with two chips.
- **Web:** holding, price, activity, dividends, sectors and countries on the left. The other blocks
  are in the 360 px column on the right.
- With one matching account, "Held in" is left out and the holding card names that account and shows its figures. No frame
  draws "Held in": it's a card with one row per depot (logo, depot, units, value) below the holding.
- With several depots, the holding card shows **only figures the server sends for the whole holding**
  (G11-3). Until then it shows "Held in 2 depots" and no total. The per-depot rows carry the
  figures.

## Requests

1. `GET /api/v1/securities/{id}` → `SecurityResponse`: `displayName`, `isin`, `instrumentType`,
   `assetClass`, `denominationCurrency`, `securityCountry`, `completeness`.
2. Use portfolio view rows with a reported position count to find active accounts with holdings,
   including crypto accounts outside S11’s scope. Reuse the cached
   `GET /api/v1/accounts/{accountId}/positions` responses and pick the entries for this security.
   A refresh failure other than access denial keeps the complete cached result with a stale
   warning and Retry. A partial first load or access denial (401, 403 or 404) hides the holding
   figures and count. A 404 also reloads the portfolio list and views: once they no longer name
   the removed portfolio or account, the remaining holdings show again.
3. Activity: **Gap G12-1.** Per-account transactions can be filtered by `uncategorized` only.
   A `securityId` filter (on the account list or the workspace list G9-2) is needed. Until then
   the Activity block is **hidden**.

## Fields

| # | Element | Source | Rule |
|---|---|---|---|
| 1 | Name | (1) `displayName`; `legalName` in Details | |
| 2 | Type line | (1) `instrumentType`, `assetClass`, `isin` | copy button for the ISIN (a11y label "Copy ISIN") |
| 3 | Holding value | one depot: (2) `valueInAccountCurrency`; several: G11-3 | `Amount`; status badge from `valueStatus` |
| 4 | Units and price | (2) `quantity`, `price`, `priceCurrency`, snapshot `asOf` | "price … on {asOf}" makes the price date visible |
| 5 | Unrealised gain | (2) `unrealisedGain`, `unrealisedGainPercent` | `PLChip`; null rules as in S11 |
| 6 | Cost basis | (2) `costBasis`, `costBasisEstimated`, `costBasisSource` | null ⇒ "No cost basis" + "Add cost basis" (→ S15 item). `costBasisSource = ORDERS` (calculated from the buys and sells, US-15-15 #714) ⇒ tag `portfolio.position.fromOrders` "Cost basis from orders", as on S2; never "Estimated" |
| 7 | Held-in rows | (2) per depot | tap → S3 of that depot |
| 8 | Activity row | G12-1: `transactionType`, `tradeDate`, `quantity`, `unitPrice`, `feeAmount`, `taxWithheldAmount`, `netAmount` | "Buy · {q} units at {price}"; fee and tax as a second line |
| 9 | Data completeness `[advanced]` | (1) `completeness.missingFields[]` | "Missing: asset class, country". This explains the "Unknown" share in the allocation |
| 10 | Price and chart | #767: daily closing prices | Periods 1W, 1M, YTD, 1Y, Max. No prices within the day (FR-IMD-20). The change is sent by the server |
| 11 | Dividends you received | #697 | One bar per year, with the amount received after tax. No forecast |
| 12 | Sectors, countries, largest holdings | #768 | Share with one decimal (#440), and the date of the fund data. Company logo, or the first letter |
| 13 | Fund facts | #767 | Total cost (TER), income, replication, index, provider |
| 14 | Key figures | #767 | Market value, P/E, earnings per share, revenue, free cash flow, dividend yield |
| 15 | 52-week range | #767 | Lowest and highest closing price; the marker is decorative |

## Actions

| Action | Result |
|---|---|
| Phone "+", web "Add transaction" | [S16](add-transaction.md) with the security filled in; hidden until #769 ships |
| Web "Import" | [S7](import-statement.md) |
| Tap the value / gain | Explanation sheet: price source and date, cost basis source, FX |
| "Add cost basis" | [S15](data-checks.md) |

## Design decisions (vs. getquin's security page)

The PO asked for more detail on this page, with getquin's stock and ETF pages as an example
(2026-12-04). This replaces the earlier rule "no market data".

| getquin | TrackMyWealth | Why |
|---|---|---|
| Starts with the market price | Starts with your holding | The app is about the member's own wealth |
| Real-time price, 1-day chart | Daily closing price with its date | Prices within the day are out of scope for version 1 |
| Dividends per share, with forecast | Dividends you received | Comes from the member's own transactions |
| Analyst ratings, ads, FAQ, discussion | Left out | Not a record of the member's wealth |

## API gaps

| Gap | Needed for | Owner story |
|---|---|---|
| G11-3 position aggregated per security | header total for several depots | API ready (#696), see [investments.md](investments.md); the app does not use it yet (#687) |
| G12-1 transaction filter by `securityId` | Activity | #692 |
| Price history, fund facts, key figures, description, logos | blocks 1, 4, 8–10 and 12 | #767 |
| Fund contents | block 7 | #768 |
| Income per security and year | block 6 | #697 |

## Acceptance checks for the UI story

- Given a security held in one depot, the header shows that depot's value, units, price date
  and gain, and "Held in" is hidden.
- Given two depots, the header shows "Held in 2 depots" without a total until G11-3 ships.
- Given `costBasis = null`, the screen shows "No cost basis" and no gain.
- Given `completeness.complete = false`, Details lists the missing fields.

## Differences from Figma

- The first increment renders the security header, holding, per-depot holdings and Details.
  The blocks in the API gaps table, the symbol row, the Data checks link and the Add
  transaction action require their source data or destination. Add cost basis depends on S15
  (#689). The app shows the snapshot date and the currencies involved in a conversion when
  available. The explanation identifies the valuation as a holdings snapshot and marks a missing
  unit price as unreported. Cost-basis provenance comes from its own API field. The positions API
  has no per-position conversion rate, ticker or snapshot-entry method.
- Investments and the depot Positions tab link directly to S12. A selected depot is shown first
  in Held in. The holding card displays the number of matching depots when there is more than
  one, and per-depot figures come directly from the position snapshots.
