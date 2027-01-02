# #769 add a transaction: web check

Captures of the exported web app with synthetic data. **They are not compared with Figma yet:** the
frames (M18, W21) could not be opened while this was built, because the Figma call limit was reached.

| State | Capture |
|---|---|
| Expense, required fields missing, 1440 px | [English, light](required-en-1440-light.png) |
| Buy, empty, 390 px | [English, light](buy-en-390-light.png) |
| Buy, filled in, 320 px | [German, dark](buy-filled-de-320-dark.png) |
| New security, 1440 px | [German, light](new-security-de-1440-light.png) |

`capture-769.mjs` uses the #745 mock server and runs in English and German, light and dark, at 320,
390 and 1440 px. In each of the 12 runs it checks that:

- nothing is sent while a required field is empty
- leaving with entries asks first and keeps them
- an expense is sent with a minus, and sending it again after a refusal uses the same key
- axe-core (WCAG 2.0/2.1 A and AA) finds no violation in the account, the form for an expense, buy,
  dividend and transfer, the list of securities and the new security, and no text leaves the window

The toast in some captures is from the expense saved just before.

Not checked: 200 % zoom, and the form on iOS and Android.
