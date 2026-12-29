# S7 Import statement (transactions)

**Figma:** M32 files (194:662) · M34 review (194:903) · W17 files and review, web (200:1479). They
replace M08, M09 and W05 (PO 2026-12-04); #755 aligns the app.
**Requirements:** FR-IMP (upload → preview → commit; nothing is saved before the member
confirms), PO standing rule "CSV, PDF and CAMT stay importable; the duplicate check always
runs" (US-07-17), FR-IMP-022 (template detection by header fingerprint), FR-IMP-023 (the batch
keeps its template version), US-07-04 (batch), US-07-05 (rollback, not in this flow), US-07-10
(account identification), US-07-12 (statement balance), #308 (re-check before commit),
NFR-UX-005.
**Rules for every screen:** see [README](README.md#rules-for-every-screen).

> **Version 2 is planned.** The sprint-7 flow below is what is built. The section
> [Version 2](#version-2-design-round-2026-11-22) at the end describes the next design: a global
> entry, several files at once, a column-mapping step, editable rows and a securities table.
> Each part replaces its sprint-7 counterpart when its story ships.

## Scope

This covers transaction statements in CSV, PDF, spreadsheet and CAMT (camt.053 / camt.052)
into **one account the member chose**. It does not cover:

- holdings statements (a batch with `holdings != null`): #367;
- moving a batch to another account: #364;
- the single "Import statement" entry point that finds the account by itself: #365;
- import history and rollback: M19, later;
- template editing.

## Entry points

- Account detail (S3): "Import statement" (header ⋯ and the empty state). The account is fixed.
- Portfolio View (S2) data-source footer "Import statement": opens the account picker (the
  portfolio's accounts with `hasTransactions`) first.
- Web: the same flow as a full page with the 3-step header.

## Flow

```
1 File ──upload──▶ (PARSED) ────────────────▶ 2 Review ──commit──▶ 3 Done
          └─▶ (UPLOADED + templateCandidates) ─▶ choose format ─parse─▶ 2 Review
Cancel anywhere after upload ─▶ discard
```

### Step 1: file and account

| Element | Rule | Request |
|---|---|---|
| "Import into" | The account card: logo, "{portfolio} · {account}", "{type} · {currency}". Changeable only when the flow started from S2 | – |
| File picker | Accepts `.csv`, `.txt`, `.pdf`, `.xlsx`, `.xls`, `.xml`, `.zip`. Phone: the system document picker; web: drop zone + button. Files over **5 MB** are refused on the device with the `IMPORT_FILE_TOO_LARGE` text, without uploading | – |
| Upload | Starts as soon as a file is chosen. Shows a progress bar and Cancel | `POST /api/v1/accounts/{accountId}/imports` (multipart `file`) → 201 `ImportBatchResponse` |
| Detected format | When `status = PARSED`: one line "Read as {templateName}" (or "CAMT bank statement"), with "Change" | – |
| Choose format | When `status = UPLOADED` and `templateCandidates` is not empty: a radio list of the candidates (`template.name`, `match` as a hint), best first; then **Read file** | `POST …/imports/{batchId}/parse` `{ templateId }` + `If-Match: "{version}"` |
| No template fits | `UPLOADED` with no candidates: "We can't read this file yet. Which bank is it from?" with a link to report it (FR-NAV-11, later) and Discard | `POST …/discard` |
| Info line | `statement.nothingSaved` "Nothing is saved until you confirm on the review step." / "Nichts wird gespeichert, bevor du im nächsten Schritt bestätigst." | |

Upload errors are shown on the file card with the catalogue message for `code` (all `SHOW`):

- `IMPORT_FILE_EMPTY`, `IMPORT_FILE_NO_DATA_ROWS`, `IMPORT_FILE_MALFORMED`
- `IMPORT_FILE_TOO_LARGE`, `IMPORT_FILE_TOO_MANY_ROWS`, `IMPORT_FILE_TOO_MANY_PAGES`
- `IMPORT_TEMPLATE_MISMATCH` (with `missingColumns`), `IMPORT_ENCODING_SUSPECT`
- `IMPORT_CAMT_UNSUPPORTED`, `IMPORT_CAMT_LIMIT_EXCEEDED`, `IMPORT_CAMT_MULTIPLE_ACCOUNTS`
- `IMPORT_PDF_NO_TEXT`, `IMPORT_PDF_LIMIT_EXCEEDED`, `IMPORT_SPREADSHEET_LIMIT_EXCEEDED`
- `IMPORT_OCR_FAILED`

`RETRY_LATER` codes (`IMPORT_PDF_BUSY`, `IMPORT_SPREADSHEET_BUSY`, `IMPORT_OCR_UNAVAILABLE`)
show "Busy, try again in a moment" with Retry, honouring `Retry-After`.

`IMPORT_TOO_MANY_OPEN_BATCHES` (409) says "You have unfinished imports for this account."
and lists them from `GET …/imports?page=0&size=50&sort=uploadedAt,desc`: the batches with
`status` `UPLOADED` or `PARSED`. An account holds at most 20 open batches
(`max-open-batches-per-account`), so they are all on that first page. Each has "Continue"
(opens step 1's format choice or step 2) and "Discard".

A holdings statement (`holdings != null` in the response) shows "This is a holdings
statement. Importing holdings in the app is coming soon." with Discard (#367).

### Step 2: review (M34 / W17)

**Header:** "{portfolio} · {account} · {format}", and the file name with its date range.

**Warnings on top**, each only when it applies:

| Condition (`ImportBatchResponse`) | Text (EN draft) | Action |
|---|---|---|
| `sameFileImportedIn` set | "This exact file was imported on {committedAt}. Its rows show as duplicates." | – |
| `accountIdentification.confirmationRequired && !confirmed` | `outcome` `NO_MATCH` / `NOT_FOUND`: "The file doesn't name this account's IBAN. Import it here anyway?"; `OTHER_ACCOUNT`: "This file belongs to another of your accounts." (moving it is #364) | "Yes, it's this account" → `POST …/confirm-account` + `If-Match`. Commit stays disabled until confirmed |
| `statementBalance.outcome = FOUND` | "Statement closing balance {balance} on {date}. It will be saved as the statement balance and checked against your transactions." For `snapshot = ALREADY_RECORDED`: "…already recorded." For `CONFLICTING`: "…differs from the one recorded from {existingSnapshot.importFileName}." | – |
| `statementBalance.outcome` `UNREADABLE` / `AMBIGUOUS` / `OUT_OF_RANGE` | `statementBalance.explanation` (server text) | – |
| any row with `recheck` set | "Your transactions changed since this preview. {n} rows will be treated differently." The rows show it as a badge | – |

**Counts** (tiles; tap = filter), all from `counts`:

| Tile | Field | Style |
|---|---|---|
| New | `newRows` | success |
| Possible duplicates | `duplicates` | info |
| Errors · not imported | `errors` | error |

Skipped has no tile, only its chip; warnings show on their rows, with no total (PO 2026-12-05,
#755). The warnings above the tiles are banners. Each row shows the amount and its switch on the
right; a skipped row is dimmed.

**Filter chips:** All {total} · New · Duplicates · Errors · Skipped. They map to
`GET …/imports/{batchId}/rows?status={PARSED|DUPLICATE|ERROR|SKIPPED}&page&size=50&sort=rowNumber,asc`.
All sends no `status`. A new row has the row status `PARSED` (the API's name); the UI calls it "New". The rows are paged; a filter change reloads from page 0.

**Row** (`ImportRowResponse`):

| Element | Source |
|---|---|
| Description | `canonical.description`, else `canonical.counterpartyName` |
| Date | `canonical.bookingDate` |
| Amount | `canonical.amount`, `canonical.currency`; original amount and rate `[advanced]` |
| Type | `transactionType.{canonical.transactionType}` |
| Duplicate hint | `duplicateOf`: "Matches the booking of {bookingDate}: {merchantDescription} {amount}". A duplicate has the same account, booking date, amount and currency; the description is ignored (US-07-17) |
| Include switch | `included`. Shown for PARSED, i.e. new (default on) and DUPLICATE (default **off**). Label "Import" / "Skip" |
| Error | ERROR/SKIPPED rows: `error.message` (already in the member's language; `code` keys the icon). No switch |
| Warnings | `warnings[].message` as a ⚠ line |
| Re-check | `recheck`: `NEW` "Will now be imported", `DUPLICATE` "Now a duplicate", `REPOINTED` "Now matches another booking" |

Toggling a row sends `PATCH …/imports/{batchId}/rows/{rowNumber}` `{ included }` +
`If-Match: "{batch.version}"`. The returned `ImportBatchResponse` updates the counts and the
version. While the request runs the switch is busy, and requests are serialised: one at a time,
each with the newest version.

**Errors list:** "Download error rows" → `GET …/imports/{batchId}/errors.csv`. Phone: the share
sheet; web: a file download. Shown when `errors > 0`.

**Primary button:** `statement.commit` "{count, plural, one {Import # transaction} other {Import # transactions}}". The caller passes `counts.included` as `count`. Disabled when `included = 0` or the account still needs confirming.
Under it: "Imported as one batch. You can roll it back any time."

Commit: `POST …/imports/{batchId}/commit` + `If-Match`. Errors:

- `IMPORT_BATCH_STATE` (409, `RELOAD`): already committed or discarded. Reload the batch; if it
  is `COMMITTED`, go to step 3 instead of failing.
- `IMPORT_ACCOUNT_UNCONFIRMED`: scroll to the confirmation.
- `IMPORT_SNAPSHOT_CONFLICT` / `IMPORT_SNAPSHOT_ALREADY_RECORDED` /
  `IMPORT_SNAPSHOT_RECONCILIATION_DECIDED`: catalogue message; the member may discard.
- `VERSION_CONFLICT`: reload the batch and its rows, then ask again.

### Step 3: done

"{imported} transactions imported into {account}." Then the statement balance outcome (from
`statementBalance.snapshot`: `RECORDED` "Statement balance saved", `COMPLETED`…). Buttons:
"Show account" (S3, reloaded from page 0) and "Import another file".

S1 and S2 reload their figures. Uncategorised transactions show up through S3's banner.

### Cancel

Before commit, the header × (M32, M34) asks "Discard this import? Nothing has been saved." →
`POST …/discard` + `If-Match`. If the app is closed mid-flow, the batch stays open. The next
import into that account offers "Continue" for it (see `IMPORT_TOO_MANY_OPEN_BATCHES`).

## States

| State | Rule |
|---|---|
| Uploading / parsing | Progress with "Reading {fileName}…". A PDF with OCR may take long: after 10 s add "Scanned statements take longer". |
| Offline | Upload and commit disabled, and so is the global Import entry (web header, "+" menu). A review already loaded stays readable. |
| Large file | Rows are paged (50). The counts come from the server; nothing is counted on the device. |
| Unknown `status` or row `status` | Treat as not committable; show "Update the app to finish this import". |

## Accessibility

- The review heading "Review {n} rows" is a header; the context line above it names portfolio,
  account and format.
- Each row switch is labelled "Import {description}, {amount}".
- The count tiles are buttons with their filter as the label.
- Error rows are not conveyed by colour alone: they have an icon and text.

## Differences from Figma

| Figma | Spec | Why |
|---|---|---|
| M34 and W17 have no filter chips | Filter chips in the review | Accepted by the PO 2026-12-04 |
| Trade rows | Hidden | Need #274 |
| ⋯ and "Edited · Show original" | As drawn, with the additions under [Correcting a row](#differences-from-figma-for-correcting-a-row) | #854 |
| M34 tiles: New, Possible duplicates, Errors | The same three tiles; Skipped only as a chip, warnings on their rows | PO 2026-12-05 (#755) |
| W17 has no × | × on every width | without the bottom Cancel (#755) it is the one way to discard an open import |
| M34 title is the review heading | The screen title "Import statement" stays above it | one header per screen; the review heading sits in the content |
| M34 has no way back to the file | "Back to files" above the review on a phone | the way back to the other files; the account changes from the review heading (#833) |
| Eye control in the header | None | PO 2026-12-05 (#755): no eye in S5–S7 |

## Acceptance checks for the UI story

- Given a DKB CSV whose header matches one template, then the upload answers `PARSED` and the
  app goes straight to the review.
- Given a CSV that two templates can read, then the app shows both candidates, and after the
  choice sends `parse` with that `templateId`.
- Given a file with 41 new rows, 5 duplicates and 2 errors, then the button reads "Import 41
  transactions". Switching one duplicate on makes it "Import 42 transactions" (from the
  response's `counts.included`).
- Given the same file imported twice, then the second review shows the "already imported"
  warning, and every row shows as a duplicate, off by default (PO rule: nothing is imported
  twice).
- Given Cancel after upload, then `discard` is sent and nothing appears in S3.

## Version 2 (design round 2026-11-22)

**Figma:** M32 files EN [194:662](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=194-662) / DE [194:1003](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=194-1003) · M33 map columns EN [194:782](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=194-782) / DE [194:1120](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=194-1120) · M34 review EN [194:903](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=194-903) / DE [194:1237](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=194-1237) · W17 EN [200:1479](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=200-1479) / DE [200:1927](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=200-1927) · W17b map columns (web) EN [202:1807](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-1807) / DE [202:2340](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-2340). Dark: W17 [202:4264](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-4264), W17b [202:4473](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-4473), M32–M34 [202:3426](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-3426), [202:3500](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-3500), [202:3590](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=202-3590).
**Inspiration:** getquin's file import (screenshots of 2026-11-22): several files at once,
per-file status, editable rows, separate trade and cash tables. **PO decision 2026-11-22:** no
LLM ("AI") fallback. A file no template reads goes to a format choice or a column mapping, and
the data never leaves our server.

### What changes

| Area | Sprint 7 | Version 2 |
|---|---|---|
| Entry | from one account (S3) or a portfolio (S2) | also a global **Import** button: web header, phone "+" menu on Overview and Investments (only "Import statement" for now, PO 2026-12-02). The file finds its account (#365); S2 opens the same screen, S3 keeps its fixed account |
| Files | one file | several files in one go, each its own batch, shown as `FileCard`s |
| Unknown file | "We can't read this file yet" | **Choose format**, and for CSV/spreadsheet a **column mapping** that saves a workspace template |
| Review | include/skip per row | include/skip **and** correct a row (type, date, amount, description), marked "Edited" |
| Securities | holdings statement refused | holdings preview (#367) and broker trades table (#274) |
| Done | one summary | a summary per file + any new data checks ([S15](data-checks.md)) |

### Step 1 v2: files (M32)

```
Import statements                                    [×]
┌ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ┐
┆  [⇪] Drop files or choose                           ┆
┆  CSV, Excel, PDF, CAMT (.xml, .zip), eCH-0196 tax   ┆
┆  statement PDF · up to 5 MB each                    ┆
└ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ┘
How it works
 1  Choose one or more statement files
 2  We recognise the bank and the account
 3  You check every row, nothing is saved before you confirm
┌ 📄 2026-10_privatkonto.csv                            ┐
│ PostFinance · Privatkonto  ✓ Recognised   [Review ›] │
│ 📄 depot_31-10.pdf                                    │
│ Swissquote · Depot  ✓ Holdings statement  [Review ›] │
│ 📄 export(3).csv                                      │
│ ⚠ Format not recognised            [Choose format ›] │
│ 📄 scan.pdf                                           │
│ ✕ No readable text (scanned)              [Remove]   │
└───────────────────────────────────────────────────────┘
🔒 Your files are read on the TrackMyWealth server only.
```

| Element | Rule | Request |
|---|---|---|
| Drop zone | several files; same types and 5 MB limit as sprint 7 | – |
| How it works | three static steps, `import.howItWorks.{1,2,3}`. Step 3 states the PO rule | – |
| `FileCard` status | `Uploading` (progress) · `Reading` · `Recognised` (institution · account) · `Holdings statement` · `Needs format` · `Needs account` · `Error` (catalogue message) | per file, see below |
| Account resolution | known account → card shows it with "Change"; a new account → "New account: {institutionName} · {maskedIdentifier}" with "Create" ([S6](add-account.md) prefilled with type and currency, on the one portfolio of the statement's bank; otherwise the member picks the portfolio, PO 2026-12-02). "Change" discards the batch and uploads the file again to the chosen account (PO 2026-11-23, until #364) | `POST /api/v1/imports` (#365): `BATCH_CREATED`, `CHOOSE_ACCOUNT` (candidates), `NO_ACCOUNT` (proposal), `NO_TEMPLATE` (sent again with `templateId`). The member's choice: `POST /api/v1/accounts/{accountId}/imports` (#702) |
| Upload into the account | one batch per file, files processed **one at a time** (keeps `IMPORT_TOO_MANY_OPEN_BATCHES` and server load low) | `POST /api/v1/accounts/{accountId}/imports` as sprint 7 |
| Privacy line | `import.privacy` "Your files are read on the TrackMyWealth server only." | – |
| Order of review | each card has its own "Review"; there is no merged review across files (each batch commits alone, so a failure in one file never blocks the others) | – |

Confirming close discards each open batch with its current version. If a discard fails, the screen
stays open with an error for that file. A retry skips batches already discarded. Committed imports
remain in the account.

No "AI fallback" toggle, no token counter.

### Step 1b: choose format / map columns (M33)

Opened from "Choose format" on a `Needs format` card.

1. **Choose format.** The candidates (`templateCandidates`, best first), plus "None of these".
   Same as sprint 7.
2. **Map columns** (CSV / spreadsheet only, after "None of these"):

```
Map the columns of export(3).csv
Header row  [ 1 ⌄ ]   Separator [ ; ⌄ ]   Decimal [ . ⌄ ]   Date format [ dd.MM.yyyy ⌄ ]
┌ Column in file        Means                     Example        ┐
│ Buchungstag           [ Booking date ⌄ ]        03.10.2026     │
│ Betrag                [ Amount (signed) ⌄ ]     -49.00         │
│ Verwendungszweck      [ Description ⌄ ]         Monatsabrech…  │
│ Empfänger             [ Counterparty ⌄ ]        Example GmbH   │
│ Währung               [ Currency ⌄ ]            EUR            │
│ Saldo                 [ Ignore ⌄ ]              1'204.55       │
└────────────────────────────────────────────────────────────────┘
Preview: 41 rows read · 0 errors                     [Test again]
Save as format for: [ PostFinance ⌄ ]  Name [ PostFinance CSV ]
                                          [ Save and read file ]
```

| Element | Request |
|---|---|
| Header columns and examples | `POST /api/v1/import-templates/test` (file + draft `ImportTemplateRequest`) → `headerColumns`, `rows[]` |
| "Means" choices | the `ImportColumnMapping` fields in member words: Booking date*, Value date, Amount (signed)*, or Debit + Credit, Currency, Description, Counterparty, Reference, Type, Notes |
| Preview counts | `parsedRowCount`, `errorRowCount`, `skippedRowCount` from the test response (server counts) |
| Save and read | Create a workspace template with `POST /api/v1/import-templates`, then send the template ID to statement routing. If the member picks the account, send the same ID to the account upload. The preview batch goes through the existing duplicate checks. |

- Required mappings are marked with * and named in an error ("Map a booking date").
- PDF files cannot be mapped by members. An unknown PDF shows "We can't read this PDF yet",
  with "Report this format" (FR-NAV-11) and Remove.
- Members can test and create workspace templates. The dry run returns the import problem codes defined in the OpenAPI contract.

### Step 2 v2: review (M34)

Everything from sprint-7 step 2 stays: warnings, count tiles, filter chips, include switch,
duplicate hint, commit button. Changes:

**Two tables in one batch.** When the batch has securities rows, the review shows
**Trades** first (Type · Security · Units · Price · Currency · Total · Date), then **Cash
bookings** (Type · Description · Amount · Currency · Date). Phone: two sections with
`EditableImportRow`s. Web: two tables.
- Trades come from #274 (broker export). **Gap G7-3:** `CanonicalImportRow` has no security
  fields (ISIN, quantity, price) yet.
- A holdings statement shows the #367 preview (`ImportHoldingsResponse`: positions with
  `resolution`, cash balances, unreadable lines, conflicts). A position with
  `addsSecurity` is marked "New": the import adds its security by itself (#779). Any other `UNRESOLVED`
  one has no ISIN or no valid currency and gets a "Find security" action (`POST /api/v1/securities`,
  with the ISIN if there is one, else with the position's `ticker`).

**Correcting a row.** A row's ⋯ → "Correct" opens a sheet with Type, Booking date, Amount,
Description (and for trades Units, Price). Saving marks the row `Edited` (badge + "Show
original" with the raw value). **The duplicate check runs again** on the corrected row: the
server answers with the new status, and a row that became a duplicate switches off with the
hint (PO rule).
- **G7-4 (#698, app #854):** `PUT …/imports/{batchId}/rows/{rowNumber}/correction`
  `{ transactionType, bookingDate, amount, description }` + `If-Match: "{batch.version}"` →
  `{ batch, row }`: the batch's new counts and version, and the row with its new status. Send all
  four values, prefilled from `canonical`. Other rows can change too, so reload the rows shown.
- `row.correction != null` marks the row `Edited`; "Show original" reads `correction.fileValues`
  (`null` when the file's row was unreadable), `correction.fileError` and `rawData`.
- ERROR rows can be corrected as well and become importable; an unreadable one is in the account's
  currency. SKIPPED rows cannot. A changed description has at most 500 characters; the file's own
  may be longer and stays valid unchanged. Values the ledger refuses are a 422 whose `detail` is
  the reason: keep the sheet open and show it.
- A 412 reloads the batch and its rows. The sheet stays open, says that the import changed, and the
  member saves again. The fields the member edited keep their input; the others show the row's new
  values, so a correction made elsewhere is not undone unseen. Amount and direction count as one
  field. While the row cannot be reloaded, saving again is another 412.

**Undo for the member.** "Edited" rows can be reset ("Use the file's value"):
`DELETE …/rows/{rowNumber}/correction` + `If-Match`, same answer. An ERROR row is then an error again.

#### Differences from Figma for correcting a row

Figma draws ⋯ and "Edited · Show original" in the review, but not the sheet behind them (#854,
[captures](../evidence/854-check/README.md)).

| Figma | App | Why |
|---|---|---|
| No ⋯ on error rows | ⋯ on error rows too, not on skipped ones | error rows can be corrected (#698, PO 2026-12-25) |
| Sheet not drawn | Bottom sheet on a phone, dialog of at most 480 px on the web | the app's pattern for short forms |
| Sheet not drawn | "Money out" / "Money in" beside an amount without a sign | the number keyboard of the iPhone has no minus key |
| Sheet not drawn | The server's reason stands under a translated sentence, in English | the API has no translated reason, as for error rows |
| Sheet not drawn | "Use the file's value" in "Show original" and in the correction sheet | the reset is found from both ways in |
| Sheet not drawn | While amounts are hidden, the row's file cells are hidden as well; the amount field shows its value | the cells can hold amounts; a value cannot be corrected unseen |

### Step 3 v2: done

Per file: "{imported} transactions imported into {account}" (or "{n} positions recorded").
Under the summaries, one line per new data check ([S15](data-checks.md)), for example "2
positions have no cost basis" → "Fix". The units check card appears on [S11](investments.md)
after a holdings import.

### Design decisions (vs. the getquin example)

| getquin | TrackMyWealth | Why |
|---|---|---|
| "Use getquin AI as fallback" (LLM reads the file) | Choose format → column mapping, server-side only | PO 2026-11-22; privacy; deterministic and testable |
| Monthly token counter | none | no LLM |
| Editable rows without duplicate marks | count tiles, duplicate hint, include switch, re-check after edits | PO rule: the duplicate check always runs |
| A file list with "Analyzing…" and no account shown | each file names its institution and account before review | the member must see where the rows go |
| Long raw file names as titles | file name + recognised institution · account | readable |

### Differences from Figma after #833

#833 aligned M32–M34, W17 and W17b with Figma
([comparisons](../evidence/833-web-check/README.md)). These gaps remain. Each waits for the
function named in the right column.

| Frames | Figma | App | Waits for |
|---|---|---|---|
| W17, W17b | "Data checks" button in the header | not shown | #689 / #699 (S15 data checks) |
| M34, W17 | "Trades" table | not shown, cash bookings only | #274 |
| W17b | Info box "PDF files cannot be mapped here. Report an unknown PDF format…" | not shown | FR-NAV-11 (format report) |
| M33, W17b | Bank logo in "Save as format for" | name only | logos in the institution catalogue |
| W17, W17b | Member name and e-mail at the foot of the sidebar | not shown | #760 |

The accepted differences in the table [Differences from Figma](#differences-from-figma) above
(filter chips, × on every width, screen title above the review, "Back to files" on a phone) still
apply.

### Acceptance checks (version 2)

- Given three files (one CSV that is recognised, one unknown CSV, one scanned PDF), the cards
  show Recognised, Needs format and Error. The recognised file can be reviewed and committed
  while the others are pending.
- Given an unknown CSV, the member maps the booking date, amount and description, the
  preview shows the server's counts, and "Save and read file" leads to the review.
- Given a corrected row that now equals a booked transaction, it turns into a duplicate,
  switched off.
- No screen offers an AI or LLM option.
