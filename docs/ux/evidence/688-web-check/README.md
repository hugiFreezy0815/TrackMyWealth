# Sprint 9 statement import web verification

The left panels are the Figma references. The right panels are Expo web captures using synthetic
statements and a mocked import API. The file-list and review captures include a recognised CSV, an
unknown CSV, and a PDF reported as unreadable. The mapping captures show the CSV after a server dry
run.

| State | Figma frames | English | German |
|---|---|---|---|
| File list at 390 px | M32 | [Comparison](en-files-390.png) | [Comparison](de-files-390.png) |
| Mapping at 390 px | M33 | [Comparison](en-mapping-390.png) | [Comparison](de-mapping-390.png) |
| Review at 390 px | M34 | [Comparison](en-review-390.png) | [Comparison](de-review-390.png) |
| Review at 1440 px | W17 | [Comparison](en-review-1440.png) | [Comparison](de-review-1440.png) |
| Mapping at 1440 px | W17b | [Comparison](en-mapping-1440.png) | [Comparison](de-mapping-1440.png) |

Chromium exercised multiple-file selection, the per-file statuses, template testing and saving,
and review and commit. Axe reported zero WCAG 2.0/2.1 A or AA violations for the file list, mapping
and review at 320, 390 and 1440 px in both languages and themes. Firefox at 200% page zoom
exercised dropping files and keyboard activation, with the same axe results in both languages
and themes.

Expo exported web, iOS and Android bundles. The native device checklist from #749 is pending.
The [screen spec](../../screens/import-statement.md#differences-from-figma-for-688) records the
visual differences for product review.

### Desktop captures added on 2026-12-16

The English review, German review and English mapping at 1440 px were captured again from `main`
at e9c17936, because the original captures were not kept. `capture-688.mjs` signs in to a local
Compose stack seeded with `scripts/seed_demo.py`, so the sign-in, shell and account are real. It
mocks only the import endpoints with synthetic data: the routing answers by call order
(recognised, unknown, scanned PDF), and the row errors use the backend's own message texts.
The script stops if an answer reached the wrong file. `compose.mjs` places each Figma frame beside
its capture. The files in `fixtures/` are synthetic.

The page is captured as the app renders it, with no CSS changes. Because the web app scrolls
inside its own container, the script enlarges the browser window until nothing scrolls. The
captures are therefore taller than the Figma frames, and the commit bar and the full mapping form
stay visible. The German mapping comparison is the earlier, cropped capture: the script's mapping
steps use English labels only.
