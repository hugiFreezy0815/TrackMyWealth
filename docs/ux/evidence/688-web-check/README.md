# Sprint 9 statement import web verification

The left panels are the Figma references. The right panels are Expo web captures using synthetic
statements and a mocked import API. The file-list and review captures include a recognised CSV, an
unknown CSV, and a PDF reported as unreadable. The mapping captures show the CSV after a server dry
run. Comparisons marked Local capture are held in the development worktree.

| State | Figma frames | English | German |
|---|---|---|---|
| File list at 390 px | M32 | [Comparison](en-files-390.png) | [Comparison](de-files-390.png) |
| Mapping at 390 px | M33 | [Comparison](en-mapping-390.png) | [Comparison](de-mapping-390.png) |
| Review at 390 px | M34 | [Comparison](en-review-390.png) | [Comparison](de-review-390.png) |
| Review at 1440 px | W17 | Local capture | Local capture |
| Mapping at 1440 px | W17b | Local capture | [Comparison](de-mapping-1440.png) |

Chromium exercised multiple-file selection, the per-file statuses, template testing and saving,
and review and commit. Axe reported zero WCAG 2.0/2.1 A or AA violations for the file list, mapping
and review at 320, 390 and 1440 px in both languages and themes. Firefox at 200% page zoom
exercised dropping files and keyboard activation, with the same axe results in both languages
and themes.

Expo exported web, iOS and Android bundles. The native device checklist from #749 is pending.
The [screen spec](../../screens/import-statement.md#differences-from-figma-for-688) records the
visual differences for product review.
