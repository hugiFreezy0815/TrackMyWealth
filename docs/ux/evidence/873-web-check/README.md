# #873 web check: allocation card, merged positions and weights

Run on 2027-01-02 with synthetic data (`data.mjs`): the three depots of
[#754](../754-web-check/README.md), one security in two depots with costs in different currencies, one
without a cost basis and one without a value.

## Web (Chrome, `allocation-web.mjs`)

English and German, light and dark, at 320 (= 640 px at 200 % zoom), 390, 720 (= 1440 px at 200 %),
1024, 1280 and 1440 px, for "All depots", one depot and the depot page (W03): all 72 combinations pass.
Nothing runs past the edge, no amount is cut or wrapped, no table is wider than its card, and there are
no axe WCAG 2.1 AA findings. The axe rule `label-content-name-mismatch` is off, as in
[#745](../745-web-check/README.md).

Keyboard (390 px): Enter on "By asset class" opens the menu with the focus inside it. A choice closes it
and returns the focus to the button, which then names the new grouping.

- `phone-m28-vs-app.png`: M28, then the app: one depot, "All depots", "By region" with the explanation
- `web-w16-vs-app.png`: W16, then the app at 1440 px: one depot, "All depots" (German, dark)
- `depot-w03-vs-app.png`: W03, then the app at 1440 px (EN light, DE dark)

The frames are the renders saved with #754 and #752, because the Figma call limit was reached. They are
the English ones; the German frames were not compared.

Found and fixed: "in 2 depots" ran into the Units column, and at 1024 px the Weight column turned the
depot's table into a list.

The remaining differences are in "Differences from Figma" of `investments.md` and `account-detail.md`.

## Native

Not checked on a device or simulator.
