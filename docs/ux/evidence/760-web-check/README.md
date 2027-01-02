# #760 web check: who is signed in (sidebar, More, Overview greeting)

Run on 2027-01-02 in Chrome against the exported web app, with the mocked API of the
[#745 check](../745-web-check/) and synthetic users. 36 of 36 combinations pass:

- a member and a member with a very long name and e-mail: English and German, light and dark, at
  320, 390 and 1440 px, and at 640 px with device scale 2 (1280 px at 200 % zoom)
- an administrator (no name) and a server that does not send the fields yet: English, light, 390
  and 1440 px

Each one checks the greeting on the Overview and on a portfolio tab, then the sidebar (1440 px,
below Settings, still 248 px wide) or the card in More. Nothing of them passes the screen's edge,
and axe finds nothing at WCAG 2.1 AA on the Overview and on More or Settings. As in #745, #753,
#755 and #756, the axe rule `label-content-name-mismatch` is off.

- `phone-more-and-overview.png`: More and the Overview on phones
- `web-sidebar.png`: the sidebar at 1440 px

The frames were compared from the captures in [#754](../754-web-check/) (W16) and
[#756](../756-web-check/) (M13), not from the live Figma file. The differences are in
[02-visual-foundations.md](../../02-visual-foundations.md) (navy initials) and
[overview.md](../../screens/overview.md) (no chevron).

Not checked: iOS and Android devices.

## Run it again

```sh
cd mobile && EXPO_PUBLIC_API_URL=http://localhost:8745 npx expo export -p web --output-dir <web export>
node docs/ux/evidence/745-web-check/mock-server.mjs <web export> &
NODE_PATH=<folder with playwright-core and axe-core>/node_modules \
  node docs/ux/evidence/760-web-check/member-web.mjs <out directory>
```
