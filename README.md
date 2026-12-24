# Alpha Powerful Bot

This repository contains an Android LUXTIME watch studio and offline arcade, a local historical research dashboard, and an MT5 Expert Advisor restricted to offline Strategy Tester use.

## Build the Android APK

The repository does not store a compiled APK in source control. GitHub Actions builds a debug APK when code is pushed to `main` or `master`, or when you run the workflow manually:

1. Open **Actions → Build Android APK** in GitHub.
2. Choose **Run workflow**.
3. Open the completed run and download the `Alpha-Powerful-Bot-Android-APK` artifact. Extract the ZIP to get `app-debug.apk`.

The app can be built locally with Android Studio by opening this repository and building the `app` debug variant. The active Android source is under `app/`; the earlier LUXTIME source snapshot is kept in `watch_source/`.

The phone opens a full-screen LUXTIME watch studio. It includes live local time and date, four independent Rolex-inspired face themes, the 20 user-supplied futuristic concept images, a drag-to-tilt 3D-style view, lume, GMT, chronograph, and local phone reminders. The bundled target arcade runs offline. The same watch studio and offline game are linked from the EA dashboard. See [`Docs/LUXTIME_WATCH_AND_ARCADE.md`](Docs/LUXTIME_WATCH_AND_ARCADE.md) for details.

## Connect the phone to the dashboard

On the computer, start the local research dashboard with:

```sh
python3 alpha_powerful_bot/app.py --lan
```

It prints a dashboard address and access key. Keep the computer and phone on the same trusted Wi-Fi network and enter the computer's address in the Android app. The phone can display the local dashboard, watch studio, and arcade; it does not send trade or EA control commands. The desktop dashboard is for local research, historical data, and simulation. Do not connect it or the EA to a broker account or expose its HTTP port to the public internet.

## Install and run the MT5 Expert Advisor

The EA source is for local study and offline Strategy Tester work only. Its initialization guard rejects broker-connected terminals, and the dashboard bridge has no broker telemetry or EA control route. The included restriction document forbids live/funded trading and any broker-routed order flow, including demo routing. See [`Docs/EA_SCALPER_TRADING_RESTRICTIONS.md`](Docs/EA_SCALPER_TRADING_RESTRICTIONS.md). The source has not been compiled here with MetaEditor and has no verified tester history.

## Uploaded source projects

The six unique source archives are preserved under [`components/`](components/) with their project structure and license files. The two uploaded EA_SCALPER_XAUUSD ZIPs were identical and are included once. See [`SOURCES.md`](SOURCES.md) for the archive list. The additional standalone setup notes are in [`Docs/UNIFIED_GOLD_BOT_SETUP.md`](Docs/UNIFIED_GOLD_BOT_SETUP.md).

## SMC and supply/demand research inputs

The offline paper research engine includes a selectable **SMC + Supply/Demand** profile and adds both features to the Fusion ensemble. The baseline profile weights also allocate a smaller share to these inputs.

- **Structure / liquidity sweep:** two-left/two-right swing points are confirmed only after the right-side bars close. A close through the last confirmed swing is a structure break. A wick beyond a swing followed by a close back through it is scored as a sweep and rejection.
- **Supply / demand retest:** a zone is marked at the last opposite candle before a large directional candle closes beyond the prior five-bar range. The engine scores a later retest while that zone remains uninvalidated; it expires after 100 bars or a close through the far edge.

These are deterministic OHLC price heuristics. They do not identify actual institutional orders or order-book liquidity, and the names do not establish an edge. The implementation is used by historical paper simulation, not by the MT5 EA's entry rules. The dashboard displays the inputs separately. Definitions and common interpretations vary across traders; see [CMC Markets' supply and demand overview](https://www.cmcmarkets.com/en-gb/technical-analysis/what-is-supply-and-demand-in-trading) and [Traders MBA's SMC testing discussion](https://traders.mba/education/smart-money-concepts-smc-trading-explained/).
