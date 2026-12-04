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

## Differences from Figma

| Control           | Current implementation                                                   | Status                         |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------ |
| Native tab bar    | Existing shared icon and label bar while the native-tab trial is pending | Pending implementation         |

Use the [platform checklist](../04-platform-guidelines.md#checklist) for device acceptance. The
[ADR](../../architecture/adr/0010-native-navigation.md) tracks the tab navigator decision.
