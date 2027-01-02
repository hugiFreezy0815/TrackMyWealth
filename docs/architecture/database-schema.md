# TrackMyWealth — Database Schema Design

This document is the companion to the Flyway migrations under
`backend/src/main/resources/db/migration/`. It explains the shape of the schema and *why* it is
shaped that way; the migrations themselves carry the requirement-ID-level detail (grep them for
`FR-`, `DM-`, `RULE-` and `DB-` references back to the requirements documents in the project). It
also satisfies **FR-POR-003** — schema documentation sufficient for the statutory-portability
extraction described in section 31 to be performed reliably.

Source documents: `requirements-personal-wealth-platform.md` and
`TrackMyWealth_Consolidated_Requirements_Specification_v5.docx` (both in the project's knowledge
base). Requirement IDs below refer to the consolidated v5 specification unless noted otherwise.

## 1. Design principles carried through every table

| Principle | Where it comes from | How it shows up in the schema |
|---|---|---|
| Money is never a float | DB-01, NFR-CALC-001, NFR-TEC-001 | `NUMERIC(20,4)` for amounts, `NUMERIC(28,10)` for quantities, everywhere, no exceptions |
| Class-table inheritance, never `INHERITS` | DM-18, DB-09/DB-13 | `account` is the abstract parent; `account_credit_card`, `account_mortgage`, `account_pension`, etc. are extension tables sharing its PK |
| Behaviour varies by capability, not by subtype | FR-ACC-010/011 | Boolean capability flags on `account` (`holds_positions`, `is_discretionary`, ...) rather than ever-deeper subtypes |
| The ledger is append-only | RULE-024, FR-TRX-007 | `transaction` has a `BEFORE UPDATE` trigger that rejects any change to a financial field; corrections are void-and-replace |
| A Snapshot and a Transaction are different things | RULE-025, FR-REC-001 | `account_snapshot`/`snapshot_holding` vs `transaction` are separate tables; `reconciliation_result` compares the two |
| Everything derived is rebuildable from source | FR-DAT-008 | `position`, `tax_lot`, `daily_valuation` are all documented as rebuild targets, never written to directly by an API request |
| Tenant isolation is enforced in the database | FR-TEN-003 | PostgreSQL row-level security on every workspace-scoped table (`V20`), not just service-layer filtering |
| A user override is never silently overwritten | RULE-031 | Provenance tables (`security_field_provenance`, `transaction_categorization_log`) record `is_user_override` and the refresh jobs must check it |
| Estimates are always visibly marked | PR-011 | `is_estimated` columns on `position`, `daily_valuation`, `security_asset_class_weight`, `tax_lot`, `snapshot_holding` |

## 2. Migration index

