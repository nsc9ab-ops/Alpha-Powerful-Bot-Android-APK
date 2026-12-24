#!/usr/bin/env python3
"""Alpha Powerful Bot: local historical research and paper simulation."""

from __future__ import annotations

import argparse
import hmac
import json
import mimetypes
import secrets
import socket
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

from engine import PROFILES, analyze, parse_csv, sample_bars


ROOT = Path(__file__).resolve().parent
current_state: dict = {
    "status": "waiting", "mode": "paper simulation", "signal": {"direction": "WAITING", "score": 0, "confidence": 0},
    "metrics": {"starting_balance": 10000, "ending_balance": 10000, "net_pnl": 0, "return_pct": 0,
                "max_drawdown_pct": 0, "trades": 0, "win_rate_pct": 0, "open_positions": 0},
    "trades": [], "chart": {"labels": [], "price": [], "equity": []},
    "notice": "Import OHLC CSV data or load clearly labeled synthetic sample data.",
}
access_token = ""
is_demo = False
loaded_bars = None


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
                payload["mode"] = "synthetic sample data"
            self._json(200, payload)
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
        elif path.startswith("/luxtime/"):
            relative = unquote(path).lstrip("/")
            web_root = (ROOT / "web").resolve()
            asset = (web_root / relative).resolve()
            if web_root not in asset.parents or not asset.is_file():
                self._json(404, {"error": "Not found."})
                return
            content_type = mimetypes.guess_type(asset.name)[0] or "application/octet-stream"
            self._send(200, asset.read_bytes(), content_type)
        else:
            self._json(404, {"error": "Not found."})

    def _static(self, name: str, content_type: str) -> None:
        data = (ROOT / "web" / name).read_bytes()
        self._send(200, data, content_type)

    def do_POST(self) -> None:
        global current_state, is_demo, loaded_bars
        if not self._authorized():
            self._json(401, {"error": "Invalid or missing access key."})
            return
        path = urlparse(self.path).path
        if path not in ("/api/import", "/api/demo", "/api/generate", "/api/profile", "/api/reset"):
            self._json(404, {"error": "Not found."})
            return
        length = int(self.headers.get("Content-Length", "0"))
        if length > 5_500_000:
            self._json(413, {"error": "Upload is larger than 5 MB."})
            return
        try:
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
                    "notice": "Import OHLC CSV data or load clearly labeled synthetic sample data."}
                is_demo = False
            self._json(200, current_state)
        except (ValueError, json.JSONDecodeError) as exc:
            self._json(400, {"error": str(exc)})


def main() -> None:
    global access_token
    parser = argparse.ArgumentParser(description="Run Alpha Powerful Bot's local historical research dashboard.")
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
