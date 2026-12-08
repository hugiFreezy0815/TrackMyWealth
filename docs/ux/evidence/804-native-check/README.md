# #804 native check: the import's account panel and the keyboard

Run on 2026-12-07 on branch `feature/804-import-keyboard` (Release builds, English), against a
local stack with the synthetic demo member (`scripts/seed_demo.py`) and the synthetic statement
`../755-web-check/dkb-girokonto-synthetic.csv` (made-up rows). The statement has no account yet,
so the import offers "Create account from this statement". The file was picked with each
platform's own file picker, and the flows were driven by Maestro.

**Android** (Medium Phone emulator, Android 17, 1080 × 2400 px). The signed-in app blocks
screenshots (FLAG_SECURE), so positions come from `uiautomator dump`, compared with the keyboard's
top edge from `dumpsys window` (y = 1517):

| Point | Result |
| --- | --- |
| The focused "Account name" stays above the keyboard | Passed: field at 1329–1454 |
| With the keyboard open, the page scrolls the IBAN field and "Add account" above it | Passed: IBAN 748–866, Add account 1149–1275 |
| The focused IBAN field stays above the keyboard | Passed |
| One tap on "Add account" with the keyboard open creates the account | Passed: the file shows "Personal Assets · Current account", Recognised |

**iOS** (iPhone 17 simulator, iOS 27.2). The import was opened as a sheet over the Add portfolio
sheet, the stacked case from #755:

| Point | Result |
| --- | --- |
| The focused "Account name" stays above the keyboard (`ios-name-focused.png`) | Passed |
| With the keyboard open, the IBAN field, "Add account" and Cancel scroll above it (`ios-iban-focused-add-account.png`) | Passed |
| One tap on "Add account" with the keyboard open creates the account (`ios-account-added.png`) | Passed |

Not done: a run of a build without the fix to see the fields under the keyboard first (the unit
tests fail without the fix), and a real device.
