"""Transparent, offline ensemble and paper backtest engine.

No broker APIs are used here. Results are educational simulations, not forecasts.
"""

from __future__ import annotations

import csv
import io
import math
import random
import statistics
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any


STARTING_BALANCE = 10_000.0
RISK_FRACTION = 0.0025
MAX_NOTIONAL_FRACTION = 0.10
DAILY_STOP_FRACTION = 0.02
MAX_TRADES_PER_DAY = 5
ENTRY_THRESHOLD = 0.45
FRICTION_PER_SIDE = 0.0001

PROFILES: dict[str, dict[str, Any]] = {
    "fusion": {"name": "Fusion · all source profiles", "weights": (), "threshold": 0.40,
               "description": "Equal-weight blend of the source-inspired research profiles, including SMC and supply/demand."},
    "monn": {"name": "Monn Multi-Strategy", "weights": (0.20, 0.16, 0.24, 0.08, 0.12, 0.10, 0.10), "threshold": 0.42,
             "description": "Monn-inspired profile with market-structure and zone context."},
    "ea31337": {"name": "EA31337 Adaptive", "weights": (0.28, 0.20, 0.08, 0.12, 0.12, 0.10, 0.10), "threshold": 0.44,
                "description": "Adaptive trend and regime profile with SMC and zone context."},
    "xau_tick": {"name": "XAU TickRobust", "weights": (0.144, 0.096, 0.36, 0.12, 0.08, 0.10, 0.10), "threshold": 0.46,
                 "description": "Gold mean-reversion profile with stricter entry gating and price-action context."},
    "market_profile": {"name": "Market Profile A", "weights": (0.144, 0.24, 0.20, 0.136, 0.08, 0.10, 0.10), "threshold": 0.43,
                       "description": "Market-profile-inspired range and reversion research with SMC context."},
    "forex_ml": {"name": "Forex ML Research", "weights": (0.24, 0.16, 0.096, 0.104, 0.20, 0.10, 0.10), "threshold": 0.45,
                 "description": "Directional research profile with structure and supply/demand inputs."},
    "aurum": {"name": "Aurum Momentum", "weights": (0.192, 0.144, 0.064, 0.08, 0.32, 0.10, 0.10), "threshold": 0.44,
              "description": "Gold momentum profile with structure and zone confirmation."},
    "scalper": {"name": "XAU Scalper Risk", "weights": (0.224, 0.176, 0.144, 0.16, 0.096, 0.10, 0.10), "threshold": 0.47,
                "description": "Scalper research profile with volatility, risk, structure and zone gating."},
    "market_profile_alt": {"name": "Market Profile B (duplicate)", "weights": (0.144, 0.24, 0.20, 0.136, 0.08, 0.10, 0.10), "threshold": 0.43,
                           "description": "Second uploaded Market Profile archive; source files were duplicates."},
    "smc_supply_demand": {"name": "SMC + Supply/Demand", "weights": (0.10, 0.05, 0.05, 0.05, 0.05, 0.35, 0.35), "threshold": 0.35,
                          "description": "Research profile emphasizing confirmed swing breaks, liquidity sweeps, and retested displacement zones."},
}


@dataclass(frozen=True)
class Bar:
    time: str
    open: float
    high: float
    low: float
    close: float
    volume: float = 0.0


def _number(row: dict[str, str], aliases: tuple[str, ...], required: bool = True) -> float:
    for key in aliases:
        value = row.get(key)
        if value not in (None, ""):
            try:
                result = float(value)
                if math.isfinite(result):
                    return result
            except ValueError:
                pass
    if required:
        raise ValueError(f"CSV is missing a numeric {aliases[0]} column or contains invalid values.")
    return 0.0


