# #702 web check: global Import (S7 v2)

Run on 2026-12-02 against a fresh compose stack (`docker compose -p tmw-702`, with
`IMPORT_ACCOUNT_IDENTIFIER_KEY` set) and Expo web (Chrome, `en-GB`). Synthetic data only.

## Fixtures

| File | Source | Server answer |
|---|---|---|
| `dkb-girokonto-synthetic.csv` | `backend/src/test/resources/import/` | 201 BATCH_CREATED on DKB · Giro (IBAN registered) |
| `sparkasse-card-synthetic.csv` | same | CHOOSE_ACCOUNT: Karte (IDENTIFIER), Partnerkarte (INSTITUTION) |
| `camt053-synthetic.xml` | `CamtFixtures.camt053("001.08")` via `Dump.java` | NO_ACCOUNT, no proposal |
| `yuh-synthetic.pdf` | `ShippedTemplateFixtures.yuhStatement()` via `Dump.java` | NO_ACCOUNT with a Yuh proposal |
| `export(3).csv` | 3 invented lines (`Datum,Text,Wert`) | NO_TEMPLATE, no candidates |
| `scan.pdf` | 200 random bytes | NO_TEMPLATE, no candidates |
| `notification-camt054.xml` | an empty camt.054 document | 422 IMPORT_CAMT_UNSUPPORTED |

`Dump.java` runs on `backend/target/test-classes:target/classes` plus the Maven test classpath.

## Steps

`node seed.mjs <env>` (member, portfolios DKB / Sparkasse / Yuh linked to their catalogue entries),
then `TMW_EMAIL=… TMW_PASSWORD=… node global-import.mjs <fixtures> <out>`. Results in
`results.json`.

## Results

- Header "Import" (web) opens S7 v2. The DKB CSV is "Recognised · DKB · Giro" after one
  `POST /imports`; Review opens the preview with no format or account question.
- Change → Tagesgeld: `discard` with If-Match, then `POST /accounts/{id}/imports`; and back.
- Commit imports 2 rows. The same file again: "Import 0 transactions", disabled (all duplicates).
- Masked card: "Needs account" lists exactly Karte and Partnerkarte; the choice uploads to Partnerkarte.
- CAMT without a matching account: "Import into an existing account" → Tagesgeld → Review.
- Yuh PDF: "New account: Yuh · CH21 •••• 0000" → "Create account from this statement" opens S6 on
  the Yuh portfolio without a portfolio question → `POST /accounts`, then the upload → Recognised.
- Unknown CSV and junk PDF: "Needs format", "We can't read this file yet." → Remove.
- camt.054: "Error" with the catalogue message → Remove.
- 320 px: no horizontal overflow in any card state or the review; axe (WCAG 2.1 AA) finds nothing
  on step 1 and on the "Needs account" card. No page errors.

Not checked here: the native "+" menu on iOS/Android (unit-tested only), and the German copy in
the browser (catalogue keys are tested).
