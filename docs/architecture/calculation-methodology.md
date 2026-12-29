# TrackMyWealth — Calculation Methodology

This document is the authoritative answer to "how is this actually computed" for every
calculation-adjacent rule in the platform (NFR-CALC-003, specification section 46) — never to be
reverse-engineered from the implementation. **US-27-02** is the story that completes it: all eleven
items in section 46 (net worth, TWR, MWR, Modified Dietz, savings rate, cost basis, realised gain,
FX conversion, position valuation, currency attribution, reconciliation difference), each with
inputs, edge-case treatment, and a worked example matching its golden-dataset fixture (EPIC 27).

This file is seeded ahead of that story by **US-06-03** with the one methodology EPIC 06 already
has the machinery to state precisely: the FX conversion date convention (FR-CUR-011). The other ten
rows are `docs/user-stories/EPIC-27-calculation-verification.md`'s to fill in, each with its
golden-dataset fixture. The transaction ledger (EPIC 07) and a first net-worth read exist now;
positions (EPIC 15) and performance (EPIC 16) do not yet, and their sections wait for that code.

## FX conversion date convention (US-06-03, FR-CUR-011)

Every cross-currency figure needs an FX rate, and every FX rate is dated (`fx_rate.rate_date`,
`FxRateService`, US-06-01/US-06-02). Mixing date conventions silently — using today's rate for a
transaction from three months ago, or a transaction's rate for today's position value — is a common
source of "why doesn't this number match what I calculated by hand," per the story's own framing.
The convention is not "use the newest rate" or "use one rate per report"; it is: **the rate date
follows the figure's class**, one of exactly three:

