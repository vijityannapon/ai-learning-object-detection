#!/usr/bin/env python3
"""
AI Learn Lab — binary logistic regression trained with gradient descent.
Serves UI + POST /train using only the Python standard library (no pip needed).
"""

from __future__ import annotations

import json
import math
import mimetypes
from http import HTTPStatus
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse

BASE = Path(__file__).resolve().parent
STATIC_DIR = BASE / "static"


def sigmoid(z: float) -> float:
    z = max(-30.0, min(30.0, z))
    return 1.0 / (1.0 + math.exp(-z))


def dot_row(w: list[float], row: list[float]) -> float:
    return w[0] * row[0] + w[1] * row[1] + w[2] * row[2]


def train(points: list[dict], epochs: int, learning_rate: float) -> dict:
    pts = [[float(p["x"]), float(p["y"]), 1.0] for p in points]
    y = [float(p["label"]) for p in points]
    w = [-0.02, 0.03, 0.05]
    n = float(len(y))
    losses: list[float] = []

    for _ in range(epochs):
        total_bce = 0.0
        grad = [0.0, 0.0, 0.0]
        for i, row in enumerate(pts):
            logit = dot_row(w, row)
            p_hat = sigmoid(logit)
            eps = 1e-9
            total_bce += -(y[i] * math.log(p_hat + eps) + (1.0 - y[i]) * math.log(1.0 - p_hat + eps))
            err = p_hat - y[i]
            grad[0] += err * row[0]
            grad[1] += err * row[1]
            grad[2] += err * row[2]
        losses.append(total_bce / n)
        w[0] -= learning_rate * grad[0] / n
        w[1] -= learning_rate * grad[1] / n
        w[2] -= learning_rate * grad[2] / n

    correct = 0
    for i, row in enumerate(pts):
        pred = 1.0 if sigmoid(dot_row(w, row)) >= 0.5 else 0.0
        if pred == y[i]:
            correct += 1
    accuracy = correct / len(y)

    probs, xs, ys = decision_surface(w)
    return {
        "losses": losses,
        "weights": w,
        "accuracy": accuracy,
        "decision_probs": probs,
        "grid_x": xs,
        "grid_y": ys,
    }


def decision_surface(w: list[float], steps: int = 40):
    xs = [-1.0 + (2.0 * i / (steps - 1)) for i in range(steps)]
    ys = [-1.0 + (2.0 * j / (steps - 1)) for j in range(steps)]
    grid: list[list[float]] = []
    for yv in ys:
        row: list[float] = []
        for xv in xs:
            row.append(sigmoid(dot_row(w, [xv, yv, 1.0])))
        grid.append(row)
    return grid, xs, ys


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def parse_train_body(body: dict) -> tuple[list[dict], int, float]:
    raw_pts = body.get("points")
    if not isinstance(raw_pts, list) or len(raw_pts) < 2:
        raise ValueError("ต้องมี points อย่างน้อย 2 จุด")
    points: list[dict] = []
    for p in raw_pts:
        if not isinstance(p, dict):
            raise ValueError("แต่ละจุดต้องเป็น object")
        x = float(p.get("x"))
        y = float(p.get("y"))
        label = int(p.get("label"))
        if label not in (0, 1):
            raise ValueError("label ต้องเป็น 0 หรือ 1")
        points.append({"x": clamp(x, -1.0, 1.0), "y": clamp(y, -1.0, 1.0), "label": label})

    epochs = int(body.get("epochs", 250))
    lr = float(body.get("learning_rate", 0.5))
    if epochs < 10 or epochs > 5000:
        raise ValueError("epochs ต้องอยู่ระหว่าง 10 กับ 5000")
    if lr < 0.001 or lr > 5.0:
        raise ValueError("learning_rate ต้องอยู่ระหว่าง 0.001 กับ 5")
    return points, epochs, lr


class LabHandler(BaseHTTPRequestHandler):
    server_version = "AILearnLab/1.0"

    def log_message(self, fmt: str, *args) -> None:
        print(f"[{self.log_date_time_string()}] {self.address_string()} — {fmt % args}")

    def _send(self, code: int, body: bytes, content_type: str) -> None:
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_json(self, code: int, obj: dict) -> None:
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self._send(code, data, "application/json; charset=utf-8")

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path or "/"

        if path == "/":
            index = STATIC_DIR / "index.html"
            if not index.is_file():
                self._send(HTTPStatus.NOT_FOUND, b"missing index.html", "text/plain; charset=utf-8")
                return
            self._send(HTTPStatus.OK, index.read_bytes(), "text/html; charset=utf-8")
            return

        if path.startswith("/static/"):
            rel = path[len("/static/") :].lstrip("/")
            target = (STATIC_DIR / rel).resolve()
            try:
                target.relative_to(STATIC_DIR.resolve())
            except ValueError:
                self.send_error(HTTPStatus.FORBIDDEN)
                return
            if not target.is_file():
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            ctype, _ = mimetypes.guess_type(str(target))
            self._send(HTTPStatus.OK, target.read_bytes(), ctype or "application/octet-stream")
            return

        self.send_error(HTTPStatus.NOT_FOUND)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path != "/train":
            self.send_error(HTTPStatus.NOT_FOUND)
            return

        length = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            body = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "JSON ไม่ถูกต้อง"})
            return

        if not isinstance(body, dict):
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "body ต้องเป็น object"})
            return

        try:
            points, epochs, lr = parse_train_body(body)
        except ValueError as e:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(e)})
            return

        has_both = any(p["label"] == 0 for p in points) and any(p["label"] == 1 for p in points)
        if not has_both:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "ต้องมีทั้งคลาส 0 และ 1"})
            return

        result = train(points, epochs, lr)
        self._send_json(HTTPStatus.OK, result)


def run(host: str = "127.0.0.1", port: int = 8765) -> None:
    httpd = ThreadingHTTPServer((host, port), LabHandler)
    print(f"AI Learn Lab — เปิด http://{host}:{port}/")
    print("หยุดด้วย Ctrl+C")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nหยุดเซิร์ฟเวอร์")
        httpd.server_close()


if __name__ == "__main__":
    run()
