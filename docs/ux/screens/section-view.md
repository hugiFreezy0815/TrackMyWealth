# S9 Section view: one account type across all portfolios

**Figma:** M26 Section view EN [190:184](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=190-184) / DE [190:347](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=190-347) · W15 EN [198:1216](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=198-1216) / DE [198:1740](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=198-1740).
**Built (#684).** What the app does differently from the frames is listed in
[Differences from Figma](#differences-from-figma).
**Requirements:** FR-NW (net worth by section), FR-INS-013 (portfolio context), FR-CON-007 /
NFR-UX-004 (value status), FR-API-010, NFR-UX-001/003/005.
**Rules for every screen:** see [README](README.md#rules-for-every-screen).
**Inspiration:** getquin "Cash balance" and "Liabilities" pages (screenshots of 2026-11-22). We keep
the idea of one list per type across banks and drop what does not fit our rules. See
"Design decisions" below.

## Purpose

The overview answers "where is my money?" by **portfolio** (one tab per bank). Members also
ask the question the other way round: "how much cash do I have, all banks together?" and
"what do I owe in total?" The Section view answers it. It lists one section of the net worth
(Cash & savings, Depot, Pillar 3a, Pension, Crypto, Credit card, Property & mortgage, Other)
across every portfolio, with its total, its accounts and their recent transactions.

## Entry points

- A section tile on the overview (S1, field 16): the tile becomes a link.
- Deep link `/overview/sections/{section}` with `section` the lower-case API value, for example
  `/overview/sections/cash-and-savings`.
- Web: breadcrumb "{overview name} / {section}" in the header.

The Depot section opens [S11 Investments](investments.md) instead, filtered to all depots. Its deep
link leads there too. An unknown section leads to the overview.

## Layout

### Phone (M26)

```
‹ Overview                                        [👁]
Cash & savings
┌ TOTAL · 5 ACCOUNTS                                  ┐
│ CHF 48'206.10                        [Estimated]     │
│ As of 20 Nov 2026                                    │
│ (↗ +CHF 1'204.50) past month                         │   ← HISTORY API: sections[].change (#477)
└──────────────────────────────────────────────────────┘
Accounts                                  [↕ Value ⌄]
┌ [PF] Privatkonto            CHF 12'480.30          > ┐
│      PostFinance · Current account · •••• 4021       │
│ [yuh] Yuh savings pocket    CHF  8'900.00          > │
│      Yuh · Savings account                           │
│ [DKB] Girokonto             EUR  3'210.55          > │
│      DKB · Current account · •••• 7730               │
│                             ≈ CHF 3'005.12            │
│ [DKB] Tagesgeld             EUR 25'000.00  [Price…] > │
│      DKB · Savings account · •••• 7731               │
└──────────────────────────────────────────────────────┘
Recent activity                               See all
19 NOV 2026
┌ [↗] Salary Example AG             +CHF 6'420.00     ┐
│     Privatkonto                                      │
│     (Income)                                         │
└──────────────────────────────────────────────────────┘
18 NOV 2026
┌ [⌂] Rent November                 −CHF 1'850.00     ┐
│     Privatkonto                                      │
│     (Housing)                                        │
└──────────────────────────────────────────────────────┘
```

- The header card uses the same `SectionCard` and `Amount` as S2's sections.
- Accounts: an `AccountRow` v2 with the portfolio's logo, the account name, and a subtitle line
  "{portfolio} · {account type} · {masked identifier}". The masked identifier is left out when
  the server sends none.
- "Recent activity" shows the newest 10 transactions of all accounts in the section,
  grouped by day, as M26 draws it. "See all" opens the full list at
  `/overview/sections/{section}/activity`. Categories are shown, not changed here.
- For **liability sections** (Credit card, Property & mortgage when the account is a loan) the
  amounts are shown as sent: the server sends the debts of a section **with a minus sign**, in
  `/net-worth` `sections[]` and in the account list. So the label stays "Total", and the
  credit card row shows "Statement {date} · due {dueDate}".

### Web (W15)

- Breadcrumb "My finances / Cash & savings" above the title.
- Main column: header card, then the account list as a table (Account | Type | Identifier |
  Value | Status). The Account cell shows the portfolio logo, the account name and, under it, the
  portfolio name (PO 2026-11-22: no separate Portfolio column, so the table fits beside the
  360 px rail). Then "Recent activity" as a table (Date | Description | Account | Category |
  Amount).
- Right rail (360 px): "In and out this month" card (S1 fields 23–26, scoped to the section's
  accounts **only when the API offers it**, see gaps), then a "Data checks" card listing the
  section's open issues ([S15](data-checks.md)). The rail needs a window of 1340 px, as on S11. In a
  narrower one the card sits under the header card.
- Below 1024 px the phone order in one column.

## Requests

1. `GET /api/v1/net-worth?currency=Cur` → `sections[]` entry with `section = {section}`:
   `subtotal`, `valueStatus`, `complete`, `accountCount`. Usually already cached from S1.
2. The accounts of the section: `GET /api/v1/accounts?section={section}&currency=Cur&size=200` (G9-1,
   served since #691): its active accounts across all portfolios, oldest first, exactly the ones the
   subtotal of request 1 counts. Paged; read the next page while there is one. The portfolio's logo
   comes from the portfolio list S1 already holds, by `portfolioId`.
3. Recent activity: `GET /api/v1/transactions?section={section}&size=10` (G9-2, served since #692):
   the section's active accounts only, newest first. An archived account's rows are not included.
   A voided row and its reversal stay in the list, marked by `voidedAt` and
   `replacesTransactionId`. The app must not merge per-account pages on the client, because such a
   merge sorts across accounts and pages inconsistently.
4. Change chip: `GET /api/v1/net-worth/history?period=1M` → `sections[].change` (#477). Hidden
   while that field is not sent.
5. Credit cards in the section: `statementDate` and `dueDate` from request 2 are enough for the row
   line; no request per card.

## Fields

| # | Element | Label key (EN / DE) | Format | Source |
|---|---|---|---|---|
| 1 | Title | `section.{code}` (same keys as S1 tiles) | | route `section` |
| 2 | Total label | `section.total` "Total · {count, plural, one {# account} other {# accounts}}" / "Gesamt · …" | | (1) `accountCount` |
| 3 | Total | | `Amount`, large, *Cur* | (1) `subtotal` |
| 4 | Status | `ValueStatusBadge`, `total.incomplete` | | (1) `valueStatus`, `complete` |
| 5 | Change chip | `history.*` as S1 field 8 | `ChangeChip` | (4), hidden until delivered |
| 6 | Account row: logo, name | | | portfolio `logoUrl`; (2) `name` |
| 7 | Account row: subtitle | `section.accountSubtitle` "{portfolio} · {type} · {identifier}" | | (2) `portfolioName`; `accountType.{code}`; `maskedIdentifier` |
| 8 | Account row: value | | `Amount` in account currency | (2) `balance`, `currency`; `balance=null` ⇒ "–" |
| 9 | Account row: converted value | "≈ {amount}" | secondary | (2) `balanceInRequestedCurrency`, `requestedCurrency`; hidden when it is null or `requestedCurrency` equals `currency` |
| 10 | Account row: status | `ValueStatusBadge` | | (2) `requestedValueStatus`, `valueSourceDate`: the status of the value the total counts |
| 11 | Card row line | `section.card.statement` "Statement {date} · due {dueDate}" | short dates | `statementDate`, `dueDate` |
| 12 | Sort menu | "Value" (default: `balanceInRequestedCurrency`, highest first, unknown last), "Name", "Portfolio". Phone only | | Sorting rows is ordering, not a computation, so it is allowed (FR-API-010 forbids only derived figures) |

## Actions

| Action | Result |
|---|---|
| Tap an account | [S3 Account detail](account-detail.md); for a loan [S10](loan-detail.md); for a depot [S11](investments.md) filtered to it |
| Tap the total | Explanation sheet: which accounts count, as-of date, currency, status. No FX rates: see [API gaps](#api-gaps) |
| "See all" (Recent activity) | Full transaction list of the section: request 3, paged |
| Reconcile, or another fix on the Data checks card (web) | The same target as in [S15](data-checks.md) |
| Breadcrumb (web) | Back to the overview tab it came from |

## Differences from Figma

| Frame | App | Why |
|---|---|---|
| W15 "In and out this month" | Hidden | G9-3: the API has no cash flow per section, and the app does not compute it |
| M26, W15 accounts not in order of value | Highest value first | the frame's own sort menu says "Value" |
| W15 no "See all" | Shown above the activity table | the full list must be reachable on the web too |
| W15 foreign-currency rows without the converted value | "≈ CHF …" under the value, as in M26 | the value the total counts |
| W15 "Internal transfer" | "Internal transfer · excluded" | same words as M26 and S3 |
| W15 breadcrumb separator "›" | "/" | shared page header |
| W15 check and status dates without the year, e.g. "31 Oct" | With the year | shared date format; bookings leave out the current year, as in the frames |
| M26, W15 amber outlined "Estimated" | Blue badge | shared `ValueStatusBadge` |
| M26 statement badge cut off at the edge | It wraps | the date must stay readable |
| W15 rail at every desktop width | From 1340 px | the five columns do not fit beside it below that |

## States

| State | Rule |
|---|---|
| Section without accounts (stale deep link) | `EmptyState` "No accounts of this type yet" + "Add account" → [S6](add-account.md) |
| The account list (request 2) fails | An `ErrorBanner` with Retry in place of the list; the total from request 1 stays |
| Loading, refreshing, offline, error | README |

## Design decisions (vs. the getquin example)

| getquin | TrackMyWealth | Why |
|---|---|---|
| Rows show only the masked number | Portfolio, type **and** masked identifier | Two accounts at the same bank with the same name (as in the example) cannot be told apart otherwise |
| Liabilities shown with a minus sign | The sign the server sends | Liabilities are shown as sent (PO 2026-11-09). S1's liabilities line gets magnitudes; the sections get negative subtotals |
| Merged transactions without account name | Every row names its account | In a cross-account list the account is the first question |
| Side card with a spending percentage and no context | Section cash flow only from the API, with an explanation sheet | FR-API-010, NFR-UX-003 |
| Value status absent | Badge per account and on the total | NFR-UX-004 |

## API gaps

G9-1 (accounts by section, #691) and G9-2 (transactions by section, #692) are served. Open, found
while building the screen:

| Gap | Hidden until then |
|---|---|
| G9-3 income, spending and saving of one section | "In and out this month" card (W15) |
| G9-4 the exchange rates behind a section's total | the rates in the explanation sheet |

## Acceptance checks for the UI story

- Given two portfolios with cash accounts in CHF and EUR, the Cash & savings view lists all of
  them, with the total from `/net-worth` and no figure computed in the app.
- Given two accounts with the same name at one bank, their subtitles differ by the masked
  identifier.
- Given a credit card with a statement date, the row reads "Statement 30 Nov 2026 · due 20 Dec 2026".
- Recent activity lists the newest 10 transactions of the section's accounts, and each row names
  its account.
- A liability total shows the amount and the sign the server sends; the app adds and removes none.
