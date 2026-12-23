#!/usr/bin/env python3
"""Alpha Powerful Bot: local MT5 demo monitor with optional research tools."""

from __future__ import annotations

import argparse
import hmac
import json
import math
import secrets
import socket
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from engine import PROFILES, analyze, parse_csv, sample_bars


ROOT = Path(__file__).resolve().parent
current_state: dict = {
    "status": "waiting", "mode": "paper simulation", "signal": {"direction": "WAITING", "score": 0, "confidence": 0},
    "metrics": {"starting_balance": 10000, "ending_balance": 10000, "net_pnl": 0, "return_pct": 0,
                "max_drawdown_pct": 0, "trades": 0, "win_rate_pct": 0, "open_positions": 0},
    "trades": [], "chart": {"labels": [], "price": [], "equity": []},
    "notice": "Import OHLC CSV data or load clearly labeled synthetic demo data.",
}
access_token = ""
is_demo = False
loaded_bars = None
mt5_history: list[tuple[str, float, float]] = []
ea_stop_new_entries = False


class Handler(BaseHTTPRequestHandler):
    server_version = "AlphaPowerfulBot/1.0"

    def log_message(self, fmt: str, *args: object) -> None:
        # Keep server output useful and never log request headers or tokens.
        print(f"[{self.log_date_time_string()}] {fmt % args}")

    def _send(self, status: int, body: bytes, content_type: str, extra: dict[str, str] | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:")
        for name, value in (extra or {}).items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status: int, payload: dict) -> None:
        self._send(status, json.dumps(payload, allow_nan=False).encode(), "application/json; charset=utf-8")

    def _authorized(self) -> bool:
        header = self.headers.get("Authorization", "")
        supplied = header[7:] if header.startswith("Bearer ") else ""
        return bool(supplied) and hmac.compare_digest(supplied, access_token)

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/health":
            self._json(200, {"name": "Alpha Powerful Bot", "paper_only": True})
        elif path == "/api/profiles":
            self._json(200, {"profiles": [{"id": key, "name": value["name"], "description": value["description"]}
                                          for key, value in PROFILES.items()]})
        elif path == "/api/state":
            if not self._authorized():
                self._json(401, {"error": "Enter the access key shown in the server terminal."})
                return
            payload = dict(current_state)
            if is_demo and payload.get("status") == "ready":
                payload["mode"] = "synthetic demo data"
            self._json(200, payload)
        elif path == "/api/ea-control":
            if not self._authorized():
                self._json(401, {"error": "Invalid or missing access key."})
                return
            self._json(200, {"stop_new_entries": ea_stop_new_entries})
        elif path in ("/", "/index.html"):
            self._static("index.html", "text/html; charset=utf-8")
        elif path == "/app.js":
            self._static("app.js", "text/javascript; charset=utf-8")
        elif path == "/style.css":
            self._static("style.css", "text/css; charset=utf-8")
        elif path == "/manifest.webmanifest":
            self._static("manifest.webmanifest", "application/manifest+json; charset=utf-8")
        elif path == "/sw.js":
            self._static("sw.js", "text/javascript; charset=utf-8")
        elif path == "/icons/alpha-powerful-bot.svg":
            self._static("icons/alpha-powerful-bot.svg", "image/svg+xml")
        else:
            self._json(404, {"error": "Not found."})

    def _static(self, name: str, content_type: str) -> None:
        data = (ROOT / "web" / name).read_bytes()
        self._send(200, data, content_type)

    def do_POST(self) -> None:
        global current_state, is_demo, loaded_bars, ea_stop_new_entries
        if not self._authorized():
            self._json(401, {"error": "Invalid or missing access key."})
            return
        path = urlparse(self.path).path
        if path not in ("/api/import", "/api/demo", "/api/generate", "/api/profile", "/api/reset", "/api/mt5-snapshot", "/api/ea-stop"):
            self._json(404, {"error": "Not found."})
            return
        length = int(self.headers.get("Content-Length", "0"))
        if length > 5_500_000:
            self._json(413, {"error": "Upload is larger than 5 MB."})
            return
        try:
            if path == "/api/ea-stop":
                ea_stop_new_entries = True
                self._json(200, {"ok": True, "stop_new_entries": True,
                                 "message": "EA will stop opening new positions. Existing positions remain under EA exit and risk management."})
                return
            if path == "/api/mt5-snapshot":
                global mt5_history
                payload = json.loads(self.rfile.read(length))
                if not isinstance(payload, dict) or payload.get("mode") != "mt5-demo":
                    raise ValueError("Only MT5 demo telemetry is accepted.")
                symbol = str(payload.get("symbol", ""))[:24]
                direction = str(payload.get("direction", "FLAT"))
                if direction not in ("BUY", "SELL", "FLAT"):
                    direction = "FLAT"
                equity = float(payload.get("equity", 0))
                balance = float(payload.get("balance", 0))
                floating = float(payload.get("floating_pnl", 0))
                daily = float(payload.get("daily_pnl", 0))
                price = float(payload.get("price", 0))
                z_score = float(payload.get("z_score", 0))
                positions = int(payload.get("open_positions", 0))
                if not all(map(math.isfinite, (equity, balance, floating, daily, price, z_score))):
                    raise ValueError("Telemetry contains a non-finite number.")
                stamp = str(payload.get("timestamp", ""))[:32]
                action = str(payload.get("last_action", "Waiting for EA status"))[:160]
                broker_server = str(payload.get("broker_server", "Unknown MT5 server"))[:80]
                broker_company = str(payload.get("broker_company", "Unknown broker"))[:80]
                terminal_connected = bool(payload.get("terminal_connected", False))
                trade_allowed = bool(payload.get("trade_allowed", False))
                mt5_history.append((stamp, price, equity))
                mt5_history = mt5_history[-120:]
                current_state = {
                    "status": "ready", "mode": "MT5 DEMO ACCOUNT", "profile": "xau_tick",
                    "profile_name": "XAU TickRobust · MT5 EA", "symbol": symbol,
                    "bars": len(mt5_history), "from": mt5_history[0][0] if mt5_history else stamp,
                    "to": stamp, "last_price": price,
                    "signal": {"direction": direction, "score": max(-1, min(1, z_score / 3)),
                               "confidence": min(100, round(abs(z_score) / 3 * 100)),
                               "decision": action, "trend": 0, "breakout": 0, "reversion": z_score},
                    "metrics": {"starting_balance": balance - daily, "ending_balance": equity,
                                "net_pnl": floating, "return_pct": (daily / (balance - daily) * 100) if balance > daily else 0,
                                "max_drawdown_pct": max(0, -daily / (balance - daily) * 100) if balance > daily else 0,
                                "trades": 0, "win_rate_pct": 0, "open_positions": positions,
                                "daily_pnl": daily, "balance": balance},
                    "trades": [], "chart": {"labels": [x[0] for x in mt5_history],
                                               "price": [x[1] for x in mt5_history],
                                               "equity": [x[2] for x in mt5_history]},
                    "activity": {"last_event": action},
                    "broker": {"server": broker_server, "company": broker_company,
                               "terminal_connected": terminal_connected, "trade_allowed": trade_allowed},
                    "notice": "Live telemetry from the MT5 demo terminal. Orders execute in MetaTrader; this page only monitors.",
                }
                is_demo = False
                self._json(200, {"ok": True})
                return
            if path == "/api/import":
                payload = json.loads(self.rfile.read(length))
                source = payload.get("csv", "")
                if not isinstance(source, str):
                    raise ValueError("CSV content must be text.")
                loaded_bars = parse_csv(source)
                current_state = analyze(loaded_bars, "fusion")
                is_demo = False
            elif path == "/api/demo":
                loaded_bars = sample_bars()
                current_state = analyze(loaded_bars, "fusion")
                is_demo = True
            elif path == "/api/generate":
                payload = json.loads(self.rfile.read(length)) if length else {}
                count = int(payload.get("count", 420)) if isinstance(payload, dict) else 420
                loaded_bars = sample_bars(max(100, min(count, 2000)))
                current_state = analyze(loaded_bars, "fusion")
                is_demo = True
            elif path == "/api/profile":
                payload = json.loads(self.rfile.read(length))
                profile = payload.get("profile", "fusion")
                if profile not in PROFILES:
                    raise ValueError("Unknown bot profile.")
                if loaded_bars is None:
                    raise ValueError("Load CSV or generate demo candles before selecting a bot.")
                current_state = analyze(loaded_bars, profile)
            else:
                loaded_bars = None
                current_state = {"status": "waiting", "mode": "paper simulation",
                    "signal": {"direction": "WAITING", "score": 0, "confidence": 0},
                    "metrics": {"starting_balance": 10000, "ending_balance": 10000, "net_pnl": 0, "return_pct": 0,
                                "max_drawdown_pct": 0, "trades": 0, "win_rate_pct": 0, "open_positions": 0},
                    "trades": [], "chart": {"labels": [], "price": [], "equity": []},
                    "notice": "Import OHLC CSV data or load clearly labeled synthetic demo data."}
                is_demo = False
            self._json(200, current_state)
        except (ValueError, json.JSONDecodeError) as exc:
            self._json(400, {"error": str(exc)})


