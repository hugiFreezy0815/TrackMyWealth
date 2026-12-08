# S17 Sign-in and two-factor check

**Figma:** M22 Sign in & server (92:2651, DE 94:3216, dark 206:20610 / 206:22336) · M23
Two-factor code (92:2719, DE 94:3274, dark 206:20638 / 206:22364) · W10 two-column layout
(35:1516) for the desktop web (PO 2026-12-04: the Web page has no sign-in frame). Logo
component 75:188. Aligned in #756.
**Requirements:** FR-CLI-007 (the member chooses the server before any credential is sent),
#554 (every field reachable with the keyboard open at 200 % text).
**Rules for every screen:** see [README](README.md#rules-for-every-screen).

## Purpose

Signs a member in to the server they use, with a second step when the account has two-factor
authentication.

## Layout

### Phone (M22)

```
[logo] TrackMyWealth
Sign in
┌ (globe) Server                       Change ┐
│         wealth.example.com                  │
└─────────────────────────────────────────────┘
Email      [                              ]
Password   [                              ]
[ ⚠ error banner, only after a failure     ]
[                Sign in                    ]
```

- **Server row.** The globe icon, "Server", and the host of the saved address
  (`hostOf`, e.g. `wealth.example.com`). "Change" (screen-reader name "Change, Server") opens
  the **Connect to a server** card in its place: title, help text, the "Server address" field
  and a secondary "Use this server" button. Without a saved address, the card is open from the
  start.
- "Use this server", or Return in the address field, saves the address
  (`saveServerUrl`) and closes the card; Return then moves on to Email. A refused address
  (no `https://`, malformed) shows its message at the field.
- **Sign in** saves an address still open in the card first, then sends the credentials to it
  (FR-CLI-007). Nothing is sent when the address is refused; the message shows at the address
  field, as with "Use this server".
- Errors show in a warning banner (`role="alert"`): one generic message for wrong credentials,
  a separate one when the server cannot be reached.
- While the request runs, the button keeps its name, shows a spinner and is busy and disabled.
- The password is cleared once the server accepted it and kept after a failure.
- The form scrolls inside a keyboard-avoiding view, so every field stays reachable with the
  keyboard open at 200 % text (#554).

### Two-factor check (M23)

A back arrow ("Back to sign-in", cancels the MFA step), "Two-factor check", the title
"Enter your code", the help text and **six code boxes**. One real text field lies over the
boxes (`autoComplete="one-time-code"`, `textContentType="oneTimeCode"`, number pad), so paste,
the platform's code autofill and password managers work. The boxes only show its digits and
are hidden from screen readers; the field carries the label "Authenticator code". Only digits
are kept, at most six. Return (Android's Done, web Enter) or "Verify" submits, once all six digits
are there: before that "Verify" is disabled and says "Enter all 6 digits of the code.", because a
partial code always fails and spends one of the server's limited attempts. The boxes are 48 px
wide and narrow on screens where six do not fit (320 px); the digits scale with the text size up
to 1.5 times, so they stay inside their 56 px boxes.

### Desktop web (W10)

From the desktop breakpoint the screen has two columns: a brand panel on the left (logo on a
dark gradient, headline, subline and three trust points: Read-only, No data sold, Self-host or
cloud) and the form on the right, at most 374 px wide. The panel shows **no figures**
(PO 2026-12-03). The form column has no second logo.

## Autofill

| Field | Web `autoComplete` | iOS `textContentType` |
|---|---|---|
| Email | `email` | `username` |
| Password | `current-password` | `password` |
| Code | `one-time-code` | `oneTimeCode` |

## Accessibility

- One `main` landmark; "Sign in" / "Enter your code" is the level-one heading.
- Every field has a visible label.
- The error banner text has `role="alert"`.

## Differences from Figma

| Figma | Spec | Why |
|---|---|---|
| Passkey button, "Forgot password?", recovery code link | Hidden | No function yet (PO 2026-12-03, #756 out of scope) |
| Connection status line under the server row | Hidden | The app has no server-info endpoint |
| "Use this server" as a primary button | Secondary | One primary button per view; "Sign in" is the primary |
| W10 sign-up form and progress | M22 fields in the W10 layout | PO 2026-12-04: the web sign-in uses W10 with the M22 fields |
| W10 panel with example figures | Headline, subline and trust points only | PO 2026-12-03: no figures on the brand panel |
| M22 "Connect to a server" drawn as a sheet below the form | The card opens in place of the server row | The address stays where the server is shown; no sheet stacked over the keyboard (#554) |
| M23 back as a plain chevron beside the title | The shared 44 px icon button | Shared components (#750), touch target |
| German frames use "Sie" | "du" | PO 2026-11-05: German copy uses "du" |
