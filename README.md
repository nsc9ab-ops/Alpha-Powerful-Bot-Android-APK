# Alpha Powerful Bot

Alpha Powerful Bot includes an MT5 Expert Advisor for Strategy Tester and broker demo accounts, plus a local phone friendly monitor. The EA uses a closed bar XAU mean reversion strategy adapted from the supplied TickRobust source. It is not an AI model and has not been independently validated as profitable. The EA rejects live account initialization and checks account mode again before processing ticks.

## Install the EA on Windows MT5

1. In MetaTrader 5 choose **File → Open Data Folder**.
2. Copy `mt5/MQL5/Experts/Alpha_Powerful_Bot.mq5` into that terminal's `MQL5/Experts` folder.
3. Open MetaEditor from MT5, open the file, and compile it. The resulting `.ex5` appears in the same Experts folder.
4. Backtest `Alpha_Powerful_Bot` in **View → Strategy Tester**. Choose the broker's exact gold symbol (often `XAUUSD`, `GOLD`, or a suffix variant), timeframe, dates, and **Every tick based on real ticks** where the broker provides it. Review spread, commission, swap, drawdown, and every trade. The tester replays historical market data; this is what backtesting means, and it is not live order execution.
5. Log in to your broker's MT5 **demo** account with the normal trading password, not an investor/read-only password. Confirm the terminal shows a live connection and enable **Algo Trading**. By default, the EA searches the broker's available symbols for `XAUUSD` or `GOLD` names with common prefixes/suffixes such as `XAUUSD.a`, `GOLDm`, and `mXAUUSD`. Check the Experts log for the detected name. If it picks the wrong symbol or finds none, set `InpTradeSymbol` to the exact spelling shown in Market Watch. The EA performs a preflight for terminal connection, terminal trading permission, account trading permission, and symbol trading permission before it can send an order. It then uses MT5 `OrderSend` requests, so fills, rejection codes, margin, spread, and execution remain the broker's real demo behavior. The EA uses the broker server's clock for its session hours and requires the MT5 economic calendar for its optional high impact USD news filter.

The current installable EA implements XAU TickRobust. The desktop download includes the eight original uploaded archives under `Original_Bot_Sources/`, unchanged, alongside this EA. They contain different projects and entry points: Monn and FOREX are Python/MT5 API projects; Aurum is Python; EA31337 and the gold scalper include MQL5 EAs; the two MarketProfile archives are duplicates of an MT5 indicator project; EA_SCALPER_XAUUSD contains several MQL5 EAs plus research code. The eight Python dashboard profile names are not executable integrations and cannot switch/configure the installed EA. Each additional strategy must be ported or installed and tested on its own. The EA_SCALPER archive's noncommercial license restrictions remain in force; that code is not copied into this trading EA.

## Phone monitoring on the same Wi-Fi

On the computer run `Start_Phone_Monitor.bat` (or `python3 alpha_powerful_bot/app.py --lan`). It prints a dashboard URL and access key. On the phone, open that URL in a browser and enter the key. Leave the computer and MT5 running.

In the EA inputs, set `InpMonitorKey` to the dashboard key and retain the default URLs `http://127.0.0.1:8765/api/mt5-snapshot` and `http://127.0.0.1:8765/api/ea-control`. In MT5 open **Tools → Options → Expert Advisors**, allow WebRequest for `http://127.0.0.1:8765`, then restart the EA. The phone talks to the dashboard over Wi-Fi; the EA talks to the dashboard on the same computer. The app cannot open trades. Its authenticated **STOP NEW ENTRIES** button pauses future entries; any position already open stays under the EA's configured exit and risk management. WebRequest does not run inside Strategy Tester, so tester results stay in MT5.

LAN monitoring uses plain HTTP. Use a trusted private Wi-Fi network; do not expose port 8765 to the public internet. The access key is generated each time the dashboard starts.

The GitHub Android project opens the supplied LUXTIME watch face first and includes **MT5 DASHBOARD** and authenticated **STOP NEW ENTRIES** controls. The original LUXTIME project files are preserved byte-for-byte under `android_phone_app/watch_source/`. Upload the contents of `android_phone_app/` to a GitHub repository, then use **Actions → Build Android APK → Run workflow** and download the APK artifact. There is no compiled APK in this download because Android build tools are not available in this environment. A browser phone monitor is also included for use without the APK.

## Safety and limits

- Real MT5 accounts are blocked by the EA. This build is restricted to Strategy Tester and demo accounts.
- Risk is capped at 0.25% of balance per trade and a daily equity loss stop is enforced, with a maximum setting of 2%. Broker minimum lot sizing can still exceed a desired risk in some account/symbol configurations; the EA skips trades when its calculated size is below the broker minimum.
- A Strategy Tester result is not a forecast of demo or future performance. Demo fills, spreads, latency, calendar availability, symbol contract specifications, and broker execution can differ.
- The EA source has not been compiled here because MetaEditor/MT5 is unavailable in this environment. Compile it on a Windows MT5 installation before using Strategy Tester.
- No Windows executable or Android APK is included. The desktop download is a portable source bundle with launch scripts; the phone view is a browser dashboard served from the computer.
- Live account orders remain blocked. The EA has not been compiled in MetaEditor here and has no verified Strategy Tester or demo history. A profitable demo result would still not establish future live profitability, so this build is not enabled to send real account orders.

## Optional research dashboard

`Start_Alpha_Powerful_Bot.bat` starts the computer's local dashboard. It also contains a separate OHLC historical analysis and synthetic-data research area. Synthetic data is not market data, and the research profiles do not place orders. For actual historical strategy backtesting, use the EA in MT5 Strategy Tester.

The TickRobust source is MIT licensed; see `Licenses/mt5-gold-scalper-MIT.txt`. Other archived sources and their license notes remain alongside the unmodified archives and are not included in the EA execution path.
