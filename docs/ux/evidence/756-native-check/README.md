# #756 native check: sign-in, two-factor, setup and More (iOS and Android)

Run on 2026-12-07 with release builds against the local stack from
[../756-web-check/seed.mjs](../756-web-check/seed.mjs) (synthetic members; rate limiting off on
that scratch stack only). `totp-server.mjs` serves the current one-time code to the flows'
`totp.js`, so each run signs in with a real two-factor code.

## iOS (iPhone 17 simulator, iOS 27.2, Maestro, `auth-ios.yaml`)

Before each run the simulator's keychain is reset (`xcrun simctl keychain <udid> reset`); Maestro's
`clearState` leaves the stored session in it.

| Text size | Result | Screens |
| --- | --- | --- |
| Default (Large) | Passed | `ios-default.png` |
| AX2 (`accessibility-large`, about 200 %) | Passed | `ios-ax2.png` |

What the flow checks: the server row and the "Connect to a server" card; Email with the keyboard
open, scrolled so Password and "Sign in" show; Return moves from Email to Password and submits;
iOS offers "Save Password?", so it recognised the pair (autofill, #756 AC); the code step opens
the number pad, the code is typed into the six boxes and "Verify" signs in; setup with the keyboard
open scrolls Continue above it; More, and the name sheet.

The "Save Password?" sheet is not in Maestro's element tree and hides the app's elements while it
shows, so the flow waits 10 s and taps "Not Now" by position (`NOT_NOW`). After a simulator restart
the sheet can come later, over the code step; the flow taps the same point again if Verify is
missing from the element tree.

## Android (Medium Phone emulator, API 37, Maestro, `auth-android.yaml`)

The app sets FLAG_SECURE while signed in (#487), so screens after sign-in are checked by
assertions and by element bounds from `uiautomator dump`, compared with the keyboard's top edge
from `dumpsys window InputMethod` (y = 1454 of 2400 px; that is `mGivenContentInsets`, 63 px above
the drawn keyboard, see #812).

| Font scale | Result | Sign in with the keyboard open on Password | Continue in setup with the keyboard open |
| --- | --- | --- | --- |
| 1.0 | Passed | 1150–1265 | 1244–1370 |
| 2.0 | Passed | 1297–1413 | 1244–1370 |

Screens before sign-in: `android.png`.

Found and fixed during the check:

- **Android: "Sign in" and setup's Continue stayed under the keyboard.** Android draws edge to
  edge, so the window no longer shrinks for the keyboard. Before the fix, "Sign in" ended at 1507
  at 2.0 and could not be scrolled higher, and setup's Continue sat at 1618–1744 under the keyboard.
  Both screens now measure the overlap (`useKeyboardOverlap`). *Corrected in #812:* this check also
  took React Native's keyboard top for one navigation bar too low and added the bar
  (`androidKeyboardPadding`). That came from comparing with `mGivenContentInsets`, which is not the
  drawn keyboard. The reported top is right with gesture and with 3-button navigation, so the bar is
  no longer added ([../811-812-native-check/](../811-812-native-check/README.md)).
- **iOS, 200 % text: "Name of your overview" broke inside a word** next to its value in More. The
  value now goes under the label at large text (`useRowLayout`).

Observed, unchanged: on Android the code step focuses the code field but does not raise the number
pad by itself; a tap on the boxes opens it. iOS opens it at once. Follow-up #811; other Android
forms and the navigation bar: #812. *Corrected in #811:* the number pad was missing only because
`auth-android.yaml` signs in with `pressKey: Enter`, a hardware key event that takes Android out of
touch mode; a member who taps "Sign in" or the keyboard's own Enter key gets the number pad at once
([../811-812-native-check/](../811-812-native-check/README.md)).

Run again on the final code (after the review of PR #810, 2026-12-08): both iOS text sizes and both
Android font scales pass. Run again on 2026-12-08 after merging main with the native tabs (#809):
all four pass. Setup now shows without a tab bar on iOS and Android, as in M02; More sits above
the system tab bar.

Not covered: a physical device, a 3-button navigation bar, and real password managers
(1Password and others) beyond the system's own "Save Password?".
