# S11 Investments, with S13 Performance and S14 Dividends

**Figma:** M28 Investments EN [192:405](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=192-405) / DE [192:628](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=192-628) · M30 Performance sheet EN [193:642](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=193-642) / DE [193:1010](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=193-1010) · M31 Dividends EN [193:740](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=193-740) / DE [193:1105](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=193-1105) · W16 EN [198:1484](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=198-1484) / DE [198:2006](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=198-2006).
**Requirements:** EPIC 15 (positions, cost basis), EPIC 16 (performance), EPIC 17 (income),
FR-CON-007 / NFR-UX-004, FR-API-010, NFR-UX-001/003.
**Rules for every screen:** see [README](README.md#rules-for-every-screen).
**Inspiration:** getquin "Investments" page (portfolio chart, positions table, dividends,
performance breakdown; screenshots of 2026-11-22). See "Design decisions" for what we do
differently.

## Purpose

One place for everything the member holds in securities, all depots together or one at a time:
"What are my investments worth, what did I pay, am I up or down, and is this figure reliable?"

## Navigation

When S11 ships, the IA unhides **Investments**:
- Phone bottom tabs: **Overview · Investments · More**.
- Web sidebar: **Overview · Investments · Settings**.

The Depot tile on S1 and the depot rows on S2/S9 lead here. See
[01-information-architecture.md](../01-information-architecture.md) §2. Route `/investments`, and
`/investments?account={accountId}` for one depot. The S1 Depot tile adds `currency={Cur}`, the S1
scope currency it shows, so the Depot section subtotal here matches the tile; without it, `Cur` is
the workspace currency. A scope chip keeps `currency`.

## Layout

### Phone (M28)

```
Investments                                    [👁] [+]
( All depots ) ( Swissquote ) ( Yuh ) ( VIAC 3a )         ← DepotScopeChips
┌ MARKET VALUE                                         ┐
│ CHF 92'418.40                         [Estimated]    │
│ As of 21 Nov 2026 · prices from statements           │
│ (↗ +CHF 2'310.20 · Return 2.6 %) past month          │   ← HISTORY API (#477) for one depot
│ [ value chart ]                                      │
│ ( 1W )( 1M )( YTD )( 1Y )( Max )                      │
└──────────────────────────────────────────────────────┘
┌ ⓘ Check your units                          [Dismiss] ┐   ← S15 post-import check card
│ We read 12 positions from the 31 Oct statement.       │
│ Do the units match your broker?   [ Yes ] [ Compare ] │
└──────────────────────────────────────────────────────┘
┌ PERFORMANCE                                       >  ┐   → S13 sheet
│ Total return  +CHF 9'812.30 · +11.9 %                │
│ Cost basis missing for 2 positions                   │
└──────────────────────────────────────────────────────┘
POSITIONS · 12                              Value ⌄     ← sort menu (dialog)
┌ [V] Vanguard FTSE                   CHF 31'204.10  ┐
│     All-World            ↗ +CHF 4'120.30 · +15.2 %   │
│     312.5 units · IE00B3RBWM25                       │
│ [i] iShares Core SPI                CHF 18'770.00    │
│     120 units · CH0237935652          No cost basis  │
│ [₿] Bitcoin ETP                     CHF  6'100.00    │
│     … [Price from 31 Oct]           ↘ −CHF 410.00    │
│                                       −6.3 %         │
└──────────────────────────────────────────────────────┘
┌ ALLOCATION                                           ┐
│ By asset class ▾                                     │
│ Equity    ██████████████████████░░░░  78.4 %         │   ← AllocationBar, server shares
│ Bonds     ████░░░░░░░░░░░░░░░░░░░░░░  12.1 %         │
│ Crypto    ██░░░░░░░░░░░░░░░░░░░░░░░░   6.6 %         │
│ Unknown   █░░░░░░░░░░░░░░░░░░░░░░░░░   2.9 %         │
└──────────────────────────────────────────────────────┘
┌ DIVIDENDS & INTEREST                              >  ┐   → S14
│ Received this year CHF 1'204.70                       │
│ ▁ ▁ ▃ ▁ ▁ ▇ ▁ ▁ ▂ ▁ ▁ ·  (months)                    │
└──────────────────────────────────────────────────────┘
Activity                                       See all   ← trades, dividends, fees
```

### Web (W16)

- Header: title, refresh icon button, Import, the eye. Scope chips across the full width below.
- Main column: the value card with the chart, the check card, the positions table: Security |
  Units | Cost basis | Value | Unrealised gain (amount · %, one line, no arrow). The header row
  is compact (small capitals, as high as its text). The Security cell shows the name and, under
  it, "{ISIN} · price {price}". "All depots" is one table with a row per security: "{ISIN} · in 2
  depots", without a price, because each statement has its own. A value status shows as a badge in the Value cell (PO
  2026-11-22: no separate Price, Depot or Status columns, so the table fits beside the 360 px
  rail). Column headers sort. A row opens [S12](position-detail.md) in the right panel.
