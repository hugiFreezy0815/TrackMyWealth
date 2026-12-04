# S1 Overview: portfolio tabs and the first tab

**Figma:** M03 Overview, net worth (21:295) · M20 Overview, empty, first run (91:2675) ·
W01 Overview, dashboard (29:124). DE mirrors: same names in the DE sections.
**Requirements:** FR-INS-013 (tabs), FR-HOU-009 / #392 (overview name), FR-NW (net worth),
FR-CON-006 (scope bar), FR-CON-007 / NFR-UX-004 (value status), FR-API-010, NFR-UX-001/003/005.
**Rules for every screen:** see [README](README.md#rules-for-every-screen).

## Purpose

The member's home screen. It answers "What am I worth, can I trust the figure, and where is
it?" on one screen. The **first tab** shows the whole workspace. The tabs after it are the
portfolios, and each one opens the [Portfolio View](portfolio-view.md).

## Entry points

- After sign-in, MFA and first-run setup, this is the start screen.
- Phone: tab bar "Overview". Web: sidebar "Overview". Deep link `/overview`; `/overview/{portfolioId}`
  opens that portfolio's tab (S2).

## The tab strip (`PortfolioTabs`)

```
[ My finances ] [PF PostFinance] [yuh Yuh] [DKB DKB] [VIAC VIAC 3a] [⌂ Personal assets] [ + Add portfolio ]
  ───────────
```

| Element | Content | Source |
|---|---|---|
| First tab label | The workspace name **exactly as typed**: no prefix, no translation, no truncation below 24 characters (then "…" with the full name as accessible label) | `GET /api/v1/workspace` → `name` |
| First tab, no name | "All portfolios" / "Alle Portfolios" (`overview.tab.allPortfolios`); never "Total", never "Gesamtvermögen", never stored as the name | `name` is `null` |
| Portfolio tabs | One per active portfolio, **in the order the server sends** (creation order) | `GET /api/v1/portfolios` → `[].name` |
| Tab icon | `InstitutionLogo` from `logoUrl`; when `null`: the house icon if `personalAssetsDefault`, else initials of `name` (Figma "Custom initials") | `logoUrl`, `personalAssetsDefault`, `name` |
| Last tab | "+ Add portfolio" / "+ Portfolio hinzufügen" (`overview.tab.addPortfolio`) → [Add portfolio (S5)](add-portfolio.md) | - |

- Phone: the strip scrolls horizontally, and the selected tab scrolls into view.
- Web: the strip wraps to a second line instead of scrolling. Below 600 px it scrolls as on the phone, with a
  visible scrollbar.
- The word "workspace" never appears.
- Selecting a tab never reloads the first tab's data. Each tab keeps its own cache for the session.
- Accessibility: the strip has `role=tablist`, each tab has `role=tab` with `aria-selected`, and
  the arrow keys move between tabs on web.

## First tab: layout

### Phone (M03)

```
Good evening                                   [🔔] [+]
Overview
[ My finances ][ PostFinance ][ Yuh ][ DKB ] …
[≡ All accounts · CHF ⌄]                 (🕓 As of 20 Oct)
⚠ 1 account differs from its statement · Review
┌ NET WORTH                                     (👁) ┐
│ CHF 478'160.56            [Estimated]              │
│ (↗ +CHF 6'842.10 · Return +0.7%) past month        │   ← HISTORY API (#477)
│ Net saving +CHF 3'635.70 · Market & FX +CHF 3'206.40│   ← HISTORY API (#477)
│ [ value chart ]                                     │   ← HISTORY API (#477)
│ ( 1W )( 1M )( YTD )( 1Y )( Max )                    │   ← HISTORY API (#477)
└─────────────────────────────────────────────────────┘
┌ Assets                                  Liabilities ┐
│ CHF 1'079'362.92                    CHF 601'202.36  │
│ ████████████████████████████░░░░░░░░░░░░░░░░░░░░    │
│ Includes Mortgage (CHF 600'000.00) and DKB Visa…    │
└─────────────────────────────────────────────────────┘
┌ Cash & savings ┐ ┌ Depot        ┐                     ← Section breakdown delivered (#481)
┌ Pillar 3a      ┐ ┌ Property & mortgage ┐
Portfolios                                    See all
┌ [PF] PostFinance       CHF 64'820.40  > ┐
│      3 accounts · CHF          +0.9%    │   ← change: HISTORY API (#477)
│ [DKB] DKB              EUR 76'856.45  > │
│      4 accounts · EUR   ≈ CHF 71'953.01 │
└─────────────────────────────────────────┘
October cash flow                              Details
┌ Income   Spending   Saved ┐
```

### Web (W01)

- Sidebar on the left. The header holds the greeting above the title, then the scope menu,
  **Refresh overview** (icon button; Figma EN [241:5367](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=241-5367), DE `241:5375`, dark `241:5383` and `241:5391`) and **Import** (→ S7).
- First row: the net-worth card, with Assets & liabilities beside it (360 px). The net-worth card also holds
  the data-status banner, the as-of chip, the eye and the period switch. Its chart has value and date labels.
- Second row: the section tiles, four in a row.
- Third row: the Portfolios table (Portfolio, Type, Accounts, Value, return), with the cash-flow
  card beside it (360 px).
- From 1024 to 1279 px the same cards stand in one column, because two columns would squeeze the
  table. Below 1024 px the layout falls back to the phone order, and the portfolios are a list.
  Larger text moves both limits up.

## Fields

All amounts use `Amount`. *Cur* = the currency chosen in the scope bar; it defaults to the
workspace currency (`GET /api/v1/workspace` → `currency`).

| # | Element | Label key (EN / DE) | Format | Source: endpoint → field |
|---|---|---|---|---|
| 1 | Greeting | `overview.greeting.{morning,afternoon,evening}` "Good evening" / "Guten Abend" | by device time | none: the user's name is not in `/users/me` (only `userId, role, language`), so **no name** in sprint 7 |
| 2 | Title | `nav.overview` "Overview" / "Übersicht" | | |
| 3 | Scope bar | `overview.scope` "All accounts · {currency}" | | *Cur*; account scoping is not offered by `/net-worth`, so the menu offers **only the currency** in sprint 7 (workspace currency first, then CHF, EUR, USD, GBP) |
| 4 | As-of chip | `overview.asOf` "As of {date}" / "Stand {date}" | short date | `GET /api/v1/net-worth?currency=Cur` → `asOf` |
| 5 | Data status banner | `overview.dataStatus.unreconciled` (`count`) + `overview.warning.review` | one pill; on the desktop web inside the net-worth card | `GET /api/v1/accounts` → count of items with `valueStatus = UNRECONCILED` (a count of rows, not a money figure). Hidden when 0 |
| 6 | Net worth | `overview.netWorth` "Net worth" / "Nettovermögen" | `Amount`, large | `/net-worth` → `netWorth`, `currency` |
| 7 | Net worth status | `DataNotice`: the status badge and one warning line, `total.incomplete` or, when only the history is affected (past values or the split of the change), `history.notice` | the line opens the explanation sheet with every reason (PO 2026-12-03, #752) | `/net-worth` → `approximate` ⇒ Estimated; `complete=false` ⇒ "Not all values are included"; `warnings[]`; history `warningCodes[]` |
| 8 | Change chip + period label | `history.return` "Return {percent}" inside the chip; `history.chipRange.*` "past month" right of the chip, or `history.chipSince` "{range} · return since {date}" ("past year · return since 17 Oct 2026") when `change.returnFrom` is after `from`: the amount keeps its period and the "since" date belongs to the return only (PO 2026-11-21, #645); `history.changeUncertain` in the explanation sheet when flagged | `ChangeChip`: sign, amount, then "· Return 0.0 %" (#607). Colour and arrow follow the return when one is shown, else the amount. The amount is neutral (no colour from it) when `warningCodes` has `VALUE_UNKNOWN`, `INCEPTION_UNCERTAIN` or `LIFECYCLE_UNVERIFIED` (the wealth change itself may be off); those codes no longer hide the return. No return when `change.returnPercent` is null or amounts are hidden | `GET /api/v1/net-worth/history?period=1M&currency=Cur` → `change.amount`, `change.returnPercent`, `change.returnFrom` for the selected period. `change.percent` (the wealth change) is not shown |
| 9 | Change split | `history.saving`, `history.capitalMovements`, `history.marketAndFx` | one wrapping line, parts separated by "·"; a null part is left out | `GET /api/v1/net-worth/history?period=1M&currency=Cur` → `change.contributions`, `change.marketAndFx`, `change.capitalMovements` |
| 10 | Value chart | text alternative `history.chartSummary` with dates, values and change | filled line chart, estimated stretches dashed; a dashed line marks the value at the period start. Desktop web: rounded value labels ("468k") and dates | `GET /api/v1/net-worth/history?period=1M&currency=Cur` → `points[]` (`date`, `value`, `estimated`) |
| 11 | Period switch | `history.period.*` | segmented control; default 1M; the choice is remembered on the device | `GET /api/v1/net-worth/history` → `period` parameter |
| 12 | Assets | `overview.assets` "Assets" / "Vermögen" | `Amount` | `/net-worth` → `totalAssets` |
| 13 | Liabilities | `overview.liabilities` "Liabilities" / "Verbindlichkeiten" | `Amount`, loss colour, shown as sent (no sign added) | `/net-worth` → `totalLiabilities`: the server sends the **magnitude** of what is owed (positive; PO 2026-11-09, `AccountValuation`/DM-12). The label "Liabilities" carries the meaning, so the app adds no minus. Only an overpaid liability makes it negative, and then the server's minus shows |
| 14 | Assets/liabilities bar | decorative (`aria-hidden`), the amounts above carry the meaning | bar split in the ratio of the two amounts | 12, 13. Visual proportion only; no figure is shown from it |
| 15 | "Includes …" line | `overview.liabilities.includesOne` (`first`), `overview.liabilities.includes` (`first`, `second`), or `overview.liabilities.includesMore` (`first`, `second`, `count`) | names + `Amount` in the account's `currency`, shown as sent (magnitudes, like #13) | `/net-worth` → `accounts[]` with `nature = LIABILITY` and `valueKnown`, the two largest by absolute `value` first. Hidden when there are no liabilities |
| 16 | Section tiles | `overview.sections.*` (same section terminology as the Portfolio View) (Cash & savings, Pillar 3a, Pension, Depot, Crypto, Credit card, Property & mortgage, Other) | `Amount` + change for the selected period | **Delivered (#481)** → `/net-worth` `sections[]` (`section`, `subtotal`, `valueStatus`, `complete`) in server order; change from **HISTORY API (#477)** `sections[].change`. The section subtotal is available with #481. Only sections the server sends are shown. Phone: 2 columns (M03, PO 2026-11-09); web: 4 per row when each tile gets at least 160 px, else 2. Large system text: 1 per row. The figure stays on one line: when it would not fit at 16 px it steps down in size (to 11 px at least), it never wraps or truncates |
| 17 | Portfolios header | `overview.portfolios` "Portfolios" + "See all" | | "See all" → Portfolios tab (#376). Hidden if that tab isn't built in sprint 7 |
| 18 | Portfolio row: logo, name | | | `GET /api/v1/portfolios` → `logoUrl`, `name` |
| 19 | Portfolio row: subtitle | `overview.portfolio.subtitle` "{count, plural, one {# account} other {# accounts}} · {currency}" | | `activeAccountCount`, `portfolioCurrency`; personal-assets default: `overview.portfolio.personalAssets` "Property, vehicles and more" |
| 20 | Portfolio row: total | | `Amount` in portfolio currency | `total`, `portfolioCurrency` |
| 21 | Portfolio row: converted total | `Amount` with `approximate` (spoken key `amount.a11y` with `approx`, `sign`, `amount`, `currency`) | `Amount`, secondary | `totalInWorkspaceCurrency`, `workspaceCurrency`; **only** when `portfolioCurrency ≠ workspaceCurrency` |
| 22 | Portfolio row: status / return | `ValueStatusBadge` if not `CURRENT`, else the return %; spoken hint `history.return` "Return {percent}" | | `valueStatus`, `complete`; the portfolio's return for the **selected period** (PO 2026-12-03), as on its own chip. 1M: `portfolios[].change.returnPercent` (#645); other periods: `GET /api/v1/portfolios/{id}/history?period=…` → `change.returnPercent`, one request per portfolio. The table shows "–" without a return and names the period in the column header. No percentage when `returnPercent` is null or `change.returnFrom` is after `change.from` (tracked for less than the period): the row has no room for "since", and a part-period return must not read as the whole period's (PO 2026-11-21). `change.percent` (the wealth change) is not shown |
| 23 | Cash-flow card title | `overview.cashFlow.title` "{month} cash flow" / "Cashflow {month}" | month name | current month |
| 24 | Income / Spending / Saved | `overview.cashFlow.income`, `overview.cashFlow.spending`, `overview.cashFlow.saving` | `Amount` | `GET /api/v1/cash-flow?month=YYYY-MM&currency=Cur` → the entry of `income[]`, `spending[]`, `saving[]` whose `currency` = *Cur*; `valueKnown=false` ⇒ "–" |
| 25 | Pending review | `overview.cashFlow.pendingReview` "{amount} still to review" | | `pendingReview[]` entry for *Cur*; hidden when zero or missing |
| 26 | Cash flow incomplete | `total.incomplete` | | `complete=false` |
| 27 | Details link | "Details" (design only) | | → Cash flow tab (M10). Hidden if not built in sprint 7 |
| 28 | Eye icon (hide amounts) | `privacy.hideAmounts` and `privacy.showAmounts` | toggle in the net-worth card; in the header only while that card is missing | device setting (FR-CLI-005) |

## Requests and loading order

Fire these in parallel. Each card renders as its own data arrives, with a skeleton until then:

1. `GET /api/v1/workspace`: tab label and default currency. **Blocking for the tab strip only.**
2. `GET /api/v1/portfolios`: tabs and the portfolio list.
3. `GET /api/v1/net-worth?currency=Cur`: net-worth and assets/liabilities cards.
4. `GET /api/v1/accounts`: only to count `UNRECONCILED` for the data-status banner.
5. `GET /api/v1/cash-flow?month=…&currency=Cur`: cash-flow card.
6. `GET /api/v1/net-worth/history?period=1M&currency=Cur` is implemented on the backend by
   #477. The chart, change and section changes use the selected period once the overview is available. Section breakdown
   (#481) is included in request 3.

7. With a period other than 1M: `GET /api/v1/portfolios/{id}/history?period=…` for each portfolio.

Changing the scope currency reloads 3, 5 and 6. Pull-to-refresh (phone) or "Refresh overview"
(web) reloads everything. After the member returns from an import, commit, rollback or account
change, reload everything.

## States

| State | Rule |
|---|---|
| Empty: no portfolio yet (M20) | `/portfolios` returns only the Personal assets default with 0 accounts, or nothing at all, **and** `/net-worth` lists no account. The tab strip shows the first tab (with the name or "All portfolios") and "+ Add". The net-worth card says "No figures yet" / "Add a portfolio to see your net worth. Nothing is estimated before your first data arrives." Below it: the "Get started · about 10 minutes" card with 3 steps and the primary button "Add your first portfolio". |
| Portfolios but no accounts | Net worth shows `Amount` 0.00 from the server (not "No figures yet"), with the hint `overview.noAccounts` "Add an account to a portfolio to see figures." |
| Loading, refreshing, offline, error | See the README. Each card fails on its own: a cash-flow error does not hide net worth. |
| Estimated (`approximate=true`) | Badge "Estimated" next to net worth; the explanation sheet lists `warnings[]` through the glossary (#379). |
| Incomplete (`complete=false`) | "Not all values are included", tap for the list of accounts with `valueKnown=false`. |
| Stale / unreconciled accounts | Banner #5 for unreconciled. Stale shows on the account rows (S2), not on the overview. |
| Negative net worth | Shown with a minus sign and loss colour. Never hidden, never shown as 0 (FR-NAV-15). |
| Archived accounts | Not included; the server leaves them out. |
| Many portfolios (> 8) | The strip scrolls; the list shows all of them (no paging, the list is bounded). |
| Hidden amounts | Every `Amount` shows "••••". The chart keeps its shape but loses its axis labels. |

## Actions

| Action | Result | Request |
|---|---|---|
| Tap a portfolio tab or row | Opens S2 for that portfolio | - |
| "+ Add portfolio" tab / "Add your first portfolio" | [Add portfolio (S5)](add-portfolio.md), then [Add account (S6)](add-account.md) | `POST /api/v1/portfolios`, `POST /api/v1/accounts` |
| Scope bar → currency | Reloads the figures in that currency | see above |
| Period switch | Reloads the chart and change | HISTORY API (#477) |
| "Review" in the data-status banner | 1 account: S3 for that account. More: a sheet listing those accounts, each opening S3 | - |
| Tap net worth / Assets / Liabilities | Explanation sheet (NFR-UX-003): what is included, `asOf`, currency, `approximate`, `warnings[]`, accounts with unknown value | data already loaded |
| Eye icon | Hides or shows all amounts app-wide | - |

## Overview name: first-run setup and Settings

The first tab's label is the workspace name. It is set in two places. Neither shows the word
"workspace".

### First-run setup step (M02 "Onboarding: overview name & currency", W10)

```
Name your overview
What should the first tab be called?
┌──────────────────────────────────────────┐
│ All portfolios                           │   ← placeholder
└──────────────────────────────────────────┘
Optional. You can change it any time in Settings.
Currency: [ CHF ⌄ ]
                          [ Continue ]
```

| Field | Label key | Rule | Request |
|---|---|---|---|
| Name | `setup.overviewName.label` "Name of your overview" / "Name deiner Übersicht"; placeholder `overview.tab.allPortfolios` | Optional. At most **60 characters**. Leading and trailing spaces are dropped by the server. Empty means no name, and the tab then shows the fallback. Characters the server refuses come back as `VALIDATION_FAILED` with `errors[].field = name` | `PUT /api/v1/workspace/name` `{ "name": "…" or null }` with `If-Match` from `GET /api/v1/workspace` |
| Currency | `setup.currency.label` | | `PUT /api/v1/workspace/currency` (#224) |

The live preview shows the first tab with the typed text, or the fallback while the field is
empty. "Continue" sends the name only if the member typed one.

### Settings (M13 "More: settings & members", W09)

The "Overview" group has a **Name** row: `settings.overviewName` "Name of your overview" /
"Name deiner Übersicht". It shows the current name, or the placeholder in grey. Tapping it
opens an edit sheet with the same field. The sheet has **Save** and **Clear name**; "Clear name"
sends `{ "name": null }`.

- On success the response's `name` and `version` replace the cached workspace, and the first
  tab updates right away.
- `VERSION_CONFLICT`: the conflict dialog. It reloads, shows the other member's name, and the
  typed text stays in the field.

## Differences from Figma

| Figma | Spec | Why |
|---|---|---|
| Liabilities "−CHF 601'202.36", "Mortgage (−CHF 600'000.00)" | "CHF 601'202.36" in the loss colour, "Mortgage (CHF 600'000.00)" | `/net-worth` sends liabilities as magnitudes; the app shows amounts as sent and never adds a sign (FR-API-010). PO 2026-11-09 |
| "Good evening, Anna" | "Good evening" | `/users/me` has no display name |
| "Prices 20 Oct, 17:35" | "As of 20 Oct" | `/net-worth` sends `asOf` as a date |
| Scope "All accounts · CHF" with an account filter | Currency only | `/net-worth` has no account scope |
| Bell, Search and Add (W01) | Hidden | No stories yet (PO 2026-12-02) |
| Refresh button on the phone (M03 has none) | Shown in narrow browser windows | The web has no pull-to-refresh |
| 5Y period (W01) | Hidden | Needs #746 |
| Composition card (W01) | Hidden | Needs #747 |
| Pillar 3a card (W01) | Hidden | #748 |
| "Saved · 36.9%", income minus spending | "Saved" with the API's `saving` amount, no percentage | The app computes no figures. The total (income minus spending, PO 2026-12-03) and the rate come with #761 |
| "See all", "View all", "Details" | Hidden | Their screens do not exist yet |
| W01 Assets & liabilities without "Includes …" | The line stays | Same content as M03 (field 15) |
| "Off by 12.40" | "Differs from statement" | Shared value-status badge; the portfolio list has no difference amount |
| Portfolio row in EUR shows "≈ CHF …" only | Return and "≈ CHF …" | The return follows the selected period for every portfolio |
| Period buttons and scope menu 34 px high | 44 px | Shared components (#750), touch target |
| Card shadow | Border only | Shared card (#750) |
| Tiles "Investments", "Pension (3a)", "Real estate" (gross CHF 850'000) | Portfolio View section names: "Depot", "Pillar 3a", "Property & mortgage" (net of the mortgage) | One section vocabulary across the overview and the portfolio tabs (#481); the gross property value stays visible in Assets |
| Tile change "this month" | Change for the selected chart period, followed by its period (`history.chipRange.*`) in gain/loss colour (neutral when hidden or flagged uncertain) | One period control for the whole card set (#477) |

## Acceptance checks for the UI story

- Given the workspace name "Family Hug", the first tab reads "Family Hug". Given no name, it
  reads "All portfolios" (EN) or "Alle Portfolios" (DE).
- Given `/net-worth` with `approximate=true`, the "Estimated" badge shows. Its accessible label
  reads "Net worth, 478160.56 Swiss francs, estimated" (spoken labels have no group
  separators, UX-02 section 3); the card shows "CHF 478'160.56".
- Given a portfolio in EUR and a workspace in CHF, its row shows the EUR total and "≈ CHF …".
  Given both in CHF, the "≈" line does not show.
- Given a cash-flow request that fails, the net-worth card still shows and the cash-flow card
  shows Retry.
- The app never calls an endpoint that does not exist yet. A GAP element is built once its
  operation is in `schema.d.ts` (after `npm run api:types`). Until then it is not rendered;
  the app never probes for a 404 at runtime.

## Historical value API status (#477)

The backend implements `GET /api/v1/net-worth/history?period={1W|1M|YTD|1Y|MAX}&currency=Cur`,
with server-sampled dated values, `points[]`, `change`, `sections[]`, `complete`, `warnings[]` and
`warningCodes[]`. The app shows text only for `warningCodes[]` (stable codes, no account names);
`warnings[]` holds the account-specific sentences for support and is never displayed. In the card
the order follows M03: change chip, split, chart, then the period switch as the last row.
The current-day point is included. Overview and Portfolio View share the period saved on this
device. The portfolio list supplies monthly returns only; for other periods each row reads its portfolio's
own history. On the phone list the percentage shows only when the portfolio status is current.

`change.contributions` reports booked external net contributions in the requested currency.
`change.capitalMovements` reports changes from account inception and lifecycle inclusions
(such as archiving). `change.marketAndFx` is the remaining signed value change after
contributions and capital movements. These fields are nullable when attribution is incomplete.
Pending-review transfers, unresolved settlements or loan repayments, missing historical FX rates,
unknown valuations, and migrated accounts without reconstructable earlier lifecycle events must
be explained through `complete=false` and `warningCodes[]`; never display a missing attribution
as zero or label it a market gain.

`change.returnPercent` (#607) is the period return, Modified Dietz over each account's tracked
history (`docs/architecture/calculation-methodology.md`, "Period return"). Income, spending,
deposits and the first balance of an account that starts being tracked inside the period are
flows, never gain; interest, dividends and fees are return (PO, 2026-11-20).
`change.returnFrom` is the date the return starts: the period start, or the scope's earliest
tracking start when that is later; the chip label then reads "{range} · return since {date}".
`returnPercent` is null
when a tracked value or a flow is unknown, or the denominator is 0 or less; the chip then shows
the amount only. `change.percent` stays the wealth change (`amount / |value at from|`) and is
not displayed. `sections[].change` carries the same fields per section.

For historical values, an account is included according to its effective state at each
business-date sample. Data from before lifecycle-event tracking may be restated by the account's
first available state and explicitly warned as incomplete. The section change and period total
are calculated on the backend; the client must never compute financial returns by subtracting
two local snapshots.

## Planned update (design round 2026-11-22)

**Figma:** M03r Overview, By type EN [197:983](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=197-983) / DE [197:1294](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=197-1294) on page "🧭 Design round S9–S15 (#680–#683)"; W01r web overview EN [202:2089](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-2089) / DE [202:2614](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-2614) (header with Import, Data checks and the eye; By type switch; cash-flow and data-checks rail). Dark: M03r [202:3778](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-3778), W01r [202:4623](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-4623). Each change ships with the story named in the table.
Until then the sprint-7 behaviour above stays.

| # | Change | Detail | Depends on |
|---|---|---|---|
| U1 | Section tiles become links | Tile (field 16) → [S9 Section view](section-view.md) for that section; Depot → [S11](investments.md) once built. A chevron and the accessible hint "Opens {section}" | S9 story |
| U2 | "By portfolio · By type" switch | A `SectionSwitch` above the list under the tiles (field 17). **By portfolio** = today's portfolio rows. **By type** = one group per `sections[]` entry (server order): header "{section} · {subtotal}" (→ S9), then that section's account rows (`AccountRow` v2: logo, name, "{portfolio} · {type} · {masked identifier}", value, status). The choice is remembered on the device | S9 request 2 (or G9-1) |
| U3 | Data status banner counts all checks | Field 5 counts the open [S15](data-checks.md) checks that affect a total (unreconciled, unknown value; later G15-1 kinds), not only `UNRECONCILED` accounts. Text `overview.dataStatus.checks` "{n, plural, one {# check affects} other {# checks affect}} your net worth · Review" → S15 | S15 story |
| U4 | Global header (web) | Adds **Import** (→ [S7 v2](import-statement.md#version-2-design-round-2026-11-22)) and the **Data checks** button with a count. The eye stays. No search, no bell until their stories exist | S7 v2, S15 |
| U5 | Liabilities line links | "Includes …" (field 15) names link to [S10](loan-detail.md) | S10 story |

**Why both axes:** getquin's overview is by type only (Investments, Cash balance, Liabilities).
TrackMyWealth is built around portfolios per institution (FR-INS-013, PO-approved IA), so we keep
that axis and add the type axis as a switch, not as a replacement.
