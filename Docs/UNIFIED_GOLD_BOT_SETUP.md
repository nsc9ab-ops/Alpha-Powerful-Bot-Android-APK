# Unified Gold Bot EA

The first build phase is a MetaTrader 5 Expert Advisor for `GOLD` / `XAUUSD`. Its strategy is based on the included TickRobust closed-bar mean reversion EA. The original project remains under `components/mt5_gold_scalper/`.

## What changed in this build

- The EA has a unified name and requires an M1 chart.
- Fixed risk sizing is the default: 0.5% of account balance per trade and a 2% daily equity loss stop.
- Dynamic risk tiers remain available as an explicit input, but are off by default.
- If the risk-based volume is below the broker's minimum lot, the EA skips the trade instead of rounding up and exceeding the configured risk.
- Price normalization uses the traded symbol's digits, including when the EA trades `GOLD` from a chart with a different symbol precision.

The strategy still uses closed-bar mean reversion, spread and volatility gates, an H1 direction filter, a session window, optional high-impact USD news filtering, a server-side stop, and a mean-price take profit. These rules are inherited from the source EA; they are not evidence of profitability.

## Build and install

1. In MetaTrader 5, open **File → Open Data Folder**.
2. Copy `EA/Experts/Unified_Gold_Bot.mq5` to `MQL5/Experts/`.
3. Open the file in MetaEditor and compile it with **F7**.
4. Attach `Unified_Gold_Bot` to a `GOLD` or `XAUUSD` **M1** chart.
5. Review all inputs, confirm the broker's symbol name, point size, spread, commission, and contract value, then use Strategy Tester and a demo account before considering any live use.

`InpExtraCostPts` must reflect round-trip commission in symbol points when the account charges commission. The built-in calendar filter requires calendar data from the broker; confirm that it is available in the terminal.

## Phone phase

MetaTrader's phone app can monitor an account, but it does not host this EA. The planned phone build must therefore be a companion app that reads account/EA status through a separate bridge or service while the EA runs in desktop MT5 or a hosted terminal. This source does not yet include that bridge or phone app.

## Phone companion setup

The phone companion is the monitor-only web app in `mobile/`. MT5 still runs on a computer or hosted Windows terminal; the phone app displays the latest account and EA status and cannot place or close trades.

1. On the MT5 computer, set a private token in the shell before starting the bridge. On Linux/macOS: `export BOT_BRIDGE_TOKEN='your-long-random-token'`. On PowerShell: `$env:BOT_BRIDGE_TOKEN = 'your-long-random-token'`.
2. Start it from the workspace root with `python mobile/bridge.py`. By default it listens only on the same computer (`127.0.0.1`).
3. In MT5, open **Tools → Options → Expert Advisors** and add the bridge address to the WebRequest allowlist, for example `http://127.0.0.1:8765`.
4. On the EA inputs, enable `InpPhoneBridgeEnabled`, set `InpPhoneBridgeURL` to `http://127.0.0.1:8765/api/ea-status`, and set `InpPhoneBridgeToken` to the same token. Reattach/restart the EA if needed.
5. Open `http://127.0.0.1:8765` on the MT5 computer, then enter the bridge URL and token in the app settings.

To view it on a phone on the same Wi-Fi, set `BOT_BRIDGE_HOST=0.0.0.0` before starting the bridge, allow the chosen port through the computer's firewall, and use the computer's private LAN address (such as `http://192.168.1.20:8765`) in the EA URL allowlist, EA input, and phone app. Keep this on a trusted private network. For access outside the home network, use a properly configured HTTPS reverse proxy; do not expose the plain HTTP bridge directly to the public internet. The phone app stores the token in that browser's local storage.

The bridge requires Python 3 and uses only the standard library. EA status is refreshed every 15 seconds and the app polls every 5 seconds. An offline/stale status is shown if the bridge has not heard from the EA in 45 seconds.
