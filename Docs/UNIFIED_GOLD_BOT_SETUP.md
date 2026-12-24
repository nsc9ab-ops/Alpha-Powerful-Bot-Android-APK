# Alpha Powerful Bot EA setup

The active MT5 EA is [`mt5/MQL5/Experts/Alpha_Powerful_Bot.mq5`](../mt5/MQL5/Experts/Alpha_Powerful_Bot.mq5). It uses closed-bar mean reversion with spread, volatility, H1 direction, session, and risk filters inherited from the supplied TickRobust source.

## Offline Strategy Tester only

The EA rejects initialization outside MT5 Strategy Tester. Do not connect the terminal to a broker account or route orders. The repository's trading restriction also forbids live, funded, and broker-routed demo use.

1. Use a disconnected MT5 terminal with local historical data available.
2. Copy `mt5/MQL5/Experts/Alpha_Powerful_Bot.mq5` to the terminal's `MQL5/Experts/` folder.
3. Compile it in MetaEditor.
4. Run it only in Strategy Tester with locally available data and the M1 timeframe.

The default risk input is 0.25% of test balance per trade and the daily loss limit is 2%. Dynamic risk remains off by default. If `InpExtraCostPts` is used, set it to the assumed round-trip test cost in symbol points. Calendar filtering depends on data available to the local tester; disable it when that data is unavailable.

The source has not been compiled or validated with MetaEditor in this environment.

## Local dashboard and phone companion

Start the historical research dashboard with `python3 alpha_powerful_bot/app.py --lan`. Enter its printed address in the Android app while both devices are on the same trusted Wi-Fi network. The dashboard is for local historical data and simulation; the phone adds the offline Scott Horology watch vault. It has no broker telemetry or EA control route. Do not expose the dashboard to the public internet.
