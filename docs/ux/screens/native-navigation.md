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

## Leaving a screen on iOS and Android

- Back and Close return to the screen that opened this one. A form opened from an import returns to
  that import.
- A tab press leaves at most the home tab below the chosen tab. Signing out clears every screen.
- Closing an add form with unsaved input asks first. While it saves, the form stays open.
- An open import can be left without discarding it when the device is offline or a request failed.
  It stays open and can be continued later.

## Differences from Figma

| Control        | Boards                | Current implementation                                                                                        | Status                                    |
| -------------- | --------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Native tab bar | `229:174` / `229:439` | One full-width icon and label bar on both platforms; no floating bar on iOS, no pill behind the selected icon | Pending the native-tab trial              |
| Back header    | `229:204` / `229:467` | The same header on both platforms: `‹` chevron, left-aligned title, bordered `⋯` and eye buttons              | Open: needs a fix or a PO-accepted reason |
| Modal form     | `229:227` / `229:483` | Matches; its header has the back-header difference                                                            | –                                         |
| Bottom sheet   | `229:258` / `229:506` | Matches                                                                                                       | –                                         |

The eye button on detail headers is not in the boards; it stays by a PO decision (#750). Evidence:
[751-native-check](../evidence/751-native-check/README.md).

Use the [platform checklist](../04-platform-guidelines.md#checklist) for device acceptance. The
[ADR](../../architecture/adr/0010-native-navigation.md) tracks the tab navigator decision.
