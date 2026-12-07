# Native navigation (US-01-20)

The iOS and Android navigation behavior follows the approved
[platform patterns](../04-platform-guidelines.md). Screen layout follows the Mobile and Web
pages in [TrackMyWealth Figma](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth).

| Control      | iOS board | Android board |
| ------------ | --------- | ------------- |
| Tab bar      | `229:174` | `229:439`     |
| Back header  | `229:204` | `229:467`     |
| Modal form   | `229:227` | `229:483`     |
| Bottom sheet | `229:258` | `229:506`     |

M25 shows tab selection in English at `115:2999` and in German at `115:3443`.

Web keeps its sidebar or compact navigation. Overview is current on portfolio, account,
transaction, add and statement-import URLs. More is current on the compact Settings page.

iOS and Android use the system tab bar ([ADR 0010](../../architecture/adr/0010-native-navigation.md)).
Each tab keeps its own history. A portfolio, account or transaction stays in the tab it was opened
from: an account opened from Investments keeps Investments selected (PO 2026-12-07). Links from
outside the app and screens opened from a form open in Overview. Settings is in More. Add and
import forms open above the tab bar.

A header with a back button follows the platform board: round white buttons and a centred title on
iOS (`229:204`), plain icons with `←` and `⋮` and a left-aligned title on Android (`229:467`).
When the iOS title would need more than two lines beside the buttons (long names, large text), the
buttons keep their row and the context and title take the full width below it.

## Leaving a screen on iOS and Android

- Back and Close return to the screen that opened this one. A form opened from an import returns to
  that import.
- After a link from outside the app, Back goes to the tab's first screen; from a transaction it goes
  to the transaction's account first.
- A tab press shows that tab as it was left. Signing out clears every screen.
- Closing an add form with unsaved input asks first. While it saves, the form stays open.
- An open import can be left without discarding it when the device is offline or a request failed.
  It stays open and can be continued later.

## Differences from Figma

| Control        | Boards                | Current implementation                                                                            | Status                                  |
| -------------- | --------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Native tab bar | `229:174` / `229:439` | System tab bar: floating bar on iOS, pill on Android; an account keeps the tab it was opened from | Matches; selection rule PO 2026-12-07   |
| Back header    | `229:204` / `229:467` | Per platform as drawn; a long iOS title moves below the buttons when it needs more than two lines | Matches; the stacked title is not drawn |
| Modal form     | `229:227` / `229:483` | Matches                                                                                           | –                                       |
| Bottom sheet   | `229:258` / `229:506` | Matches                                                                                           | –                                       |

The eye button on detail headers is not in the boards; it stays by a PO decision (#750). Evidence:
[751-native-check](../evidence/751-native-check/README.md) and
[751-native-tabs](../evidence/751-native-tabs/README.md).

Use the [platform checklist](../04-platform-guidelines.md#checklist) for device acceptance. The
[ADR](../../architecture/adr/0010-native-navigation.md) tracks the tab navigator decision.
