# #811 and #812 native check: the Android keyboard

Run on 2026-12-09 on branch `feature/811-812-android-keyboard`, Android debug build with Metro, on
the Medium Phone emulator (Android 17, 1080 × 2400 px, 2.625 px per dp, gesture navigation),
against a local stack with synthetic members from
[../756-web-check/seed.mjs](../756-web-check/seed.mjs) and the synthetic statement
[../755-web-check/dkb-girokonto-synthetic.csv](../755-web-check/dkb-girokonto-synthetic.csv).
The signed-in app blocks screenshots (FLAG_SECURE), so positions come from `uiautomator dump`,
compared with the keyboard's top edge from `dumpsys window InputMethod` (`mGivenContentInsets`).

## #811: the number pad on the code step

Not an app bug, so the code is unchanged. With the code step's `autoFocus`:

| Sign-in | Number pad on the code step (`dumpsys input_method`) |
| --- | --- |
| Return keys sent by Maestro (`pressKey: Enter`, [code-step-key.yaml](code-step-key.yaml)) | No: the field has focus, `mInputShown=false` |
| Fields and "Sign in" tapped ([code-step-touch.yaml](code-step-touch.yaml)) | Yes: `mInputShown=true` |
| Password typed, then the keyboard's own Enter key tapped (`adb shell input tap`) | Yes: `mInputShown=true` |

React Native's Android text field opens the keyboard on a programmatic focus only while the window
is in touch mode. Maestro's `pressKey` is a hardware key event and leaves touch mode; the
keyboard's Enter key and taps do not. The #756 finding came from `auth-android.yaml`, which signs
in with `pressKey: Enter`. With a real hardware keyboard Android shows no on-screen keyboard
either, which is its normal behaviour.

Also tried and dropped: focusing the field after the previous keyboard closed, and releasing and
re-taking its focus. Neither opens the number pad after `pressKey`, as expected from the cause.

## #812: forms padded by the keyboard

React Native reported the keyboard's top at 577.9 dp (1517 px) while it was drawn from 553.9 dp
(1454 px): 24 dp lower, the height of the gesture navigation bar, which is the safe area's bottom
inset. `useKeyboardOverlap` now takes that inset off the reported top on Android.

Font scale 2.0, the lowest field focused, scrolled to the end; the keyboard's top at 1454 px.
"Without the fix" is the same build with the correction removed:

| Screen | Control | Without the fix | With the fix |
| --- | --- | --- | --- |
| Add portfolio (S5), DKB sheet, "Portfolio name" | Continue | 1350–1476, 22 px under the keyboard, no further scroll | 1287–1413 |
| Add account (S6), "IBAN" | Add account | 1328–1454, flush with the keyboard, bottom spacing under it | 1265–1391 |
| Import (S7), "Create account from this statement", "IBAN" | Add account, Cancel | Cancel 1316–1431, page end under the keyboard | Add account 1085–1211, Cancel 1253–1368 |
| Sign-in (M22), Password | Sign in | – | 1207–1323 after scrolling (keyboard top 1365 px) |
| Setup (M02), name field | Continue | – | 1244–1370, as measured in #756 with the old helper |

Sign-in and setup had the correction before (`androidKeyboardPadding`, #756); they now use the
hook's, with the same result.

Not covered: a 3-button navigation bar (48 dp). Switching the emulator's navigation mode while it
ran gave inconsistent keyboard positions, so no figures are given. iOS is unchanged (the hook's iOS
path and the iOS screens did not change; unit tests cover it), as is the web.