| File | Contents |
|---|---|
| `V1` | Extensions, `updated_at`/optimistic-locking trigger helpers |
| `V2` | `workspace`, `workspace_member`, `app_user` (System User vs Workspace Member, RULE-018) |
| `V3` | `institution_catalogue` (shared seed data) and `financial_institution` (the container) |
| `V4` | `account` — the class-table-inheritance parent, capability flags, generated `nature` column |
| `V5` | Account subtype extension tables: securities, credit card, mortgage, loan, pension, vested benefits, custom asset |
| `V6` | `account_ownership` (dated, fractional) and `sharing_grant` (explicit, revocable) - both dropped by V110 |
| `V7` | Security Master: `issuer`, `security`, `security_identifier`, `security_asset_class_weight`, provenance and per-workspace overrides |
| `V8` | `listing` (Security ≠ Listing, DM-26), `price` and `fx_rate` — both range-partitioned by date |
| `V9` | `corporate_action` and successor linkage |
| `V10` | `transaction` — the append-only ledger, with an idempotency unique index and a split-category table |
| `V11` | `account_snapshot`, `snapshot_holding`, `reconciliation_result`, `tax_lot`/`tax_lot_disposal`, `daily_valuation` (partitioned) |
| `V12` | `position` (current) and `position_history` (time series) |
| `V13` | Three-layer categorization: `category`, `category_source_mapping`, `categorization_rule`, `transaction_categorization_log` |
| `V14` | `budget`/`budget_line`, `savings_rate_methodology`, `goal`, `pension_contribution_tracking` |
| `V15` | Template-driven import framework: `import_template`, `import_batch`, `import_row_raw` |
| `V16` | `refresh_token`, `user_session`, `authorization_denial_log` |
| `V17` | `financial_audit_log`, `admin_audit_log`, `auth_audit_log` — three separate audit surfaces by design |
| `V18` | `reference_package`, `pension_scheme_rule`, `gics_structure_version`, `fallback_sector_taxonomy`, `trading_calendar` |
| `V19` | Baseline reference-data seed (categories, institution catalogue, fallback taxonomy) — **must run before V20** |
| `V20` | Row-level security: `current_workspace_id()`, per-table policies, the workspace bootstrap sequence |
| `V21` | Fixes `trg_transaction_append_only` (V10) to also cover `fee_amount`/`fx_rate_to_account_currency`/`fx_rate_date`, which the original trigger omitted |
| `V47` | Bounds `authorization_denial_log`: `RATE_LIMITED` summary reason, `suppressed_count`, retention index (#205) |
| `V48` | Adds optimistic-concurrency revisions to remaining mutable API resources (#207) |
| `V49` | Adds immutable `corrects_transaction_id` lineage for transaction corrections (#178) |
| `V50` | Adds immutable `restores_transaction_id` lineage for restoring a void (#179) |
| `V51` | Adds `settlement_match.transfer_fx_rate`, the rate a confirmed cross-currency transfer implies (#181) |
| `V52` | `fx_rate_history_requirement`: the earliest booking date across all workspaces, kept by a trigger on `transaction` - how far back the FX import loads history (#223) |
| `V53` | `fx_rate_pre_2023`: one partition for FX history before 2023, moving any such rows out of `fx_rate_default` (#223) |
| `V54` | `fx_rate.derived` and `fx_rate_currency_in_use` (kept by triggers on `account`, `transaction`, `financial_institution`, `app_user`, `listing`): the FX import stores the cross rates between the currencies in use as master data; `transfer_detection_fx_pending`: transfer detection re-run once FX rates cover a date (#223) |
| `V55` | Row-level security for `savings_rate_methodology`, which `V20` had missed (#223 review) |
| `V56` | `transfer_detection_fx_pending.rechecks`: the FX job stops re-running a date no rate can ever cover (#223 review) |
| `V57` | `transaction`'s currency-in-use trigger reads `NEW.currency` directly instead of serialising the row (#223 review) |
| `V58` | Opening balances: `uq_account_snapshot_opening_balance` (at most one per account), `chk_account_snapshot_opening_balance_manual`, and the snapshot currency guard now expects a credit card's `billing_currency` (#232) |
| `V59` | `workspace.currency`: the workspace's display currency for workspace-level totals, backfilled from the oldest login member's reporting currency (#224). V58 is left to #232 (opening balance) |
| `V60` | Cash reconciliation: at most one account-level `reconciliation_result` per snapshot; security-level rows remain available for later holdings reconciliation (#234) |
| `V61` | `fx_import_setting`: one global row holding the FX import interval an administrator set at runtime; it wins over `FX_IMPORT_CRON` at every start (#227) |
| `V62` | `reconciliation_result.version` + `reconciliation_result_bump_version`: member decisions on a result need `If-Match` (#235) |
| `V63` | `transaction.reconciliation_result_id`: the result that booked a row as its adjusting entry, only on a manual `VALUATION_ADJUSTMENT` and only a result of the row's own account (composite FK on `(account_id, id)`, so never another workspace's), frozen by the append-only trigger (#235) |
| `V64` | Import template versioning: `template_family_id`, `is_current` (one current version per family, `uq_import_template_family_current`), `is_active`, `header_columns`, `version` + `import_template_bump_version`, and a check on the row-skipping counts (#229) |
| `V65` | `category` and `import_template`: V20's shared-or-own policy split per command - every workspace reads the shipped rows (`workspace_id IS NULL`), but `INSERT`/`UPDATE`/`DELETE` reach its own rows only. V20 let a workspace delete a shipped row and move a shipped template into its own workspace (#279) |
| `V66` | `import_template.file_format` (`CSV`, `PDF_TEXT`, `PDF_OCR`) and `pdf_layout` (required exactly for PDF) (#268, #276) |
| `V67` | Import batches (US-07-04, #230): `import_file` (the original file, own RLS policy), `import_batch.version` + `import_batch_bump_version`, `file_sha256`, `source_kind`; `import_row_raw.workspace_id` + RLS policy, `included`, `duplicate_of_transaction_id`, `warning_codes`, `error_code`/`error_args`, the canonical values (`canonical_data`, `booking_date`, `amount`, `currency`), and `raw_data` as `JSON` so the cells keep their order |
| `V68` | Import batch rollback (US-07-05, #231): `import_batch.rolled_back_by` + `rollback_reason` (`chk_import_batch_rollback_recorded`: set exactly when `ROLLED_BACK`/`VOIDED`, with `rolled_back_at`), `trg_transaction_no_hard_delete`, which refuses every `DELETE` of a transaction except its own batch's rollback, `trg_transaction_no_truncate`, and indexes on the columns referencing a transaction that had none |
| `V71` | Credit-card statement imports: versioned RE2 description patterns for classification, notably refunds (US-07-18, #284) |
| `V73` | Account identification (US-07-10, #270): `account.identifier_hash` (keyed HMAC, unique per workspace), `identifier_masked` cleared and tied to it, `import_template.account_identifier_rule`, and the batch's `account_identification`, `proposed_account_id` and confirmation flags |
| `V74` | Statement balances (US-07-12, #272): `import_template.statement_balance_rule`, the batch's read balance (`statement_balance_outcome`, `_date`, `statement_balance`, `_currency`, `opening_balance_date`, `opening_balance`) and `statement_balance_snapshot`, `account_snapshot.import_batch_id` (`DOCUMENT` only, one per batch) and `withdrawn_at`/`withdrawn_by`; V11's `(account, date, source)` uniqueness becomes a partial unique index of the same name that ignores withdrawn snapshots |
| `V75` | Shipped import template DKB current account CSV (US-07-15, #275), with a fixed id (see "Shipped templates" below) |
| `V76` | Shipped import template PostFinance account movements CSV, CHF (US-07-15, #275) |
| `V77` | Shipped import templates Sparkasse CSV-CAMT V8, credit card CSV and annual loan statement PDF (US-07-15, #275) |
| `V78` | Shipped import template Yuh account statement PDF (US-07-15, #275) |
| `V79` | `LBS Süd` in `institution_catalogue`, and its shipped building-savings statement PDF template (US-07-15, #275) |
| `V80` | Reference-data baseline `1.2.0-baseline` (current; `1.1.0-baseline` stays as history): the shipped import templates of V75-V79 and `LBS Süd` (US-07-15, #275) |
| `V81` | Authentication under a hardened runtime role (#321): `SECURITY DEFINER` functions `auth_user_snapshot(user, session)` and `auth_workspace_member_status(user)`, `EXECUTE` revoked from `PUBLIC` and granted to `trackmywealth_runtime` only (see "Authentication lookup with a hardened runtime role") |
| `V82` | `amortisation_schedule_entry.version` + `amortisation_schedule_entry_bump_version`, and `chk_amortisation_schedule_entry_amounts` (no negative amount, an instalment above zero): members maintain a loan's schedule (US-10-02, #328) |
| `V83` | `loan_payment` (US-10-02, #328): one payment to a loan or mortgage and how it was split (`split_source` `SCHEDULE`/`STATED`/`ESTIMATED`/`UNKNOWN`, `split_estimated`), naming its principal and interest rows; own RLS policy, idempotency key unique per loan |
| `V84` | Shipped category `LOAN_INTEREST` for the interest part of a loan payment (US-10-02, #328) |
| `V85` | Reference-data baseline `1.3.0-baseline` (current; `1.2.0-baseline` stays as history): the `LOAN_INTEREST` default category of V84 (US-10-02, #328) |
| `V86` | `flyway_schema_history` read-only for `trackmywealth_runtime`, when that role exists (US-28-05, #331) |
| `V87` | `loan_payment` append-only (US-10-02, #328): `trg_loan_payment_append_only` refuses every `UPDATE` and `DELETE` except V83's own `ON DELETE SET NULL` of `amortisation_schedule_entry_id`; a removed payment keeps its record and its `external_id` (`TRUNCATE` is not guarded) |
| `V88` | Version 2 of the shipped Sparkasse CSV-CAMT and loan statement templates (US-07-21, #324): the current account's loan instalment (`EINZUG RATE/ANNUITAET`) is a `TRANSFER`, loan interest (`DARLEHENSZINSEN`) an `EXPENSE`, the loan statement's fee (`Kontoauszugspreis`) a `FEE`; version 1 stays, no longer current |
| `V89` | Reference-data baseline `1.4.0-baseline` (current; `1.3.0-baseline` stays as history): the template versions of V88 (US-07-21, #324) |
| `V90` | Quartz job-store schema (framework-owned, deliberately gapped — see "Migration numbering and out-of-order application" below) |
| `V91` | Version 2 of the shipped Sparkasse credit card template (US-07-24, #327): `Originalbetrag`/`Originalwährung` mapped as the original amount and currency (the parser takes the original amount's sign from the booked amount, and reads `0,00` with no currency as none); `Umrechnungskurs` stays unmapped; version 1 stays, no longer current |
| `V92` | Reference-data baseline `1.5.0-baseline` (current; `1.4.0-baseline` stays as history): the template version of V91 (US-07-24, #327) |
| `V93` | Shipped template for the Sparkasse credit-card statement PDF (US-07-25, #339): the second date of a booking line is the booking date, the sign after the amount puts it in `Soll` or `Haben` (`SEPARATE_DEBIT_CREDIT`), the previous and new balance are read for reconciliation (the dateless new balance takes the period's end), and the masked card number on the title line identifies the card (`PREAMBLE_LINE` on a PDF) |
| `V94` | Reference-data baseline `1.6.0-baseline` (current; `1.5.0-baseline` stays as history): the template of V93 (US-07-25, #339) |
| `V98` | `snapshot_holding.reported_price`/`reported_value`/`reported_currency` (US-07-13, #273): what an imported statement printed for a position, unconverted; value and currency together, the price optional |
| `V99` | Holdings statements (US-07-13, #273): `import_template.holdings_rule` (required exactly for `SNAPSHOT`), file format `SPREADSHEET` (holdings only), `pdf_layout` for cash PDFs only; `import_batch.holdings_snapshot_date`/`holdings_date_source`/`holdings_snapshot`; `import_holding_row` (own RLS policy); `workspace_security_ticker` (own RLS policy) |
| `V100` | Shipped holdings templates (US-07-13, #273): the Swissquote "Portfolio-Wertentwicklung" PDF (PostFinance E-Trading, Yuh), the PostFinance E-Trading positions XLSX and cash XLS |
| `V105` | Imported snapshots completed part by part (US-07-31, #366): `account_snapshot.balance_import_batch_id`, `snapshot_holding.import_batch_id` (the batch that contributed each part; backfilled from `import_batch_id`), `import_batch_id` updatable (passes to the remaining contributor on a rollback); snapshot outcomes `COMPLETED` and `REMOVED` |
| `V108` | `transaction.amount_in_account_currency`, generated: `amount * coalesce(fx_rate_to_account_currency, 1)` rounded to 4 places as `NUMERIC(30,4)` (wide enough for any amount times any rate), the value a list sorts by when it sorts by `amount` (US-29-03, #373) |
| `V109` | US-03-07: `workspace.name` becomes nullable; existing names are trimmed (blank → NULL) and `chk_workspace_name_not_blank` refuses a blank one. The service normalizes blank names to NULL; a missing name displays as All portfolios. Name and currency changes are audited by the service in `financial_audit_log` (already defined in V17). |
| `V110` | Membership is the only access grant (US-03-06, #389): `account_ownership` and `sharing_grant` dropped, `workspace_member.is_dependent` dropped; every member has exactly one login (unique `app_user.workspace_member_id`, deferred constraint triggers `workspace_member_requires_login` on a new member and `app_user_keeps_member_login` on an unlink that leaves the member in place); stops with a message on a database holding a member without a login or with two |
| `V111` | US-04-06 (#390): `financial_institution` renamed to `portfolio`, `container_currency` to `portfolio_currency`, `account.financial_institution_id` to `account.portfolio_id`; constraint, index and trigger names follow; `trg_workspace_create_personal_assets_container` and the currency-in-use trigger (V54) rewritten for the new names. RLS policies, grants and foreign keys carry over unchanged. `authorization_denial_log` rows written before it keep `requested_entity_type = 'FinancialInstitution'` (the log is not rewritten); later ones say `Portfolio` |
| `V112` | US-04-06 (#390): `portfolio.portfolio_type_override`, nullable (`BANK`, `PORTFOLIO`, `PILLAR_3A`, `PENSION_FUND`, `CRYPTO`, `MIXED`): the type the member set (FR-INS-006), descriptive only (FR-INS-008). While `NULL` the application suggests the type from the active accounts on every read (`PortfolioType#of`), never stored, so account writes never touch the portfolio row or its version. `chk_portfolio_personal_assets_type_not_overridden`: the Personal Assets default (always `PERSONAL_ASSETS`) takes no override. No backfill |
| `V113` | `transaction.counterparty_name` (US-07-35, #382): the payee or payer a statement names (CSV template column `counterpartyName`, CAMT `RltdPties` `Cdtr`/`Dbtr` `Nm`) or the member entered; at most 255 UTF-16 code units like a request's `@Size` (an import cuts a longer one, never inside a surrogate pair; the full text stays in `raw_source_data`); backfilled, trimmed and cut, from `raw_source_data ->> 'counterpartyName'` for rows imported before, with `row_security = off` as in V37 (bumping those rows' `version`, as their API representation changes). Descriptive text, not frozen by `trg_transaction_append_only`: a text-only correction edits it in place; a reversal, a restored copy and a savings pocket's leg carry it, a transfer's credit leg does not (its other side is `counterparty_account_id`) |
| `V114` | Workspace-wide transaction list (US-07-35, #382): extension `unaccent`; IMMUTABLE `search_fold(text)` (lower case, accents removed, dictionary pinned by its schema-qualified name), `transaction_search_text(description, counterparty)` (folded, joined by U+001F so `q` cannot match across the two) and `search_like_pattern(q)` (folds, then escapes `\`, `%`, `_`); stored generated column `transaction.search_text` that `q`'s `LIKE` is matched against. No index serves `q`: under `FORCE ROW LEVEL SECURITY` the runtime role cannot use a non-LEAKPROOF operator such as `LIKE` as an index condition, so a trigram index would be used only by a superuser; storing the folded text saves the per-row `unaccent()` instead; `idx_transaction_workspace_ledger_order` (`workspace_id, booking_date DESC, created_at DESC, id DESC`) and `idx_transaction_workspace_category_order` (the same per `category_id`, for the uncategorized inbox), both `WHERE deleted_at IS NULL` |
| `V115` | US-29-06 (#395): ordered B-tree indexes for account transaction pages (`workspace_id, account_id, booking_date DESC, created_at DESC, id DESC` and `workspace_id, account_id, amount_in_account_currency, id`, both `WHERE deleted_at IS NULL` like V114's, so a page's `count(*)` is an index-only scan), the account's uncategorized inbox (`workspace_id, account_id, category_id, booking_date DESC, created_at DESC, id DESC WHERE voided_at IS NULL AND replaces_transaction_id IS NULL AND deleted_at IS NULL`: without it the plan reads V10's `idx_transaction_category`, whose shared UNCATEGORIZED entries span every workspace, and sorts), import history (`account_id, uploaded_at DESC, id DESC`), cash reconciliation history (`account_id, created_at DESC, id DESC WHERE affected_security_id IS NULL`) and active institution catalogue (`name, id WHERE is_active`). The transaction indexes lead with `workspace_id` because the runtime role's reads carry the RLS policy's `workspace_id = current_workspace_id()`: with account-led indexes PostgreSQL chose V114's workspace indexes for about half of the analyzed fixtures (the deep ledger page with an Incremental Sort); with `workspace_id` first both conditions are index conditions. A role that bypasses RLS (an unsplit single-role installation, `DatabaseRoleConfig`) cannot use them: for it, `idx_transaction_account_date` becomes `idx_transaction_account_date_order` (`account_id, booking_date DESC, created_at DESC, id DESC`, not partial), the same prefix for duplicate rule 2 and balances plus the ledger's full page order, which the runtime role's planner may also choose (sort-free either way). Also replaces `idx_import_batch_account`; no query contract or ordering changes; V114's workspace-wide indexes remain. **Cost** (500,000 rows, PostgreSQL 16, median of five runs): three more indexes on `transaction`; an import's row-by-row inserts take about 4% longer, a set-based `INSERT ... SELECT` about 17%. Built at application start (ADR 0001) with plain `CREATE INDEX`: the first start on V115 takes about 1.2 s longer per 500,000 transactions, and writes to the table wait meanwhile (only another instance still running would notice). A page's `count(*)` still visits every index entry of the account, which grows with the list; it reads no table pages while autovacuum keeps the visibility map current. **Tests** (synthetic data only: 50,000 transactions with 1% uncategorized, a second account of the same size, another tenant's 20,000 uncategorized rows, 500 batches, 500 reconciliations, `PagedListFixture`): `PagedListIndexMigrationTest` compares eight pages on both sides of V115; `PagedListPlanTest` reads every list through its repository with the controller's `@Paged` order, as a `NOSUPERUSER NOBYPASSRLS` role in the workspace context, and checks the page and count plans `auto_explain` logs for the SQL Hibernate sends: the expected index, no `Sort`, index-only counts, and `idx_transaction_account_date_order` for a role that bypasses RLS. Its image is pinned to `postgres:16.15`, as the assertions follow the planner's cost model. |
| `V116` | US-29-13 (#473): ordered indexes for the six lists paged there, each ending with its id tie-breaker: `idx_account_snapshot_history_order` (`workspace_id, account_id, snapshot_date DESC, id DESC WHERE withdrawn_at IS NULL`), `idx_custom_asset_valuation_history_order` and `idx_amortisation_schedule_order` (account-led: those tables carry no `workspace_id`), `idx_loan_payment_history_order`, the settlement-match queue (`idx_settlement_match_queue_order` `workspace_id, status, created_at DESC, id DESC`, replacing V30's `idx_settlement_match_workspace_status`, and `idx_settlement_match_card_queue_order` per card) and the restore list (`idx_transaction_restorable_order` `workspace_id, account_id, coalesce(deleted_at, voided_at) DESC, id DESC WHERE deleted_at IS NOT NULL OR voided_at IS NOT NULL`). RLS tables lead with `workspace_id` for V115's reason; a role that bypasses RLS keeps the older account-led indexes plus a sort. Checked as the runtime role by `PagedListPlanTest` |
| `V117` | US-07-38 (#480): `transaction_categorization_log.is_reset` (a member's reset to automatic: requires `assigned_by_user_id`, never `is_user_override`), `assigned_by` value `RESET` for a reset that assigned nothing, `category_id` nullable for such a reset only (`category_id IS NOT NULL OR is_reset`). Index `(transaction_id, assigned_at DESC, id DESC)` for the paged history; it replaces V13's `idx_transaction_categorization_log_transaction`. Existing rows are untouched. |
| `V118` | #520: extended statistics `st_transaction_account_category (MCV, DEPENDENCIES)` on `transaction(account_id, category_id)`. `UNCATEGORIZED` is one shared system category, so treating the two columns as independent gave every account the database-wide uncategorized share (7,184 estimated rows for an inbox of 500 in `PagedListFixture`) and let page 0 of the inbox walk `idx_transaction_account_date_order` filtering on `category_id`; with the statistics the estimate is 414. Collected by autovacuum's `ANALYZE`. (V117 is left to PR #524; `out-of-order` application allows the gap.) **Tests:** `PagedListPlanTest.accountCategoryStatisticsAreCollected`, and the inbox test's count estimate within 2x of the actual rows |
| `V119` | #520: `idx_transaction_account_category_order` rebuilt with the same key but **not partial**: V115's predicate columns (`deleted_at`, `voided_at`, `replaces_transaction_id`) move into `INCLUDE`, so the inbox's `count(*)` stays index-only and removed rows are filtered in the index. PostgreSQL ignores extended statistics when it costs a partial index (the predicate enters the estimate as bare clauses), so with V118 alone the partial index kept the old estimate (cost 7,738) and the inbox's last page read `idx_transaction_category` (every workspace's uncategorized rows) and sorted (3,299); non-partial, the index costs 1,117 and serves every page sort-free. Live rows hold `NULL` in the included columns, which costs only the null bitmap. Plain `CREATE INDEX` at application start, as V115 |
| `V124` | Idempotent creates (US-29-14, #574): `idempotency_key` (workspace, user, operation, key, SHA-256 request fingerprint, `IN_PROGRESS`/`COMPLETED`, stored response status and body, `expires_at`), unique per workspace, user, operation and key; workspace RLS; cascades with its workspace and user. `SECURITY DEFINER` `purge_expired_idempotency_keys(now, limit)`, `EXECUTE` revoked from `PUBLIC` and granted to `trackmywealth_runtime` only (see "Idempotent creates" below). Numbered after #628's `V122`/`V123` |
| `V126` | Cost basis from holdings statements (US-15-08, #589): `import_holding_row.reported_cost_basis` (`NUMERIC(20,4)`, positions only, `>= 0`); version 2 of the Swissquote PDF and PF-5 XLSX holdings templates reads the average purchase price (`averagePrice`), version 1 no longer current; `snapshot_holding.cost_basis_import_batch_id` (the batch that filled a held position's empty cost basis; snapshot part `COST_BASIS`) |
| `V127` | Administrator workspace boundary (US-03-08, #414): refuses legacy administrator-to-member links and adds a check against new links. The restricted workspace metadata function returns IDs and names. |
| `V129` | Correction of an import preview row (US-07-43, #698): `import_row_raw.corrected_at`, `corrected_by` and what the file said before it, `file_canonical_data`, `file_error_code`, `file_error_args`; `left_out` (the member had left the row out when it was corrected). `chk_import_row_raw_correction_recorded` (author and time together, file values only with them) and `chk_import_row_raw_corrected_is_readable` (a corrected row is `PARSED` or `DUPLICATE`), `chk_import_row_raw_left_out_excluded`; partial index `idx_import_row_raw_corrected` for the duplicate rule |
| `V130` | Units confirmation (US-07-45, #699): `account_snapshot.units_confirmed_at`, `units_confirmed_by` (both or neither, `chk_account_snapshot_units_confirmation`): a member confirmed that a holdings snapshot's units match the broker. The application withdraws it when those units change; cost basis, prices and cash do not affect it. |
| `V131` | Opening balances (US-07-45, #699): `import_batch.opening_balance_after_day`: the statement's opening balance is known to include its own day's bookings (a `camt.053`'s `PRCD`, or an earlier `CLBD`); `FALSE` when the file does not say, and for batches imported before (`chk_import_batch_opening_balance_after_day`: only with an opening balance) |
| `V132` | Workspace transaction list by security or type (US-07-42, #692): `idx_transaction_workspace_security_order` (`workspace_id, security_id, booking_date DESC, created_at DESC, id DESC WHERE deleted_at IS NULL AND security_id IS NOT NULL`) and `idx_transaction_workspace_type_order` (the same with `transaction_type`, `WHERE deleted_at IS NULL`). They replace V10's `idx_transaction_security` and `idx_transaction_type_date`: securities and types are shared by every workspace, so those led to all tenants' matching rows, and the planner still chose them for some physical row orders. No other query reads by security or type alone. `section` needs no index: `AccountService` resolves it to active accounts, which V115's indexes serve. `WorkspaceTransactionListPlanTest` checks the plans as the runtime role. |
| `V133` | Correction of an imported position (US-07-44, #689): `snapshot_holding.corrected_at`, `corrected_by`, `cost_basis_entered` and what the statement said before it, `statement_quantity`, `statement_value`, `statement_cost_basis`, `statement_cost_basis_currency` (`chk_snapshot_holding_correction_recorded`, `chk_snapshot_holding_entered_cost_basis`); `chk_snapshot_holding_cost_basis_import_batch` also accepts a filled cost basis that a correction set aside |

All twenty of the original migrations have been applied end-to-end against a real PostgreSQL 16
instance as part of this design (including a positive/negative row-level-security test as a
non-superuser role); see the commit history for the fixes that came out of that pass
(reserved-word collision on `system_user`, partitioned-table primary key rules for
`price`/`fx_rate`/`daily_valuation`).

### Migration numbering and out-of-order application

`V90` (Quartz's own job-store schema) is deliberately numbered far above the domain migrations so
it reads as visually distinct framework-owned schema rather than another `V21`, `V22`, ... in the
same sequence as `workspace`/`account`/`transaction`. That only works because
`spring.flyway.out-of-order` is `true` (`application.yml`): once `V90` has been applied to a
database, Flyway's default (`out-of-order: false`) would refuse every subsequent domain migration
numbered below it (`V21`-`V89`) as "not applied in order." `V21` (the append-only trigger fix
below) is what surfaced this — it was rejected on a database that already had `V90` applied until
`out-of-order` was turned on. This is safe here because `V21` and `V90` touch disjoint,
independent parts of the schema (the transaction ledger vs. Quartz's tables); it would not
automatically be safe for two migrations that *do* depend on each other's ordering, so don't reach
for `out-of-order` reflexively when adding a future migration in this range - the pairing has to
be independent for it to be sound.

## 3. The account hierarchy (class-table inheritance)

```mermaid
erDiagram
    FINANCIAL_INSTITUTION ||--o{ ACCOUNT : contains
    ACCOUNT ||--o| ACCOUNT_SECURITIES : "extends (SECURITIES)"
    ACCOUNT ||--o| ACCOUNT_CREDIT_CARD : "extends (CREDIT_CARD)"
    ACCOUNT ||--o| ACCOUNT_MORTGAGE : "extends (MORTGAGE)"
    ACCOUNT ||--o| ACCOUNT_LOAN : "extends (LOAN)"
    ACCOUNT ||--o| ACCOUNT_PENSION : "extends (PENSION)"
    ACCOUNT ||--o| ACCOUNT_VESTED_BENEFITS : "extends (VESTED_BENEFITS)"
    ACCOUNT ||--o| ACCOUNT_CUSTOM_ASSET : "extends (CUSTOM_ASSET)"
    ACCOUNT ||--o{ TRANSACTION : has
    ACCOUNT ||--o{ ACCOUNT_SNAPSHOT : "reported via"
    ACCOUNT ||--o{ POSITION : holds
```

Every subtype-specific table's primary key is also a foreign key to `account(id)`, which
structurally enforces "at most one extension row per account" (G2, disjoint specialisation) —
there is no way in SQL to attach two different extension rows to the same account. A
`trg_extension_type_guard` trigger additionally stops a `CREDIT_CARD` account from acquiring a
`account_mortgage` row by mistake. `account_type` itself is frozen after creation by
`trg_account_type_immutable` (FR-ACC-005/G5).

`nature` (`ASSET`/`LIABILITY`) is a PostgreSQL `GENERATED ALWAYS AS` column derived from
`account_type` (DB-12) — no application code path can write an inconsistent sign, which is the
specific bug DM-12 calls out ("a mortgage being added to rather than subtracted from net worth").

## 4. Tenancy enforcement

The isolation boundary is the workspace (FR-TEN-001). Every workspace-scoped table carries a
`workspace_id` column and a row-level-security policy comparing it to a PostgreSQL session
variable, `app.current_workspace_id`, set once per request/transaction by the application via
`SELECT set_config('app.current_workspace_id', ?, true)` — the `true` (is_local) argument scopes
it to the current transaction, so it can never leak across two requests sharing a pooled
connection. `FORCE ROW LEVEL SECURITY` is set on every one of those tables so that even an
elevated database role is bound by policy (NFR-DEP-004 — a deployment believed to have one
workspace is not permitted to relax any control).

The actual mechanism is `com.trackmywealth.backend.config.WorkspaceContextTransactionExecutionListener`
(US-28-01, see `docs/architecture/adr/0002-workspace-context-propagation.md`) — `V20__tenancy_row_level_security.sql`'s
own header comment now names it directly (originally a placeholder forward-reference predating the
class's own implementation, corrected in place under the household→workspace rename's one-time
exception to the "never edit an applied migration" rule - see `development-standards.md`).

Tables that hang off a workspace-scoped table but do not carry `workspace_id` directly
(`account_credit_card`, `tax_lot`, `price`, `snapshot_holding`, ...) are protected **transitively**
through a join to `account`/`security`/`account_snapshot`. `security`, `listing`, `price`,
`fx_rate`, `fx_rate_history_requirement`, `fx_rate_currency_in_use`, `fx_import_setting`, `issuer`, `institution_catalogue` and the reference-data
tables in `V18` carry **no** `workspace_id` at all and are **not** RLS-protected — this is deliberate: they are shared,
global reference data (DM-25, NFR-LIC-006/007), not tenant data.

**Shared-or-own tables** (`category`, `import_template`) hold shipped rows (`workspace_id IS NULL`)
next to workspace rows. Since `V65` their policy is one per command: `SELECT` sees shipped and own
rows, `INSERT`, `UPDATE` and `DELETE` own rows only. A single `USING (shared OR own) WITH CHECK
(own)` policy, as `V20` had, is not enough: `DELETE` is checked against `USING` alone, and an
`UPDATE` that sets `workspace_id` to the caller's workspace passes both. Because `SELECT ... FOR
UPDATE` must also pass the `UPDATE` policy, a service that locks such a row locks the workspace's
own rows only and, when that misses, tells a shipped row (read-only) from a hidden one by a plain
read (`ImportTemplateService.requireChangeable`).

`transfer_detection_fx_pending` (`V54`) is the one table with a `workspace_id` outside RLS: a
background job reads it across workspaces to re-run transfer detection once FX rates cover a date
(#223). It holds a workspace id and a date only - no amount, account or description - no endpoint
reads it, and the job does the detection itself inside that workspace (`SystemWorkspaceContext`),
under RLS like any request.

**Database roles (US-28-05, #331, ADR 0005).** Two roles, provisioned by `deploy/postgres`
(`role-split.sh`; the compose stack runs it on a fresh volume, an existing installation once by
hand - README, "Database roles"):

- `trackmywealth_migration` - `LOGIN NOSUPERUSER BYPASSRLS`: owns the database and every schema
  object and runs Flyway (`DB_MIGRATION_USERNAME`, applied by `DatabaseRoleConfig`). It needs
  `BYPASSRLS` because migrations work across workspaces (`V37` runs with `row_security = off`;
  shared rows such as V75's templates are inserted under `NO FORCE`), and it owns V81's
  authentication functions, whose owner must bypass FORCE RLS. Only trusted extensions are used
  (`pgcrypto`, `citext`, `pg_trgm`), so it needs no superuser.
- `trackmywealth_runtime` - `LOGIN NOSUPERUSER NOBYPASSRLS`: the running application
  (`DB_USERNAME`). `SELECT/INSERT/UPDATE/DELETE` on every table and `USAGE` on sequences (default
  privileges cover later migrations), `EXECUTE` on V81's two functions, read-only access to
  `flyway_schema_history` (`V86`); no DDL, no `TRUNCATE`, no temporary objects, no ownership.
  Only these two roles may connect. The name is fixed: V81 and V86 refer to it.

The split is opt-in: an installation without `DB_MIGRATION_USERNAME` keeps one role for both, as
before. At startup, before the web server and the scheduler start, `DatabaseRoleConfig` warns
when the runtime role is not bound by RLS - it, or a role it may act as, is a superuser or
`BYPASSRLS`, owns schema public or one of its tables, or may `TRUNCATE` one - and refuses to start with
`DB_REQUIRE_RLS_BOUND_ROLE=true` or `app.deployment.topology=hosted`. RLS reads the workspace from
a session setting the runtime role sets itself, so the split does not stop an SQL injection from
choosing another workspace (ADR 0005, *Consequences*). `RoleSplitScriptsTest` runs the shipped scripts on an existing
single-role database (ownership handed over, data kept, idempotent) and on a fresh one migrated by
the migration role; `HardenedRuntimeAuthenticationHttpTest` and
`UpgradedRoleSplitAuthenticationHttpTest` run the application on a fresh and an upgraded split,
`RoleSplitShellTest` the scripts as the postgres image runs them, and `RoleSplitRuntimeWorkHttpTest`
an import, the FX import and the transfer re-check as the runtime role. Every `SECURITY DEFINER`
function must revoke `EXECUTE` from `PUBLIC` and pin `search_path` (`SchemaConventionsTest`). The
automated cross-tenant suite `FR-TEN-010` requires (`CrossTenantIsolationTest`, US-28-04) runs as
a `NOSUPERUSER NOBYPASSRLS` role too, because a superuser bypasses RLS unconditionally and the
suite would pass for the wrong reason; keep any new isolation test on such a role.

### Membership as the only access grant (US-03-06, #389)

Every `ACTIVE` member of a workspace may see and change everything in it; nobody else may see any
of it (FR-TEN-008, FR-HOU-007). There is no account ownership, no per-account or per-scope grant
and no access level: `AccessControlService` answers one question, "is the caller an active member
of this resource's workspace?", and RLS (above) enforces the same boundary in the database. A
deactivated member is refused on the next request (`JwtAuthenticationFilter`, and
`AccessControlService.requireActingMember` for every other caller); what they created stays in the
workspace (FR-USR-011).

Every member is a user with a login (FR-USR-008). `app_user.workspace_member_id` is unique, so a
member has at most one login. Two deferred constraint triggers in V110 keep it that way at commit:
`workspace_member_requires_login` refuses a new `workspace_member` no `app_user` links to - member
and user are written in one transaction in either order (`AdminUserService`, `WorkspaceProvisioningService`) - and
`app_user_keeps_member_login` refuses an `UPDATE` of `app_user.workspace_member_id` that lets go of
a member unless that member is removed in the same transaction. The column stays nullable: a
`SYSTEM_ADMINISTRATOR` needs no membership (FR-TEN-007). Users are disabled, never deleted
(FR-USR-011), so a `DELETE` of `app_user` is not checked. Both trigger functions are `SECURITY
DEFINER` with `row_security = off` for the same reason as V81's functions; they need no `EXECUTE`
grant, because firing a trigger checks none.

### Authentication lookup with a hardened runtime role (#321)

Authentication happens **before** the workspace principal exists: the JWT filter builds the
principal that `WorkspaceContextTransactionExecutionListener` takes `app.current_workspace_id`
from, and login, MFA verification and refresh have no principal at all. Under FORCE RLS a
`NOSUPERUSER NOBYPASSRLS` runtime role therefore cannot read `workspace_member` or `workspace`
for them. `V81` adds the only two exceptions, each returning the least its caller needs:

- `auth_user_snapshot(user_id, session_id)` (`JwtAuthenticationFilter`, per request): the user's
  id, role, status, token version and language, the member's workspace id and status, and the
  presented session's status - only when that session exists and belongs to that user; no row
  otherwise, which the filter treats as unauthenticated.
- `auth_workspace_member_status(user_id)` (`AuthenticationEligibilityService`: login, MFA
  verification, refresh): the linked member's status only, `NULL` without a membership.

Neither returns financial data, member display data or another user's rows. Every later query
of the request runs under ordinary FORCE RLS with the authenticated workspace context.
`AuthenticationSnapshotRlsTest` pins both functions under a real non-bypass role (including that
a role without the grant is refused), and `HardenedRuntimeAuthenticationHttpTest` runs the whole
HTTP path - filter, listener, services - as `trackmywealth_runtime`.

**Owner and grants.** `SECURITY DEFINER` alone does not bypass FORCE RLS: the functions' owner
must. Flyway creates them, so they belong to the migration role, which has `BYPASSRLS` (see
"Database roles" above; ADR 0005 says why no separate owner role). The application connects as
`trackmywealth_runtime` and gets `EXECUTE` on these two functions, on V124's purge
(see "Idempotent creates"), and on V127's `admin_workspace_metadata(INTEGER, BIGINT)` (IDs and
names only, one page) and `admin_workspace_count()`. The migration that creates a function grants
it when the role exists before Flyway runs (a fresh split installation), and
`role-split-database.sql` when an existing installation is split later. Each of these migrations
revokes PostgreSQL's default `PUBLIC` `EXECUTE`. A
later migration that replaces a function must keep its grants. Both functions pin `search_path`,
qualify their tables and set `row_security = off`, so an owner that cannot bypass RLS fails with an
error instead of silently reading no membership. They are narrowly privileged identity lookups,
**not** a general way around tenant isolation.

### Idempotent creates (US-29-14, #574)

`idempotency_key` (`V124`) holds one row per `Idempotency-Key` a member sent on a supporting
creating POST (ADR 0006; the operations are listed in `docs/api/conventions.md`). The key is
unique per workspace, user and operation, so another user's or workspace's key never replays.
`IdempotencyService` runs a request in three steps:

1. **Claim**, in a transaction of its own that commits before the create starts: `INSERT ...
   ON CONFLICT DO NOTHING`, then the row `FOR UPDATE`. A new row is this request's claim
   (`IN_PROGRESS`). An existing row is taken over when it expired or stayed `IN_PROGRESS` for 15
   minutes (its server stopped: that transaction rolled back, nothing was created). Otherwise a
   different request fingerprint is `422 IDEMPOTENCY_KEY_MISMATCH`, `IN_PROGRESS` is `409
   IDEMPOTENCY_KEY_IN_USE`, and `COMPLETED` replays the stored response.
2. **Complete**, inside the create's own transaction: the row becomes `COMPLETED` with the
   response status and JSON body. The resource and its stored response commit together or not at
   all, so a retry never finds one without the other.
3. **Release** on failure: the `IN_PROGRESS` row is deleted. Only successes are stored, because a
   failed create created nothing.

The stored body repeats the created resource, so the table is under workspace RLS like every other
workspace table. Rows expire after 24 hours; `IdempotencyService.deleteExpiredKeys` deletes them
hourly (`app.idempotency.cleanup-interval`) in batches of 1,000. The scheduler has no workspace
context, so the purge goes through `purge_expired_idempotency_keys(now, limit)`, a `SECURITY
DEFINER` function like V81's lookups (same owner requirement, `search_path` pinned, `row_security =
off`). It deletes expired rows only and returns a count, never row content. `V124` grants
`EXECUTE` to `trackmywealth_runtime` when the role exists before Flyway runs, and
`role-split-database.sql` when an existing installation is split later. `ImportBatchIdempotencyTest`
covers the statements as an RLS-bound role, `CrossTenantIsolationTest` the policy, and
`RoleSplitScriptsTest` the grant on both a fresh and an existing installation.

### Object-level denial audit lifecycle (US-28-02, #205)

Every audited single-resource denial still returns the same generic 404 and records only the
principal, requested entity type/id and a non-enumerating reason. An audit row the budget below
calls for is **never lost** (decided 2026-10-01): it is written synchronously, as one auto-committed
`INSERT`, before the 404 is returned, so it is durable and survives the request's rollback.

**Connections.** Rows are written through a small connection pool of its own
(`AuthorizationDenialAuditPool`, `audit-pool-size`, 2 by default), never the main pool. The earlier
nested `REQUIRES_NEW` write took its second connection from the main pool while the request still
held one, so enough concurrent denials could wait on each other until the pool timed out. An audit
connection is never held while waiting for a main-pool one, so that circular wait cannot occur.
The audit pool:

- starts from the main pool's `spring.datasource.hikari.*` settings (driver/SSL
  `data-source-properties`, lifetimes), so the database is configured once;
- is deliberately not a `DataSource` bean, which would make Spring Boot back off its own;
- publishes Hikari's Micrometer metrics under `pool=denial-audit` and has its own health check
  (`authorizationDenialAuditPool`);
- adds its connections on top of `DB_POOL_MAX`: size PostgreSQL's `max_connections` for
  `instances × (DB_POOL_MAX + audit-pool-size)`.

**Timeouts, and the one 500 (decided trade-off).** A denied request keeps its main-pool connection
while it writes the audit row, so the write is bounded twice: `audit-connection-timeout` (1s by
default; startup fails unless it is shorter than the main pool's `connection-timeout`) and
`audit-statement-timeout` (2s, cancels a hung `INSERT`; a socket timeout of twice that is the
backstop). If the row still cannot be written - audit pool exhausted beyond its timeout, statement
cancelled, database down - the request fails with a 500 instead of continuing without its audit
row. This deliberately deviates from #205's first acceptance criterion ("no 500"): never losing a
row was decided to outweigh it. It is identical whether the id exists or not, so it reveals
nothing, and in normal operation it does not occur: a burst of 50 concurrent denials against the
2-connection pool all complete as 404 (`AuthorizationDenialAuditTransactionTest`).

**Volume.** To prevent a signed-in caller from growing the table without bound, exact `NOT_FOUND`
rows are capped per principal and refill window (200 per hour by default). The first denial over
that budget writes one `RATE_LIMITED` summary row with no requested id; later denials in the same
window add no rows, but are counted. The principal's first denial after the window closes writes a
second `RATE_LIMITED` row whose `suppressed_count` says how many were suppressed, so the magnitude of
probing survives. A principal who doesn't return has the count written when its window is evicted
from the bounded, expiring in-memory cache, or at shutdown; only a crash, or a database failure at
that moment (logged with the count), can lose it - the window's first summary row is already
durable. The budget is in memory, so with several application instances each bound applies once per
instance. By default one principal can cause at most about 202 rows per hour per instance (about
436,000 over the 90-day retention).

**Retention.** `AuthorizationDenialAuditRetentionService` deletes rows older than
`app.authorization-denial-audit.retention` (90 days by default), every `cleanup-interval` (1 hour),
in batches of `cleanup-batch-size` (5,000) rows per transaction, using V47's `occurred_at` index.
Several instances running it at once is harmless. All of these values are deployment configuration
in `application.yml`.

### Security master: lazy creation and manual mode (US-12-01)

`security` is created only when a workspace first references an instrument (FR-SMD-001) and is
shared afterwards (FR-SMD-004). `POST /api/v1/securities` finds or creates by ISIN;
`GET /api/v1/securities?isin=` looks up without ever writing (FR-SMD-007), and
`GET /api/v1/securities/{id}` is the only way to find a security that has no ISIN. There is
deliberately no search or listing of the shared master: a hand-entered private holding must not be
discoverable by another workspace. Rules that follow from the table being global, unscoped data:

- **Existing wins, visibly.** A second caller supplying a different name, currency or type for a
  known ISIN gets the existing row back unchanged, with an `X-Security-Ignored-Fields` header
  naming which supplied values differed (absent when nothing differed). Shared rows are never
  edited by a caller, with one exception: on a record an import added (#779), the first caller to
  supply a value that nobody has given yet fills it in. These are the fields without provenance and
  those marked `IMPORT`/`DERIVED`. A workspace-specific change is an override
  (`workspace_security_override`, US-12-04); note that a wrong `denominationCurrency` or
  `instrumentType` on the shared row therefore cannot be corrected by the workspace that
  introduced it, only overridden per workspace - US-12-04 must cover those fields.
- **No tenant traces.** Neither the row nor its `security_field_provenance` names the workspace or
  user that caused it to exist; a hand-entered value has source `MANUAL` (NFR-LIC-007).
- **Race-safe.** Creation is `INSERT ... ON CONFLICT DO NOTHING`, so two workspaces creating the
  same new ISIN at once yield one row (a caught unique violation would abort the PostgreSQL
  transaction).
- **Retry-safe without an ISIN.** An optional `idempotencyKey` makes a no-ISIN create safe to
  retry. It is stored only as a SHA-256 of workspace id and key inside the synthetic key
  (`MANUAL-<hex>`), so it is not recoverable and never collides across workspaces. Without a key
  every call creates a new record (`MANUAL-<uuid>`). A key together with an ISIN is a 422.
- **Who may create.** EDIT on at least one active account in the caller's workspace, and at most
  `app.rate-limit.security-create` requests per source (default 30/min), since every insert is
  visible to every tenant. Lookups are not rate-limited by this rule.
- **Manual mode is the supported baseline** (NFR-LIC-004/008, NFR-CON-004): no external
  reference-data provider is configured (OPEN-005), so a record is entered by hand (name,
  denomination currency, instrument type, asset class; ISIN optional and check-digit validated).
  The asset class is stored as one 100% `security_asset_class_weight` row flagged estimated.
  `legalName` is optional; when omitted it is set to the display name and its provenance
  confidence is `DERIVED`. Downstream code cannot tell such a record from a provider-fed one.
- **Completeness (FR-SMD-011).** The response lists the analysis-relevant fields still missing
  (`securityCountry`, `issuerCountry`, and `gicsSubIndustry` for equity instruments). Until a
  story can set a GICS code, a manual equity is always reported incomplete on `gicsSubIndustry` -
  that is the honest state, not an error.
- **Vocabulary.** `V32` adds a `CHECK` on `security.instrument_type` (EQUITY, ETF, FUND, BOND,
  CRYPTO, DERIVATIVE, OTHER; NULL allowed) so no other writer can put an unrecognised value into
  shared data. `CRYPTO` (an instrument type) and `CRYPTOCURRENCY` (an asset class) are different
  vocabularies on purpose; adding a type is a one-line migration.

### Snapshots: manual entry (US-25-01)

`POST /api/v1/accounts/{id}/snapshots` records a statement balance, and for an account that
`holds_positions` its per-security quantities, as a `MANUAL` `account_snapshot` with
`snapshot_holding` rows (FR-REC-006). It never touches the ledger (RULE-025).

- **Currency and sign.** A snapshot is always in the account's own currency - `native_currency`,
  or for a credit card its `billing_currency`, which its ledger is summed in (not client input;
  `V33` guards it, `V58` corrected the guard for cards) - and its balance uses the same convention
  as the ledger-derived balance (a liability's balance is the positive amount owed), so US-25-02
  can compare the two directly.
  `reported_cost_basis` is a total in `reported_cost_basis_currency` (`V125`, #527): the account
  currency or another (often the security's). NULL means unknown, as for rows before `V125` whose
  statement value was not in the account currency (nor, without a value, its security); such a
  position has no gain. A manual replace keeps it unknown when the client sends the same cost
  basis back without a currency. For a cost basis in another currency,
  `cost_basis_in_account_currency` is its cost at the purchase-date rate(s), as reported; it is
  never derived at today's rate. Beside a cost basis in the account currency it must stay NULL
  (trigger `snapshot_holding_account_cost_guard`, since a CHECK cannot read the snapshot's
  currency).
- **Holdings** reference existing security-master ids only (create first via `POST
  /api/v1/securities`), at most once per snapshot (`V33`'s `uq_snapshot_holding_security`). A
  balance may be omitted when holdings or foreign cash are given.
- **Foreign cash.** A position-holding account may record one entry per foreign currency
  in `snapshot_foreign_cash`. The API preserves these entries on a replacement that omits
  `foreignCashBalances`; an explicit empty list clears them.
- **Duplicates and corrections.** A second `MANUAL` snapshot for the same account and date is a
  409 carrying `existingSnapshotId`; `PUT .../snapshots/{snapshotId}` replaces a `MANUAL`
  snapshot's balance and holdings and sets `updated_at`/`updated_by` (`V33`). Snapshots from any
  other source are never replaced. A member may correct one position of an imported (`DOCUMENT`)
  snapshot (`PUT .../holdings/{securityId}/correction`, `V133`, #689): `quantity`,
  `reported_value` and the cost basis columns then hold the figures in effect, and `statement_*`
  what the statement said, which imports and rollbacks go on comparing and `DELETE` brings back.
- **Isolation.** `account_snapshot` and `snapshot_foreign_cash` use workspace RLS.
  Holdings inherit isolation through the parent snapshot.

### Opening balances (US-25-04)

An account's dated opening balance (FR-REC-007) is its one `account_snapshot` with
`is_opening_balance = TRUE`, written only through `/api/v1/accounts/{id}/opening-balance`; see
`calculation-methodology.md` for how it values the account.

- **One per account.** `V58`'s partial unique index `uq_account_snapshot_opening_balance` on
  `(account_id) WHERE is_opening_balance`; regular snapshots are unaffected. A second `POST` is a
  409 carrying `existingOpeningBalanceId`; a race between two first ones is a 409 `RETRY`.
- **Shape.** `chk_account_snapshot_opening_balance_manual`: `source = 'MANUAL'` and a non-null
  `balance`. No `snapshot_holding` rows (opening holdings with cost basis are US-25-05). It shares
  the `(account_id, snapshot_date, source)` key with regular manual snapshots, so one on the same
  date is a 409 naming the other, in both directions.
- **Listed, not edited, as a snapshot.** `GET .../snapshots` includes it (`openingBalance =
  true`); `PUT .../snapshots/{id}` on it is a 409, so the earlier-transactions guard cannot be
  bypassed. `PUT`/`DELETE .../opening-balance` replace or remove it under `If-Match`.
- **No new capability flag.** Whether its account's value stays unknown (a holding account) is
  read from the existing `holds_positions`, which defaults to true for `SECURITIES`,
  `MANAGED_MANDATE` and `CRYPTO` and may be set for e.g. a pension that holds funds.
- **Replaced in place and hard-deleted - an exception to FR-LIF-001.** The deletion matrix says a
  snapshot is never hard-deleted but superseded and retained. That rule protects what an
  institution reported. An opening balance is the member's own starting point, not an observation,
  so `PUT` overwrites it and `DELETE` removes the row, and no history of earlier values is kept
  (`updated_at`/`updated_by` show only the last change). Product-owner decision on the #241
  review, 2026-10-03; a change history comes with the financial audit log (FR-AUD-001, EPIC 31).
  Regular snapshots keep the FR-LIF-001 rule.
- **Card snapshots before V58.** V58 stops with `account_snapshot_card_currency`, naming them, if a
  credit card has a snapshot in its native currency while its billing currency differs (recorded
  under V33's rule). It cannot be converted without a rate and is not relabelled silently: delete
  it, or re-record it in the billing currency, then restart. `CardSnapshotCurrencyMigrationTest`.
- **Not recorded yet.** A read, replace or delete without one is a 404
  `OPENING_BALANCE_NOT_RECORDED`, only ever after the account access check; an account the caller
  cannot see stays a plain `NOT_FOUND`.


### Cash reconciliation (US-25-02)

The newest non-opening `account_snapshot` with a balance is the observed provider/member figure
against which the cash ledger is reconciled. The engine writes an account-level
`reconciliation_result` (`affected_security_id IS NULL`) only when the two figures differ; V60's
partial unique index `uq_reconciliation_result_snapshot_cash` guarantees one such result per
snapshot without constraining the later per-security reconciliation rows.

- **Derived side.** The same US-25-04 convention is used: opening balance plus live ledger rows with
  `opening_date < booking_date <= snapshot_date`; liabilities invert the cash-direction ledger
  sign. Without an opening balance at or before the snapshot, there is no comparison and the API
  reports `NOT_RECONCILABLE / NO_OPENING_BALANCE`.
- **State.** A non-zero difference is `OPEN`; exact agreement creates no row, or changes that
  snapshot's existing `OPEN` row to `RESOLVED`, keeping its `difference_amount` and
  `probable_cause` as history. Reconciling locks the snapshot row first, so two concurrent ledger
  writes on one account update one result instead of colliding on the unique index. A newer snapshot changes older open results to
  `SUPERSEDED`. Member decisions (US-25-03) cover one exact amount, see below.
- **Cash scope.** This story reconciles transaction-backed accounts that do not hold positions.
  Holdings accounts and ledger-less accounts remain `NOT_RECONCILABLE / CASH_SCOPE_NOT_APPLICABLE`
  until the investment reconciliation slice lands.
- **Isolation.** `reconciliation_result` already carries `workspace_id` and is under V20's
  ENABLE + FORCE RLS policy. Cross-tenant coverage explicitly exercises the table.

### Reconciliation decisions (US-25-03)

`POST /api/v1/accounts/{accountId}/reconciliations/{id}/accept|dismiss|reopen` need `EDIT` on the
account and the result's `version` in `If-Match` (V62). Only the result of the account's newest
snapshot can be decided on; a superseded one, or one not in the state the action applies to, is a
409 `RECONCILIATION_STALE` with the current `status` and `differenceAmount`.

A decision first re-evaluates the comparison, and a `RECONCILIATION_STALE` or
`RECONCILIATION_FINALIZED` 409 commits that re-evaluation (`noRollbackFor`), so the reload shows the
figure the 409 named. It is an ordinary engine run with the requesting member as its actor: when it
withdraws an adjusting row the ledger has overtaken, `deleted_by` names that member although their
request was answered with the 409. The engine would have withdrawn the row on the next write anyway;
V39 only requires an actor, and the member whose request revealed the change is the closest one.

- **Accept** (`note` required) inserts a `transaction` of type `VALUATION_ADJUSTMENT`, `source =
  'MANUAL'`, dated to the snapshot, for the missing ledger amount (asset: the difference;
  liability: its negation), and links it as `resolution_transaction_id`; status `ACCEPTED`. The
  member's note is the row's `notes`; it has no `merchant_description`, so no server-chosen
  language is stored and a client labels it from its type and `reconciliationAdjustment`. The
  row names its owner in `transaction.reconciliation_result_id` (V63), written on insert and frozen
  by the append-only trigger, so a withdrawn row still names it. That link, not the type, makes a
  row a reconciliation adjustment: a `VALUATION_ADJUSTMENT` that no result booked (a future
  investment valuation or import) is an ordinary row. The type is not accepted by `POST
  /transactions`, is not categorized, and is in no cash-flow figure. Correcting, removing, restoring or categorizing the row directly is a 409
  `RECONCILIATION_ADJUSTMENT_LOCKED` (its `removal` is `null`): only its result's reopen takes it
  back. The ledger shows where the row stands in `reconciliationAdjustment`: `REOPENABLE`,
  `FINALIZED` or `WITHDRAWN`; the 409 carries the same value.
- **Dismiss** (`note` required) sets `DISMISSED`; the account shows `DISMISSED_DIFFERENCE` with the
  amount and no `OPEN_RECONCILIATION_DIFFERENCE` warning.
- **Reopen** sets `OPEN` again (FR-STA-003). For an accepted result it soft-deletes the adjusting row
  (`deleted_by` = the member) and clears the link; the difference is then re-evaluated at once.
- **The engine keeps decisions honest.** An `ACCEPTED` result stays while the account agrees. Once a
  ledger or snapshot change makes it disagree, the engine soft-deletes the adjusting row
  (`deleted_by` = the member whose write caused it) and re-evaluates: booking the missing row
  afterwards therefore ends `RESOLVED`, any other change `OPEN` with the real difference. A
  `DISMISSED` result stays while the difference is the dismissed amount, becomes `RESOLVED` on
  agreement and `OPEN` on any other amount. `resolution_note` is kept on reopen, so the history
  still says why it had been decided.
- **A lost comparison basis retires decisions too.** When the newest snapshot can no longer be
  compared (its opening balance is deleted or moved past it, or the account leaves cash scope), a
  decided result on it becomes `SUPERSEDED` like an open one, and an accepted one's adjusting row is
  soft-deleted (`deleted_by` = the member whose write caused it). Once the basis is back, the
  difference shows as `OPEN` again for a new decision.
- **A newer snapshot finalizes older decisions**, like a closed period. That snapshot was compared
  against a ledger containing the decision (an accepted one's adjusting row included), so taking
  it back would rewrite a comparison that is already closed. An `ACCEPTED` or `DISMISSED` result
  whose snapshot is no longer the newest reports `finalized: true`; reopening or deciding on it
  again is a 409 `RECONCILIATION_FINALIZED`, and its adjusting row stays (`FINALIZED`). A
  correction goes into the newest comparison: if the missing row turns up later, the newest
  snapshot shows the overlap as an open difference, which the member accepts as a visible
  counter-adjustment. Finalization is derived, not stored, so it follows a snapshot whose date is
  edited later. If the opening balance is later moved past a finalized decision's snapshot, its
  adjusting row falls before the new starting point and is left out like any earlier row; the row
  carries `BOOKED_BEFORE_OPENING_BALANCE`, but the account does not raise
  `TRANSACTIONS_BEFORE_OPENING_BALANCE` for it: the new opening balance already contains that
  correction, and the locked row gives the member nothing to act on.

### Category taxonomy: shared defaults, workspace customisation (US-08-04)

`/api/v1/categories` manages a workspace's reporting taxonomy: the shipped defaults
(`workspace_id IS NULL`, `V19`) plus the workspace's own categories. Decisions are recorded on
issue #144.

- **Defaults are never edited by a workspace.** RLS keeps them out of a workspace's writes (`V65`;
  `V20` still let a `DELETE` through), and editing the shared row would change it for everyone.
  Relabelling or deactivating a default is stored per workspace in `workspace_category_override`
  (`V34`; a NULL column inherits the shipped value, and an override that overrides nothing is
  deleted). It is a user customisation a reference package must not overwrite (FR-REF-009).
  Defaults keep their shipped position; only workspace categories can be moved.
- **Codes.** Reports key on `code`, never on a label (FR-CAT-008). Workspace codes are generated
  from the English label, immutable, and carry a `WS_` prefix that defaults never use
  (`category_code_namespace`), so a future default cannot collide with a workspace code. `V34`
  also replaces V13's `UNIQUE (workspace_id, code)`, which let two defaults share a code (NULLs are
  distinct), with `uq_category_workspace_code ... NULLS NOT DISTINCT`.
- **Database label/default integrity.** `V46` mirrors the API's 100-character category-label
  limit at the database boundary for both `category` and `workspace_category_override`, rejects
  blank-after-trim labels, and enforces `(workspace_id IS NULL) = is_system_default`. This keeps
  reference-package/import/script writers aligned with the DTO contract and prevents the API's
  derived `systemDefault` flag from disagreeing with stored data. "Blank" covers tabs and line
  breaks as well as spaces, as `@NotBlank` does. Two first overrides of the same shipped default
  cannot race through `CategoryService`, which locks the workspace row before reading overrides;
  should a writer that bypasses that lock ever hit `uq_workspace_category_override`, the answer is
  a retryable 409 (`RETRY`) rather than a generic constraint conflict.
- **Service-layer rules** (`CategoryService`): at most 3 levels (a move checks the moved subtree's
  height) and no cycles; EN and DE labels unique among siblings, ignoring case; deactivation
  cascades to every subcategory, while reactivation affects one category and needs an active
  parent; `UNCATEGORIZED` and `TRANSFER_INTERNAL` can never be deactivated, deleted or given
  subcategories. A category counts as active only if every ancestor is active too, so a default a
  later reference package adds under a deactivated default is inactive as well. `requireAssignable`
  is the single check later stories (US-08-01/02) call before assigning a category: an inactive
  one is a 422. It has a batch form that loads the taxonomy once, for bulk categorization.
- **Concurrency.** Every change locks the workspace row (`SELECT ... FOR UPDATE`) before reading
  the tree, so two changes to one workspace's taxonomy run one after the other. The depth, cycle
  and sibling-label rules are checked in memory and no constraint backs them, so without the lock
  two concurrent moves could form a cycle. `PUT` also carries the `version` the client last read
  and is a 409 if the category changed since. For a default, that token tracks the workspace's
  override.
- **Deletion (FR-LIF-001).** A default is never hard-deleted (409, deactivate instead). A
  workspace category is deleted only if no transaction, split, rule, source mapping, budget line,
  categorization-log entry or subcategory refers to it; the foreign keys are the backstop for a
  reference the workspace cannot see.
- **Isolation.** `workspace_category_override` is RLS-protected like any tenant table. Its
  foreign keys cascade (`V35`), so an override goes with its workspace or with a retired default.
  `category_parent_scope_guard` stops a category being placed under another workspace's category,
  which the foreign key alone would allow, since FK checks bypass RLS.
- **Access.** Any workspace member may read; changes need EDIT on the workspace, because the
  taxonomy shapes every member's reports. Each response carries `canEdit`, so a client can hide
  the actions that would be refused.

### Automatic categorization (US-08-01)

`CategorizationService` assigns a category to every new cash or card row (`INCOME`, `EXPENSE`,
`DEPOSIT`, `WITHDRAWAL`, `INTEREST`, `FEE`, `TAX`, `REFUND`, `CREDIT_CARD_PURCHASE`) in the same
transaction that records it. `SETTLEMENT` and investment types get no category. Decisions are on
issue #145.

- **Layers, first assignable hit wins.** The layers run in this order:
  1. The workspace's active `categorization_rule`s, lowest `priority` first. `MERCHANT` is a
     case-insensitive "contains" on the merchant description; `SOURCE_CODE` is an exact code such
     as `MCC:5812`.
  2. The shipped `category_source_mapping`, trying ISO 20022 purpose, then bank transaction code,
     then MCC.
  3. `TRANSACTION_TYPE`: the category a row's own type implies, `FEE` to `FEES` and `TAX` to
     `TAXES`. This is where a card's foreign-transaction fee row lands, since it has no merchant
     or code of its own.
  4. `FALLBACK_MATCH`: the most pg_trgm-similar earlier row of the workspace whose category a
     rule or a user assigned, at or above `app.categorization.fuzzy-similarity-threshold`. It must
     share the merchant's brand word, because a shared city name alone is as similar as a shared
     brand. The query filters with pg_trgm's `%` operator, which V10's GIN trigram index serves
     (`similarity() >= t` alone scans the workspace's whole history). The threshold for `%` is set
     with `set_config(..., true)`, for the current transaction only, so it never outlives the
     request on a pooled connection.
  5. `UNCATEGORIZED`.

  A candidate whose category is inactive for the workspace (itself or an ancestor) is skipped.
  `categorizeAll` categorizes many rows (an import) against one load of each workspace's
  taxonomy, rules and shipped defaults, and resolves each distinct source code once.
- **Source codes** are read from `raw_source_data`: `mcc`, `purposeCode` and `bankTransactionCode`
  (`DOMAIN-FAMILY-SUBFAMILY`), the keys a camt import must write.
- **Provenance.** Every assignment writes a `transaction_categorization_log` row (`rule_id` for a
  rule, `confidence` for a fuzzy match). `UNCATEGORIZED` gets none, because nothing assigned it.
  Responses carry `categoryId` and `categoryAssignedBy`.
  `GET /accounts/{id}/transactions?uncategorized=true` is the actionable list (FR-CAT-013).
- **Rules** (`/api/v1/categorization-rules`): create, list and deactivate. Reading needs
  membership; changes need EDIT on the workspace. A rule is never edited, so its log rows keep
  their meaning. A `MERCHANT` value needs at least three characters, since a shorter "contains"
  would match almost every merchant. `COUNTERPARTY_IBAN` and `AMOUNT_PATTERN` are rejected until
  imports supply that data.
- **User override (US-08-02, RULE-031).** `PUT /accounts/{id}/transactions/{txId}/category` sets
  a member's own category, logged as `USER` with `is_user_override`. `DELETE` on the same path
  resets it to automatic and re-categorizes at once. Both need EDIT on the account. Any type may be
  overridden, to any assignable category except `UNCATEGORIZED`; voided rows cannot be changed.
  Every automatic path, including the internal `CategorizationService.recategorizeWorkspace`,
  skips an overridden row. The log row names the member who made the override
  (`assigned_by_user_id`, `V38`; required when `is_user_override`, `NULL` for automatic rows).
- **Override against a concurrent re-run.** The override and reset lock their row
  (`SELECT ... FOR UPDATE`) before checking it, and the re-run locks each page of rows before it
  checks them for overrides. Whichever comes second sees what the first committed, so a re-run can
  never write over an override made between its check and its write.
- **Re-run.** `recategorizeWorkspace` walks the workspace in keyset pages of 500 rows by
  `(created_at, id)`, clearing the persistence context after each page, so neither memory nor the
  override check's `IN` list grows with the workspace. A single unbounded list fails above 65,535
  rows. It writes a row only when its assignment changes: another category, or the same category
  reached another way (e.g. a rule instead of a fuzzy guess, or another rule). An unchanged
  decision writes nothing, so repeated runs don't grow the log.
- **Reading the log.** A transaction's latest log row describes its category only while the two
  still match: a reset before `V117` that landed in `UNCATEGORIZED`, or a type the engine doesn't
  categorize, wrote no row of its own. Responses, the override guard and the fuzzy matcher's
  learning query all apply that rule, and also skip a `RESET` row.
- **Reset audit (US-07-38, `V117`).** A member's reset writes one log row with `is_reset` and the
  member in `assigned_by_user_id`, never `is_user_override`. It records the automatic decision the
  reset selected, with its rule and confidence, so the next re-run finds it unchanged. A reset that
  assigned nothing is `assigned_by = 'RESET'`, with `UNCATEGORIZED` or, for a type the engine never
  categorizes, a `NULL` category. Older rows are untouched; a reset before `V117` reads as an
  automatic assignment. `GET .../transactions/{txId}/history` reads the log and the correction,
  void and restore chain as one paged timeline (`TransactionHistoryRepository`).
- **`V37`** adds the defaults `LEISURE > DINING`, `LEISURE > TRAVEL`, `HOUSING > UTILITIES`,
  `HEALTH`, `SHOPPING`, `TAXES` and `FEES`, and seeds 43 MCC and purpose-code mappings
  (FR-CAT-010: configuration, extendable by a reference package). It adds `TRANSACTION_TYPE` to
  the log's provenance values. It also backfills existing cash and card rows: the mapped MCC where
  assignable, else the type's category for a `FEE` or `TAX`, else `UNCATEGORIZED`. The backfill sets
  `row_security = off`, so a migration role that cannot bypass RLS fails loudly instead of
  updating nothing.

### Internal transfers and cash flow (US-10-01)

A transfer between two of a workspace's own accounts is never income or spending (FR-CF-001/002,
DM-05). Decisions are on issue #147.

- **Recorded as a pair.** A `TRANSFER` or `PENSION_CONTRIBUTION` with a `counterpartyAccountId`
  writes both legs at once, each in its own account's currency, both flagged `is_internal_transfer`
  and pointing at each other's account. The incoming leg links to the outgoing one through
  `related_transaction_id`. Removing or restoring either leg takes the other along (US-07-02), and
  either way the member needs EDIT on both accounts.
- **Matched when recorded separately.** `TransferDetectionService` pairs a negative
  TRANSFER/WITHDRAWAL/EXPENSE with a positive TRANSFER/DEPOSIT/INCOME on another own account: same
  currency, exact amount, at most 5 days apart. Card accounts are excluded, since cards settle
  through US-09-02. Matches reuse `settlement_match` with `match_kind = 'TRANSFER'` (`V41`): the
  debit is the "payment" leg, the credit the "card" leg, and the credit's account the "card"
  account. So confirm, reject and dissolve work as for a card settlement. Only an unambiguous
  TRANSFER↔TRANSFER pair is applied automatically; every other pair is only proposed, and a
  rejected pair is never proposed again. Confirming any match, by a member or by the system,
  rejects every other proposal of either kind that shares one of its legs. A card settlement
  and a transfer can both be proposed for the same WITHDRAWAL; card matching wins an unambiguous
  pair. A run around a date decides only pairs with a leg within 5 days of it, and loads
  candidates 15 days either side so each is judged with all competitors in view. Each run holds
  a transaction-scoped advisory lock per workspace (`pg_advisory_xact_lock`), not the workspace
  row. `V42` indexes `transaction (workspace_id, booking_date)` for that scan. The API also
  returns each match's legs as `debit*`/`credit*` fields, which fit both kinds, and
  `GET /settlement-matches?kind=` lists one kind only.
- **Cross-currency legs (US-10-06, #181).** Legs in different currencies pair when they agree
  within `app.fx.transfer-match-tolerance` (default 2%) once converted. The tolerance only
  recognises the pair; nothing is charged or recorded as a margin. The rate is the most specific
  one available: a leg's own imported rate where it converts between the two currencies (the
  debit's first), else the stored daily rate on the debit's booking date - the latest on or
  before it, direct in either direction (compared the other way round, never divided) before a
  chain via USD. No rate at all means no pair. Such a pair is always proposed, never applied by
  the system. Confirming it stores the rate its amounts imply, credit / debit at ten places, in
  `settlement_match.transfer_fx_rate` (`V51`): on the match, because a leg's
  `fx_rate_to_account_currency` converts into its own account and is frozen by the append-only
  trigger. The realised FX difference is not reported. Fetching missing rates from a provider is
  a separate story.
- **One-sided legs.** An unlinked TRANSFER leg is pending review. `POST
  …/transactions/{id}/untracked-transfer` confirms it as money moved to or from an untracked own
  account (`is_internal_transfer` with no counterparty); a counterpart recorded later still pairs
  with it. If that match is later undone, the leg is pending review again: the confirmation is
  not remembered apart from the flag.
- **Cash flow** (`GET /api/v1/cash-flow`, per month and currency; the four figures never
  overlap):
  - **income:** INCOME, INTEREST, DIVIDEND
  - **spending:** purchases, withdrawals, expenses, fees, tax
  - **saving:** internal-transfer credits into an account whose `counts_as_saving` is true from
    one whose flag is false, less the reverse. `counts_as_saving` is a declared capability, on by
    default for savings, depot, mandate, crypto, pension and vested-benefits accounts, and
    overridable. The current flag applies to every month, so changing it restates history.
  - **pendingReview:** unresolved settlements, unlinked transfer legs, and proposed pairs counted
    once. A pair's credit leg is counted when its debit is not in the same figure (another month,
    or an account the caller cannot read), so an income leg held back from income is never
    dropped.

  Voided pairs and soft-deleted rows are in none of them. Savings rate is US-10-05.

### Reference-data packages (US-01-04)

`reference_package` records which version of the shipped or imported reference data is loaded;
exactly one row is current (`uq_reference_package_current`). `GET /api/v1/admin/reference-data`
shows it, for `SYSTEM_ADMINISTRATOR` only.

- **Baselines.** V19 recorded `1.0.0-baseline`. V43 adds `1.1.0-baseline` (V37's extra default
  categories and source-code mappings) as current, and keeps 1.0.0 as history. Publication dates
  are release dates, not install dates.
- **How the two version fields relate, as built today:**
  - A package's `content_manifest` lists everything loaded while it is current. The 1.1.0
    manifest covers the catalogue, categories, mappings, fallback taxonomy and GICS, so a
    package reads as a **cumulative snapshot**.
  - Each row's `reference_package_version` names the package that **introduced** it. The
    catalogue and GICS rows stay `1.0.0-baseline`; only the mappings are `1.1.0-baseline`.
  - Nothing filters reference data by the current package. Every loaded row is used, whichever
    package is current.
- **Open for EPIC 32 (package import).** FR-REF-008 describes rollback as flipping `is_current`
  back. Under the model above, that changes the version shown but not the data in use: rolling
  back to 1.0.0 would leave the 1.1.0 mappings active. Before import or rollback is built, decide
  either to remove or deactivate rows introduced after the target package on rollback, or to
  filter reads by the current package.
- **Staleness warnings** (FR-REF-011) cover effective-dated values missing for the current
  period, never the baseline's age. Each is `{code, subject, missingPeriod}`, so a client can
  translate it. The list is empty until effective-dated reference data exists.

### Removing a transaction (US-07-02)

The ledger stays append-only (RULE-024): removing a row never changes a financial field, and
`trg_transaction_append_only` stays the backstop. The system picks the removal from the row's
provenance (FR-LIF-002b), and every response shows it as `removal`. Decisions are on issue #143.

- **T1, manual row: soft delete.** `deleted_at`/`deleted_by` (`V39`) hide the row. The entity's
  `@SQLRestriction("deleted_at IS NULL")` keeps it out of every JPA query (lists, balances, cash
  flow, matching). Native queries filter `deleted_at` themselves; only the restore paths read
  deleted rows on purpose. A soft-deleted row is restorable for 30 days
  (`POST …/transactions/{id}/restore`, listed at `GET …/transactions/deleted`), then only no longer
  restorable. It is **never purged**: FR-LIF-001 forbids a hard delete of a transaction, which
  closes OPEN-032. Its idempotency key stays taken. The one exception is the rollback of an
  unmodified import batch (below); `trg_transaction_no_hard_delete` (`V68`) enforces both in the
  database.
- **T2, imported row: void.** The original gets `voided_at`/`voided_by`/`void_reason`, with the
  reason required (`V39`). A reversing row of the same type is added, with every amount and the
  quantity negated, dated to the void (or to the original's date if that is later), and linked by
  `replaces_transaction_id` (at most one per original, `uq_transaction_reversal`). Balances sum
  both rows. Cash-flow, category, matching and re-categorization queries leave out both the voided
  original and its reversal (`replaces_transaction_id IS NULL`). The reversal gets no category and
  can never be removed on its own.
- **Linked rows (FR-LIF-007).** A card purchase's FEE row (`related_transaction_id`) is removed
  and restored with it. A settlement match that includes the removed row is dissolved: a
  confirmed match's flags on the other leg are cleared. Only open matches (proposed, confirmed)
  are removed: a rejected match is a member's decision and outlives both a void and a soft delete,
  so a restore cannot re-propose or auto-confirm the rejected pair. While a leg is soft-deleted,
  match queries leave the match out (`SettlementMatchRepository.HIDDEN_LEG_EXCLUDED`), since
  Hibernate cannot load a leg its `@SQLRestriction` hides, and the match is not actionable (404).
- **Concurrency.** Removal, correction and restore first take the import commit's advisory lock of
  the row's account and of a two-sided transfer's other account, in id order (`ImportLockService`,
  #287): an import
  commit relies on the row a preview duplicate points at staying as it is until it ends (see
  **Commit** under import batches). Then they lock every card whose matching the row can take part
  in (the account itself if it is a card, else every card using it as settlement source, plus the
  cards of existing matches), in id order, before the row. A detection run holding a card's lock
  therefore finishes before the row is hidden or voided, and never links a match to it.
- **Signs on a reversal.** `V40` exempts a reversing row from V36's `tax_withheld_amount >= 0`, as
  V36's sign rules already did, so a dividend with withholding tax can be voided; `net = gross -
  tax` still holds. The unresolved-settlement figure leaves out reversals too: voiding a card-side
  `SETTLEMENT` credit adds a negative `SETTLEMENT` row that is not a payment awaiting review.
- **Correction (US-07-06 / FR-LIF-004).** `PUT …/transactions/{id}` compares the requested
  immutable financial state with the locked row. A merchant-description/notes-only edit stays on
  the row; a financial change applies the same T1/T2 removal above and inserts a replacement in the
  same transaction. `V49.corrects_transaction_id` points from that replacement to the row it
  corrects and is distinct from `replaces_transaction_id`, which only means "reversal of a void".
  Both lineage columns are frozen by the append-only trigger. The replacement preserves source
  provenance but not `external_id`; the source row keeps that idempotency identity. A current USER
  category override is copied to the replacement after normal categorization, while the
  replacement's type is categorized and the category is still assignable; otherwise the
  replacement keeps whatever category it got like any new row.
  - The request body is the desired state: an omitted FX rate means "derive it" (a row with an
    explicit rate is then corrected), an omitted fee or counterparty means "none". An estimated
    rate sent back unchanged (a client echoing the row it read) counts as omitted, so it never
    turns a description edit into a correction and a replacement estimates its rate anew. The
    flip side: a correction cannot confirm an estimate as a disclosed rate at the same value
    (`fx_rate_estimated` stays true); only a different rate or a `billedAmount` replaces it. Only an
    omitted `mcc` keeps the original's; a different MCC is source data and corrected by
    replacement, set in the original's `raw_source_data`.
  - A description-only edit re-runs automatic categorization (rules match on that text); a member's
    override stays. The category itself is not part of a correction: `PUT/DELETE …/category`.
  - A corrected row cannot be restored (409), nor its fee row or transfer leg on its own: next to
    its replacement it would count twice. The replacement is the entry to restore or correct.
  - A row that only exists as part of another one (its `related_transaction_id` is set: the
    incoming leg of a two-sided transfer, or a card purchase's FEE row) is never corrected on
    its own (409, naming the row to correct instead, #216). Removing it removes its whole group,
    which a request for this one row could not re-create. Its description and notes stay
    editable. A restored copy of such a row (US-07-07) is linked the same way and follows the
    same rule.
- **Restoring a void (US-07-07, FR-LIF-006).** `POST …/transactions/{id}/restore` also restores a
  void within 30 days of it. The void stays untouched: the original keeps `voided_at`/`void_reason`
  and its reversal stays. An ordinary copy of the original is inserted (same account, type, date,
  amounts, counterparty name, provenance and `raw_source_data`; no `external_id`, which stays with the original),
  linked by `restores_transaction_id` (`V50`, at most one per voided row, frozen by the append-only
  trigger). The ledger reads A, -A, A', so the balance includes the original again from the copy
  on and history still shows the void. Decisions are on issue #179 / PR #218.
  - The copy is a normal row: no query special-cases "voided but restored". It is categorized
    like a new row (a member's override carries over while assignable), matched again by
    detection, and can be corrected, voided and restored again any number of times.
  - A FEE row or incoming transfer leg voided with its purchase or outgoing leg is restored
    through that head row, from whichever row the member restores: the group comes back whole and
    the copies link to each other. A row voided on its own (e.g. a waived fee) is restored alone,
    linked to its parent's current copy. A two-sided transfer needs EDIT on both accounts, and
    both accounts' cards are locked before any row.
  - A rejected settlement match on a voided row is carried to its copy, so detection never
    re-proposes a pair the member rejected (as for a soft delete).
  - A void older than 30 days, already restored, or made by a correction (`corrects_transaction_id`)
    is not restorable (409). `GET …/transactions/deleted` lists every restorable row of both tiers.
- **Import batch rollback (US-07-05, FR-LIF-002c/010/011).** Imported rows are removed in bulk
  only by rolling back their batch, never by a multi-select; see "Import batches" below. The batch
  path deletes an unmodified batch's rows outright and voids a modified batch's rows through the
  same T2 code (`TransactionRemovalService#voidRows`).
- **Hard delete guard (V68).** `trg_transaction_no_hard_delete` (`BEFORE DELETE`) raises unless
  the row has an `import_batch_id` equal to the transaction-local setting
  `app.import_rollback_batch_id`, which only `ImportRollbackRepository#deleteTransactions` sets
  (`set_config(..., TRUE)`) and clears right after its delete; `trg_transaction_no_truncate`
  refuses a `TRUNCATE` (a `CASCADE` from `workspace` included). The guard catches application
  bugs; it is no boundary against SQL run as the application's own role, which can set the same
  setting. Test cleanup that empties the ledger goes through `LedgerCleanup` (triggers off for
  that one statement). `V68` also indexes the columns that reference a transaction and had no
  index (`related_transaction_id`, `import_row_raw.resulting_/duplicate_of_transaction_id`,
  `reconciliation_result.resolution_transaction_id`, `tax_lot.acquisition_transaction_id`): a
  delete checks each foreign key per row.
- **T3.** Every removal, restore and rollback reconciles each account it touched again
  (US-25-02), from the earliest booking date it changed.

### Workspace display currency (US-06-05)

`workspace.currency CHAR(3) NOT NULL DEFAULT 'CHF'` is the default currency for workspace-level consolidated
figures such as net worth. Existing workspaces are backfilled from the oldest login-capable
member's `app_user.reporting_currency`, falling back to CHF when no login exists. Since #414,
Standard User provisioning uses the selected currency or the CHF default. The per-user
`reporting_currency` remains a personal client preference and is not used by the server as the
workspace-total default.

Portfolio-level figures default independently to
`portfolio.portfolio_currency` (V3's `financial_institution.container_currency`, renamed by V111), while an account balance defaults to the account's
own native (or credit-card billing) currency. Read endpoints may request another ISO 4217
`currency` for presentation; this never rewrites the underlying account, transaction or
valuation data.

### FX import interval (US-06-07)

`fx_import_setting` (`V61`) is global, not tenant data: one row, enforced by a `singleton BOOLEAN`
column that is always `TRUE` and unique. `V61` inserts that row, so the setting has a `version`
for `If-Match` (ADR 0004) before anyone changes it. `import_interval_hours` is `NULL` until a
`SYSTEM_ADMINISTRATOR` sets it through `PUT /api/v1/admin/fx-import` to 1, 2, 6, 12 or 24
(`CHECK`); until then the deployment's `FX_IMPORT_CRON` applies.

A stored interval wins over `FX_IMPORT_CRON` at every start: the scheduled-import trigger bean
builds its cron from the row, and `spring.quartz.overwrite-existing-jobs` replaces the stored
trigger with it. Otherwise the next redeployment would silently undo the administrator's choice.
An interval runs clock-aligned in `FX_IMPORT_CRON_ZONE` (`0 0 0/6 * * ?` for 6 hours, midnight
for 24). Across the autumn DST fall-back, elapsed time to the next local clock boundary can be one
hour longer; after a runtime change the service adds a one-shot deadline import only in that case,
so the response's next run is still no later than the selected interval. A change updates the row,
writes `admin_audit_log` (`FX_IMPORT_INTERVAL_CHANGED`, from and to) and reschedules the stored
Quartz trigger in one transaction. The JDBC job store joins Spring's transaction on the
shared data source, so all three take effect together or not at all, on every node.

### Import templates (US-07-03)

`import_template` (`V15`, `V64`) describes one institution's CSV export as data, never code
(FR-IMP-020). It has `category`'s per-command RLS policies (`V65`, see section 4): a row with a
`NULL` `workspace_id` is a shipped template every workspace reads and none writes; the others
belong to one workspace. The application connects as a role that may bypass RLS in some
deployments, so `ImportTemplateRepository` filters on the workspace as well.

**Versioning (FR-IMP-023).** Every version of a template is its own row. The rows of one template
share `template_family_id`, and exactly one of them has `is_current` (partial unique index
`uq_import_template_family_current`). A change to any parse-relevant column (everything but
`name` and `institution_catalogue_id`, plus `header_columns`) inserts a new row with
`template_version` + 1 and `effective_from` = today, after setting `is_current = false` on the old
one in the same transaction. The old row is never changed again (JPA maps those columns
`updatable = false`), so an `import_batch` that points at it through `template_id` and
`template_version_used` can always be re-parsed exactly as it was. A name or institution change
updates the current row in place. `version` is the `If-Match` revision of ADR 0004; a write to a
retired version is a 412 naming the current one.

**Fingerprint (FR-IMP-022).** `header_columns` keeps the header cells of the sample the template
was built from (a JSON array; `NULL` for a file without a header row, `header_row_index = -1`).
`header_fingerprint` is derived from it on the server: SHA-256 (hex) of the cells, each trimmed
and lower-cased, joined by the ASCII unit separator (U+001F). Detection reads an uploaded file with
each active template's own encoding, delimiter and skipped rows, and ranks an exact fingerprint
before a header that merely holds every mapped column.

**Shipped templates (US-07-15, V75-V79).** Until the reference-package importer (EPIC 32) exists,
Flyway ships one template per supported bank document (DKB, PostFinance, Sparkasse account, card
and loan, Yuh, LBS; formats in `import-source-analysis.md`). Each has a fixed literal id, equal to
its family id, so every installation - and a later reference package publishing its next version -
knows it by the same id. A shared row satisfies no insert policy (V65), so each migration sets
`NO FORCE ROW LEVEL SECURITY` for its insert and `FORCE` again before it commits: today's
superuser migration role does not need it, but the planned owner-only migration role (see section
4, "Production hardening") does. Each template's synthetic fixture is named by
`fixture_reference`, and `ShippedImportTemplatesIntegrationTest` detects and dry-runs every one. `V80` records this content as
reference baseline `1.2.0-baseline`. A shipped template's next version (V88: Sparkasse CSV-CAMT
and loan statement, version 2) is a new row of the same family with a fixed id of its own; the
previous version stays, no longer current, for the batches that used it.

**Delete and deactivate (FR-LIF-001).** A template is hard-deleted with all its versions only
while no `import_batch` references any of them; otherwise it is deactivated (`is_active =
false`), which hides it from detection and from the default list.

`column_mapping` maps canonical fields (`bookingDate`, `amount` or `debitAmount` + `creditAmount`,
`currency`, `description`, ...) to a header cell's text or a 0-based column index;
`type_mapping` maps source type texts to cash `transaction_type`s. A credit-card template
may also map `originalAmount`, `originalCurrency` and `exchangeRate`. A foreign purchase is
recorded in its original amount and currency with the statement's billed amount as `billedAmount`,
so the ledger derives the exact rate and no estimated daily FX rate is used; the printed
`exchangeRate` (rounded, and quoted either way round by different banks) stays in the row's source
data only. Card accounts
(`has_statement_cycle`) infer `CREDIT_CARD_PURCHASE` for negative rows and `SETTLEMENT` for
positive rows only when neither a type-column mapping nor a description pattern applies.
A refund is explicitly `REFUND` via the type column or versioned
`description_type_patterns` (V71): one bounded RE2 expression per target type, matched
case-insensitively anywhere within the mapped description. A conflict is an error, not an
arbitrary choice. Refunds reduce spending and do not enter settlement matching.
A parsed booking strictly before the account's dated opening balance receives advisory
`IMPORT_ROW_BEFORE_OPENING_BALANCE`; it remains importable but is excluded from the
ledger-derived balance under US-25-04. Bookings on the opening date are not warned.
An unmatched positive settlement receives the advisory
`IMPORT_ROW_CARD_SETTLEMENT_UNMATCHED` warning. Sprint 5 imports only
`CASH_TRANSACTIONS` with `account_identification_strategy = USER_SELECTED`; the parser refuses
the other values with `IMPORT_TEMPLATE_UNSUPPORTED`.

**Optional row filters (V72, #269).** A versioned import template may define `row_filter`: a
JSONB object with a string `column` and an array `acceptedValues` (`chk_import_template_row_filter`)
of 1 to 32 distinct values; a request with more is a 400 as it is read, the other rules a 422
`IMPORT_TEMPLATE_INVALID`. Values are compared ignoring case and the spaces around them, also
non-breaking ones, which bank exports pad cells with. The column follows the column mapping's
rules: an unambiguous header name or a 0-based index (required for a headerless file); a PDF
template names one of its layout's cells. A row whose value is not accepted, or whose cell is
blank, stays in the preview as `SKIPPED` with `IMPORT_ROW_FILTERED` and without booking values
(`amount`, `booking_date` and `currency` are NULL), is no error and is never committed. Only rows
read into cells are filtered: a PDF line the reader could not read keeps its own error, and a row
too short to hold the filter column is `IMPORT_ROW_COLUMN_MISSING`. Under a checked running
balance, a filtered PDF line carries on from the balance it states; one that states none pauses
the check until a booking states one again, since a pending booking may or may not be in the
balances below it. A file whose header lacks the filter column fails as `IMPORT_TEMPLATE_MISMATCH`,
its `missingColumns` naming it with any mapped column the file lacks, and template detection does
not offer such a template. Changing the filter creates a new template version; existing templates
have no filter and keep their previous behaviour.

**PDF statements (V66, #268).** `file_format` says how the file is read: `CSV`, `PDF_TEXT` (the
PDF's text layer, PDFBox) or `PDF_OCR` (a scanned PDF, rendered and read by a local Tesseract
process; nothing leaves the server). OCR is switched off unless `app.import.ocr.enabled`
(`IMPORT_OCR_ENABLED`) is set: a misread digit is still a valid amount, so it stays off until #276
adds a confidence threshold below which a row is an error; while off, an OCR read is a 503
`IMPORT_OCR_UNAVAILABLE` and no `PDF_OCR` template can be saved (a 422 on `fileFormat`). A PDF
template carries `pdf_layout`: column names (at most 100 characters each), a row
pattern whose capture groups are the cells, a record-start pattern that marks booking lines, and
a document marker the statement must contain. The text of each page is rebuilt line by line with
every word's position on the page (PDFBox, sorted by position; the line text is exactly what
PDFBox's text stripper writes, so a layout of these four fields reads as before). The optional
fields add to those four without changing them (#268), all of them read in one pass over the
lines:

- `headerLabels` (text layer only, a 422 for `PDF_OCR`): the labels of the booking table's header
  line. A line holding every label in order is a header line, never a booking, and sets the
  columns for the lines below it: each label spans its words on the page, and a word of a booking
  line is the cell of the label it overlaps most (the nearest when none), named by the label. So an
  unsigned amount under `BELASTUNG` is a debit through the existing `SEPARATE_DEBIT_CREDIT` rule,
  and a table that moves between pages is still read by its labels, never by coordinates. A word
  is placed by position alone: text that runs on past its column's label (a long description
  under `REFERENZ`) lands in the next column's cell, so a template maps a column such as the
  external id only where the bank keeps its text within the column. A header line that the
  record-start pattern finds too is the row error `IMPORT_ROW_LINE_AMBIGUOUS` (the line, and
  `headerLabels`): it still sets the columns, but a booking line holding every label would
  otherwise vanish without a trace.
- `continuationColumn`: lines after a booking line that are no booking are appended whole to that
  column's cell (a counterparty, an IBAN). When it is a header label, only lines that start in its
  column: a remark at the margin ends the booking. A header line ends the booking too, except the
  table header the next page repeats at its top: a booking at the foot of a page continues below
  it, its own cells read by its page's columns and its continuation lines placed by the next
  page's. A second table header on that page ends it. Text layer only (a 422 for `PDF_OCR`): OCR
  reads every page as one text, so it cannot tell a page footer from a continuation line. A
  booking with more than 20 continuation lines is the row error `IMPORT_ROW_CONTINUATION_TOO_LONG`
  rather than a row with the rest of the statement in its description.
- `continuationEndPattern` (needs `continuationColumn`): a matching line that is no page furniture
  ends the booking above it, and no line continues one until the next booking line - e.g. the
  closing text after a statement's last booking, which a continuation column that is no header
  label would otherwise append to it.
- `sectionPattern` and `sectionColumn`: a matching line starts a section, and its first capture
  group is the `sectionColumn` cell of the section's bookings (with currency mode `PER_ROW`, its
  currency). Text before the first section, such as a summary page, is ignored, except a table
  header line, so one header above all sections sets their columns. A line below such a table
  header that the record-start pattern finds and no balance line pattern does is the row error
  `IMPORT_ROW_LINE_BEFORE_SECTION` (the line): a section pattern that misses the first section's
  title would otherwise drop that section's bookings without a trace. A dated line of the summary
  above any table header stays no row; without header labels nothing tells it from a booking, so
  such a layout reports none. A marker of the section's own
  value at the top of a later page (no booking on that page before it) repeats the section's title
  there and does not start it again: the running balance goes on, and a booking at the foot of the
  page before keeps its continuation lines. A balance line between such a marker and the next
  booking only states the balance that booking starts from, as at a section's start, since the
  marker may also open a new section of the same value (a second account in that currency).
  Nothing else tells the two apart: a second section of the same value that opens at a page's top
  without such a balance line continues the running balance of the section before, so its first
  booking is the row error `IMPORT_ROW_BALANCE_MISMATCH` - reported, never imported unchecked. A
  marker below a booking on its page always starts a new section. A section's start
  that the record-start pattern finds too is also the row error `IMPORT_ROW_LINE_AMBIGUOUS` (the
  line, and `sectionPattern`): it starts the section, but a booking a too-broad section pattern
  takes would otherwise vanish, since a section starts with no balance to check it against.
- `balanceLinePattern` and `balanceColumn`: a matching line states a balance (its first capture
  group) and is never a booking. Each booking is checked against the balance before it (the one
  stated since the last booking, or the last booking's): stated balance = balance before + amount,
  compared exactly. A mismatch is the row error `IMPORT_ROW_BALANCE_MISMATCH`, which catches an
  amount or sign read from the wrong column; the next booking starts from the balance the statement
  prints, so one misread row does not fail the rows after it. A section starts with no balance.
  A balance line below a booking (before the next booking of its section, e.g. the section's
  closing balance) must state the balance the bookings lead to; otherwise the balance line is an
  error row of its own, `IMPORT_ROW_BALANCE_LINE_MISMATCH` with the line as its raw data, since a
  booking above it was not read as one - for instance a line the balance line pattern took for its
  own. The bookings around it keep their own status, so the ones read correctly still import. A
  balance that the template's amount rule does not read (e.g. a trailing minus, `1.234,56-`, or a
  debit suffix, `1.234,56 S`) states nothing, in the balance column as on a balance line: it checks
  nothing, the booking beside it keeps its own status (the balance column only checks the
  amounts), and the running balance goes on from the booking's amount, so the next balance that is
  an amount checks that booking too. Without `balanceColumn`, nothing
  checks a balance line, so one the record-start pattern finds too (e.g. a dated opening entry) is
  also the row error `IMPORT_ROW_LINE_AMBIGUOUS` (the line, and `balanceLinePattern`), never a
  silently skipped booking. Every PDF row counts against the file's row limit, a balance line's
  error row included; a PDF row's number is its place among the rows, not an index into the
  statement's booking lines. Carry-forward lines that state the balance at a page break (e.g.
  `Uebertrag`) belong in this pattern: their amount changes from page to page, so they are no page
  furniture, and a continuation column would otherwise append them to the page's last booking. As
  balance lines they continue no booking, and with `balanceColumn` the one below a booking is
  checked like a closing balance. A balance line pauses the booking above it: lines below it on
  that page no longer continue it, but a balance line at the top of a later page, before any
  booking there, carries it over, so a booking split across the page keeps the continuation lines
  below the carry-forward line on the next page. The amount representation applies to balances
  too: with `NEGATIVE_IN_PARENTHESES`, `(1,100.00)` is a negative balance.

Lines repeated in the top or bottom three lines of every page, or every page but one, are page
furniture and never continue a booking. In a text layer the line must also sit at the same place
on those pages, within 6 points of the same distance from the page's top or from its bottom edge:
a page header or footer is printed at a fixed place (a footer keeps its distance from the bottom
also on a portrait first page before landscape ones), while a counterparty that happens to end a
booking at the foot of each page moves with the bookings above it and stays in its booking. Only
page numbers set their digits aside - `Seite 2 von 3`, `Page 2/3`, `Blatt 2`, `S. 2` anywhere in
the line, or a line that is just `2/3` or `- 2 -`; dates, transaction references and account
identifiers must repeat exactly, so distinct references at the foot of each page remain in their
bookings. A word's text is the text the line holds for it, a ligature glyph resolved (`ﬁ` reads
`fi`), so a header label is found on the page exactly as detection finds it in the text. A line a
pattern marks as a booking, balance, section or header is never furniture, so no booking is ever
dropped as one. A row's raw data also keeps the whole booking line with its continuation lines,
under `#line`, a name no layout column or header label may take. All patterns are RE2 (linear-time matching, no
backreferences), so a member's pattern cannot backtrack catastrophically; RE2 is linear in its
compiled program too, so a pattern whose program would exceed 2,000 instructions
(`Re2Patterns`, e.g. nested counted repeats) is refused with a 422. From the cut columns on,
a PDF row goes through exactly the CSV rules; a booking line the row pattern misses is the row
error `IMPORT_ROW_LINE_UNMATCHED`. The layout's cell names (its columns, then its header labels,
then its section column) act as the stored header columns. A dry run reports the header
fingerprint of a PDF only when the statement holds the header line of its labels. A PDF template stores a
`header_fingerprint` only of its header labels, the one part of its names read from the file;
without labels, it stores none.
Detection differs from CSV: a PDF has no header row to read, so a `PDF_TEXT` template is a
candidate when the statement holds its marker and at least one booking line, and an exact header
match when it also holds the header line of the layout's labels (a layout without labels is never
one; a statement with the header line but no booking line is no candidate at all). The PDF is read once per
detection, however many PDF templates there are; an OCR template is never a candidate (OCR per
candidate is too slow). A PDF without a text layer is therefore a 422 `IMPORT_PDF_NO_TEXT` from
detection, not an empty list, so the member learns why no template fits. Limits: 20 pages, no encrypted PDF, no damaged PDF (it is parsed strictly,
never repaired), every stream decoded once into a counter the moment the parser meets it, before
PDFBox or anything else decodes it (16 MiB per stream, 64 MiB in all, images of at most 50 million
pixels: PDFBox decodes a whole stream into memory, already while loading the cross-reference and
object streams, and a few hundred kilobytes can inflate to gigabytes), at most 20,000 objects
declared by the cross-reference sections and object streams together (a few bytes declare one
object, and PDFBox keeps several in memory for each: a 24 KB file declaring 2.7 million exhausted
a 512 MB heap; the samples declare at most about 300), at most one million drawing
operations per read (forms drawing each other over and over make a tiny file run for hours; a real
statement page runs a few thousand) within 30 s for the text layer, 200,000 characters per read
(counted one by one as they are shown: a single text operator can show millions, and each is an
object until its page is read; the longest sample holds about 20,000), four PDF reads at a time (a further one waits 5 s, then is a 503 `IMPORT_PDF_BUSY` with
`Retry-After`), OCR pages of at most 1500 points a side, two OCR documents at a time, 30 s per page
and 120 s per document, rendering included (busy or too slow: a 503 with `Retry-After`). These
concurrency limits hold per backend process: each instance reads its own four PDFs and two OCR
documents at a time; an OCR read gives its read turn back once its pages are checked, so a
recognition (up to two minutes) holds only its OCR slot. A readable PDF over any of these limits
is a 422 `IMPORT_PDF_LIMIT_EXCEEDED` (a shorter export helps); a damaged or encrypted one is
`IMPORT_FILE_MALFORMED`. Detection and dry runs parse after
their read-only transaction has ended, so OCR never holds a pooled connection.

### Import batches (US-07-04)

A member uploads a bank file for one account, previews what its import would do, adjusts it and
commits it (`/api/v1/accounts/{accountId}/imports`, `ImportBatchService`, `ImportCommitService`).
Nothing reaches the ledger before the commit, and every endpoint needs `EDIT` on the account (the
rows are raw bank data); anything else is the audited 404.

**Status machine.** `UPLOADED` (stored, no template yet) -> `PARSED` (rows previewed; a parse
again replaces them) -> `COMMITTED` -> `ROLLED_BACK` or `VOIDED` (US-07-05, below);
`UPLOADED`/`PARSED` -> `DISCARDED`. A step the status does not
allow is a 409 `IMPORT_BATCH_STATE`, so a retried commit never imports twice. Parse, row
inclusion, commit and discard need `If-Match` on `import_batch.version`; changing a row's inclusion
moves the batch's version, so a commit always confirms the rows as last seen. An upload parses at
once when a template is given or exactly one template's header fingerprint matches; otherwise the
answer lists the candidates.

**File storage.** `import_file` holds the original bytes (at most 5 MB, `IMPORT_MAX_FILE_SIZE`),
their SHA-256 and media type, keyed by the batch and under its own RLS policy, so reading a batch
never loads the file. `import_batch.file_sha256` stays after a discard deletes the file: a batch
whose file equals one already committed to the account reports `sameFileImportedIn`. The file is
parsed outside any database transaction (as detection is), and so are the exchange-rate lookups
its rows need (one per currency pair and date; an old date can make the FX provider answer first,
#223); the rows are then written in one. An account holds at most
`app.import.max-open-batches-per-account` (`IMPORT_MAX_OPEN_BATCHES`, default 20) batches that are
`UPLOADED` or `PARSED`, since each keeps its file until it is committed or discarded; one more
upload is a 409 `IMPORT_TOO_MANY_OPEN_BATCHES` (uploads into one account take an advisory lock, so
two at once cannot both take the last place). Workspace erasure (EPIC 31) must delete
`import_file` and `import_row_raw` too.

**Rows.** One `import_row_raw` per data row: `PARSED` (new, included), `DUPLICATE` (excluded, with
`duplicate_of_transaction_id`; a rollback that deletes that row clears the pointer of an open
preview, #287), `ERROR` (rejected, never included) or `SKIPPED` (readable, never
included; US-07-19). A row is `SKIPPED` when its amount is zero (`0.00`, also `-0.00`): it moves no
money, so it is neither an error nor imported. In a `SEPARATE_DEBIT_CREDIT` file the non-zero side
decides the amount; an explicit zero on one side or both, with no non-zero side, is such a zero row
and `SKIPPED`, while two empty cells stay the error `IMPORT_ROW_VALUE_MISSING` (#305). It keeps its original cells and canonical values, its
reason is the code `IMPORT_ROW_ZERO_AMOUNT` (localized EN/DE when the row is read), and it is
counted on its own (`counts.skipped`, a template dry run's `skippedRowCount`), filterable with
`?status=SKIPPED`, left out of deduplication and the ledger checks, and never in `errors.csv`.
Neither the API (422 `IMPORT_ROW_NOT_INCLUDABLE`) nor the database
(`chk_import_row_raw_not_includable_excluded`, V70) lets an `ERROR` or `SKIPPED` row be included. A
row's reason, an error's or a skip's, is a stable `error_code` with ordered `error_args`, never
stored English text. A parsed row the ledger would refuse as a manual entry
(`TransactionService#requireRecordable`, e.g.
a type the account does not take) is the error `IMPORT_ROW_LEDGER_REJECTED`, one in another
currency without a rate `IMPORT_ROW_FX_RATE_UNAVAILABLE`, a second row with an already used bank
reference `IMPORT_ROW_EXTERNAL_ID_REPEATED`. Warnings (`IMPORT_ROW_BEFORE_OPENING_BALANCE`, `IMPORT_ROW_FUTURE_DATE`,
`IMPORT_ROW_CURRENCY_DIFFERS_FROM_ACCOUNT`,
`IMPORT_ROW_CARD_SETTLEMENT_UNMATCHED`) leave the row included. `raw_data` and `error_args` are
`JSON`, not `JSONB`, which would sort their keys: cells keep the file's column order and arguments
fill `{0}`, `{1}`, ... in order. The canonical values stay on error rows that have them, for the
reconciliation's `MISSING_TRANSACTION`. `GET .../errors.csv` exports the error rows in the source's
delimiter and encoding (FR-IMP-012), formula-like cells defused.

**Correcting a row (US-07-43, #698).** While the batch is `PARSED`, `PUT .../rows/{rowNumber}/correction`
replaces a row's type, booking date, amount and description (`ImportRowCorrectionService`); `DELETE`
takes the file's values back. The corrected values become the row's own (`canonical_data`,
`booking_date`, `amount`, `currency`), so the re-check, the commit and the reconciliation read them;
the file's move to `file_canonical_data` / `file_error_*` (V129), shown as the row's `correction`, and
`raw_data` never changes. New, duplicate and `ERROR` rows can be corrected, `SKIPPED` rows cannot
(422); a row the file left unreadable gets the account's currency. A correction the ledger would
refuse, or without an exchange rate, is a 422 with the reason and stores nothing (product owner,
2026-12-25). `ImportRecheckService` then runs over the whole batch: the row may become a `DUPLICATE`,
which is excluded even if the member had forced the row in before, and a booking it no longer matches
may make another row a duplicate. A new row the member had left out stays
out, also when it was a duplicate in between (`left_out`, cleared when the member includes the
row). The legs of a currency exchange are paired by the file's own dates, so a corrected date does
not part them. The bank reference
stays with the row; only a row refused as `IMPORT_ROW_EXTERNAL_ID_REPEATED` loses it. Parsing the
batch again replaces its rows and drops their corrections. After the commit the transaction's history
has an `IMPORT_CORRECTED` entry with the member and the time, read from the row.

**Duplicate rule** (`ImportDuplicateService`, at preview and again at commit). (1) A row with a
bank reference duplicates the account's row of the batch's source (`CSV`, `DOCUMENT` for a PDF,
`API` later) with that `external_id`, excluding voided rows. V69 keeps their references as audit
history but excludes them from `uq_transaction_external_id`; soft-deleted rows still reserve their
keys. (2) Every other row duplicates a live row (not deleted, voided, a reversal or an adjusting
entry) of any source with the same booking date, amount and currency; a referenced row is not
matched to a row of its own source with another reference. No date tolerance. The description is
not compared (US-07-17, product owner 2026-10-07): two export formats of one account (Sparkasse
CSV-CAMT and CSV-MT940) word the same booking differently, and no duplicate may be imported. Two
real bookings of equal date, amount and currency are therefore flagged too, an accepted
trade-off: the preview's `duplicateOf` shows the matched ledger row (booking date, amount,
currency, description) next to the row, so the member can force it in. (3) A foreign card
purchase is booked in its original currency (US-07-18), the same purchase in euros by the Sparkasse card
template's version 1 or by hand: so, for the rows (2) left over, a row booked in its original
currency also duplicates a live row of its billed amount in the account's currency, and a row in
the account's currency a live row in another currency whose stated or billed-derived (not
estimated) rate gives that amount, rounded half up to the currency's minor unit (#341). Only such
cross-currency pairs; two foreign purchases are compared by (2) alone. (4) Each ledger row is the
duplicate of one import row at most, so *n* rows against *m* matches give min(n, m) duplicates.
Rows are paired with ledger rows of the same normalized description (trimmed, lower case, blanks
collapsed, none = empty) first, so the preview shows the closest booking, then in file order; an
augmenting-path step then pairs every row left over that the rule allows, so a greedy pairing never
spends the only ledger row a referenced row may match. A booking whose
import row a member had corrected (#698) is matched by the file's values as well as by its own, the
file's first, so a later file with the original row does not book it twice; still one row at most.
The ledger is read in three queries per batch (the third finds those bookings through
`idx_import_row_raw_corrected`);
rule 2 reads the file's date range through the `account_id, booking_date` prefix of
`idx_transaction_account_date_order` (V115, formerly `idx_transaction_account_date`), so no
further index was added. Reading a page of rows that point at ledger rows adds one query for them.
A member may force a duplicate in; one whose reference the ledger already holds goes in without it.
Reconciliation's `DUPLICATE_ENTRY` heuristic follows the same rule and no longer compares the
description either, so it is now checked after `MISSING_TRANSACTION` (`calculation-methodology.md`).

**Commit.** One transaction: an advisory lock per account (commits into one account run one after
the other), the batch row's lock, the status, then `If-Match`. The duplicate rule runs again over
every readable row; a row that is new no longer is recorded as `DUPLICATE` and skipped. A
`DUPLICATE` row keeps its booking while the ledger holds it, and the others are not matched to that
ledger row (#287): the row it points at while that is in effect, or else what replaced it since -
a correction's replacement (`corrects_transaction_id`) or a restored void's copy
(`restores_transaction_id`), followed to the row in effect now within the same account, which the
duplicate then points at. Neither carries the reference, so the duplicate rules alone would not find
them, and the booking would come in twice. Once the booking is gone - a rollback deleted the row and
cleared the pointer, it was voided or soft-deleted for good, or a correction moved it to another
account (product owner, 2026-10-13: the pointer never leaves the batch's account, and the row is
treated as a fresh import would treat it) - the row is checked again with the rest, under the rules
of a fresh import: if the ledger holds the booking as another row, the row points there and stays as
included as it was; if not, it becomes `PARSED` and included (product owner, 2026-10-13: it was only
left out for being a duplicate) and is imported. This matches V69: a voided row is no duplicate. A
soft-deleted row still reserves its reference (`uq_transaction_external_id`), so a row matching it
by reference stays its duplicate. Removals, corrections and restores take this commit's lock first
(see the ledger's **Concurrency**), so none of them lands between that check and the commit's end.
A voiding rollback is the one exception: it holds only its own account's lock, so a transfer leg it
voids on another account is not covered against a commit into that account running at the same
time. Taking that lock too would invert the lock order against a removal there. The included rows go
through `TransactionService#recordImported` - the manual entry's validation, row
building, FX and categorization - in chunks of 500, with `source` from the batch, `import_batch_id`,
the reference and the raw cells in `raw_source_data`. Settlement and transfer detection and the
reconciliation run once for the batch, after the inserts, taking the same locks as a manual write.
A row the ledger refuses fails the whole commit; the batch stays `PARSED`.

**The preview shows what the commit will do (#308).** The commit's check above is one
implementation, `ImportRecheckService`. The commit applies its result, and every read of a `PARSED`
batch reports it, so the member confirms what the commit will do. The rows read
(`GET .../rows`), the summary (`GET .../{batchId}`) and the account's list of imports (`counts`) all
report it. A row it would treat otherwise than stored is shown with the effective `status`,
`included`, `duplicateOfTransactionId` and `duplicateOf`, plus `recheck` saying why: `NEW` (a
duplicate whose booking is gone, imported), `REPOINTED` (a duplicate of the row that holds its
booking now) or `DUPLICATE` (an included new row the ledger has gained, left out). `?status=`
filters by the effective status. Reading writes nothing and leaves the batch's `version` alone, so
a rollback, removal or correction needs no hook into open previews. The commit checks again under
the account's lock: what it does is what a read at that moment shows. The version, and so the
`ETag` of `GET .../{batchId}`, names the stored preview, not the response: two reads of one version
may differ as the ledger changes, so the API answers no `If-None-Match`. An excluded `PARSED` row
does not reserve a duplicate match ahead of an included row. A member's earlier exclusion of a
`DUPLICATE` row does not survive its booking going away (product owner, 2026-10-14, as decided on
#287). Each read costs the holds query and one duplicate check of the batch's readable rows, the
same work as the commit. With 20,000 rows (the most one file may hold), a read took 0.1 to 0.2 s
whether the rows were all new, all still duplicates or all re-checked after a rollback, and the
account's list about 0.4 s (measured 2026-10-14, Testcontainers PostgreSQL on a laptop). An upload or re-parse answers with the counts just stored.
`PATCH .../rows/{n}` decides on the row as the preview shows it: the batch's whole re-check is
stored first (its `duplicate_row_count` with it), then the row is included or excluded. Including
an excluded `PARSED` row matches it only to a booking the other rows leave free; matched, it goes
in as a forced duplicate. Storing every row's re-check, not only this one's, keeps a row that holds
a booking only by the re-check from losing it to the newly included one. Neither a later read nor
the commit checks the choice away again. A committed, discarded or rolled-back batch's rows are
shown as stored.

**Rollback (US-07-05, #231).** `POST .../imports/{batchId}/rollback` with `If-Match` and a
`reason` (required, at most 500 characters) undoes a `COMMITTED` batch as a whole
(`ImportRollbackService`); the system decides how, never the member. Anything else is a 409
`IMPORT_BATCH_STATE`, so a second rollback, concurrent or retried, never runs twice.

- **Modified or not.** A batch is modified when any of its transactions (voided and soft-deleted
  rows included) was corrected (`CORRECTED`), voided or deleted on its own (`REMOVED`), ever got a
  member's category (`USER_CATEGORY_OVERRIDE`, a reset override still counts) or a split
  (`CATEGORY_SPLIT`), is a leg of a settlement or transfer match a **member** confirmed or rejected
  (`MATCH_DECIDED`; a match the system decided, `decided_by IS NULL`, does not count), is a
  reconciliation result's resolution (`RECONCILIATION_RESOLUTION`) or had its void restored
  (`RESTORED`), is pointed at from outside the batch (`REFERENCED`: another row's
  `related_transaction_id`, a row of a committed - or since rolled-back - batch as
  `duplicate_of_transaction_id`, a tax lot), or was confirmed by a member as a transfer to an
  untracked account (`TRANSFER_UNTRACKED_CONFIRMED`: `is_internal_transfer` without a
  `counterparty_account_id`, which only that confirmation leaves; #287). Criterion codes are
  contract: new ones are appended, never renamed. An open (`UPLOADED`/`PARSED`) or discarded
  preview's duplicate pointer does not count: its commit checks such a row again (see **Commit**),
  and a discarded one is never committed. `ImportRollbackRepository` asks one query per
  criterion, under the locks, every time; `contains_modified_records` is only set afterwards, as a
  record, and never decides.
- **Unmodified: hard delete (FR-LIF-010).** In one transaction: the other leg of every match the
  system confirmed loses its transfer flags, the batch's matches and categorization log rows are
  deleted, `import_row_raw.resulting_transaction_id` is cleared (and so is an open or discarded preview's
  `duplicate_of_transaction_id` pointing at them), and the transactions are deleted under the
  `V68` permit. The batch becomes `ROLLED_BACK`. The batch, its rows and its file stay as
  evidence; re-uploading the file is an ordinary import again, and the reconciliation reads a
  rolled-back batch's rows like a discarded one's (`MISSING_TRANSACTION`). A currency the batch
  added to `fx_rate_currency_in_use` stays there: that list only ever grows (`V54`), so at worst
  the FX import keeps storing the cross rates of a currency nothing uses any more.
- **Modified: void (FR-LIF-011).** Every transaction of the batch still in effect is voided through
  the T2 path with the rollback's reason (reversing rows, open matches dissolved, a purchase's FEE
  row with it); rows voided, deleted or corrected before keep what was done to them, and so do a
  restored copy and a correction's replacement, which are not rows of the batch. The batch becomes
  `VOIDED`. The answer names each modified transaction with its criteria, and the voided and
  reversing rows by id only, as a batch can hold thousands. The rows are voided together: one
  query per lookup and one flush, never one per row. A voided row keeps its bank reference as audit
  history, but V69 releases its uniqueness reservation. Re-importing the file treats those rows as
  new, without forcing them; the newly committed live rows reserve the references again.
- **Atomic and ordered (FR-LIF-012).** All or nothing in one database transaction. Locks: the
  account's import advisory lock (the one a commit takes first), the batch row, every card whose
  matching the rows take part in, then the batch's transactions, each in id order. Every affected
  account is reconciled again (T3). The batch records `rolled_back_at`, `rolled_back_by` and
  `rollback_reason`.

### Account identification (US-07-10)

An import file names its account (FR-IMP-021), so the member does not pick it by hand and cannot
import a file into the wrong account by mistake.

**What is stored (V73).** `account.identifier_hash` is HMAC-SHA256, as 64 hex digits, over the
account's normalized identifier and its kind (`IBAN:...` or `MASKED_CARD:...`), under a key of the
account's workspace. That key is itself the HMAC of the workspace id under the server key, so equal
identifiers in two workspaces hash differently. A partial unique index makes an identifier unique
per workspace (`uq_account_workspace_identifier_hash`; a violation is a 409
`ACCOUNT_IDENTIFIER_IN_USE`). That 409 does not name the other account, but it does tell a member
with EDIT access to one account that the workspace holds this identifier, possibly on an account
the member cannot see. This is accepted: the identifier is one the member already knows, a
workspace's members share their finances by choice, and any refusal of a duplicate would say the same. Archiving an account
clears its identifier (no file is matched to it any more), so a successor account can register it;
a restored account registers it again. `identifier_masked` is the display value: an IBAN's last four
characters, or a card number masked except for at most its first 6 and last 4 digits (PCI DSS).
`chk_account_identifier_masked` keeps both columns set or both empty. The plain number is never
stored, logged or returned. Before V73, `identifier_masked` was free text the account update stored
as sent; V73 clears it, and only `PUT /api/v1/accounts/{id}/identifier` writes it now (EDIT access,
`If-Match`). `GET` shows it, and `DELETE` removes it.

**Normalization.** An IBAN loses its spaces, is upper case and must pass its ISO 13616 check digits
(422 `ACCOUNT_IDENTIFIER_INVALID` otherwise, without repeating the value). A credit-card account
registers a masked card number; `*`, `X`, `x` and the bullet all become `*`, so banks' spellings
match.

**The key (`app.import.account-identifier-key`, `IMPORT_ACCOUNT_IDENTIFIER_KEY`).** Base64 of at
least 32 random bytes (`openssl rand -base64 32`), deployment configuration like the JWT and MFA
secrets, never in source, and backed up with the database. A malformed key fails the start. Without
a key, identification is off: registering is a 503 `ACCOUNT_IDENTIFICATION_UNAVAILABLE`, and an
import's identification is `UNAVAILABLE` and needs a confirmation. There is deliberately no
placeholder key: IBANs are few enough that a public key would let anyone recompute every hash.
Changing the key invalidates every registered identifier, which must then be registered again; a
lost key is the same. Tests use a random key per test context.

**Templates.** `account_identification_strategy` is `USER_SELECTED`, `PREAMBLE_LINE` (the first line
before a CSV file's header row, or the first text line of a PDF (#339; every line is searched,
bookings and footer included, so the label must be one only the identifying line starts with), that
starts with the rule's `label`, its identifier the rest of the line or the single capture group of
an optional RE2 `pattern`) or `COLUMN` (a mapped column of every
row; every filled cell must hold the same identifier). `FILENAME` stays unsupported: a file name is
renamed too easily. The rule (`account_identifier_rule`, JSONB object: `kind`, `label`, `pattern`,
`column`; `chk_import_template_account_identifier_rule` requires a known `kind`) is part of the
versioned definition, and a file lacking a `COLUMN` rule's column is `IMPORT_TEMPLATE_MISMATCH`
naming it. A template's dry run says whether the rule found exactly one valid identifier in the
sample (`accountIdentifierFound`), never which, so a wrong label or column shows before any upload.

**Batches.** Every parse (upload or re-parse) matches the file's identifier by its hash and records
the outcome in `import_batch.account_identification`: `MATCHED` (the batch's account by its IBAN),
`MATCHED_MASKED` (the batch's account by masked digits, which several cards can share),
`OTHER_ACCOUNT` (with `proposed_account_id`), `NO_MATCH`, `NOT_FOUND` (no readable identifier, or
several different ones) or `UNAVAILABLE`. Another account is proposed only if the member may import
into it (EDIT, active, holds transactions); otherwise the outcome is `NO_MATCH`, and a viewer
without access to a proposed account sees `NO_MATCH` too. Every outcome but `MATCHED` sets
`account_confirmation_required`: the commit is a 409 `IMPORT_ACCOUNT_UNCONFIRMED` until
`POST .../imports/{batchId}/confirm-account` (`If-Match`) sets `account_confirmed`. A re-parse asks
again. The identifier read from the file is not stored on the batch. The uploaded file itself is
kept in `import_file` until the batch is committed or discarded, as every import file is (US-07-04),
and it holds whatever the bank wrote, the account number included.

**Contract numbers and PDF statements (US-07-20, #323, V95–V97).** An LBS building-savings
statement names its account by a ten-digit contract number, not an IBAN. Any account but a credit
card can register one besides its IBAN: `PUT /api/v1/accounts/{id}/identifier` with
`{"identifier": "...", "kind": "CONTRACT_NUMBER"}` (spaces and hyphens are ignored; without `kind`
the request registers the account's own kind, as before). It is stored like the IBAN, in its own
columns: `account.contract_identifier_hash` (HMAC over `CONTRACT_NUMBER:...`, unique per workspace
by `uq_account_workspace_contract_identifier`, a race also a 409 `ACCOUNT_IDENTIFIER_IN_USE`) and
`contract_identifier_masked` (the last four digits; `chk_account_contract_identifier_masked`).
`GET` shows it as `contractIdentifierMasked` (`null` while none is registered; `kind` stays the
kind of the account's own identifier). `DELETE` removes both identifiers, `DELETE ?kind=...` only
that one; archiving clears both. The shipped Yuh (IBAN, label `IBAN`), Sparkasse loan (IBAN after
the loan number, label `Darlehen`) and LBS (contract number, label `Bausparvertrag`) statement PDF
templates have a `PREAMBLE_LINE` rule since V96. The parser takes the first line that starts with
the label *and* holds a valid identifier, so a heading repeating the label is skipped. A PDF
statement whose text names no readable identifier imports into the account the member picked,
as with a `USER_SELECTED` template, without a confirmation; one naming an identifier that matches
no account, or another account, needs one as a CSV file does.

**An account from a file (US-07-11, #271).** When a file names no account (`NO_MATCH`), the member
can create the account from it. `POST /api/v1/accounts/{id}/imports/{batchId}/account-proposal`
(EDIT access, an `UPLOADED` or `PARSED` batch) reads the batch's file with the template version it
used; `POST /api/v1/import-templates/{templateId}/account-proposal` (multipart) reads an uploaded
file with a template the member may see. Both are a template dry run without an account: nothing is
stored. The answer suggests the template's catalogue institution (`institutionCatalogueId` and its
name; the member picks one of the workspace's institutions), the account type (`CREDIT_CARD` when
the template reads a masked card number or maps a type only a card statement has, `CASH`
otherwise), the one currency every readable row is in (a `FIXED` template's own when no row could
be read; none for `FROM_ACCOUNT`) and the identifier's display value, never the identifier. The
member creates the account with `POST /api/v1/accounts`, then
`PUT /api/v1/accounts/{id}/identifier/from-import` (`importAccountId`, `batchId`, `If-Match`,
EDIT access to both accounts) registers the identifier the batch's file names, read on the server,
so the member does not type it and it never travels; a file naming none, or one of another kind
than the account takes (an IBAN for a credit card), is a 422 `ACCOUNT_IDENTIFIER_NOT_IN_FILE`.
Uploading the file into the new account then matches it. A statement never tells holders,
ownership shares or loan terms; the account form asks for them.

### Statement balances (US-07-12)

The balance a statement prints becomes an account snapshot when its import is committed
(FR-REC-002/007), so reconciliation (US-25-02) compares the ledger with what the bank says.

**Templates (V74).** `statement_balance_rule` (JSONB object: `pattern`, `dateFormat`;
`chk_import_template_statement_balance_rule` requires a string `pattern`) is part of the versioned
definition. The pattern is RE2 with the named groups `date` and `amount`, optionally `currency`,
and no others; `dateFormat` defaults to the template's own. It is searched in a CSV file's lines
before its header row and its trailing summary rows (cells joined by a space), or in every text line
of a PDF, from the same read as the bookings. Amounts are read with the template's separators and
signed as the account holder sees them (negative: overdrawn or owed). A CSV template needs such
lines (a preamble, a header row index above 0, or trailing summary rows). A dry run reports how
many balances the rule read (`statementBalanceCount`) and how many matched lines it could not
(`statementBalanceUnreadableCount`). A statement with sections in several currencies (a
multi-currency PDF) needs the `currency` group: without it, every balance line is taken to be in the
account's currency, and the last one of the whole file would close the account's balance.
Two optional parts (#339), for a statement such as the Sparkasse card's: a named group `sign` (`+`
or `-` printed after the amount, which signs it; anything else, or an amount that is signed
itself, makes the line unreadable), and `statementDatePattern` (RE2, the one named group `date`)
with an optional `statementDateFormat`: its first match in the file with a readable date dates every
balance line without a date of its own (a dateless `Neuer Saldo`, dated by the period's end). With it, the pattern's `date` group may be
left out, or out of some of its alternatives; a dateless line without a statement date is
unreadable.

**Batches.** Every parse records what the file states. Only balances in the account's own currency
count (a card's `billing_currency`; a balance without a currency group is taken to be in it). The
latest dated one is the closing balance: `statement_balance_outcome` `FOUND` with
`statement_balance_date`, `statement_balance` and `_currency`, or `AMBIGUOUS` (different amounts on
that date), `NOT_FOUND`, `UNREADABLE` (a matched line that may be in the account's currency, one
naming it or no readable currency, could not be read: it might be the actual closing balance, so no
other balance is promoted in its place; an unreadable line naming another currency hides nothing),
or `OUT_OF_RANGE` (read, but dated in the future, before the account's `opened_at` or after its
`closed_at`, as a hand-recorded snapshot may not be: shown with its date and amount, and the commit
imports the rows without a snapshot; the preview and the commit check the dates again, so a change
to the account's dates after the parse is seen). The earliest other balance is stored as `opening_balance_date`/`opening_balance` and shown in
the preview only: making it the account's opening balance (US-25-04, `MANUAL` only under V58) stays
the member's step. Balances follow the snapshot's sign convention: a liability's is the positive
amount owed, so a file's negative balance is negated for a `LIABILITY` account. The batch keeps
these values itself, although a committed snapshot holds the closing balance too: the preview needs
them before any snapshot exists, and they stay the record of what the file said after a rollback.

**Commit.** After the rows, the closing balance becomes a `DOCUMENT` snapshot of its date with
`import_batch_id` set (`chk_account_snapshot_import_batch`: only `DOCUMENT` snapshots carry one,
`uq_account_snapshot_import_batch`: one per batch), and the account is reconciled against its
newest snapshot. An imported snapshot of that date in effect already is never replaced:
`statement_balance_snapshot` records `ALREADY_RECORDED` (same balance) or `CONFLICTING` (another),
and the preview says beforehand which it will be, or `NEW`. A `MANUAL` snapshot of the same date
does not stop it: the two sources are kept apart, as before.

**Rollback.** The batch's snapshot is removed before its transactions, under the snapshot's row lock
that reconciliation decisions take:

- While a reconciliation of it is `ACCEPTED` or `DISMISSED` (a member's decision) and it is the
  account's latest observed balance, the rollback is a 409 `IMPORT_ROLLBACK_RECONCILIATION_DECIDED`
  naming the result, and nothing changes. Reopen it first. `RESOLVED` is the engine's own and does
  not block.
- A decision on an older balance (a newer snapshot exists) is final and cannot be reopened, so it
  does not block: the snapshot is withdrawn as below, keeping the decision as history (product
  owner, 2026-10-15, #272).
- When a result of it ever had an accepted adjusting entry, that entry stays in the append-only
  ledger (V63's `reconciliation_result_id`, soft-deleted on reopen; V68 forbids deleting it), so the
  result and the snapshot cannot be deleted. The snapshot is **withdrawn** instead (`withdrawn_at`,
  `withdrawn_by`; `chk_account_snapshot_withdrawn`: imported snapshots only), its `OPEN` result
  becomes `SUPERSEDED`, and the batch records `WITHDRAWN`. A withdrawn snapshot is history only:
  the snapshot list, the latest-balance, valuation and reconciliation lookups and the
  `(account, date, source)` uniqueness all leave it out, so the statement can be imported again;
  the reconciliation history still shows its result.
- Otherwise the snapshot and its results are deleted, and the batch records `DELETED`.

Either way the account is then reconciled against its new newest snapshot.

### Holdings statements (US-07-13)

A bank's positions statement becomes one `DOCUMENT` snapshot with a holding per position when its
import batch is committed (FR-REC-*, INPUT-004) - the same batch lifecycle as a cash statement
(US-07-04/05/12): upload and preview, commit with `If-Match`, rollback.

**Templates (V99).** A `SNAPSHOT` template reads its file through `holdings_rule`
(`ImportHoldingsRule`, required exactly for that class by `chk_import_template_holdings_rule`) and
maps no booking columns, types, row filter, account identifier or statement balance; its account
is the one selected at upload. A PDF (`PDF_TEXT`, `PDF_OCR`) is read by RE2 line patterns: a
`documentMarker` for detection, a `datePattern` (named group `date`) whose first readable match
dates the snapshot, an optional `sectionPattern` (`currency`) that sets the currency of the
positions after it, one to five `positionPatterns` (`quantity`, `value`, `isin` and/or `symbol`,
optionally `price`, `name`, `currency`) and an optional `cashPattern` (`currency`, `amount`). A
`SPREADSHEET` (`.xlsx` or `.xls`, first sheet, through Apache POI within
`SpreadsheetImportReaderService`'s limits) is read by `columns` named in its header row: a row with
a quantity is a position, one with a cash amount and a currency code a cash balance, anything else
(a heading, a subtotal) is passed over. A spreadsheet states no date: the member sends
`snapshotDate` at upload or parse (`holdings_date_source` `MEMBER`; a PDF's is `STATEMENT`, and a
`snapshotDate` for it is a 400). A holdings template has no dry run (422
`IMPORT_TEMPLATE_UNSUPPORTED`): the upload is the preview, and nothing is recorded before the
commit.

**Batches.** A parse stages every line on `import_holding_row` (`POSITION`, `CASH` or `ERROR`;
raw bank data, so under its own workspace policy) and none on `import_row_raw`. A line a pattern
took for a position or a cash balance but whose values cannot be read - a number past its column
(`quantity NUMERIC(28,10)`, price `(20,10)`, value and amount `(20,4)`), an ISIN with a wrong
check digit, no currency, or a second line of the same ISIN/symbol - is an `ERROR` line, never
dropped. A position whose quantity times price is neither its value nor a hundredth of it (a bond
in percent), within 1 % or 0.05, carries the warning `HOLDING_VALUE_MISMATCH`. Where the rule maps
one (`averagePrice` or `costBasis`, `V126`), a position keeps the cost basis the statement prints -
quantity x average price rounded to `(20,4)`, or the total as printed - in the position's
currency; the commit stores it as `snapshot_holding.reported_cost_basis(_currency)`, never
estimated. An average price is quoted as the price is: when only a hundredth of quantity x price
is the value (a bond in percent), the cost is a hundredth of quantity x average price; a rule
maps `averagePrice` only with `price`, and a position without a price, or whose price gives the
value neither way, gets no cost basis (not guessed). A blank, negative,
unreadable or not guessable one - or a spreadsheet whose header lacks the mapped cost basis
column - leaves it NULL with the warning `HOLDING_COST_BASIS_UNREADABLE`, never an `ERROR` line
and never a refused file. A statement with
positions needs an account that `holds_positions`; one with neither a position, nor cash in the
account's currency, nor an `ERROR` line is refused (`IMPORT_FILE_NO_DATA_ROWS`).
`chk_import_batch_holdings_not_balance` keeps a holdings batch from also recording a statement
balance.

**Resolution.** A position is the security of its ISIN in the shared master, else the security its
symbol means in the workspace (`workspace_security_ticker`, set by `POST /api/v1/securities` with
`ticker`, for the caller's workspace only), unless that security has another ISIN. Tickers are per workspace on purpose: they repeat across
exchanges, and a shared mapping would let one workspace decide what another's statement holds, or
discover another workspace's hand-entered security by its ticker (NFR-LIC-007). Positions are
resolved again on every read and at the commit. An ISIN no security has yet is added to the master by
the commit (#779), with the statement's name and currency and the provenance `IMPORT`; the preview
only announces it (`addsSecurity`). A position without an ISIN, or whose currency is
no ISO 4217 code (`GBX`), waits for the member. A rollback keeps the added securities. The currency a
statement quotes is marked `DERIVED`: a manual cost basis never defaults to it.

**Commit.** Refused while a line is unreadable (422 `IMPORT_HOLDINGS_UNREADABLE`, `rowNumbers`), a
position resolves to nothing (422 `IMPORT_HOLDINGS_UNRESOLVED`, `unresolved`), two positions resolve
to one security, or the date is not one the account admits. The snapshot's balance is the sum of
the statement's cash in the account's currency; other cash is summed by currency and kept in
`snapshot_foreign_cash` with its source batch (V122, #614). Each position becomes a `snapshot_holding` with its quantity and V98's reported price, value and
currency; the account is then reconciled.

**Completing a snapshot (US-07-31, V105).** An imported snapshot has two parts, its balance and its
holdings. A statement of an account and date for which an imported (`DOCUMENT`) snapshot is in
effect meets it part by part: a part the snapshot lacks is added, a part both hold and agree on is
kept (the same amount per cash currency; the same securities in the same quantities - reported prices
and values may differ in rounding between a PDF and a spreadsheet, the snapshot's stay), a part
both hold and disagree on is a conflict. The preview (`ImportHoldingsResponse`, and
`statementBalance` of a cash statement) says beforehand: `NEW`, `COMPLETES` with `adds`,
`ALREADY_RECORDED` (a duplicate), `CONFLICTING` with `conflicts`, or `OUT_OF_RANGE`, with
`existingSnapshot` (its id, the recording batch and its file name, its parts) and one
`explanation` sentence in the member's language. A duplicate's commit is a 409
`IMPORT_SNAPSHOT_ALREADY_RECORDED`, a conflict's a 409 `IMPORT_SNAPSHOT_CONFLICT` with the same
`conflicts`; nothing is overwritten. A cash statement's balance (US-07-12) completes a holdings-only
snapshot the same way, and a holdings statement a balance-only one; a cash statement's rows are
committed either way. `MANUAL` snapshots are never met. Holdings are compared only once every
position resolves.

A holdings statement that agrees on the held positions and prints the cost basis of one that has
none adds the part `COST_BASIS` (US-15-08, V126): the commit fills each empty cost basis, never
one the snapshot holds, and records the filling batch in
`snapshot_holding.cost_basis_import_batch_id`. On a position a member corrected (#689) it fills an
empty `statement_cost_basis` and leaves the member's figures. So a statement imported before its template read
the cost basis gets it by being imported again.

A completion, and a rollback that takes parts out, sets the snapshot's `updated_at`/`updated_by` and
so raises its `version`, even if only holdings changed: a correction sent with an older `If-Match`
is then a 412.

Each part records the batch that contributed it (`balance_import_batch_id`,
`snapshot_foreign_cash.import_batch_id`, `snapshot_holding.import_batch_id`). V123 restores
foreign cash on active snapshots from the committed own-currency balance batch when the
source is unambiguous. A rollback removes the cash contributed by that batch.
While a member's reconciliation decision stands on the snapshot - it is the account's newest
balance, so the decision can be reopened - it is not completed (409
`IMPORT_SNAPSHOT_RECONCILIATION_DECIDED`); the preview names the result in
`existingSnapshot.reconciliationResultId` and is not ready to commit. A final decision on an older
balance never blocks: results compare a balance, so such a snapshot has its balance and the
completion adds holdings, which no decision covers.

**Rollback.** A batch's rollback removes only its own parts: its holdings, and its balance with the
results that compared it. When another batch's part remains, the snapshot stays (`REMOVED` on the
rolled-back batch) and passes to that batch if this one had recorded it; when none remains, the
snapshot is deleted or withdrawn by US-07-12's rules. A snapshot kept as history (a final decision,
an adjusting entry) covers its balance only: rolling back a batch that added holdings removes
them as above, and rolling back the batch whose balance it is withdraws the snapshot under that
batch (`WITHDRAWN`) while the other imports' holdings move on to a new snapshot of the date that
the first of them records, so they stay in effect, with their cost basis. Rolling back a batch
that only filled cost bases (`COST_BASIS`) clears those fills and nothing else (`REMOVED`); a
batch that filled them beside another part clears them with that part.

## 5. Time-series data and partitioning

`price`, `fx_rate` and `daily_valuation` are the volume-dominant tables (DB-02, NFR-TEC-003) and
are all `PARTITION BY RANGE` on their date column, with explicit yearly partitions for
2023–2027 and a `DEFAULT` catch-all partition so an out-of-range insert never fails outright.
`fx_rate` also has `fx_rate_pre_2023` (`V53`) for everything earlier: the FX import (#223) loads
history from the first booking on, and the ECB series reaches back to 1999.
**Operational note:** add a new year's partition (`CREATE TABLE price_y2028 PARTITION OF price
FOR VALUES FROM ('2028-01-01') TO ('2029-01-01');`, and the equivalent for `fx_rate` and
`daily_valuation`) via a normal numbered migration before each table's `DEFAULT` partition
accumulates a meaningful volume of rows — rows can be moved out of `DEFAULT` into a proper
partition later, but it is cheaper to stay ahead of it. A scheduled job (EPIC 30/31) should alert
when any of the three `_default` partitions is non-empty.

PostgreSQL requires every `PRIMARY KEY`/`UNIQUE` constraint on a partitioned table to include the
partition key column. `price` and `fx_rate` therefore use a composite `(id, price_date)` /
`(id, rate_date)` primary key rather than `id` alone; `daily_valuation`'s natural key
`(account_id, valuation_date)` already satisfies this. This is a partitioning artifact, not a
modelling decision — application code should still treat `id` as the row's identity where it is
usable (i.e. everywhere except the small number of write paths that need the composite key).

## 6. What is deliberately not fully implemented yet

This schema covers the MVP baseline (section 37 of the specification) as agreed for the epics
listed in `docs/user-stories/`. Explicitly deferred, consistent with the specification's own
Post-MVP list (section 38) and open decisions (section 42):

- **SNB classification** (`security.snb_institutional_sector_code`/`snb_securities_category_code`)
  is present as free-text columns pending **OPEN-007/D12** (exact SNB taxonomy TBD).
- **GICS/constituent look-through data licensing** (OPEN-006/OPEN-019) — the schema supports it
  (`gics_sub_industry_code`, `fallback_sector_taxonomy`) but no license is assumed.
- **Workspace splitting** (section 53) is not built. Ownership and grants were withdrawn (V110,
  OPEN-021); a split would move whole accounts between workspaces, dated by
  `workspace_member.member_since`/`member_until` (FR-HHL-004).
- **User-facing data export** (OOS-008) is out of scope per the specification; the schema
  satisfies FR-DAT-008 (everything derived is rebuildable from source) so it costs nothing to add
  later if that decision reverses (OPEN-031).
- The `refresh_token`/`user_session` pair (V16) is consumed by the Spring Security configuration,
  the JWT filter chain and the password-hashing and token-rotation services (EPIC 02, EPIC 28);
  see `docs/user-stories/EPIC-02-user-administration-and-auth.md` and
  `EPIC-28-tenancy-auth-authorization.md` for the stories.
