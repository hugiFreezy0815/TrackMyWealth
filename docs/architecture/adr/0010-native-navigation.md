# ADR 0010: Native navigation for iOS and Android

## Status

Native stack implemented in the first pass of [#751](https://github.com/hugiFreezy0815/TrackMyWealth/issues/751).
Tab navigator selection is pending the iOS and Android trial.

## Stack

The native shell uses the Expo Router stack so a pushed detail screen can return to its original
screen with that screen still mounted. Add and import routes use a modal on iOS and a fullscreen
modal on Android. Import route removal waits for the existing discard flow. The shell gates the
stack's rendered content while sign-in identity verification and first-run setup run, so the
navigator retains the incoming deep link. Web keeps its current navigator and URLs.

## Tab trial

Trial the SDK 58 native tabs on both platforms. Use the same public route URLs and preserve the
member's source history, especially when opening an account from Investments or a portfolio.
Check the required Overview selection on account routes, role-specific destinations, and that add
and import modals cover the entire tab bar. Compare the system bar and label scaling with the
approved boards in [the platform guidelines](../../ux/04-platform-guidelines.md).

If native tabs cannot meet these criteria within the trial, use Expo Router's JavaScript tabs.
Record the tested configuration and the final choice here after the trial.
