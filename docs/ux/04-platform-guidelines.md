# UX-05 Platform guidelines for the native apps (#749)

The iOS and Android apps follow Apple's and Google's guidelines where possible, and stay close to
the web UI (PO 2026-12-03). **The platform decides how a control behaves. Labels, icons, colours and
content order are the same on iOS, Android and web.** If a guideline changes a design, update Figma
before the code.

## Patterns

Boards are in the section "📐 Platform patterns (#749)" at the bottom of the Figma page "📱 Mobile (EN | DE)" (moved there on 2026-12-16; node IDs unchanged). The links open the English light boards.
The same boards, in the same order, are in the sections DE · Light [230:274](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=230-274),
EN · Dark [230:756](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=230-756) and DE · Dark [230:1123](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=230-1123).

| Pattern | iOS | Android | Boards (iOS / Android) | Guidelines |
|---|---|---|---|---|
| Tab bar | Floating bar | Full-width bar with a pill behind the selected icon | [229:174](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-174) / [229:439](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-439) | [Apple](https://developer.apple.com/design/human-interface-guidelines/tab-bars) · [Google](https://m3.material.io/components/navigation-bar/guidelines) |
| Header with back | Round back button, centred title, ⋯ | Back arrow, left-aligned title, ⋮ | [229:204](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-204) / [229:467](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-467) | [Apple](https://developer.apple.com/design/human-interface-guidelines/toolbars) · [Google](https://m3.material.io/components/app-bars/guidelines) |
| Modal form | Page sheet with a close button; swipe down closes it | Full screen with a close button; system back closes it | [229:227](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-227) / [229:483](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-483) | [Apple](https://developer.apple.com/design/human-interface-guidelines/modality) · [Google](https://m3.material.io/components/dialogs/guidelines) |
| Bottom sheet | Sheet with a grabber | Sheet with a drag handle | [229:258](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-258) / [229:506](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-506) | [Apple](https://developer.apple.com/design/human-interface-guidelines/sheets) · [Google](https://m3.material.io/components/bottom-sheets/guidelines) |
| Action menu | Menu opening from the ⋯ button | Menu opening from the ⋮ button | [229:305](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-305) / [229:546](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-546) | [Apple](https://developer.apple.com/design/human-interface-guidelines/menus) · [Google](https://m3.material.io/components/menus/guidelines) |
| Destructive confirmation | Alert, stacked buttons, Cancel last | Dialog, text buttons, Cancel first | [229:332](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-332) / [229:566](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-566) | [Apple](https://developer.apple.com/design/human-interface-guidelines/alerts) · [Google](https://m3.material.io/components/dialogs/guidelines) |
| Date picker | Calendar in a sheet, "Done" | Calendar dialog, "Cancel" and "OK" | [229:363](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-363) / [229:588](https://www.figma.com/design/5iqhBoU58DIwEokRNL1Cbw/TrackMyWealth?node-id=229-588) | [Apple](https://developer.apple.com/design/human-interface-guidelines/pickers) · [Google](https://m3.material.io/components/date-pickers/guidelines) |

Use the system component where one exists. The boards show the intended result, not a component to
rebuild.

## Checklist

Check every screen on iOS and Android before its story is done.

- [ ] **Touch targets:** at least 44×44 pt on iOS and 48×48 dp on Android. A chip or text button may
  look smaller if its touch area is large enough.
  [Apple](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [Google](https://developer.android.com/guide/topics/ui/accessibility/apps)
- [ ] **Text size:** at 200 % system text size, nothing is cut off or overlaps. Long amounts wrap
  below their label. [Apple](https://developer.apple.com/design/human-interface-guidelines/typography) · [Google](https://developer.android.com/about/versions/14/features)
- [ ] **Safe areas:** no content or button sits under the status bar, camera cut-out, home indicator
  or Android navigation bar.
  [Apple](https://developer.apple.com/design/human-interface-guidelines/layout) · [Google](https://developer.android.com/develop/ui/views/layout/edge-to-edge)
- [ ] **Keyboard:** the focused field and the save button stay reachable while the keyboard is open.
  [Apple](https://developer.apple.com/design/human-interface-guidelines/virtual-keyboards) · [Google](https://developer.android.com/develop/ui/views/layout/sw-keyboard)
- [ ] **System back:** swiping from the left edge (iOS) and the back gesture or button (Android) go
  back one step. An open sheet, menu or dialog closes first. Unsaved input is never lost without a
  question.
  [Apple](https://developer.apple.com/design/human-interface-guidelines/gestures) · [Google](https://developer.android.com/guide/navigation/custom-back/predictive-back-gesture)
- [ ] **Reduced motion:** with the system setting on, screens and sheets appear without sliding or
  scaling. [Apple](https://developer.apple.com/design/human-interface-guidelines/motion) · [Google](https://developer.android.com/reference/android/animation/ValueAnimator#areAnimatorsEnabled())
- [ ] **Dark mode:** the screen follows the system setting and uses the colour tokens only.
  [Apple](https://developer.apple.com/design/human-interface-guidelines/dark-mode) · [Google](https://developer.android.com/develop/ui/views/theming/darktheme)
- [ ] **Destructive actions:** the button names the action ("Delete transaction"), is red, and has
  "Cancel" next to it. [Apple](https://developer.apple.com/design/human-interface-guidelines/alerts) · [Google](https://m3.material.io/components/dialogs/guidelines)

## Differences from the guidelines

These keep the apps close to the web UI. They are part of the PO approval of the boards.

| Guideline | TrackMyWealth | Why |
|---|---|---|
| Both platforms put a form's save action in the top bar | Full-width button at the bottom | Same place and label as on the web |
| Apple: no alert for common actions that can be undone | Deleting a transaction asks first, although it can be restored | It changes balances; the web asks too |
| Apple: no red button in an alert for an action the person chose | The delete button is red | Same meaning of red on every platform |