- Right rail (360 px), starting level with the value card: Performance card (opens S13 in the
  rail), Allocation, Dividends & interest. The rail needs a window of **1340 px**: the sidebar,
  the padding and the rail leave the table about 630 px there, which the German headers need.
  Narrower, Performance sits above the positions and S13 opens as the sheet.
- From 600 px the positions are the table; narrower the phone rows.

## Requests

| # | Request | Used for |
|---|---|---|
| 1 | The depot `AccountRow`s: `GET /api/v1/portfolios/{id}/view` per portfolio (cached from S2), the rows of section `DEPOT` that hold positions (and `PILLAR_3A` rows with `positionsCount ≠ null`). A `DEPOT` row with `positionsCount ≠ null` holds positions; for one with `positionsCount = null` the row cannot tell, so `GET /api/v1/accounts/{accountId}` decides (`holdsPositions`). A balance-only depot (e.g. a managed mandate) is left out: its positions request answers 422 `POSITIONS_NOT_APPLICABLE`. The same rule decides the S2 "View investments" link. A chip shows the depot name, and "{depot} ({portfolio})" when another listed depot has the same name | scope chips, per-depot `totalReturn`, `totalReturnPercent`, `missingCostBasisCount`, `foreignCurrencyCostBasisCount`, `positionsAsOf` |
| 2 | One depot: `GET /api/v1/accounts/{accountId}/positions`. All depots: `GET /api/v1/positions?currency=Cur` | positions list (`AccountPositionResponse`, `SecurityPositionResponse`) |
| 3 | `GET /api/v1/net-worth?currency=Cur` → `sections[]` with `section = DEPOT` | the Depot section subtotal and its status |
| 4 | `GET /api/v1/accounts/{accountId}/balance?currency={accountCurrency}` for a depot whose currency differs from its portfolio currency | the amount and valuation metadata in the depot currency |
| 5 | `GET /api/v1/accounts/{accountId}/transactions?sort=bookingDate,desc&size=10` per depot | Activity. For "All depots": `GET /api/v1/transactions` with one `accountId` per listed depot (at most 50, served since #692), because `section=DEPOT` leaves out Pillar 3a accounts with positions. The app does not show the block there yet |
| 6 | `GET /api/v1/positions/allocation?currency=Cur`, for one depot with `accountId` and the depot's currency | Allocation card |

### What "All depots" can and cannot show today

| Element | All depots | One depot |
|---|---|---|
| Market value | Labelled **Depot section subtotal**. Uses `/net-worth` DEPOT section `subtotal` (3) and excludes Pillar 3a, even when those accounts have positions in the list; the note under it names Pillar 3a only when such an account is listed. | `AccountRow.balance` when the depot and portfolio currencies match. Otherwise use (4), or show the account-currency balance with valuation status and date unavailable. |
| Change chip and chart | **hidden** (G11-1) | **hidden** (G11-1). A portfolio can contain other accounts earlier in the period, and the series is in portfolio currency. |
| Total return | **hidden** (G11-2: the sum of per-depot returns is a computation) | `AccountRow.totalReturn`, `totalReturnPercent` |
| Positions | one row per security with the server's totals (#873) | one list |
| Allocation | the card (#873) | the card (#873) |
| Dividends & interest | **hidden** (G11-5) | **hidden** (G11-5) |

This table is the honest MVP: S11 can ship on the existing API for one depot and as a list for
all depots. The rest appears when the server sends it.

**PO decision 2026-11-22: ship this partial version in sprint 8** (#686). The Investments tab goes
live with the one-depot detail and the All-depots list grouped by depot (merged since #873). The hidden API-backed
sections depend on #694–#697.

The Sprint 8 screen includes recent Activity when the selected depot supports transactions.
Holdings import entry points, including the populated-screen Import action, wait for the supported
holdings review and commit flow (#367). With no depots, the member can add one. With no holdings
snapshot, the member can open the depot account. Position drill-through and cost-basis correction
are tracked in #687 and #689 respectively.

## Positions list (`PositionRow` v2)

| # | Element | Source: `AccountPositionResponse` | Rule |
|---|---|---|---|
| 1 | Logo | security logo (G11-6) | initials of `displayName` until logos exist |
| 2 | Name | `displayName` | up to two lines (M28), then ellipsis; full name in the accessible label. Value and gain stay on the right; with large text (less than 340 px of room at the font scale) they take their own line |
| 3 | Sub line | `quantity` "{n} units" / "{n} Anteile", ISIN | units with up to 6 decimals as sent, no rounding beyond the format rules. "All depots" adds "in 2 depots" when several hold it, or "in 2 accounts" when one of them is not a listed depot |
| 4 | Value | `valueInAccountCurrency` (account currency); `value` + `priceCurrency` `[advanced]` | `valueStatus ≠ CURRENT` ⇒ badge; null ⇒ "–" |
| 5 | Unrealised gain | `unrealisedGain`, `unrealisedGainPercent` | `PLChip`: arrow + sign + amount, percent one decimal (#440). Null with `costBasis = null` ⇒ text `position.noCostBasis` "No cost basis" (with a link to fix: S15 item). Shown in its own currency (#527): `unrealisedGainInAccountCurrency` when known, else `unrealisedGain` in `unrealisedGainCurrency`; with a cost basis but neither ⇒ "Cost basis currency unknown" when `costBasisCurrency` is null, else "Gain not available for a cost basis in {currency}" |
| 6 | Estimated cost basis / cost basis from orders | `costBasisEstimated`, `costBasisSource` | `Estimated` badge next to 5; `costBasisSource = ORDERS` (US-15-15, #714) ⇒ tag `portfolio.position.fromOrders` "Cost basis from orders" instead, as on S2 (a cost basis from orders is never estimated) |
| 7 | Sort | Value (server order, default), Name, Gain % | ordering only. Phone: "Value ⌄" right of the first list heading opens a dialog with six orders (highest/lowest first, A to Z / Z to A), as the transaction sort on S3 (#753) |

Native shows 20 rows and then "Show all {n}". Web shows all rows at every width. The wide web
table sorts by selectable column headers, with cost basis grouped by reported currency.

## S13 Performance sheet (M30)

Opens from the Performance card. Phone: a bottom sheet at full height. Web: the right rail.

```
Performance · Swissquote depot                  [×]
Since 1 Jan 2024 · as of 21 Nov 2026
Total return              +CHF 9'812.30   +11.9 %
─────────────────────────────────────────────────
Invested (cost basis)      CHF 82'606.10
Market value               CHF 92'418.40
Unrealised gain           +CHF 9'812.30
Realised gain                    –        ⓘ not available yet
Dividends & interest             –        ⓘ
Fees                             –        ⓘ
Taxes withheld                   –        ⓘ
─────────────────────────────────────────────────
⚠ 2 positions have no cost basis. Their value counts,
  their gain does not.                 [Add cost basis]
```

| Line | Source today | Gap |
|---|---|---|
| Total return, % | `AccountRow.totalReturn`, `totalReturnPercent` | – |
| Invested (cost basis) | **G11-2** (the sum of `costBasis` is a computation) | needs a server total |
| Market value | `AccountRow.balance` | – |
| Unrealised gain | **G11-2** | needs a server total |
| Realised gain, dividends & interest, fees, taxes | **G11-2** (EPIC 16/17) | per-depot performance breakdown endpoint |
| Money-weighted return | **G11-2** | as above |
| Missing cost basis line | `missingCostBasisCount`, `foreignCurrencyCostBasisCount` | – |

**Rules for this sheet:**
- The total return amount and percentage are displayed separately. A missing percentage uses a
  dash and its own reason.
- A line whose figure is missing shows "–" and an ⓘ that says why ("Not available yet",
  "Needs the cost basis of 2 positions"). Lines are never left out silently: the member sees
  the shape of the breakdown.
- A figure the server marks as uncertain shows its `ValueStatusBadge`. **A percentage outside
  ±1'000 % gets no special casing in the app.** The server must flag it, and the sheet then shows
  the flag. (getquin showed a time-weighted return of several hundred percent next to a
  money-weighted return with the opposite sign, without comment.)
- Each line opens a one-paragraph explanation (NFR-UX-003): what it includes, from which date.

## S14 Dividends & interest (M31)

A full screen from the card (phone push, web main column).

- Header: "Received in {year}" total + year switch (this year, last year, all).
- `MonthBarChart`: 12 bars, a value label under each, and a text alternative listing the
  months that have payments.
- List grouped by month: security, date, gross, tax withheld, net (`grossAmount`,
  `taxWithheldAmount`, `netAmount` of dividend transactions).
- **No forecasts.** getquin shows "Forecasted" rows. We have no dividend calendar source, so
  forecasts are out of scope. The spec names it as a later idea, and no placeholder shows.
- Source: **G11-5**, an income endpoint (per month, per security) on the server. The list can come
  from `GET /api/v1/transactions?transactionType=DIVIDEND&transactionType=INTEREST` (served since
  #692) with one `accountId` per listed depot (at most 50), as in request 5. Without `accountId` it
  would also list the interest of bank and savings accounts. It includes voided rows and their
  reversals, marked as such. The monthly totals must come from the server.

## Actions

| Action | Result |
|---|---|
| Scope chip | Reload with `account` (and the `currency` it was opened with) |
| Tap a position | [S12 Position detail](position-detail.md) |
| "+" | Menu: Import statement ([S7](import-statement.md)), Add transaction (hidden until M18 ships) |
| Check card "Compare" | [S15](data-checks.md) units comparison |
| "Add cost basis" | [S15](data-checks.md) item list, filtered to missing cost basis |

## States

| State | Rule |
|---|---|
| No depot | "No investments yet" and "Add a depot" ([S6](add-account.md)). Holdings import is deferred to #367. |
| Depot without snapshot (`positionsAsOf = null`) | "No positions have been recorded for this depot" and "Open depot account". Holdings import is deferred to #367. |
| A portfolio view fails while listing All depots | Show the available depot groups, a retry for the failed request and a notice that the subtotal can include accounts missing from the list. |
| `complete = false` on a positions response | `total.incomplete` under the value |
| Loading, refreshing, offline, error | README |

## Design decisions (vs. the getquin example)

| getquin | TrackMyWealth | Why |
|---|---|---|
| Donut "Allocation" (premium) | `AllocationBar` list with labels and server percentages | Readable on a phone, accessible, needs no colour legend |
| Positions table: Buy-in / Position / P/L, with "€0.00" buy-ins for unknown cost | "No cost basis" as text + a fix link; gain hidden | An unknown cost basis shown as 0 produces fake gains |
| Dividend forecast (premium) | No forecasts | No source; we never show invented figures |
| TTWROR / IRR shown without plausibility | Status badges and explanations; server flags | NFR-UX-003/004 |
| Referral, AI analysis, premium upsell cards | None | Not part of the product |
| "CHART BY getquin" | No branding in charts | Clutter |

## API gaps

| Gap | Needed for | Owner story |
|---|---|---|
| G11-1 value history of the depot section and of one depot account | chart and chip for "All depots" / one depot in a mixed portfolio | #694 |
| G11-2 performance breakdown per depot and for all depots (invested, unrealised, realised, income, fees, taxes, money-weighted return, plausibility flags) | S13, totals on S11 | #695 |
| G11-5 income per month and per security | S14 | #697 |
| G11-6 security logo URL | row logos | later, low priority |
| cost basis from statements / currency | fewer "No cost basis" rows | #589, #527 (open) |

### Positions per security and allocation (#696)

Both reads cover every active account that holds positions, Pillar 3a included, or one account with
`accountId`. Values are in the workspace currency, or in `currency`. PO decisions of 2026-12-26:

- **Securities only.** Cash in a depot is not part of the shares, so `totalValue` can be lower than
  the depot's market value.
- **Currency** is the security's denomination currency, not what a fund invests in. A group is
  `estimated` when an import only took that currency from the statement (#779).
- **Region** comes from the security's country. Every fund and ETF is `UNKNOWN` until fund contents
  exist (#780): its country is only its domicile.
- **Cost and gain** of a security in several depots are totalled only in a currency that every
  depot's cost is known in. Otherwise they are null and `missingGainReason` says why.

The card must say whether pensions are included (`pensionIncluded`, US-17-03), mark a group with
`estimated = true`, and show `valueStatus` when it is not `CURRENT`, for example shares at an
outdated exchange rate (PR-011).

### Merged positions and the Allocation card (#873)

**PO decision 2027-01-02:** "All depots" lists one row per security, and the web has the same
grouping menu as the phone.

- A merged row opens [S12](position-detail.md) without a preselected depot.
- Without a gain, the row gives the server's `missingGainReason`. On the web table, a reason for a
  missing cost stands in the Cost basis column and the gain is "–".

  | `missingGainReason` | Text |
  |---|---|
  | `COST_BASIS_MISSING` | "No cost basis"; "Cost basis incomplete" when only some of the accounts lack it |
  | `COST_CURRENCY` | "Costs in different currencies"; for a cost in one known currency, "Gain not available for a cost basis in {currency}"; for one account without a cost currency, "Cost basis currency unknown" |
  | `VALUE_UNKNOWN` | "No gain without a value" |
  | any other | "Gain not available" |

- The card stands below the positions, and in the right rail from a 1340 px window. It is hidden
  without positions. The menu offers asset class (default), currency and region.
- The ⓘ explains the chosen grouping: when a group is estimated, and why funds have no region.
- Shares stay visible with "Hide amounts", as on the Overview. An unknown `key` reads "Other".
- A 401, 403 or 404 hides figures loaded earlier. Any other failure keeps them with a notice.

## Differences from Figma

Sprint 9 alignment (#754). Hidden parts reappear with their stories; nothing shows before the API
sends it.

| Figma | App | Why |
|---|---|---|
| M28/W16 ticker ("VWRL") in the sub line and the Security cell | ISIN | `AccountPositionResponse` has no ticker or symbol |
| M28/W16 security logos | Initials (`InstitutionLogo`), as on S2 | G11-6 |
| M28 chips in one scrolling row, 32 px | 44 px chips that wrap | Touch targets (README rules), as on S1 and S3 |
| M28 value card change chip, chart, period chips | Hidden | G11-1, #694 |
| M28 "As of … · prices from the statement" | "As of …" | The response says when, not where the prices come from |
| M28/W16 "Check your units" card | Hidden | S15, second part of #689 |
| W16 "Allocation · by asset class" as a fixed title | The menu of M28 | Currency and region can be reached on the web too (PO 2027-01-02) |
| M28/W16 Allocation card has shares only | ⓘ, notes on cash, pensions and missing values, "Estimated" and status badges | NFR-UX-003/004; #873 asks for them |
| No frame for "All depots" | One row per security, "in 2 depots" in the sub line | PO 2027-01-02 |
| M28 Dividends & interest card | Hidden | G11-5, #697 |
| M28 no explanation on the value card | ⓘ beside the title opens the explanation | NFR-UX-003; a link would add a line Figma does not have |
| W16 header without refresh | Refresh icon button beside Import | As the Overview (#745); the web has no pull to refresh |
| W16 rail at every desktop width | Rail from a 1340 px window | Below that, the table would be cut beside it |
| W16 rail lists every breakdown line | Performance card (total return and cost basis notes); the lines open in the rail | The lines have no source yet (G11-2, #695) |
| "All depots" value card | Titled "Depot section subtotal" | It excludes Pillar 3a, see the table above |
| M30 "Since 1 Jan 2024" | "As of …" only | The API sends no start date for the return |
| M30 ⓘ on lines without a figure | ⓘ on every line, each opens its explanation | NFR-UX-003: every line explains itself |
| M30 "Add cost basis" | Hidden | S15, #689 |
| M28 no Activity block | Activity under the positions | This spec (Requests 5) |

## Acceptance checks for the UI story

- Given one depot with 3 positions, one without cost basis, the list shows 2 gains and
  "No cost basis" for the third, and the Performance card says "Cost basis missing for 1
  position".
- Given "All depots" and a security in two depots, its row shows the server's total once, and no
  total return or chart renders while G11-1/2 are not delivered.
- Given "By region" and only ETFs, the card shows "Unknown 100.0%" and the ⓘ says why.
- Given a position with `valueStatus = STALE`, the row shows "Price from {date}".
- No figure on the screen is the result of client arithmetic (code review check plus a unit test
  on the view model).
