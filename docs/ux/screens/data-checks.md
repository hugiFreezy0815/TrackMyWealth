# S15 Data checks: find and fix what makes a figure unreliable

**Figma:** M35 Data checks EN [196:843](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=196-843) / DE [196:1078](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=196-1078) · M36 Units check EN [196:972](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=196-972) / DE [196:1201](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=196-1201) · W18 EN [200:1710](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=200-1710) / DE [200:2154](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=200-2154). M15 Reconcile EN [90:2516](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=90-2516) / DE [94:2732](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=94-2732) is the fix screen for balance differences.
**Built (#689):** the list, M15, the S1 banner, the web header button, the units check (M36) and
entering a cost basis.
**Requirements:** NFR-UX-003/004 (explainability, value status), FR-REC (reconciliation),
EPIC 15 (cost basis), US-07-17 (duplicates), FR-API-010.
**Rules for every screen:** see [README](README.md#rules-for-every-screen).
**Inspiration:** getquin's "Is everything imported correctly? Yes / No" card, the "We found an
invalid transaction" banner and its "position has negative units" message (screenshots of
2026-11-22). getquin reports problems but gives no way to fix them. S15 gives every problem one
cause and one fix.

## Purpose

Value status badges say **that** a figure is uncertain. S15 says **why**, and leads to the
fix. It is one inbox for the whole workspace, so the member does not have to visit every
account.

## Entry points

- S1 data status banner (field 5): it now counts **all** open checks, not only unreconciled
  accounts. "{n} checks affect your net worth · Review" (only `AFFECTS_TOTAL`).
- Web header (W15–W17, desktop): a "Data checks" button; its badge counts the `AFFECTS_TOTAL`
  checks and is hidden at 0.
- Any `ValueStatusBadge` explanation sheet: "Fix" when a check belongs to that value.
- Import done (S7 v2), the S11 units check card, S12 "Add cost basis".
- Route `/checks`, `/checks?account={id}`, `/checks?kind={kind}`.

## Layout (M35)

```
‹ Overview
Data checks
3 checks affect your net worth
( All 5 ) ( Balances 1 ) ( Investments 3 ) ( Transactions 1 )
┌ ⚠ Girokonto differs from its statement                ┐
│   DKB · EUR 42.10 more in your ledger than on the     │
│   statement of 30 Oct. Likely cause: a booking         │
│   imported twice.                                     │
│   Affects: net worth, Cash & savings      [Reconcile ›]│
├───────────────────────────────────────────────────────┤
│ ⓘ 2 positions have no cost basis                      │
│   Swissquote depot · their gain cannot be shown        │
│                                      [Add cost basis ›]│
├───────────────────────────────────────────────────────┤
│ ⓘ 1 security could not be identified                  │
│   Yuh · "Unknown fund (CH)" from the 3 Oct statement   │
│                                       [Find security ›]│
├───────────────────────────────────────────────────────┤
│ ⓘ 3 transactions need a category                      │
│   Privatkonto                              [Review ›] │
└───────────────────────────────────────────────────────┘
Done recently  ▸
```

`IssueCard`: severity icon + title (what is wrong) · body (where, how much, likely cause) ·
"Affects:" (which totals carry a badge because of it) · one primary fix action. No colour-only
meaning.

Severity (`severity` of each check):
- **Affects a total** (⚠ warning, `AFFECTS_TOTAL`): the issue makes net worth or a section total
  uncertain (unreconciled balance, unknown value). `affectedSections` names the section.
- **Limits detail** (ⓘ info, `LIMITS_DETAIL`): the totals do not depend on it. Units are in this
  group (PO 2026-12-25): a depot is valued from its newest holdings statement, not from its
  orders. A doubled or missing booking that makes a balance wrong raises `BALANCE_DIFFERS` by
  itself.

## Check kinds

All kinds come from one call, `GET /api/v1/data-checks` (#699): `open` (warnings first, then in the
order below) and `resolved`. The response holds codes, IDs, counts and server amounts; the app
words them. Archived accounts are not checked.

| Kind | Title (EN draft) | Rule and fields | Fix action |
|---|---|---|---|
| `BALANCE_DIFFERS` | "{account} differs from its statement" | an open reconciliation difference: `differenceAmount`, `currency`, `asOf`, `probableCause`, `reconciliationId` | M15 Reconcile (accept / dismiss / reopen endpoints exist) |
| `VALUE_UNKNOWN` | "The value of {account} is unknown" | the account has no known value | add a valuation / opening balance ([S6](add-account.md) step 2) or import a statement. No import button when `accountHasTransactions` is false: a car or vested benefits have no statement |
| `VALUE_STALE` | "{account}: newest statement is from {date}" | the value's source is old (`asOf`). An old exchange rate alone is not reported: no member can fix it | import a statement ([S7](import-statement.md)), under the same condition |
| `COST_BASIS_MISSING` | "{n} positions have no cost basis" | `count`, `securityIds` per depot | per position: enter a cost basis, with its currency, through the [correction](#correcting-an-imported-position) of that position. #589 also reads it from statements |
| `COST_BASIS_FOREIGN` | "{n} positions have a cost basis in another currency" | `count`, `securityIds` per depot | info only, with the explanation |
| `SECURITY_UNRESOLVED` | "{n} securities could not be identified" | one per open holdings import: `count`, `importBatchIds` | "Find security" (`POST /api/v1/securities` with the position's `ticker`, or its ISIN if it has one), in the S7 v2 review. New securities with an ISIN are added by the import and not counted (#779) |
| `SECURITY_INCOMPLETE` | "{security}: asset class and country missing" | one per held security, however many depots hold it: `securityId`, `missingFields`; no account | info; explains "Unknown" in the allocation |
| `UNCATEGORISED` | "{n} transactions need a category" | `count` per account | S3 with the Uncategorised filter |
| `NEGATIVE_UNITS` | "{security}: more units sold than known" | some units were known, but more were sold: `missingUnits`, `transactionIds` (the sales) | open the sell transaction; "Import an older statement" or "Add the missing buy" (M18) |
| `SELL_WITHOUT_BUY` | "{security}: sold without a buy" | a sale with no earlier buy and no earlier holdings statement listing the security; fields as above. A security has this kind or `NEGATIVE_UNITS`, never both | as above |
| `STATEMENT_GAP` | "{account}: a statement may be missing" | two consecutive imported statements whose balances do not connect: `periodStart` to `asOf`, `differenceAmount`, both `importBatchIds` | import the statement between them |
| `DUPLICATE_SUSPECTED` | "{n} bookings may be entered twice" | per account: same booking date, amount and currency, but from two imports, or one import and one manual entry. `count`, `transactionIds` (equal bookings follow each other) | open the transactions; remove one |

Details of the rules:
- **Units.** Within one day buys count before sells. A holdings statement resets the known units
  from the next day on; a statement that does not list a security says nothing about it. The
  ledger has no splits, so a sale after one can be reported until a later statement is imported.
- **Statement gap.** A file that states no opening balance is not compared with the one before
  it. A later statement must open after the earlier one closed. A difference that the ledger's
  transactions in between explain is not reported; bookings of the earlier statement's closing day
  that its file does not list may explain it too, and converted bookings may miss it by up to
  0.05. Statements that close on the same day count together: there is a gap only if none of them
  connects. A CAMT file imported before this check has no opening balance until it is imported
  again.
- **Duplicates.** Equal rows of one file, and a duplicate the member forced into an import, are
  not reported. Nor are bookings the import told apart: one file lists both (an export with two
  coffees after one with the first of them), or one source gave them different references.
- `transactionIds` holds the newest 50; `count` is never cut.

## Units check (M36): "Do the units match your broker?"

The card appears on [S11](investments.md) after a holdings statement was imported
(`positionsAsOf` newer than the member's last answer), and on S3 of that depot.

```
Check your units · Swissquote depot · 31 Oct 2026
Compare with your broker's app or statement.
┌ Vanguard FTSE All-World     312.5   [✓ Matches] [Differs] ┐
│ iShares Core SPI            120     [✓ Matches] [Differs] │
│ Bitcoin ETP                  41.2   [ Matches ] [✕ Differs]│
└───────────────────────────────────────────────────────────┘
          [ All match ]          [ Done ]
```

- The card shows only for an imported statement (`source = DOCUMENT`) without `unitsConfirmedAt`.
  With several depots in view it asks about the newest statement first and names the depot.
  × hides it for that statement on this device; W18 still lists the check.
- "Done" saves the corrections. It also confirms the snapshot when every row matches or is corrected
  (PO 2027-01-02). With an open row, "Import a newer holdings statement" or "Ask me later", nothing
  is confirmed and the card comes back.
- A correction removes the cost basis of that position, because it is the cost of other units. The row
  says so before saving.
- Once the check is closed, "Review {n} corrected positions" and "Review {n} entered cost bases"
  stay on the card's place, so a typing mistake can be fixed. Entering the statement's units again,
  or clearing a cost basis, takes the correction back.
- While amounts are hidden, both sheets show no figures and offer the eye instead.
- "All match" marks every row and closes the card. It confirms the whole snapshot on the server:
  `PUT /api/v1/accounts/{accountId}/snapshots/{snapshotId}/units-confirmation` + `If-Match`;
  `DELETE` takes it back. `unitsConfirmedAt` of the snapshot carries the answer to other devices.
  The server clears it when the snapshot's units change. The answers per row stay on the device.
- "Differs" asks "What does your broker show?" (units field), then offers:
  1. **Import a newer holdings statement** ([S7](import-statement.md)),
  2. **Correct the units of this snapshot**: the [correction](#correcting-an-imported-position) of
     that position. It takes back a confirmation of the snapshot's units.
- getquin's "No" leads nowhere. Ours always ends in one of these two fixes or "Ask me later".

### Add cost basis

A sheet over S15 in the style of M36 (PO 2027-01-02; no frame draws it). It lists the depot's positions
without a cost basis and those a member entered: total cost, currency (the price's by default) and
"I estimated this". An empty row is skipped. M30 and S12 lead to the check of that depot.

### Correcting an imported position

The server keeps an imported snapshot as the statement reports it: replacing it is refused (409).
A member corrects one position instead (PO 2026-12-30, #689):

- `PUT /api/v1/accounts/{accountId}/snapshots/{snapshotId}/holdings/{securityId}/correction` +
  `If-Match`, with `quantity`, `costBasis` (and `costBasisCurrency`) or both. It is the whole
  correction: a figure left out is the statement's again. `DELETE` takes the correction back.
- The holding then has the corrected figures; its `correction` has the statement's.
- The value of corrected units is the statement's value in proportion to the units. The position
  (`GET /api/v1/accounts/{id}/positions`) then has `quantityCorrected = true`.
- A cost basis the statement prints is the cost of the units it prints. With other units the
  position has no cost basis until the member enters one: no wrong gain.
- Importing the same statement again stays a duplicate and never changes the member's figures.
  Rolling the import back removes the position with its correction.
- On an archived account a correction is refused (409 `ACCOUNT_ARCHIVED`).
- A snapshot entered by hand is not corrected but replaced (`PUT …/snapshots/{snapshotId}`).

## Inline signals on other screens

| Where | Signal |
|---|---|
| S1 data status banner | count of open checks of severity "Affects a total" + "Review" → S15 |
| S9 / S11 right rail (web) | "Data checks" card scoped to the section / depot |
| S11 / S12 position row | "No cost basis" text, an ⓘ for an unidentified security |
| S3 transaction row | ⚠ for a transaction named by a check (`transactionIds`) |
| Any explanation sheet | "Fix" link to the matching check |

## Actions

| Action | Result |
|---|---|
| Filter chip | client filter over the loaded list (by kind group) |
| Primary fix | the screen named in the table |
| "Not a problem" | for `BALANCE_DIFFERS` it is "Dismiss with a reason" on M15. The frames draw no ⋯ on a card, so the info kinds cannot be hidden |
| "Done recently" | `resolved`: balance differences resolved, accepted or dismissed in the last 30 days (PO 2026-12-25). Other kinds just disappear once fixed; hidden when empty. A row opens M15 for its result, where a decision can be reopened |

## Reconcile (M15)

Route `/accounts/{id}/reconcile?result={reconciliationId}`; from S3 ("Review" on an open difference)
without `result`, which opens the newest one. If the account reports an open difference the server
has no stored result for (a statement older than the reconciliation engine), M15 says that it cannot
be resolved here yet, instead of showing an older result. An archived account has no "Review" on S3
and no decisions on M15; the server refuses them too (409 `ACCOUNT_ARCHIVED`).

| Element | Source |
|---|---|
| Statement balance | `GET /accounts/{id}/snapshots/{snapshotId}` → `balance`. No decision is offered until it is read |
| Difference, cause, status | `GET /accounts/{id}/reconciliations/{resultId}` |
| "Add the missing fee" | only for the cause `UNRECORDED_FEE`, then preselected: `POST /accounts/{id}/transactions`, type `FEE`, dated `asOf`, the server's difference as money out. The difference is read again first; if it changed, nothing is booked. The server does not give this cause for a statement dated on the opening-balance day: that balance already contains the day's bookings |
| "Accept the statement figure", "Dismiss with a reason" | `POST …/accept`, `POST …/dismiss` + `If-Match`. The server requires a reason for both. The adjustment is named as the server books it: on a liability with the opposite sign of the difference |
| "Reopen" | `POST …/reopen` + `If-Match`, for an accepted or dismissed difference no newer statement has finalized |
| "Show the newest comparison" | for a `SUPERSEDED` result, which was replaced and not settled |

After a decision the screen closes and the check is gone. If the difference is still open, the screen
stays for another decision.

## Differences from Figma

| Frame | App | Why |
|---|---|---|
| "Add cost basis" form | A sheet per depot | No frame draws it (PO 2027-01-02) |
| M36 × beside the title, depot name above it | "Close" at the end, depot name below the title | shared `BottomSheet`, as on every sheet |
| M36 chips 32 px high | 44 px | Touch targets (README rules) |
| M36 no note on the cost basis | A note under the choices when a correction removes it | The gain disappears with it |
| M28, W16 nothing after the check | "Review {n} corrected positions" | Otherwise a wrong correction could not be undone |
| M35, W18 "Find security" | Hidden | no story has built the fix; the card explains the check (PO 2026-12-29) |
| M35, W18 name of the unidentified security | Not shown | the API sends only the count |
| W18 "Check your units" card | Below the list where the window has no room for both | 320 px and 200 % zoom |
| M35 filter chips scroll sideways | They wrap | shared `ChipGroup`, no hidden chip |
| M35, W18, M15 no eye control | Shown | the screens show amounts (FR-CLI-005) |
| M15 "Calculated from transactions", "Cash in account", "Calculated" | Hidden | G15-4: the app does not compute amounts |
| M15 "last match 30 Jun 2026" | "Open difference" only | G15-5 |
| M15 "4 fund positions: units match the statement" | Hidden | accounts with positions are not reconciled by the server |
| M15 explanation naming the bank's fee rhythm | One general sentence per cause | the API sends only the cause |
| W17b the header button beside open files | Shown only while no import is unfinished | leaving there would drop the import without the question that × asks |
| M15 no reason field | Shown after "Accept" or "Dismiss" is chosen | the server requires the reason (FR-REC-004) |
| M15 on the web | The same single column | no web frame |

## States

| State | Rule |
|---|---|
| No open checks | `EmptyState` "All checks passed" / "Alles geprüft": "Your figures are complete as far as we can tell." |
| The call fails | `ErrorBanner` + Retry (README): there is one source, so no partial list |
| Loading, offline, error | README |

## API gaps

G15-4 and G15-5 were found while building M15.

G15-1 (`GET /api/v1/data-checks`) and G15-3 (units confirmation) are served since #699, G15-2 (the
cost basis of one position) with the correction above.

| Gap | Needed for | Owner story |
|---|---|---|
| G15-4 the balance calculated from the transactions on a reconciliation result | M15 "Calculated from transactions" | open |
| G15-5 the date of the last statement that matched | M15 "last match" | open |

## Acceptance checks for the UI story

- Given one unreconciled account and one depot with 2 positions missing a cost basis, S15 shows
  two cards, and the S1 banner counts 1 (only the check that affects a total).
- Given "Reconcile" on a balance check, M15 opens for that account, and after an accept the
  check disappears.
- Given "Differs" on a position, the member can import a statement or correct the units, and
  the correction sends `If-Match`.
- No check card shows an amount the app computed. Counts are counts of rows.
