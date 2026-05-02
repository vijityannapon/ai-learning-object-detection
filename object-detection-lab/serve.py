#!/usr/bin/env python3
"""Serve the static detection UI (needs http — file:// breaks model/WASM reliably)."""

from __future__ import annotations

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

STATIC = Path(__file__).resolve().parent / "static"
HOST = "127.0.0.1"
PORT = 8780


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC), **kwargs)

    def log_message(self, fmt: str, *args) -> None:
        print(fmt % args)


def main() -> None:
    srv = ThreadingHTTPServer((HOST, PORT), QuietHandler)
    print(f"COCO Detection UI — http://{HOST}:{PORT}/")
    print("(First visit: browser downloads model weights — needs network.)")
    print("Ctrl+C to stop / กด Ctrl+C เพื่อหยุด")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nหยุดแล้ว")
        srv.server_close()


if __name__ == "__main__":
    main()