def parse_csv(source: str) -> list[Bar]:
    reader = csv.DictReader(io.StringIO(source.lstrip("\ufeff")))
    if not reader.fieldnames:
        raise ValueError("CSV needs a header row.")
    normalized = {name.strip().lower(): name for name in reader.fieldnames}

    def get(row: dict[str, str], names: tuple[str, ...], required: bool = True) -> float:
        mapped = {key: row.get(original, "") for key, original in normalized.items()}
        return _number(mapped, names, required)

    time_column = next((normalized[n] for n in ("time", "timestamp", "datetime", "date") if n in normalized), None)
    if time_column is None:
        raise ValueError("CSV needs a time, timestamp, datetime, or date column.")

    bars: list[Bar] = []
    for line, row in enumerate(reader, start=2):
        if not any((value or "").strip() for value in row.values()):
            continue
        stamp = (row.get(time_column) or "").strip()
        if not stamp:
            raise ValueError(f"Row {line} has no timestamp.")
        try:
            parsed = datetime.fromisoformat(stamp.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValueError(f"Row {line} timestamp must use an ISO-like date/time format.") from exc
        stamp = parsed.isoformat()
        opened = get(row, ("open", "o"))
        high = get(row, ("high", "h"))
        low = get(row, ("low", "l"))
        close = get(row, ("close", "c"))
        volume = get(row, ("volume", "tick_volume", "vol", "v"), False)
        if min(opened, high, low, close) <= 0 or high < max(opened, close, low) or low > min(opened, close, high):
            raise ValueError(f"Row {line} has inconsistent or non-positive OHLC values.")
        bars.append(Bar(stamp, opened, high, low, close, volume))
        if len(bars) > 100_000:
            raise ValueError("CSV is over the 100,000-row limit.")
    if len(bars) < 35:
        raise ValueError("Upload at least 35 valid OHLC bars for the ensemble warm-up.")
    if any(bars[i].time <= bars[i - 1].time for i in range(1, len(bars))):
        raise ValueError("Timestamps must be unique and in ascending order.")
    return bars


def _ema(values: list[float], period: int) -> list[float]:
    alpha = 2 / (period + 1)
    result = [values[0]]
    for value in values[1:]:
        result.append(alpha * value + (1 - alpha) * result[-1])
    return result


def _clamp(value: float, low: float = -1.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def _signals(bars: list[Bar], profile: str = "fusion") -> list[dict[str, Any]]:
    profile_config = PROFILES.get(profile, PROFILES["fusion"])
    closes = [bar.close for bar in bars]
    fast, slow = _ema(closes, 12), _ema(closes, 26)
    true_ranges: list[float] = []
    for i, bar in enumerate(bars):
        prev_close = closes[i - 1] if i else bar.close
        true_ranges.append(max(bar.high - bar.low, abs(bar.high - prev_close), abs(bar.low - prev_close)))

    result: list[dict[str, Any]] = []
    last_swing_high: float | None = None
    last_swing_low: float | None = None
    zones: list[dict[str, Any]] = []
    for i, bar in enumerate(bars):
        start = max(0, i - 13)
        atr = max(statistics.fmean(true_ranges[start:i + 1]), bar.close * 1e-6)
        trend = _clamp((fast[i] - slow[i]) / atr)
        if i >= 20:
            previous = bars[i - 20:i]
            upper, lower = max(b.high for b in previous), min(b.low for b in previous)
            breakout = 1.0 if bar.close > upper else (-1.0 if bar.close < lower else 0.0)
            window = closes[i - 19:i + 1]
            mean = statistics.fmean(window)
            deviation = statistics.pstdev(window)
            z = (bar.close - mean) / deviation if deviation > 1e-12 else 0.0
        else:
            breakout, z = 0.0, 0.0
        reversion = _clamp(-z / 2.5)
        volatility = _clamp((atr / max(statistics.fmean(true_ranges[max(0, i - 49):i + 1]), atr)) - 1.0)
        momentum = _clamp((closes[i] - closes[max(0, i - 5)]) / (atr * 5))

        # Confirm a two-left/two-right swing only when its two right bars have closed.
        # This uses no bars beyond the current index and avoids repainting past signals.
        if i >= 4:
            pivot = i - 2
            left_highs = [bars[j].high for j in range(pivot - 2, pivot)]
            right_highs = [bars[j].high for j in range(pivot + 1, pivot + 3)]
            left_lows = [bars[j].low for j in range(pivot - 2, pivot)]
            right_lows = [bars[j].low for j in range(pivot + 1, pivot + 3)]
            if bars[pivot].high > max(left_highs) and bars[pivot].high > max(right_highs):
                last_swing_high = bars[pivot].high
            if bars[pivot].low < min(left_lows) and bars[pivot].low < min(right_lows):
                last_swing_low = bars[pivot].low

        structure = 0.0
        sweep = 0.0
        if i > 0 and last_swing_high is not None:
            if bar.high > last_swing_high and bar.close < last_swing_high:
                sweep = -1.0  # buy-side liquidity swept, then rejected
            elif closes[i - 1] <= last_swing_high < bar.close:
                structure = 1.0  # confirmed bullish break of structure
        if i > 0 and last_swing_low is not None:
            if bar.low < last_swing_low and bar.close > last_swing_low:
                sweep = 1.0  # sell-side liquidity swept, then reclaimed
            elif closes[i - 1] >= last_swing_low > bar.close:
                structure = -1.0  # confirmed bearish break of structure
        smc = _clamp(0.60 * structure + 0.40 * sweep)

        # A zone starts at the last opposite candle before a large close beyond
        # the recent range. Only later retests can contribute a zone signal.
        supply_demand = 0.0
        active_zones: list[dict[str, Any]] = []
        for zone in zones:
            if i - zone["created"] > 100:
                continue
            if zone["side"] == "demand" and bar.close < zone["low"]:
                continue
            if zone["side"] == "supply" and bar.close > zone["high"]:
                continue
            overlaps = bar.low <= zone["high"] and bar.high >= zone["low"]
            if overlaps and supply_demand == 0.0:
                if zone["side"] == "demand":
                    supply_demand = 1.0 if bar.close > zone["high"] else (0.25 if bar.close >= zone["low"] else 0.0)
                else:
                    supply_demand = -1.0 if bar.close < zone["low"] else (-0.25 if bar.close <= zone["high"] else 0.0)
            active_zones.append(zone)
        zones = active_zones[-40:]

        if i >= 5 and atr > 0:
            body = abs(bar.close - bar.open)
            prior = bars[max(0, i - 5):i]
            if prior and body >= 1.2 * atr and bar.close > max(x.high for x in prior) and bar.close > bar.open:
                base = next((bars[j] for j in range(i - 1, max(-1, i - 4), -1) if bars[j].close < bars[j].open), None)
                if base is not None:
                    zones.append({"side": "demand", "low": base.low, "high": base.open, "created": i})
            elif prior and body >= 1.2 * atr and bar.close < min(x.low for x in prior) and bar.close < bar.open:
                base = next((bars[j] for j in range(i - 1, max(-1, i - 4), -1) if bars[j].close > bars[j].open), None)
                if base is not None:
                    zones.append({"side": "supply", "low": base.open, "high": base.high, "created": i})

        factors = (trend, breakout, reversion, volatility, momentum, smc, supply_demand)
        if profile == "fusion":
            source_profiles = ("monn", "ea31337", "xau_tick", "market_profile", "forex_ml", "aurum", "scalper", "market_profile_alt", "smc_supply_demand")
            source_scores = [sum(weight * value for weight, value in zip(PROFILES[source]["weights"], factors)) for source in source_profiles]
            score = statistics.fmean(source_scores)
        else:
            score = sum(weight * value for weight, value in zip(profile_config["weights"], factors))
        threshold = profile_config["threshold"]
        direction = "BUY" if score >= threshold else ("SELL" if score <= -threshold else "FLAT")
        result.append({
            "score": score,
            "direction": direction,
            "confidence": 50 + 45 * abs(score),
            "trend": trend,
            "breakout": breakout,
            "reversion": reversion,
            "volatility": volatility,
            "momentum": momentum,
            "smc": smc,
            "structure": structure,
            "liquidity_sweep": sweep,
            "supply_demand": supply_demand,
            "atr": atr,
            "z": z,
        })
    return result

def _exit_trade(position: dict[str, Any], exit_price: float, stamp: str, reason: str) -> dict[str, Any]:
    qty = position["quantity"]
    direction = 1 if position["side"] == "BUY" else -1
    gross = (exit_price - position["entry"]) * qty * direction
    costs = (position["entry"] + exit_price) * qty * FRICTION_PER_SIDE
    pnl = gross - costs
    return {
        "side": position["side"], "entry_time": position["entry_time"], "exit_time": stamp,
        "entry": position["entry"], "exit": exit_price, "quantity": qty,
        "pnl": pnl, "reason": reason,
    }


def analyze(bars: list[Bar], profile: str = "fusion") -> dict[str, Any]:
    profile = profile if profile in PROFILES else "fusion"
    profile_config = PROFILES[profile]
    if profile == "fusion":
        sources = ("monn", "ea31337", "xau_tick", "market_profile", "forex_ml", "aurum", "scalper", "market_profile_alt", "smc_supply_demand")
        weights = tuple(statistics.fmean(PROFILES[source]["weights"][index] for source in sources) for index in range(7))
    else:
        weights = profile_config["weights"]
    signals = _signals(bars, profile)
    balance = STARTING_BALANCE
    equity = [balance]
    trades: list[dict[str, Any]] = []
    position: dict[str, Any] | None = None
    day = ""
    day_open = balance
    trades_today = 0
    halted_day = False

    for i in range(30, len(bars) - 1):
        bar, signal = bars[i], signals[i]
        current_day = bar.time[:10]
        if current_day != day:
            day = current_day
            day_open = balance
            trades_today = 0
            halted_day = False
        closed_this_bar = False

        if position is not None:
            stop_hit = bar.low <= position["stop"] if position["side"] == "BUY" else bar.high >= position["stop"]
            target_hit = bar.high >= position["target"] if position["side"] == "BUY" else bar.low <= position["target"]
            if stop_hit or target_hit:
                # If both are touched inside one candle, assume the adverse stop fills first.
                price = position["stop"] if stop_hit else position["target"]
                trade = _exit_trade(position, price, bar.time, "stop" if stop_hit else "target")
                balance += trade["pnl"]
                trades.append(trade)
                position = None
                closed_this_bar = True
            elif signal["direction"] not in ("FLAT", position["side"]):
                trade = _exit_trade(position, bar.close, bar.time, "opposite ensemble")
                balance += trade["pnl"]
                trades.append(trade)
                position = None
                closed_this_bar = True

        if balance <= day_open * (1 - DAILY_STOP_FRACTION):
            halted_day = True
        if position is None and not closed_this_bar and not halted_day and trades_today < MAX_TRADES_PER_DAY and signal["direction"] != "FLAT":
            entry = bars[i + 1].open
            risk_cash = balance * RISK_FRACTION
            stop_distance = max(signal["atr"] * 1.5, entry * 0.0002)
            quantity = min(risk_cash / stop_distance, balance * MAX_NOTIONAL_FRACTION / entry)
            sign = 1 if signal["direction"] == "BUY" else -1
            position = {
                "side": signal["direction"], "entry": entry, "entry_time": bars[i + 1].time,
                "quantity": quantity, "stop": entry - sign * stop_distance,
                "target": entry + sign * stop_distance * 2,
            }
            trades_today += 1
        equity.append(balance)

    if position is not None:
        trade = _exit_trade(position, bars[-1].close, bars[-1].time, "end of data")
        balance += trade["pnl"]
        trades.append(trade)
        equity.append(balance)

    peak = STARTING_BALANCE
    max_drawdown = 0.0
    for value in equity:
        peak = max(peak, value)
        max_drawdown = max(max_drawdown, (peak - value) / peak if peak else 0.0)
    wins = sum(1 for trade in trades if trade["pnl"] > 0)
    net = balance - STARTING_BALANCE
    latest = signals[-1]
    direction = latest["direction"]
    if direction == "BUY":
        decision = f"{profile_config['name']}: bullish score crossed the paper BUY threshold."
    elif direction == "SELL":
        decision = f"{profile_config['name']}: bearish score crossed the paper SELL threshold."
    else:
        decision = f"{profile_config['name']}: no entry threshold reached; the bot remains FLAT."
    chart_bars = bars[-120:]
    chart_equity = equity[-120:]
    return {
        "status": "ready", "mode": "historical paper simulation", "symbol": "CSV instrument",
        "profile": profile, "profile_name": profile_config["name"],
        "bars": len(bars), "from": bars[0].time, "to": bars[-1].time,
        "last_price": bars[-1].close,
        "signal": {"direction": latest["direction"], "score": latest["score"], "confidence": latest["confidence"],
                   "trend": latest["trend"], "breakout": latest["breakout"], "reversion": latest["reversion"],
                   "volatility": latest["volatility"], "momentum": latest["momentum"], "smc": latest["smc"],
                   "structure": latest["structure"], "liquidity_sweep": latest["liquidity_sweep"],
                   "supply_demand": latest["supply_demand"], "atr": latest["atr"], "z": latest["z"], "decision": decision,
                   "weights": {"trend": round(weights[0] * 100),
                               "breakout": round(weights[1] * 100),
                               "reversion": round(weights[2] * 100),
                               "volatility": round(weights[3] * 100),
                               "momentum": round(weights[4] * 100), "smc": round(weights[5] * 100),
                               "supply_demand": round(weights[6] * 100)},
                   "threshold": profile_config["threshold"]},
        "metrics": {"starting_balance": STARTING_BALANCE, "ending_balance": balance, "net_pnl": net,
                    "return_pct": net / STARTING_BALANCE * 100, "max_drawdown_pct": max_drawdown * 100,
                    "trades": len(trades), "win_rate_pct": wins / len(trades) * 100 if trades else 0.0,
                    "open_positions": 0},
        "trades": [
            {**trade, "pnl": round(trade["pnl"], 2), "entry": round(trade["entry"], 5),
             "exit": round(trade["exit"], 5), "quantity": round(trade["quantity"], 4)}
            for trade in trades[-20:]
        ],
        "chart": {"labels": [bar.time for bar in chart_bars], "price": [bar.close for bar in chart_bars],
                  "equity": [round(value, 2) for value in chart_equity]},
        "assumptions": {"risk_per_trade_pct": RISK_FRACTION * 100, "daily_stop_pct": DAILY_STOP_FRACTION * 100,
                        "max_trades_per_day": MAX_TRADES_PER_DAY, "max_notional_pct": MAX_NOTIONAL_FRACTION * 100,
                        "estimated_cost_per_side_pct": FRICTION_PER_SIDE * 100},
        "notice": "Historical simulation only. SMC and supply/demand are rule-based price heuristics, not verified institutional order flow or a proven edge. Fixed costs; no broker connection or executable orders.",
        "activity": {"last_event": f"Processed {len(bars):,} bars; latest decision is {direction}.",
                     "risk_rule": "0.25% nominal risk · 2R target · 2% daily stop",
                     "engine": profile_config["description"],
                     "smc_rule": "Confirmed two-left/two-right swing break or sweep-and-reclaim; historical bars only.",
                     "zone_rule": "Opposite origin candle before a strong range break; signal only on an uninvalidated retest."},
    }


def sample_bars(count: int = 420, seed: int | None = None) -> list[Bar]:
    """Synthetic candles for UI research; each call varies unless a seed is supplied."""
    rng = random.Random(seed)
    price = 2350.0
    bars: list[Bar] = []
    start = datetime(2025, 1, 2, 9, 0)
    for i in range(count):
        drift = 0.035 * math.sin(i / 31) + (0.04 if 90 < i % 180 < 125 else -0.02)
        change = drift + rng.gauss(0, 0.72)
        opened = price
        close = max(100, opened + change)
        high = max(opened, close) + abs(rng.gauss(0, 0.3))
        low = min(opened, close) - abs(rng.gauss(0, 0.3))
        bars.append(Bar(start.isoformat(), opened, high, low, close, rng.randint(100, 500)))
        price = close
        start += timedelta(hours=1)
    return bars
