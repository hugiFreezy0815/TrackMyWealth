# #811 and #812 native check: the Android keyboard

Run on 2026-12-09 on branch `feature/811-812-android-keyboard`, Android debug build with Metro, on
the Medium Phone emulator (Android 17, 1080 × 2400 px, 2.625 px per dp, gesture navigation),
against a local stack with synthetic members from
[../756-web-check/seed.mjs](../756-web-check/seed.mjs) and the synthetic statement
[../755-web-check/dkb-girokonto-synthetic.csv](../755-web-check/dkb-girokonto-synthetic.csv).
The signed-in app blocks screenshots (FLAG_SECURE), so positions come from `uiautomator dump`,
compared with `mGivenContentInsets` from `dumpsys window InputMethod`. That value turned out not to
be the keyboard's top edge (see #812 below).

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

**Result: no navigation-bar correction is needed.** React Native reports the Android keyboard's
top where it is drawn, with gesture and with 3-button navigation. `useKeyboardOverlap` uses the
reported top as it is on both platforms. The PR still removes `androidKeyboardPadding` (#756), which
added the bar to the overlap and so left sign-in and setup up to one bar too high above the keyboard.

The first run (2026-12-09) found a 24 dp error and took the safe area's bottom inset off the
reported top. That came from the measuring method, not from React Native. It compared the reported
top with `mGivenContentInsets`, which lies 63 px above the drawn keyboard. Re-checked on 2026-12-14
on the same emulator, debug build, font scale 2.0, sign-in (M22) with Password focused and the form
scrolled to the end. Here the keyboard's top comes from screenshots and from the `ime` inset frame in
`dumpsys window`:

| Navigation | Bar | Reported top | `ime` frame top | Drawn top (screenshot) | `mGivenContentInsets` |
| --- | --- | --- | --- | --- | --- |
| Gesture | 24 dp (63 px) | 544 dp (1428 px) | 1428 px | 1428 px | 1365 px |
| 3-button | 48 dp (126 px) | 544 dp (1428 px) | 1428 px | 1428 px | 1365 px |

"Sign in" with the form scrolled to the end:

| Navigation | Bar taken off (first fix) | Reported top used as it is |
| --- | --- | --- |
| Gesture | 1207–1323, 105 px above the keyboard | 1270–1386, 42 px (16 dp) above it ([sign-in-gesture.png](sign-in-gesture.png)) |
| 3-button | – | 1270–1386, 42 px above it ([sign-in-3-button.png](sign-in-3-button.png)) |

The 16 dp left is the form's own bottom spacing. With the bar taken off, the padding grows by
the bar: 63 px with gesture navigation, 126 px with 3-button navigation.

The 2026-12-09 table for S5–S7 compared positions with `mGivenContentInsets` at 1454 px; the drawn
keyboard sat 63 px lower, at 1517 px (the reported top). Measured against that, the controls
"without the fix" were already above the keyboard: Continue (S5) ended at 1476, Add account (S6)
at 1454, Cancel (S7) at 1431. S5–S7 were not measured again; their code path is the one sign-in
uses. The 2026-12-09 sign-in row listed a keyboard top of 1365 px instead of 1454 px because the
sign-in keyboard has a taller toolbar (`mGivenContentInsets` 1365, drawn top 1428).

iOS is unchanged (the hook's iOS path did not change; unit tests cover it), as is the web.