def main() -> None:
    global access_token
    parser = argparse.ArgumentParser(description="Run Alpha Powerful Bot's local paper-trading dashboard.")
    parser.add_argument("--lan", action="store_true", help="allow access from devices on your local network")
    parser.add_argument("--port", type=int, default=8765, help="HTTP port (default: 8765)")
    parser.add_argument("--open-browser", action="store_true", help="open the local dashboard in a browser")
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error("port must be between 1024 and 65535")
    host = "0.0.0.0" if args.lan else "127.0.0.1"
    access_token = secrets.token_urlsafe(24)
    httpd = ThreadingHTTPServer((host, args.port), Handler)
    httpd.daemon_threads = True
    print("Alpha Powerful Bot — paper simulation dashboard")
    print(f"On this computer: http://127.0.0.1:{args.port}")
    if args.lan:
        try:
            ip = socket.gethostbyname(socket.gethostname())
        except OSError:
            ip = "<computer-local-IP>"
        print(f"Same Wi-Fi phone URL (confirm your computer's Wi-Fi IP): http://{ip}:{args.port}")
        print("LAN access is plain HTTP; only use a trusted private Wi-Fi network. No broker or account credentials are used.")
    print(f"Dashboard access key: {access_token}")
    print("Press Ctrl+C to stop; imported data exists in memory only.")
    if args.open_browser and not args.lan:
        webbrowser.open(f"http://127.0.0.1:{args.port}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Alpha Powerful Bot.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
