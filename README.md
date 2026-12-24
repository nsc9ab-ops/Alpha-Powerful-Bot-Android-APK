# Alpha Powerful Bot

This repository contains an Android phone monitor, a local dashboard server, and an MT5 Expert Advisor. The phone app opens the supplied LUXTIME watch face and can connect to the dashboard on a computer running MT5.

## Build the Android APK

The repository does not store a compiled APK in source control. GitHub Actions builds a debug APK when code is pushed to `main` or `master`, or when you run the workflow manually:

1. Open **Actions → Build Android APK** in GitHub.
2. Choose **Run workflow**.
3. Open the completed run and download the `Alpha-Powerful-Bot-Android-APK` artifact. Extract the ZIP to get `app-debug.apk`.

The app can be built locally with Android Studio by opening this repository and building the `app` debug variant. The original LUXTIME project files are kept in `watch_source/`; the app's watch face assets are in `app/src/main/assets/luxtime/`.

## Connect the phone to the dashboard

On the computer, start the server with:

```sh
python3 alpha_powerful_bot/app.py --lan
```

It prints the dashboard address and an access key. Keep the computer and phone on the same trusted Wi-Fi network, enter the computer's address in the Android app, and enter the key when prompted. The app can display the dashboard and send an authenticated **STOP NEW ENTRIES** request; it does not open trades. Do not expose the dashboard's HTTP port to the public internet.

For the stop button to reach the EA, set `InpMonitorKey` to the server's access key. In MT5, allow WebRequest for `http://127.0.0.1:8765` under **Tools → Options → Expert Advisors**, then restart the EA. The stop request pauses future entries; positions already open remain under the EA's exit and risk settings.

## Install and run the MT5 Expert Advisor

Copy `mt5/MQL5/Experts/Alpha_Powerful_Bot.mq5` into the terminal's `MQL5/Experts` folder, open it in MetaEditor, and compile it. Use MT5 Strategy Tester or a broker demo account. The EA blocks real-account initialization. Before using Strategy Tester, select the broker's exact gold symbol and review spread, commission, swap, drawdown, and each trade. The source has not been compiled here with MetaEditor and has no verified tester or demo history.

Trading results are not guaranteed. Broker fills, costs, data, and execution can differ, and a backtest or demo result does not establish future performance.

## Uploaded source projects

The six unique source archives are preserved under [`components/`](components/) with their project structure and license files. The two uploaded EA_SCALPER_XAUUSD ZIPs were identical and are included once. See [`SOURCES.md`](SOURCES.md) for the archive list. The additional standalone setup notes are in [`Docs/UNIFIED_GOLD_BOT_SETUP.md`](Docs/UNIFIED_GOLD_BOT_SETUP.md).

## SMC and supply/demand research inputs

The paper research engine now includes a selectable **SMC + Supply/Demand** profile and adds both features to the Fusion ensemble. The baseline profile weights also allocate a smaller share to these inputs.

- **Structure / liquidity sweep:** two-left/two-right swing points are confirmed only after the right-side bars close. A close through the last confirmed swing is a structure break. A wick beyond a swing followed by a close back through it is scored as a sweep and rejection.
- **Supply / demand retest:** a zone is marked at the last opposite candle before a large directional candle closes beyond the prior five-bar range. The engine scores a later retest while that zone remains uninvalidated; it expires after 100 bars or a close through the far edge.

These are deterministic OHLC price heuristics. They do not identify actual institutional orders or order-book liquidity, and the names do not establish an edge. The implementation is used by historical paper simulation, not by the demo MT5 EA's entry rules. The dashboard displays the inputs separately. Definitions and common interpretations vary across traders; see [CMC Markets' supply and demand overview](https://www.cmcmarkets.com/en-gb/technical-analysis/what-is-supply-and-demand-in-trading) and [Traders MBA's SMC testing discussion](https://traders.mba/education/smart-money-concepts-smc-trading-explained/).
