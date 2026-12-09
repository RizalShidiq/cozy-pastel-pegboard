r"""
Cozy Pastel Pegboard - Silent Local Storage Service
Runs strictly on loopback (127.0.0.1:47821) so Lively Wallpaper WebView2
can persist To-Do List, Sticky Notes, and Daily Progress to disk:
  C:\Users\<user>\RetroDesk\data.json
"""

import json
import mimetypes
import os
import shutil
import sys
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

HOST = "127.0.0.1"
PORT = 47821

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data.json"
BACKUP_FILE = BASE_DIR / "data.backup.json"
WALLPAPER_DIR = BASE_DIR / "wallpaper"

WRITE_LOCK = threading.Lock()


def read_state() -> dict:
    if not DATA_FILE.exists():
        return {"initialized": False}
    try:
        raw = DATA_FILE.read_text(encoding="utf-8")
        data = json.loads(raw)
        if isinstance(data, dict):
            data["initialized"] = True
            return data
    except Exception:
        # Attempt recovery from backup file if primary was unreadable
        if BACKUP_FILE.exists():
            try:
                raw = BACKUP_FILE.read_text(encoding="utf-8")
                data = json.loads(raw)
                if isinstance(data, dict):
                    data["initialized"] = True
                    return data
            except Exception:
                pass
    return {"initialized": False}


def write_state(payload: dict) -> dict:
    now_iso = datetime.now(timezone.utc).isoformat()
    clean = {
        "version": 1,
        "initialized": True,
        "updatedAt": now_iso,
        "todos": payload.get("todos", []) if isinstance(payload.get("todos"), list) else [],
        "notes": payload.get("notes", []) if isinstance(payload.get("notes"), list) else [],
        "stats": payload.get("stats", {"completedDates": {}})
        if isinstance(payload.get("stats"), dict)
        else {"completedDates": {}},
    }

    with WRITE_LOCK:
        BASE_DIR.mkdir(parents=True, exist_ok=True)
        # Keep a rolling backup of previous valid state before replacing
        if DATA_FILE.exists():
            try:
                shutil.copy2(DATA_FILE, BACKUP_FILE)
            except Exception:
                pass

        tmp_file = BASE_DIR / "data.json.tmp"
        tmp_file.write_text(
            json.dumps(clean, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        os.replace(tmp_file, DATA_FILE)

    return {"ok": True, "updatedAt": now_iso}


class CozyStorageHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        # Silent background daemon - avoid stderr spam under pythonw.exe
        return

    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")

    def _send_json(self, code: int, obj: dict) -> None:
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._send_cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/health":
            self._send_json(200, {"ok": True, "dataFile": str(DATA_FILE)})
            return

        if path == "/api/state":
            self._send_json(200, read_state())
            return

        # Optional: also serve wallpaper files directly over localhost
        rel = "index.html" if path in ("", "/") else path.lstrip("/")
        candidate = (WALLPAPER_DIR / rel).resolve()
        try:
            candidate.relative_to(WALLPAPER_DIR.resolve())
        except ValueError:
            self.send_error(403)
            return

        if candidate.is_file():
            ctype, _ = mimetypes.guess_type(str(candidate))
            data = candidate.read_bytes()
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", ctype or "application/octet-stream")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        self._send_json(404, {"ok": False, "error": "not_found"})

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path != "/api/state":
            self._send_json(404, {"ok": False, "error": "not_found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 2 * 1024 * 1024:
                self._send_json(400, {"ok": False, "error": "invalid_length"})
                return
            raw = self.rfile.read(length).decode("utf-8")
            payload = json.loads(raw)
            if not isinstance(payload, dict):
                self._send_json(400, {"ok": False, "error": "invalid_payload"})
                return
            result = write_state(payload)
            self._send_json(200, result)
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": str(exc)})


def main() -> None:
    try:
        server = ThreadingHTTPServer((HOST, PORT), CozyStorageHandler)
    except OSError:
        # Port already bound -> another instance is already running
        sys.exit(0)

    try:
        server.serve_forever(poll_interval=0.5)
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
