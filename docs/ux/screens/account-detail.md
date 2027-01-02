# S3 Account detail with its transaction list

**Figma:** **M25 Account detail** (new: EN 115:2999, DE 115:3443; built for this spec from M06's header and balance card and
M10's transaction list) · M06 Account, Depot positions (22:827) for depots · M10 Transactions &
categories (25:797) for the row and filter style · W06 Transactions & categorisation (32:1072)
for the web table and category panel.
**Requirements:** FR-TXN (ledger), FR-CAT (uncategorised filter, user override wins: US-08-02),
FR-REC (reconciliation status), US-05-03 (archive/restore), NFR-UX-004, FR-API-010.
**Rules for every screen:** see [README](README.md#rules-for-every-screen).

## Purpose

One account: its value, whether it matches the bank statement, and its transactions, newest
first. Members find uncategorised transactions here and give them a category.

## Entry points

- An account row in the Portfolio View (S2), or the data-status "Review" on the overview (S1).
- Deep link `/accounts/{accountId}`.

## Layout

### Phone (M25)

```
‹  DKB · Current account · EUR                       [⋯]
   Girokonto
┌ BALANCE                                              ┐
│ EUR 4'210.55                         [Estimated]     │
│ As of 20 Oct 2026                                    │
└──────────────────────────────────────────────────────┘
✓ Reconciled
  Matches the statement of 30 Sep 2026.
( All ) ( Uncategorised 3 )             Newest first ⌄
⚠ 3 transactions need a category            [ Review ]
TODAY · 20 OCT
┌ [🛒] Migros                               −EUR 84.35 ┐
│      Card payment                                    │
│      [Groceries]                                     │
│ [⇄] Transfer to Tagesgeld               −EUR 500.00 │
│      Transfer · [Internal transfer · excluded]       │
└──────────────────────────────────────────────────────┘
18 OCT
┌ [▭] Amazon.de                              −USD 42.00 ┐
│      Card payment · [Uncategorised]   ≈ EUR 39.99    │   ← ≈: delivered by #479
└──────────────────────────────────────────────────────┘
            Showing 50 of 214 · Load more
```

### Depot (`holdsPositions = true`, M06)

The header shows "Market value". Below it are the tabs **Positions** (delivered by #478, the full
list as in S2's `PositionRow`) and **Activity** (the transaction list of this spec). The
"Performance" tab is not shown (EPIC 16).

### Depot on the desktop web (W03, 31:441, #752)

- Header: links to the Overview and the portfolio instead of the back arrow, "Import statement", ⋯ and the eye.
- Value card: market value, unrealised gain, cash in the depot, and the reconciliation as one banner.
- Tabs **Positions** and **Activity**. "Filter positions" searches name and ISIN.
- Table: Position | Units | Price | Value | Cost basis | Unrealised gain | Weight, then one row per
  cash currency. Weight is the `share` of `GET /api/v1/positions` with this `accountId`, "–" when
  null. Cash has none, because the shares count securities only. Where the columns do not fit, Weight
  is left out first. Where the rest does not fit, the price moves into the Position cell; beside an open
  transaction the positions are a list if the table does not fit.
- "Recent activity": the three newest bookings, with "Voided" and "Reversal" as on the Activity tab.
  "All activity" opens that tab and moves the focus to it.
- "Allocation" beside it: the card of [S11](investments.md#merged-positions-and-the-allocation-card-873)
  for this depot. An archived depot has neither weights nor the card: the API covers active accounts.

The cash comes from the statement the positions come from: `GET /accounts/{accountId}/snapshots`, the
last created snapshot with holdings whose `snapshotDate` is the positions' `asOf`. Its `balance` is
the cash in the account currency, `foreignCashBalances` the rest. A statement without cash shows
none; if it cannot be read, the card says so.

### Web (W06 layout, scoped to one account)

- Header card across the main column. The transaction list is a white table card with the columns
  Date | Description | Category | Amount (no Account column) and a ⋯ button per row. Without
  transactions there is no table.
- Where the four columns do not fit (under 560 px, for example beside an open transaction on a small
  window), the list is the phone's. The focused row keeps the focus when the two change places.
- The row of the open transaction has a bar at its left edge. A filled row would hide its badges.
- Selecting a row opens [S4](transaction-detail.md) in the right panel instead of a new screen.
- The category cell's ⌄ opens the category picker inline.

## Requests

1. `GET /api/v1/accounts/{accountId}` → `AccountSummaryResponse`: name, type, currency,
   capabilities, status, `version` (ETag), reconciliation, warnings, and `openedAt`.
   Show a saved date in the header. The actions menu opens an optional date picker to change
   or clear it. Save with `PUT /api/v1/accounts/{accountId}` and `If-Match`, carrying forward
   the other mutable fields. On conflict, let the member review the latest version before
   resubmitting. After saving, refresh Overview and Portfolio View history.
2. The account's value with its status: the `AccountListItemResponse` for this account, taken
   from the S1/S2 cache, or else from `GET /api/v1/accounts?portfolioId={portfolioId}` (with
   `archived=true` for an archived account), picking `id = accountId`. *A single-account
   list item doesn't exist; this bounded list is the documented way.*
3. `GET /api/v1/accounts/{accountId}/transactions?page=0&size=50&sort=bookingDate,desc` (+
   `uncategorized=true` when that chip is on).
4. Count for the chip: `GET /api/v1/accounts/{accountId}/transactions?uncategorized=true&size=1`
   → `page.totalElements`.
5. `GET /api/v1/categories` (once per session, cached): category names for the chips.
6. Depot: `GET /api/v1/accounts/{accountId}/positions` (delivered by #478).
7. For each distinct original referenced by a loaded reversal, use its booking date from the
   loaded rows or read it via `GET /api/v1/accounts/{accountId}/transactions/{transactionId}`.
   Limit the background lookups to four concurrent reads. Refresh and saves complete after
   their foreground reads. Keep the last verified date through temporary failures and show
   the generic reversal label while the date is unavailable or access is denied.

Request 3 needs `hasTransactions = true` from request 1. Without it, skip 3 and 4 (see States).

## Header fields

| # | Element | Label key (EN / DE draft) | Format | Source |
|---|---|---|---|---|
| 1 | Back + context line | "{portfolio} · {type} · {masked identifier}" | From the S2 cache; S3 loads the S2 view when it is not cached. Hidden while loading, when the account has none, or when archived | (2) `portfolioName`; `accountType.{code}`; S2 `AccountRow.maskedIdentifier` |
| 2 | Title | | | (1) `name` |
| 3 | Value label | `account.balance` "Balance" / "Saldo"; for `manualValuation`: `account.value` "Value" / "Wert"; for `holdsPositions`: `account.marketValue` "Market value" / "Marktwert" | | (1) capabilities |
| 4 | Value | | `Amount`, large | (2) `balance`, `currency`; `valueKnown=false` ⇒ "–". Debts (`nature = LIABILITY`): the account list sends them as negative, so the amount below "Owed" is the `value` of `GET /api/v1/accounts/{accountId}/balance?currency=…`, which is what is owed. The app changes no sign; if that read fails, the list's amount shows |
| 5 | Converted value | "≈ {amount}" | | (2) `balanceInWorkspaceCurrency`, `workspaceCurrency`; only if the currencies differ |
| 6 | Status badge | `ValueStatusBadge` | | (2) `valueStatus`, `valueSourceDate`, `warnings[]` |
| 7 | As-of line | `account.asOf` "As of {date}" | | (2) `asOf`; for a snapshot or valuation: "Statement of {valueSourceDate}" |
| 8 | Reconciliation, below the card | see the table below | a banner for success and warning, a line of text for neutral; icon + text, never colour alone | (1) `reconciliation.status`, `.asOf`, `.openDifference`, `.currency`, `.reason` |
| 9 | Archived banner | `account.archived` "Archived on {date}. It no longer counts towards your totals." + "Restore" | | (1) `status = ARCHIVED`, `archivedAt` |

Reconciliation line (FR-REC; the wording is a draft for #379):

| `reconciliation.status` | Text (EN) | Style |
|---|---|---|
| `RECONCILED` | "Reconciled" / "Matches the statement of {asOf}." | success |
| `OPEN_DIFFERENCE` | "Differs from the statement of {asOf} by {openDifference}" + "Review" → [M15 Reconcile](data-checks.md#reconcile-m15) | warning |
| `DISMISSED_DIFFERENCE` | "Difference of {openDifference} accepted on {asOf}" | neutral |
| `NEVER` | "Not yet checked against a statement" | neutral |
| `NO_OPENING_BALANCE` | "Add an opening balance to check against statements" | neutral |
| `NOT_RECONCILABLE`, `CASH_SCOPE_NOT_APPLICABLE` | line hidden | |
| unknown | line hidden | |

## Transaction list

Rows follow the server sort. On the phone, date sorts show one card per booking day under its date:
"Today · 20 Oct", "18 Oct", or with the year when it is not this year. On small
screens, with large text and beside an open transaction, the amount moves below the text. Amount sorts
show one card, with the full date at the start of each row's second line. The web table has a date
column instead.

| # | Element | Source: `TransactionResponse` → field | Rule |
|---|---|---|---|
| 1 | Icon (phone) | `transactionType`, `internalTransfer` | Transfer arrows or card for `internalTransfer` (teal); warning icon if uncategorised; rising line for income and dividends (green); card for card payments; otherwise wallet, transfer arrows or chart by type. It never follows the amount, which may be hidden |
| 2 | Title | `counterpartyName`, else `merchantDescription`, else the type label | One line; the full title is in S4 |
| 3 | Purpose or type | `merchantDescription`, else `transactionType.{code}` | One line below the title. S4 shows the full purpose. |
| 4 | Category chip | `categoryId` → `GET /categories` item: `nameDe`/`nameEn` by app language, "{parent} › {name}" on web | The category with `code = UNCATEGORIZED` (the shipped default; `categoryAssignedBy` is `null`) shows "Uncategorised" in warning style. `categoryId = null` means a type that is never categorised (settlement, trade, dividend), so there is no chip. `internalTransfer` shows "Internal transfer · excluded" (teal), for a `SETTLEMENT` "Card settlement · excluded". A `categoryId` missing from the cached list triggers one reload of `/categories`, then "Category" as a fallback |
| 4a | Lifecycle | `voidedAt`, `replacesTransactionId`, `correctsTransactionId`, `restoresTransactionId`, `reconciliationAdjustment` | A voided original stays listed: amount struck through, badge "Voided" / "Storniert", and the accessible label says "voided, not counted". A reversing row (`replacesTransactionId`) shows "Reversal of {date}". A correction (`correctsTransactionId`) shows "Corrected". A reconciliation adjustment has no `merchantDescription`: its title is `transactionType.VALUATION_ADJUSTMENT` "Statement adjustment" |
| 5 | Amount | `amount`, `currency` | Signed `Amount`; money in is green, an excluded transfer grey |
| 6 | Converted amount `[advanced]` | **delivered by #479** `amountInAccountCurrency` | "≈ {amount}" only when `currency ≠` the account currency |
| 7 | Estimated FX | `fxRateEstimated` | "Estimated" badge next to 6 |
| 8 | Warnings | `warnings[]` | ⚠ icon. `BOOKED_BEFORE_OPENING_BALANCE` reads "Before the opening balance: not counted in the balance". Other codes use the glossary text (#379), or a generic "Check this transaction" for an unknown code |

### Filters and sort

- Chips: **All** and **Uncategorised {count}**. The count comes from request 4. The chip is
  hidden when the count is 0, and the filter then falls back to All.
- When the count is > 0, a banner shows: "{count, plural, one {# transaction needs} other {#
  transactions need}} a category" / "They are counted, never hidden in 'Other'." with
  "Review", which turns the Uncategorised chip on.
- Sort menu: "Newest first" (`bookingDate,desc`, default), "Oldest first" (`bookingDate,asc`),
  "Largest amount" (`amount,desc`), "Smallest amount" (`amount,asc`). `amount` sorts by the
  value in the account currency (conventions.md).
- Any change of filter or sort drops the loaded pages and reloads from page 0.

### Paging

- `size=50`. Phone: infinite scroll; the next page loads when the last 10 rows come into view.
- Web: a "Load more" button and the line "Showing {shown} of {page.totalElements}".
- After any change on S4 (category, correction, removal), after a returning import, and on
  pull-to-refresh: reload from page 0 and keep the filter and sort.
- A page request that fails shows an inline Retry at the end of the list. Already loaded rows
  stay.

## Actions

| Action | Result | Request |
|---|---|---|
| Tap a row | S4 (phone: push; web: right panel) | - |
| Category chip (⌄ in the web table) or row actions → "Change category" | `CategoryPicker` | `PUT /api/v1/accounts/{accountId}/transactions/{transactionId}/category` `{categoryId}` with `If-Match: "{transaction.version}"` → updated `TransactionResponse` replaces the row; reload request 4 |
| Row actions (⋯ in the web table, long press or accessibility action on native) | Change category when permitted, show details (S4), or copy the full bank purpose when present | Copy writes to the local clipboard following the member’s action |
| Uncategorised banner "Review" | Turns the Uncategorised filter on | |
| ⋯ → Archive account | Confirmation: "Archive {name}? It stays in your history but no longer counts towards your totals." | `POST /api/v1/accounts/{accountId}/archive` with `If-Match: "{version}"`. Afterwards reload 1–2, and S1/S2 must reload |
| Archived banner → Restore | | `POST /api/v1/accounts/{accountId}/restore` with `If-Match` |
| "+" add transaction (M18) | **Hidden** until #769 ships | |
| ⋯ → Import statement | [S7](import-statement.md) for this account | see S7 |
| Tap the value | Explanation sheet: value basis, `asOf`, `valueSourceDate`, the status explanation, `warnings[]` | loaded data |

Errors on these actions:

- `VERSION_CONFLICT`: conflict dialog, then reload the row or account.
- `ACCOUNT_ARCHIVED` (409, `SHOW`): "This account is archived; restore it first."
- `RECONCILIATION_ADJUSTMENT_LOCKED`: shown as its catalogue message.
- `NOT_FOUND`: back to S2 with a toast.

## States

| State | Rule |
|---|---|
| No transactions yet (`hasTransactions=true`, empty page 0, no filter) | `EmptyState` with `account.noTransactions`, `account.importHint` and the `account.import` action → [S7](import-statement.md) for this account. (Adding a transaction by hand comes with #769.) |
| Filter returns nothing | "No uncategorised transactions" with a "Show all" button. |
| Account without a ledger (`hasTransactions=false`, e.g. a manually valued property) | No list and no filters. The text reads "The value of this account comes from {valueBasis}" (manual valuation, loan statement…), with the value's date. |
| Archived (`status = ARCHIVED`) | Archived banner. Changing actions are disabled with the reason "Restore the account to change it". The list stays readable. |
| Estimated / stale / unreconciled / unknown | Header badge (6) and reconciliation line (8). |
| Loading, refreshing, offline, error | README. A header error shows the cached S2 row values with Retry. |

## Differences from Figma

| Figma | Spec | Why |
|---|---|---|
| M10 is workspace-wide "Cash flow" with an Account line on every row | S3 is one account; no account line | The workspace-wide list (`GET /api/v1/transactions`) is the Cash flow tab, not in these four specs |
| M10 chips Transfers / Cards | Only All / Uncategorised | Only `uncategorized` is a filter of the account list |
| M06 "Invested", "Dividends YTD", "Cash in depot" | Hidden | No source; EPIC 15/16. The desktop web shows the cash (W03) |
| W03 "Invested", TWR, MWR, "Securities total", Performance tab | Hidden | Need #695 |
| W03 "Dividends YTD" | Hidden | Needs #697 |
| W03 weight of the cash row | Empty | The server's shares count securities only (#696) |
| W03 "Allocation of this account" as a donut with cash | The bars of M28 and W16, without cash | One component for all screens (#873); shares as above |
| W03 Snapshots tab, "View snapshot" | Hidden | Figma draws no content for them |
| W03 "Add transaction" | Hidden until #769 ships | The form is planned in #769 |
| W03 scope menu, Search, bell, "Group: none" | Hidden | No stories yet |
| W03 "Portfolios / Yuh / Depot" | "Overview / Yuh / Securities account" | There is no Portfolios page |
| W03 amounts without a currency, ticker and exchange | With the currency; ISIN only | Every amount names its currency; the positions API has neither ticker nor exchange |
| M25 context line "DKB · Current account · EUR" | "DKB · Current account · •••• 4021" | Masked account number, PO 2026-12-04 |
| M25 "As of" in small capitals | Plain caption | As in M27 and M27b |
| M25 dates "20. Okt." in German | "20.10." | PO 2026-11-09 (#488) |
| M25 reconciliation names the bank | "Matches the statement of …" | The API sends no bank name with it |
| M25 header draws only "+" | The "Hide amounts" eye is there too | Accepted by the PO 2026-12-03, see [shared components](../02-visual-foundations.md#shared-components-as-built-750) |
| W06 bulk checkboxes, "Always categorise …", "Apply to 6 earlier" | Hidden | Bulk changes and rules are not built yet |

## Acceptance checks for the UI story

- Given a saved opening date, it appears on Account detail and in the editor. A member can
  clear it. A concurrent change opens the conflict dialog and keeps the draft when reviewing.

- Given an account with 120 transactions, the list loads 50, then 50, then 20, with no
  duplicates. After a category change it restarts at page 0 with the same filter.
- Given 3 uncategorised transactions, the chip reads "Uncategorised 3". After one of them gets a
  category, it reads "Uncategorised 2" (from the reloaded count, not decremented on the client).
- Given an internal transfer, it shows "Internal transfer · excluded" and no "Uncategorised".
- Given a voided imported transaction, the original row shows struck through with "Voided", and
  its reversal row shows "Reversal of {date}", even when the original is on an unloaded page.
- Given a dividend (`categoryId = null`), no category chip shows and it isn't counted as
  uncategorised.
- Given `reconciliation.status = OPEN_DIFFERENCE`, the line shows the difference with an icon and
  text, not colour alone.
- Given an archived account, "Change category" is disabled and Restore sends `If-Match`.

## Design round 2026-11-22

**Figma:** M25 Account detail EN [115:2999](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=115-2999) / DE [115:3443](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=115-3443). U1–U5 shipped with US-05-09
(#690), following the revised frame M25r. **PO 2026-12-04: M25 is the reference, not M25r.** #753 replaced
U2 and U3 with M25's rows: one card per day, with an icon on each row. U1 stays as an accepted difference,
U4 as one line. U5 keeps ⋯ in the web table and long press on native. U6 is planned.

| # | Change | Detail | Source |
|---|---|---|---|
| U1 | Masked identifier in the header | Context line becomes "{portfolio} · {type} · •••• 4021" | `AccountRow.maskedIdentifier` (S2 cache, loaded by S3 when missing) |
| U2 | Month group headers | Rows are grouped under "November 2026" (sticky on phone), and each row shows its day ("19 Nov") in a left date column. "Today" / "Yesterday" remain as the day label | `bookingDate`; grouping follows the sort only |
| U3 | In/out marker | A direction icon (↙ in, ↗ out) next to the date, with the accessible text "incoming" / "outgoing". The sign on the amount stays | sign of `amount` (reading a sign is not a computation) |
| U4 | Purpose as a second line | Title = `counterpartyName`, else `merchantDescription`. Subtitle = `merchantDescription` (the bank's purpose text) when the title is the counterparty: two lines, then an ellipsis, with the full text in S4 | `TransactionResponse` |
| U5 | Row overflow menu | ⋯ on web hover / phone long-press: Change category, Show details (S4), Copy purpose text. Edit and delete stay hidden until M18 / correction ships | – |
| U6 | Data-check marker | ⚠ on a row a check names, and a banner linking to [S15](data-checks.md) | `transactionIds` of `GET /api/v1/data-checks` (#699) |
| U7 | Liability panels | Loans and cards add the [S10](loan-detail.md) panels | S10 |

The getquin example shows bank purpose texts with reference numbers and card numbers in full.
We show what the bank sent, but the subtitle is cut at two lines so that long references do not
dominate the list.
