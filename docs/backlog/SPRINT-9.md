# Sprint 9 - The built screens match Figma

Sprints are the GitHub label `sprint-9` plus Iteration 9 (2026-12-08 to 2026-12-21) on Project #1.
This file is the overview; the issues hold the full story text and Definition of Done. Written on
2026-12-03.

**Goal:** every screen built so far matches its Figma frames on the phone and on the web, and the
iOS and Android apps follow Apple's and Google's guidelines.

**Start state:** sprint 8 has no open issues; nothing is carried over.

## PO decisions (2026-12-03)

- Aligning the built screens with Figma comes first. The planned new screens (#684, #687, #688,
  #689) and their APIs stay in the sprint and start afterwards.
- Native apps follow the platform guidelines where possible, but the UX must not differ much from
  the web UI. Where that changes a design, Figma is updated first.
- **2026-12-04:** screens follow only the Figma pages "📱 Mobile (EN | DE)" and "🖥 Web (EN | DE)". Where a
  screen was drawn twice, see [the screen specs](../ux/screens/README.md).

## Frontend stories

In start order. Sizes marked * are estimates; the issue has none.

| # | Issue | Story | Figma | Size |
|---|---|---|---|---|
| 1 | #749 | Figma: iOS and Android patterns, platform checklist | new boards | S, 1 d |
| 2 | #750 | US-01-19 Shared components: icons, chips, buttons, header, sidebar | `14:2` | M, 3 d |
| 3 | #751 | US-01-20 Native navigation: stack, tab bar, back gestures, sheets | #749 | L, 4 d |
| 4 | #745 | US-01-18 Overview | M03, W01 | L, 4 d* |
| 5 | #752 | US-01-21 Portfolio View | M05, W02, W03 | M, 3 d |
| 6 | #753 | US-01-22 Account, loan, card and transaction detail | M25, M27, M27b, M21, W06 | M, 3 d |
| 7 | #754 | US-01-23 Investments, with chart (#694) and allocation (#696) | M28, M30, W16 | M, 2 d |
| 8 | #755 | US-01-24 Add portfolio, add account, import | M14, M16, M17, M32, M34, W11, W17 | M, 3 d |
| 9 | #756 | US-01-25 Sign-in, setup, More and Settings | M02, M13, M22, M23, W09 | S, 2 d |
| 10 | #625 | Figma: web category picker dialog | W06 | S* |
| 11 | #684, #689, #687, #688 | New screens S9, S15, S12 and S7 v2 | M26, M29, M32–M36 | 14 d* |
| 12 | #769 | US-07-47 Add a transaction by hand | M18, W21 | not estimated |

## Backend stories

| Order | Issue | Story | Needed by |
|---|---|---|---|
| 1 | #746 | US-11-13 Five-year period | #745 |
| 2 | #747 | US-11-14 Asset composition | #745 |
| 3 | #694 | US-11-12 Depot value history | #754 |
| 4 | #696 | US-15-13 Positions per security, allocation shares | #754, #687 |
| 5 | #744 | Bug: loan payment correction ignores fields | - |
| 6 | #691, #692 | Accounts by section; workspace transaction list | #684 |
| 7 | #699 | Data-checks endpoint | #689 |
| 8 | #698 | Correct an import preview row | #688 |
| 9 | #697, #695 | Income per month; performance breakdown | later parts of Investments |
| 10 | #760 | US-01-26 Name and e-mail in `GET /users/me` and the sidebar | - |
| 11 | #767 | Spike: choose a market data provider | later parts of #687 |
| 12 | #768 | Spike: choose a source for fund contents, after #767 | later parts of #687 |
| 13 | #775, #776 | Daily prices: import from the provider (#767), then the price history API | later parts of #687 |
| 14 | #780, #781 | Fund contents: import from iShares (#768), then the API | later parts of #687 |

## Capacity

Assumed as in sprint 8: two frontend developers (about 20 working days) plus backend. The alignment
stories are about 25 days and the new screens about 14, so **the sprint is over capacity**. Some or
all of row 11 will probably carry over; the PO decides at sprint end. #767, #768, #769, #775,
#776, #780 and #781 were added on 2026-12-04 and are not counted here.

## Risks

- **Every screen story needs #750.** Start it on day 1, next to #749.
- **Native tabs in expo-router are still marked unstable.** #751 starts with a one-day trial; the
  fallback is the standard expo-router tabs.
- **#751 replaces the navigation shell.** Deep links after sign-in (#553), the setup step, admin
  navigation and the app-switcher cover must keep working.
- **#745 and #752 share the tab strip and chart;** #755 and #688 share the import screen. Whoever is
  second rebases.
- **The gap lists come from the web app in English and light mode.** German, dark mode and native
  builds are checked in each story.
