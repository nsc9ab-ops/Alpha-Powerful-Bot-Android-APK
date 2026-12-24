# Alpha Powerful Bot

This repository contains an Android phone monitor, a local dashboard server, and an MT5 Expert Advisor. The phone app opens the supplied LUXTIME watch face and can connect to the dashboard on a computer running MT5.

## Build the Android APK

The repository does not include a compiled APK. GitHub Actions builds an unsigned debug APK when code is pushed to `main` or `master`, or when you run the workflow manually:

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
