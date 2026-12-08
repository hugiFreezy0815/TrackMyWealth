# #756 web check: sign-in, two-factor, setup and settings (M22, M23, M02, M13 / W10, W09)

Run on 2026-12-07 against a local stack with synthetic members from `seed.mjs`: an English and a
German member, and an English member with two-factor authentication. The workspace keeps only its
default portfolio, so the first-run setup step shows in every fresh browser context.

## Web (Chrome, `auth-web.mjs`)

English and German, light and dark, at 320, 390 and 1440 px, and at 640 px with device scale 2
(a 1280 px window at 200 % zoom). Seven screens each: sign-in, the "Connect to a server" card,
a failed sign-in with its banner, the two-factor step, the step with three digits typed,
first-run setup, and More (phone widths) or Settings (1440 px). All 112 combinations pass:
nothing runs past the edge and axe finds nothing at WCAG 2.1 AA. As in #745, #753 and #755, the
axe rule `label-content-name-mismatch` is off.

Run again on the final code (after the native fixes and the review of PR #810): 112 of 112 pass.
Run again on 2026-12-08 after merging main with the native tabs (#809): 112 of 112 pass.
Since the review, the check also fails when any visible element reaches past the screen's left or
right edge: react-native-web scroll views clip their content, so the page width alone missed the
six code boxes running 4 px past both edges at 320 px. With the old boxes the stricter check fails
both code screens at 320 px; with the fix it passes.

One full two-factor sign-in with a real code passes: the code is typed into the boxes and Enter
submits it.

- `phone-m22-m23-vs-app.png`: M22, then sign-in (EN light) and the error banner (DE dark); M23,
  then the code step (EN light, DE dark)
- `phone-m02-m13-vs-app.png`: M02 and M13, then the app (EN light, DE dark)
- `web-w10-vs-app.png`: W10 (sign-up, used for its layout), then sign-in (EN light) and the
  two-factor step (DE dark)
- `web-w09-vs-app.png`: W09, then Settings (EN light, DE dark)
- `narrow-de-320-and-zoom.png`: German at 320 px, then English at 200 % zoom

Found and fixed during the check: the Swiss German catalogue still overrode the setup question
with the old text.

The remaining differences are in the specs ("Differences from Figma" in
[sign-in.md](../../screens/sign-in.md) and [overview.md](../../screens/overview.md)): no passkey,
password reset, recovery code or connection status; no progress bar or language switch in setup;
the web menu stays under setup at phone widths (#813); only settings whose function exists.

## Run it again

```sh
docker compose -p tmw-756 -f docker-compose.yml -f <override with ports 8098/5438, RATE_LIMIT_ENABLED=false> up -d --build
TMW_API=http://localhost:8098 node seed.mjs <env file>     # with the member variables of seed.mjs set
EXPO_PUBLIC_API_URL=http://localhost:8098 npx expo start --web --port 8088
NODE_PATH=<playwright-core + axe-core> node auth-web.mjs <out dir>
```

Rate limiting is off on this scratch stack only, because the check signs in dozens of times a
minute.