| Figure class | Rate date used | Examples |
|---|---|---|
| **Realised flow** | The transaction's own booking/value date | A dividend received, a realised gain from a sale, any cash-flow-reporting figure |
| **Current balance / holding** | The valuation date (today, or the report's as-of date) | An account balance, a position's current market value |
| **Period-end / closing figure** | The period's closing date | A month-end net-worth figure, any historical point-in-time snapshot |

The acquisition date of a position is never the right answer for the second or third row — a
USD position bought two years ago and still held today is valued at **today's** (or the report
date's) rate, not the rate on the day it was purchased. That distinction is the specific mistake
this convention exists to prevent.

### Mechanism

All three rows resolve to the same underlying call: `FxRateService.getRate` /
`FxRateService.getConversionRate` (US-06-01/US-06-02), given the currency pair and **the date the
figure's class says to use** — never a date chosen ad hoc by the calling code. That call already
guarantees, independently of which figure class is asking:

- **Direct pair preferred, chaining only as a documented fallback** (FR-CUR-010, US-06-02): the
  direct `baseCurrency`/`quoteCurrency` rate is used whenever one is stored; only when none exists
  at all does resolution fall back to chaining through USD, this codebase's documented common
  intermediate.
- **Carry-forward on gaps** (FR-CUR-012, US-06-01): if no rate is stored for the exact date asked
  for (a weekend, a holiday, a provider outage), the most recent prior rate is used and the result
  is marked `carriedForward` — visible on inspection, never silently presented as an exact rate for
  that date (PR-011).
- **Refusal, never a silent default to 1.0** (PR-011): if no rate exists at all, on or before the
  requested date, directly or via the chain, the caller gets a 404, not a fabricated figure.

This means the date convention below is purely about **which date to pass in** — every other
correctness guarantee (which pair, which fallback, how staleness is marked) already lives in
`FxRateService` and does not need restating per figure class.

### Rounding

Per NFR-CALC-007 (documented in full here once US-27-02 covers every calculation; stated here for
the one calculation this section owns): the converted money amount is rounded **HALF_UP to 4
decimal places** — matching this codebase's `NUMERIC(20,4)` money-storage convention — applied once,
at the point the figure is converted, never accumulated through intermediate steps. `FxRateService`
implements this in `convert()`; the rate itself is kept at full precision (`fx_rate.rate`'s
`NUMERIC(20,10)`) throughout resolution, including through a chained conversion's two legs.

### Worked examples

**Realised flow** — a CHF-reporting user receives a USD 500.00 dividend, booked 2026-03-14 (a
Saturday; no rate published that day, so `FxRateService` carries forward Friday 2026-03-13's rate
of 0.8910):

```
getConversionRate("USD", "CHF", 2026-03-14, source)
  -> rate = 0.8910000000, direct = true, carriedForward = true (rate dated 2026-03-13)
convert(500.00, "USD", "CHF", 2026-03-14, source)
  -> 500.00 * 0.8910000000 = 445.5000
```

The cash-flow report shows CHF 445.5000, marked as carried-forward — never re-derived later using
today's rate, since the flow is dated to when it was actually received, not to when it's later
displayed.

**Current holding** — the same USD position is still held on 2026-09-16 (the report's as-of date),
by which point USD/CHF has moved to 0.8850 (an exact rate for that date):

```
getConversionRate("USD", "CHF", 2026-09-16, source)
  -> rate = 0.8850000000, direct = true, carriedForward = false
```

The position's current value uses **this** rate — dated to today, not to 2026-03-14 (when the
dividend happened to be booked) and not to whatever date the position was originally acquired.

**Period-end / closing figure** — a net-worth figure for the close of August 2026 uses the rate
dated 2026-08-31 (the period's own closing date), consistently for every account balance rolled
into that figure, regardless of which date each account's data happens to have last been reconciled
or updated. Two accounts contributing to the same August closing figure must never end up converted
at two different dates' rates.

### What this section deliberately does not cover yet

`Transaction` (EPIC 07), `Position` (EPIC 15) and the net-worth/snapshot machinery (EPIC 11/25) do
not exist in code yet — this section documents the *rule* those future call sites must follow, not
an API surface for them, since designing that surface now would be guessing at shapes those stories
haven't defined. When each of those epics lands, its own service is expected to call
`FxRateService` with the date this convention specifies, not to reopen the question of which date
to use.

## Ledger sign convention and credit-card balance (US-09-01, FR-CC-001/003)

Seeded by **US-09-01**, the first story to compute a figure from `transaction`. The full net-worth
methodology remains **US-11-01**/**US-27-02**'s to write; this section states only what the ledger
itself already fixes, so the stories that follow don't each re-decide it.

**`transaction.amount` is cash-direction signed, and stored exactly as sent.** Money leaving an
account is negative, money entering it is positive. For a `CREDIT_CARD` account a purchase is
therefore negative (it increases what is owed) and a settlement or refund is positive. The API does
not flip a sign on the caller's behalf: `POST /api/v1/accounts/{id}/transactions` rejects a
non-negative `CREDIT_CARD_PURCHASE` (HTTP 422) rather than negating it.

**A card's balance is the negated sum of its ledger rows booked on or before the as-of date**,
expressed as a positive "amount owed" with `nature = LIABILITY`:

| Ledger rows on the card | `sum(amount)` | Balance (`value`) |
|---|---|---|
| purchase −85.00 | −85.00 | **85.00** owed |
| purchases −85.00, −15.50 | −100.50 | **100.50** owed |
| purchase −50.00, then +50.00 settlement | 0.00 | **0.00** (known zero) |
| no rows | — | **0.00** (known zero) |

Three rules are load-bearing and each has a test in `TransactionControllerTest`:

- **A void pair counts as zero, on every date.** A void leaves the original in the ledger and adds
  a reversing row of the opposite sign (FR-LIF-002, "both records remain"), dated to the void. A
  correction (US-07-06) or a restore (US-07-07) re-enters the transaction on the original booking
  date, so summing the pair would count it twice between the booking and the void. The balance
  therefore leaves the original and its reversal out together (restated history); dropping only
  `voided_at IS NOT NULL` rows would count the reversal alone. A voided row is still *shown* as
  voided (FR-LIF-003), and an account whose rows are all voided reads a measured zero (`LEDGER`).
- **An empty ledger is a known zero, flagged as assumed.** A card with no rows owes exactly 0 and
  does not make an aggregate incomplete - but its `valueBasis` is `LEDGER_EMPTY`, not `LEDGER`, so
  a client can tell an assumed zero from a measured one. A card that already carried debt when
  tracking began reads 0 until that debt is recorded as its opening balance (see *Opening
  balances* below).
- **Future-dated rows wait.** A row booked after the as-of date does not count until that date,
  matching the valuation-date convention above.

**"Today" is the business date, not the server's.** The as-of date for every date-filtered read is
`BusinessDateService.today()`: the current date in `app.business-zone` (default `Europe/Zurich`),
never the JVM's default zone. The container runs in UTC, so between local midnight and 01:00/02:00
the server's date is still yesterday's; a purchase a user books with their own local date would be
"future-dated" and missing from the balance until the server caught up. Code that needs today's
date for a valuation or ledger read uses `BusinessDateService`, not `LocalDate.now()`.

**Where a figure came from (`AccountValuation.valueBasis`).** A known value is not necessarily an
exact one:

| `valueBasis` | Source | Exact? |
|---|---|---|
| `LEDGER` | negated sum of the card's ledger rows | yes |
| `LEDGER_FROM_OPENING_BALANCE` | opening balance plus the ledger after the opening date (US-25-04) | yes |
| `MANUAL_VALUATION` | latest manual valuation on or before the as-of date (`CUSTOM_ASSET`) | yes, as recorded |
| `LATEST_SNAPSHOT` | newest snapshot balance on or before the as-of date, the opening balance included, for an account without a ledger; for an account holding positions, cash plus all reported holding values from the latest holdings snapshot | yes, as reported on that date |
| `LEDGER_EMPTY` | card with no rows yet - assumed 0 | **no** - approximation |
| `ORIGINAL_PRINCIPAL` | a loan's/mortgage's *original* principal, not its outstanding balance (no repayment recorded on it yet) | **no** - approximation |
| `LEDGER_FROM_STATEMENT_BALANCE` | a loan's/mortgage's newest statement balance (snapshot) on or before the as-of date, adjusted by its ledger after that date (US-07-21) | yes |
| `ORIGINAL_PRINCIPAL_LESS_REPAYMENTS` | a loan's/mortgage's original principal less the principal repaid on its ledger by the as-of date (US-10-02); repayments from before tracking began are missing | **no** - approximation |

For accounts that hold positions, a newer cash-only snapshot does not replace the holdings
statement. The latest holdings snapshot needs observed cash. The snapshot keeps every other cash
balance in its reported currency. A statement that reports cash lists every currency the depot
holds, so a snapshot with foreign cash but no own-currency balance holds 0 in the account
currency. A snapshot without any cash, a missing reported holding value, an ambiguous historical
cash source, or a missing FX rate leaves the account value unknown (FR-PERF-018).

Cash and reported holding values convert directly from their reported currency to the requested
currency at the valuation date (#614). Each history point uses its own date. The positions endpoint
uses today's rate in the account currency. Prices and quantities still come from the statement,
so a stale statement or a stale rate marks the valuation stale. A valuation from multiple reported
currencies has no single conversion rate to display.

`valueBasis` is `null` when `valueKnown` is `false`. `AccountValuation.valueSourceDate` is the date
of the observation a `LATEST_SNAPSHOT`, `MANUAL_VALUATION` or `LEDGER_FROM_STATEMENT_BALANCE`
figure rests on (the snapshot, the valuation, the loan statement), so a client can show how old it
is; it is `null` for a figure derived from the ledger alone (`LEDGER`,
`LEDGER_FROM_OPENING_BALANCE`) or the loan terms.

**When a value is out of date (`valueSourceStale`, value status `STALE`).** A value is stale when
it was last confirmed longer than `app.valuation.snapshot-stale-after` (default `P45D`) before the
valuation date (#380). A snapshot or manual valuation is confirmed by its own date only. A loan
statement (`LEDGER_FROM_STATEMENT_BALANCE`, #445) is confirmed by the newer of its date and the
latest *payment* on the loan after it, up to the valuation date: an instalment's principal on the
loan (`DEBT_REPAYMENT`, positive) or a loan payment's interest on the paying account (an `EXPENSE`
naming the loan, not an internal transfer), neither voided nor a reversal. Interest or fees
charged onto the loan and reconciliation adjustments are not payments and confirm nothing. So a
yearly mortgage statement stays current while instalments or interest payments are booked, and
goes stale once they stop. For a stale loan, `valueSourceDate` is still the statement's date - it
says what the figure rests on, not when it was last confirmed. A figure derived from the ledger
alone or from the loan terms never goes stale this way.

The positions of a holdings statement follow the same rule and the same setting (#872): both
positions endpoints report them as `STALE` from the day the account's value is. A security held in
several accounts takes the worst status, so one outdated statement is enough, and the allocation
takes the worst status of the positions in its shares. A position without a known value stays
`UNKNOWN`, however old its statement is.

`NetWorthResponse.approximate` is `true` when any included account has an approximate basis. It
is independent of `complete`: an approximate account is still *known* (counted in the totals), but
the figure must not be presented as exact.

**Recording is idempotent on request.** `POST .../transactions` accepts an optional `externalId`
(a client-generated key, stored in `transaction.external_id` with source `MANUAL`, unique per
account by `uq_transaction_external_id`). A retry carrying the same key returns the originally
recorded row (same 201 and body) instead of appending a second one; the same key with a different
type, date, amount or currency is a 409. The ledger is append-only, so without this a client that
lost a response and retried would double the debt with no way to undo it until the void path
(US-07-02) exists. Two requests racing on one new key hit the unique index and one gets a 409 to
retry.

**Listing is paged.** `GET .../transactions` returns a Spring Data page (`content`,
`totalElements`, ...), default 50 per page and never more than 200. Its order is fixed - newest
booking first, `created_at` then `id` as tie-breakers - and a client-supplied `sort` is ignored, so
paging is stable and cannot order by an unindexed or non-existent column.

**The balance sums `amount` regardless of a row's `currency`.** That is sound only while every
row on a card is in the account's own currency, which the write path enforces. US-09-04 adds
foreign-currency rows (amount in the original currency); at that point the balance must sum the
account-currency figure instead, or it would silently mix currencies.

**Net worth (partial, until US-11-01)** is `Σ value(ASSET) − Σ value(LIABILITY)` over every active
account of the caller's workspace - every member sees the same figure (US-03-06). US-06-05 makes the workspace's
`workspace.currency` the default display currency for this workspace-level figure; a read may
override it with `currency=...`. Each account's foreign currency is converted at the valuation
date's rate, resolved once per native currency per request. The member's
`app_user.reporting_currency` remains only a client-side personal preference for choosing an
ad-hoc display currency; the server no longer uses it as the workspace-total default. Each
account's sign comes from its `nature` (the DB-generated column), never from application-side
`account_type` logic. Accounts with no resolvable value (types with no value source yet) are listed but excluded from the totals and
flagged (`complete = false`) rather than counted as zero.

## Opening balances (US-25-04, FR-REC-007)

An account whose transaction history starts later than the account itself has no known value
from its ledger alone. A member records a dated **opening balance** for it
(`POST/PUT/DELETE /api/v1/accounts/{id}/opening-balance`), stored as the account's one
`account_snapshot` with `is_opening_balance` (V58). It is the *"ledger from opening balance"* value
source of `AccountValuationService` (`valueBasis = LEDGER_FROM_OPENING_BALANCE`):

```
value(D) = opening balance + Σ amount of live ledger rows with  opening date < booking_date ≤ D
```

- **The opening date's own rows are contained in the balance.** The balance is the account's
  balance at the *end* of the opening date, as a statement prints it, so a row booked on that date
  is not added again. Only rows booked later are - and a reconciliation adjustment on that date
  booked after the opening balance was last stated (see *Reconciliation* below).
- **Before the opening date the value is unknown, not zero** (PR-011): `valueKnown = false` for any
  read with `asOf` earlier than the opening date (`GET .../balance?asOf=`).
- **"Today" is the server's business date** (`app.business-zone`), so a client asks for the
  current balance by omitting `asOf`, never by sending its own local date.
- **Rows before the opening date are left out.** They predate the starting point. Recording an
  opening balance after existing live rows is refused (409 `OPENING_BALANCE_AFTER_FIRST_TRANSACTION`,
  with their count and earliest booking date) unless the member confirms
  `acknowledgeEarlierTransactions`. While such rows exist, the account, its valuation and the
  net-worth and institution-summary headlines carry `TRANSACTIONS_BEFORE_OPENING_BALANCE`
  (FR-CON-007) - never a silent double count. The warning travels with the figure it qualifies;
  the rows' count and dates come with the 409. The acknowledgement is not stored: every replace is checked again.
- **Removed rows don't count**, as everywhere: a soft-deleted row is gone, and a void pair nets to
  zero on every date (see above), wherever its two rows fall relative to the opening date.
- **Sign.** The balance follows the snapshot convention: a liability's is the positive amount
  owed. The ledger is cash-direction signed, so for `nature = LIABILITY` the ledger sum is
  subtracted (a card purchase of −100.00 on top of 500.00 owed makes 600.00 owed). Read from
  `nature`, never from `account_type`.
- **Currency.** The account's own currency - a credit card's `billing_currency`, which its ledger
  is summed in. Any other currency is refused (422); a conversion is not an opening balance.

| Worked example (CHF cash account) | |
|---|---|
| Opening balance 2024-10-01 | 10,000.00 |
| Row on 2024-10-01 | −50.00 (contained, not added) |
| Rows after 2024-10-01 | −1,000.00, −300.00, +65.45 = −1,234.55 |
| Value today | **8,765.45** (`LEDGER_FROM_OPENING_BALANCE`) |
| Value as of 2024-09-30 | unknown |

Which accounts use it is decided by capability flags (DM-17), never by type:

| Account | With an opening balance |
|---|---|
| `has_amortisation` (loan, mortgage) or `manual_valuation` (custom asset) | refused, 422 `OPENING_BALANCE_NOT_APPLICABLE`: they have their own value source |
| `holds_positions` (depot, mandate, crypto, a pension holding funds) | stored for reconciliation and warnings; account value comes from the latest holdings statement when complete (#586) |
| `has_statement_cycle` (credit card) | replaces the card's ledger-only source (`LEDGER`/`LEDGER_EMPTY`) |
| `has_transactions = false` (vested benefits) | no ledger to add: the account is valued from its latest snapshot on or before the as-of date (`LATEST_SNAPSHOT`), the opening balance being one of them. A newer snapshot supersedes it rather than the opening balance standing forever, and an older regular snapshot still values the account before the opening date: without a ledger the opening balance is no cut-off (#241 review) |
| everything else (cash, savings, pension) | the source above; without ledger rows after the opening date the value is the opening balance itself |

A transaction recorded later with a booking date before the opening balance is left out of the
value like any earlier row. It carries `BOOKED_BEFORE_OPENING_BALANCE` in its own `warnings`
(`TransactionResponse`), so the member sees at once that it does not count, and the account carries
`TRANSACTIONS_BEFORE_OPENING_BALANCE`.

## Cash reconciliation (US-25-02, FR-REC-002/003/005)

Reconciliation compares the newest observed account snapshot with the independently derived ledger
state on that snapshot date. It is synchronous with source writes, not a nightly estimate: recording
or replacing a snapshot, changing the opening balance, or changing a ledger row dated on or before
the newest snapshot re-evaluates the comparison in the same transaction.

For this cash-only slice:

```
derived(D)    = opening balance + signed live ledger after opening through D
difference(D) = snapshot balance - derived(D)
```

The opening-date and liability-sign conventions are exactly those in *Opening balances* above.
Holding accounts are excluded until EPIC 15 can derive positions. A transaction-backed account with
no opening balance at or before the snapshot is `NOT_RECONCILABLE / NO_OPENING_BALANCE`, never
assumed to have started at zero.

State is reproducible from source data:

- non-zero difference: one `OPEN` account-level `reconciliation_result` for the snapshot;
- exact agreement: no result row is needed, or an existing `OPEN` row becomes `RESOLVED`. The
  resolved row keeps the difference and cause it had, so the history shows what was resolved;
- a newer snapshot makes older `OPEN` results `SUPERSEDED`;
- a member decision (US-25-03) covers one exact amount: `ACCEPTED` books a visible
  `VALUATION_ADJUSTMENT` row for the missing ledger amount and stands while the account agrees;
  `DISMISSED` stands while the difference is the amount dismissed. When a later change overtakes
  the decision, the engine withdraws the adjusting row and re-evaluates (`RESOLVED` on agreement,
  else `OPEN` with the real difference). When the comparison basis is lost (no opening balance,
  no longer cash scope), a decision on the newest snapshot is `SUPERSEDED` and its adjusting row
  withdrawn. A newer snapshot finalizes decisions on older ones like a closed period: they are no
  longer reopened, their adjusting rows keep counting, and corrections go into the newest
  comparison as new visible entries;
- account reads expose `NEVER`, `RECONCILED` (also for an accepted difference),
  `OPEN_DIFFERENCE`, `DISMISSED_DIFFERENCE`, or `NOT_RECONCILABLE`, with the comparison date and
  any difference; the reconciliation history endpoint lists every comparison.

An open difference adds `OPEN_RECONCILIATION_DIFFERENCE` to the account's data-quality warnings,
which means the existing valuation aggregation also surfaces it at institution and net-worth
headlines (FR-CON-007 / PR-011). A dismissed one does not: it is documented.

A reconciliation adjustment counts in every balance (it is why an accepted account agrees), but in
no cash-flow figure: it corrects a balance, it is neither income nor spending, and `CashFlowService`
sums named types only. A row is one through `transaction.reconciliation_result_id` (V63), not
through its `VALUATION_ADJUSTMENT` type alone. One dated on the opening-balance date counts if it
was booked after the opening balance was last stated (`updated_at`, else `created_at`; both from
the database's clock, as the row's own `created_at` is, so no clock skew can reorder them): it then
corrects a provider figure observed against that balance, which does not contain it. An opening
balance stated later - moved onto that date, or entered again - is the member's newer figure and
already contains the correction, so the row no longer counts there; counting it would count it
twice. If that leaves the newest snapshot's accepted result agreeing without its row, the engine
treats the acceptance as overtaken: it withdraws the row and the result ends `RESOLVED`. It never
counts as a duplicate entry in the probable-cause classification below.

### Probable-cause classification

Classification is deliberately best-effort and never changes the figures. It reasons about ledger
rows, so it first turns the balance difference into the **missing ledger amount** - the signed row
whose booking would close the gap: the difference itself on an asset, its negation on a liability
(where `derived = opening - ledger`, so a card statement owing 15.00 more than derived is a missing
-15.00 row). Within the period since the previous snapshot (or the opening balance for the first
one), evidence is evaluated in this order:

1. `MISSING_TRANSACTION` (#230): an import of the account holds a row of exactly the missing amount,
   in the account's currency and booked in the period, that did not reach the ledger - its batch
   was discarded, it is an error row with a readable amount, or it was left out of a committed
   batch (a duplicate not forced in, or a row the member excluded) - and the ledger holds no live
   row of that date, amount and currency anyway (read as the import's duplicate rule reads it). A
   discarded file that was uploaded again and committed, or a duplicate left out because the ledger
   had it, is therefore no evidence. The import is the evidence; without one, no missing bank row
   is inferred. It comes first because it names a concrete row of the bank's file.
2. `DUPLICATE_ENTRY`: a live row whose account-currency amount equals the opposite of the missing
   amount (the row counted once too often) has another live row with the same booking date and
   original amount/currency. The description is not compared (US-07-17, as in the import's
   duplicate rule): two export formats of one account word the same booking differently. Two real
   bookings of equal date and amount meet this too, so it yields to the import evidence above.
3. `FX_ROUNDING`: the absolute missing amount is at most 0.05 and the period contains a converted
   ledger row.
4. `UNRECORDED_FEE`: the missing amount is a debit of at most 50.00 with at most two decimals
   (1.12, 33.20, 40.00, ...), in the account's own currency whatever that currency is - the
   currency both the snapshot and the derived ledger are expressed in.
5. Otherwise `UNKNOWN`.

## Card settlement matching and spending (US-09-02, FR-CC-004/005/007, FR-CF-001/004/005)

The single most important correctness rule for cards: a purchase counts as spending **once**, when
it is made - never again when the statement is paid. The monthly payment out of the current account
is an internal transfer (DM-05), not a second expense.

**What is matched.** For a card with a `settlement_source_account_id`, a *payment* is a negative,
non-voided `WITHDRAWAL` or `SETTLEMENT` row on that account and a *card credit* is a positive,
non-voided `SETTLEMENT` row on the card. Both must be in the card's currency (cross-currency is
US-09-04). They pair when the amounts are exactly equal and the booking dates are at most 5 days
apart.

| Situation | Outcome |
|---|---|
| exactly one credit fits the payment, and the payment is that credit's only fit | applied automatically (`CONFIRMED`, decided by the system): both legs flagged `is_internal_transfer`, each pointing at the other's account |
| several payments/credits fit each other (identical amounts) | every pair only `PROPOSED` - never applied on a guess |
| payment with no card credit, equal to the card's balance on the payment date | `PROPOSED` as `BALANCE_EQUALS_PAYMENT` - only one leg is recorded yet (FR-CF-005); never auto-applied, since an ordinary debit can equal the balance by coincidence |
| payment equal to neither | ordinary spending |

**Cost.** A write costs a handful of queries however long the ledger is. Pairing looks only at the
card's few unmatched credits, each fetching just the payments of the same amount within the window;
the one-sided check is one query that compares balances inside the database, and for a write covers
only payments the new row can affect (booked within the window before it, or after it). Only an
on-demand run, a newly set settlement source or an undone match scans the full history. A test
counts the SQL statements of a write with 10 versus 410 historic withdrawals and requires them not
to grow.

A `PROPOSED` one-sided match that is later completed by its card credit becomes the pair
(`LEG_PAIR`) in place. Confirming a proposal rejects any competing proposal for the same payment or
credit. Matching never re-types a leg (`transaction_type` is frozen by the ledger trigger) - it only
sets the two mutable link columns, so undoing a match is clearing them.

**Decisions are sticky.** A `REJECTED` match is final: the same pair (or a payment whose one-sided
proposal was rejected) is never proposed again, and matching can be re-run any number of times
without adding anything. Rejecting a payment *as a settlement* (its one-sided candidate) also stops
the system from later applying it to a credit of its own accord: a credit of the same amount that
arrives afterwards is only *proposed* against it, for the member to decide. Rejecting a `CONFIRMED` match reverts both legs to ordinary transactions
and re-runs matching, since a freed credit may now fit a different payment. Deciding a match needs
`EDIT` on **both** accounts; a caller without it sees the match as nonexistent. The work queue
(`GET /settlement-matches`, newest first, at most 200) and `POST .../settlement-matches/run` return
only matches whose card *and* payment account the caller may edit - the filter is part of the query,
so another member's matches cannot crowd the caller's own out of the page, and a card's earlier
settlement source is never revealed through its current one. Ties on `created_at` (one run's
proposals share it) are ordered by `id`.

**Concurrency.** Everything that applies or decides a match for a card first takes that card's
account row lock (`SettlementDetectionService#lockCard`), so two writes racing on a card, or two
members confirming competing proposals, queue instead of proposing the same pair twice or
deadlocking. Taking it *after* inserting a ledger row is safe because Hibernate emits `FOR NO KEY
UPDATE` for a pessimistic write on PostgreSQL, which - unlike `FOR UPDATE` - does not conflict with
the `FOR KEY SHARE` the insert takes on the card row through its foreign key; a test races writers on
one card and its source account to guard that.

**Monthly spending (partial, until EPIC 10)** - `GET /api/v1/cash-flow?month=yyyy-MM`:

- **Spending** is `CREDIT_CARD_PURCHASE` and `WITHDRAWAL` rows, summed per currency by **booking
  date** (FR-CC-009) - so August purchases stay in August whenever the statement is paid. It leaves
  out `SETTLEMENT` rows (never spending, matched or not), any row flagged an internal transfer, and
  any payment awaiting a decision.
- **`pendingReview`** reports that awaiting-a-decision amount (a `PROPOSED` payment, or an
  unmatched `SETTLEMENT`-typed debit) - neither counted as spending nor silently dropped - and
  `complete` is `false` while it is non-empty, because `spending` may then be missing a payment that
  turns out to be a real expense (PR-011, the story's data-quality rule).
- Like the balance, it sums signed amounts including voided rows, so a void's reversing row nets
  against its original. A voided payment is therefore never "awaiting a decision" - a proposal on a
  row voided since is moot, and a voided payment stays in the sum where its reversing row cancels it
  (excluding the original while counting the reversal would understate spending by the payment).
  Confirming a proposal on a voided payment or credit is a 409. Every account of the caller's
  workspace contributes (US-03-06). Without a
  `currency` query parameter, the response remains grouped in the transactions' original
  currencies. With `currency=...`, each contributing amount is converted using its own booking
  date (the realised-flow rule above) before aggregation. For performance, rows are first grouped
  in PostgreSQL by booking date and source currency, and one FX lookup is reused per
  date/currency pair for the request; stored transaction amount and currency are never rewritten.
  A converted figure combines up to a month of daily rates, so it carries no single rate or rate
  date, only `conversionRateCarriedForward`/`conversionRateStale` when any day's rate has that mark
  (decision on #224). When any contributing day has no rate, the figure is unknown
  (`valueKnown = false`, `amount = null`, never zero) and `complete` is `false`, as an unknown
  account value makes net worth incomplete (PR-011); the other figures are still returned.

**Worked example (golden case V-13).** Purchases of CHF 700 (10 Aug) and CHF 500 (28 Aug) on the
card; on 3 Sep CHF 1,200 leaves the current account and a CHF 1,200 credit is booked on the card.

| | Aug spending | Sep spending | Card balance |
|---|---|---|---|
| CHF 1,200 payment matched | 1,200 | **0** | 0 |
| no settlement source (control) | 1,200 | 1,200 (double count) | 0 |


## Loan repayments with unknown interest/principal split (US-10-02, #328)

A repayment with `splitSource=UNKNOWN` has no trustworthy principal amount. Its incoming
`DEBT_REPAYMENT` ledger entry is retained for traceability but **must not** be deducted in full
from the loan's original principal when reporting net worth. The loan's value is therefore
`valueKnown=false` from the first unresolved payment's booking date until that payment has
been removed or replaced by a split with known principal. This fail-closed treatment avoids
presenting a fictional all-principal repayment as exact financial data. Earlier as-of valuations
remain available. Net worth leaves the loan out of its totals and reports `complete=false` until
then, like any other unknown value (PR-011). Subsequent automatic interest estimates must not use
the untrusted ledger balance while an unresolved earlier payment remains.

For cash flow, an UNKNOWN repayment is pending review: use the positive loan leg when it is
readable, otherwise the negative paying-account leg when that is readable. Count the payment
exactly once if both accounts are readable, and do not disclose account information from a
paying account for which the member lacks transaction-level READ. The repayments list omits such
payment groups rather than exposing partial transaction data, and the loan's own ledger leg carries
no description or notes from the paying account - only the amount, date and the paying account's
id, which cash flow and removal need.

**Estimated interest.** Without a stated split or a schedule entry for the payment's month, the
interest is a month's interest on what is still owed: `outstanding × interest_rate_percent / 100 /
12`, rounded half up to the currency's minor unit and capped at the payment. What is still owed is
the lower of two figures that can each only overstate it: the original principal less the
principal repaid on the loan's ledger (missing repayments from before tracking began), and the
`remaining_balance` of the latest schedule entry due before the payment's month (missing the
repayments since). While an earlier payment's split is unknown, the ledger figure is untrusted and
the split stays unknown too.

**Removed payments.** Removing any row of a payment removes all of them; `GET .../repayments` then
leaves the payment out. Its `loan_payment` record stays (V87) and keeps its `externalId`: a retry
with that key is a 409, as for a removed transaction - restore the payment, or record it again
under a new key.

A payment's interest row is an `EXPENSE` naming the loan as counterparty and is never an internal
transfer; that shape is what identifies it. A card payment confirmed as a settlement also names an
account (the card) but is always an internal transfer, so it stays an ordinary, correctable
expense, and card settlement matching never takes a loan's interest as a card payment.

## Positions per security and allocation (US-15-13, #696)

A security held in several accounts is one position: its units, and its value in the display currency
at today's rates, are summed over each account's newest holdings statement. One unknown value makes
the total unknown, never a partial sum (FR-PERF-018).

**Cost and gain.** A cost is known in the currency of the cost basis and, where it is recorded, in
the account's currency at the purchase-date rates (#527). The total uses a currency that every
account's cost is known in: the display currency first, else the first account's own, else that of
the cost basis. The gain is the value in that currency minus the cost. Without a common currency
there is neither; a cost is never converted at today's rate. Example: 1'000 CHF in one depot and
800 EUR in another give a total value, but no total cost or gain.

**Shares** are in percent with two decimals. Each is rounded down, then the leftover hundredths go
to the largest remainders, so they add up to exactly 100.00: three equal positions are 33.34, 33.33
and 33.33. A position without a known value takes no part.

**Allocation.** A security counts towards its asset classes by their weights in force; what the
weights lack to 1 is `UNKNOWN` (US-17-02), and weights that round to more than 1 are scaled down.
Currency is the denomination currency. Region is a fixed grouping of the security's country, and
`UNKNOWN` for every fund and ETF. Cash is not included.

## Period return (US-11-07, #607)

The history responses (`GET /api/v1/net-worth/history`, `GET /api/v1/portfolios/{id}/history`)
carry two percentages in `change` and in each `sections[].change`:

- `percent` is the **wealth change**, `amount / |value at from|` (#477). Net saving and accounts
  that start being tracked count as growth here. It stays in the API but the app does not show it.
- `returnPercent` is the **period return**. It never counts external flows, or the first balance of
  an account that starts being tracked, as gain. `returnFrom` is the date it is measured from.

The method is **Modified Dietz**, an interim method until US-16-02's time-weighted return
provides daily valuations (ADR 0009). The API fields stay the same when the method is replaced.

```
R = (V_end − V_start − ΣCF) / (V_start + Σ w_i · CF_i)      w_i = (T − t_i) / T
```

`T` is the number of days from `returnFrom` to today, and `t_i` the number of days from `returnFrom`
to flow `i`. A flow on the first day has the full weight 1, a flow today has weight 0. The result
is in percent, rounded half up to two decimals.

**Tracking start.** An account's tracked history begins on the first day its value rests on a
recorded balance. Which source applies follows the same capability flags as the account's value
(`AccountValuationService`, see *Opening balances* above):

| Account | Tracking start |
|---|---|
| `manual_valuation` (custom asset) | first manual valuation |
| `has_amortisation` (loan, mortgage) with an original principal | its inception (opening date, creation or first evidence, whichever is earliest), or an earlier statement balance |
| `has_amortisation` without one | first snapshot with a balance |
| `holds_positions` (depot, mandate, crypto) | first holdings statement |
| `has_transactions = false` (vested benefits) | first snapshot with a balance |
| any other ledger with an opening balance | the opening balance date |
| `has_statement_cycle` (credit card) without an opening balance | its inception: its value is 0 plus its ledger from day one (PO, 2026-11-20) |
| any other ledger without an opening balance | none: its value is unknown, so it is not part of the return |

A booking without a known balance does not start the tracking, and neither does the opening
date (#585) on its own: the opening date is a member statement, not a balance. A member who knows
an account started at zero records an opening balance of 0 on that day. No balance is imputed
between an opening date and the first known balance.

**Return start.** `returnFrom` is the period start, or the scope's earliest tracked day when that
is later. For a portfolio, an account counts from the later of its tracking start and the day it
joined the portfolio. `returnFrom` is null when nothing in the scope is tracked during the period.

**Values.** `V_start` is the sum of the scope's tracked accounts on `returnFrom`; `V_end` is the
sum today. Liabilities count negative, as in net worth. Each value is the end-of-day value, so it
already contains that day's bookings.

**Flows (`CF`).** Every flow is in the response currency, converted at its own day's rate:

- **An account starting to be tracked** inside the period enters with its first known balance, on
  its tracking start. This is the same capital movement the breakdown shows (`capitalMovements`).
- **A lifecycle or portfolio change** (archive, restore, reassignment) moves the account's value
  that day into or out of the scope.
- **Income and spending**: external income (`INCOME`) and spending (`EXPENSE`,
  `CREDIT_CARD_PURCHASE`, `WITHDRAWAL`, `REFUND`), plus a `DEPOSIT` that is not an internal
  transfer (money of unknown origin entering), counted from the day after the account's tracking
  start while it was in the scope the day before. `TAX` is a flow too (a tax bill), except on an
  account that holds positions.
- **Not flows, but return** (PO, 2026-11-20): `INTEREST` and `DIVIDEND` (what the money earned),
  `FEE` (what it cost), and `TAX` on an account that holds positions (withholding tax, stamp
  duty). A savings account that only earns interest therefore shows a positive return. The
  breakdown line keeps #477's net saving, which includes interest, dividends, fees and taxes, and
  leaves a deposit of unknown origin in Market & FX.
- **Internal transfers**: each leg on a tracked account of the scope is a flow. When both legs
  are in the scope, they cancel out, so a transfer between two tracked accounts changes nothing.
  When only one leg is, the money entered or left the scope. That includes a transfer to or from
  an untracked account of the same scope (a ledger without an opening balance): the return
  measures the tracked accounts only, so the move is a flow, not a gain or loss.

**No return (`returnPercent = null`).** The return is unknown, never zero, when:

- a tracked value is unknown (`VALUE_UNKNOWN` inside the tracked history, for example a missing
  FX rate);
- a flow is unknown (a row pending review, or a missing FX rate on a booking date);
- no day has passed since `returnFrom`; or
- the denominator is 0 or less (for example a scope that holds only debt).

`INCEPTION_UNCERTAIN` and `VALUE_UNKNOWN` before an account's tracking start make the wealth
change uncertain, because the net worth before that day may be missing the account's earlier
balance. They do not affect the return, which never reads values before a tracking start.
`LIFECYCLE_UNVERIFIED` can affect both: the return's scope on a day comes from the same
unverified lifecycle and portfolio history, so the app does not call the return unaffected then.

| Worked example | `V_start` | Flows | `V_end` | `returnPercent` |
|---|---|---|---|---|
| 1. A holds 2,000 all year; B's first balance is 1,000, 30 days ago (1Y) | 2,000 | +1,000, w = 30/365 | 3,000 | **0.00** (with or without B's opening date) |
| 2. As 1, but A grows to 2,100 by today | 2,000 | +1,000, w = 30/365 | 3,100 | 100 / (2,000 + 30/365 × 1,000) = **4.80** |
| 3. The workspace's only account has its first balance on 17 Oct 2026 (1Y) | value on 17 Oct | none | same | **0.00**, `returnFrom = 2026-10-17`, chip "past year · return since 17 Oct 2026" |
| 4. Salary 5,000 in, spending 3,000 out, no market change | 10,000 | +5,000, −3,000 | 12,000 | **0.00**; the wealth change is +2,000 |
| 5. Transfer of 5,000 between two tracked accounts of the scope | 10,000 | −5,000 and +5,000 (cancel) | 10,000 | **0.00** |
| 5a. Transfer of 5,000 to an untracked current account of the scope | 10,000 | −5,000 | 5,000 | **0.00** |
| 6. An EUR account without a CHF rate today | | | unknown | **null** |
| 7. The only account starts at an opening balance of 0 | 0 | none | 0 | **null** (denominator 0) |
| 8. 10,000 all year: interest +100, deposit +5,000 (150 days ago), fee −20, tax bill −1,000 (50 days ago) | 10,000 | +5,000, w = 150/365; −1,000, w = 50/365 | 14,080 | 80 / 11,917.81 = **0.67**; the wealth change is +4,080 |
| 9. 10,000 in cash, a card that owed 200 before the period and charges a fee of 20 | 9,800 | none | 9,780 | −20 / 9,800 = **−0.20** |
| 10. EUR 1,000 held all year (CHF rate 1.00, then 1.20); EUR 500 income 100 days ago at 1.20 | 1,000 | +600, w = 100/365 | 1,800 | 200 / 1,164.38 = **17.18** (FX is return, the flow is not) |

The examples are the known-answer tests in `PeriodReturnServiceTest` and `NetWorthControllerTest`.

**Debt in the scope.** Liabilities count negative in `V_start`, so a net worth carrying a mortgage
has a small denominator, and its return is leveraged: CHF 20,000 of assets, a CHF 19,000 mortgage
and a market gain of CHF 1,000 give about +100 %. That is the return on the member's equity, which
is what net worth measures. A section or portfolio without debt is not affected, and a scope whose
debt exceeds its assets (denominator 0 or less) has no return.
