# Sprint 10 - The import is finished

Sprints are the GitHub label `sprint-10` plus Iteration 10 (2026-12-22 to 2027-01-04) on Project #1.
This file is the overview; the issues hold the full story text and Definition of Done. Written on
2026-12-22.

**Goal:** the global Import (S7 v2) matches its Figma frames and is checked on iOS and Android, so
#688 can close. Members can correct an import preview row, and the data checks work end to end.

**Start state:** sprint 9 ended with 18 open stories. All of them carry over (PO decision below).
Only #688 and #687 have code on `main`: #688 waits for #833 and the device checklist, and the later
parts of #687 wait for the price and fund data stories.

## PO decisions (2026-12-22)

- Finishing the import comes first. The other carried-over stories keep their sprint 9 order and
  start afterwards.
- All open sprint 9 stories carry over to sprint 10.
- Capacity is planned as in sprint 9, although the sprint covers Christmas and New Year.
- **2026-12-16:** Figma is the master. A screen must fulfil its Figma frame or be better, and the PO
  decides what is better. This applies to every screen story below.

## Sprint goal: finish the import

In start order. Sizes marked * are estimates; the issue has none.

| # | Issue | Story | Figma | Size |
|---|---|---|---|---|
| 1 | #833 | US-01-28 Align the import screens with Figma | M32–M34, W17, W17b | L, 4 d* |
| 2 | #688 | US-07-41 Device checklist on iOS and Android, after #833 | M32–M34 | S, 1 d* |
| 3 | #698 | US-07-43 Correct an import preview row and re-run the duplicate check | M34, W17 | not estimated |
| 4 | #699 | US-07-45 Data-checks endpoint for the workspace | - | not estimated |
| 5 | #689 | US-07-44 Data checks inbox and units check (S15), after #699 | S15 frames | not estimated |

When #689 is done, the "Data checks" button in the import header (W17, W17b) can follow. It is
listed as a gap in #833 until then.

## Carried over, after the goal

In the order of the sprint 9 plan.

| Issue | Story | Needed by |
|---|---|---|
| #696 | US-15-13 Positions per security, allocation shares | #687 |
| #691, #692 | Accounts by section; workspace transaction list | #684 |
| #684 | US-11-11 Section view (S9) | - |
| #687 | US-15-11 Position detail, later parts | - |
| #697, #695 | Income per month; performance breakdown | later parts of Investments |
| #760 | US-01-26 Name and e-mail in `GET /users/me` and the sidebar | - |
| #769 | US-07-47 Add a transaction by hand | - |
| #775, #776 | Daily prices from EODHD, then the price history API | later parts of #687 |
| #780, #781 | Fund contents from iShares, then the API | later parts of #687 |

## Capacity

Planned as in sprint 9: two frontend developers (about 20 working days) plus backend. The goal
stories alone are at least 5 estimated days plus three unestimated stories (#698, #699, #689).
With all 18 stories carried over, **the sprint is over capacity**, as sprint 9 was. The PO decides
at sprint end what carries over again.

## Risks

- **Holidays.** The sprint covers 24 Dec to 1 Jan. Full capacity was chosen; the goal stories come
  first so that they are done even if fewer days are worked.
- **#833 removes recovery paths.** Going back to Figma removes "Change account", "Remove" on a file
  that needs a format, and the list of error rows. #833 asks to check with the PO before each
  removal whether Figma should gain an equivalent.
- **#833 and #698 change the same review screen.** Whoever is second merges `main` into their
  branch first.
- **The device checklist needs both simulators.** The iOS simulator and the Android emulator must
  be free; other sessions use them too.
