# #751 native tab trial: evidence (2026-12-07)

Release builds with the seeded demo member (`scripts/seed_demo.py`), synthetic data only.

- `ios-tabs-and-header.png`: iPhone 17 simulator, iOS 26. Floating tab bar (`229:174`), account
  opened from Investments with round header buttons and a centred title (`229:204`), the tab keeping
  its screen, the import form as a page sheet, and dark mode at accessibility text size, where the
  title moves below the buttons.
- `android-tabs-and-header.png`: Pixel 10 Pro emulator. Material bar with pill (`229:439`), header
  with `←` and `⋮` (`229:467`), system Back to Investments, the import form full screen, and dark
  mode at font scale 2.

Results are in [ADR 0010](../../../architecture/adr/0010-native-navigation.md#trial-result-2026-12-07).
A physical phone check is still open (checklist in the pull request).
