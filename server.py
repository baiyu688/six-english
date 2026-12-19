#!/usr/bin/env python3
"""CET-6 Dorm Talk 本地后端
- 静态文件服务（项目根目录）
- 存档 API：GET /api/save?id=... / POST /api/save / DELETE /api/save?id=...
- 存档落盘到 server_data/saves.json，无需第三方依赖
"""

import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "server_data")
SAVE_FILE = os.path.join(DATA_DIR, "saves.json")
ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")
LOCK = threading.Lock()

# LLM 代理：前端接口设置把 Base URL 填成 /api/llm，即由本地服务端转发到上游，
# 从而绕过浏览器直连第三方接口时的 CORS 限制。上游地址优先取请求头
# X-LLM-Upstream，其次 server_data/llm-config.json 的 upstream，再次环境变量
# LLM_UPSTREAM。也可用该配置文件替换成任意 OpenAI 兼容网关。
LLM_CONFIG_FILE = os.path.join(DATA_DIR, "llm-config.json")
DEFAULT_LLM_UPSTREAM = "https://api.tokenfab.cn/v1"


def load_llm_upstream(header_value=None):
    if header_value and header_value.strip():
        return header_value.strip()
    try:
        with open(LLM_CONFIG_FILE, "r", encoding="utf-8") as handle:
            data = json.load(handle)
        upstream = str(data.get("upstream") or "").strip()
        if upstream:
            return upstream
    except (OSError, ValueError):
        pass
    return os.environ.get("LLM_UPSTREAM", "").strip() or DEFAULT_LLM_UPSTREAM


def load_store():
    try:
        with open(SAVE_FILE, "r", encoding="utf-8") as handle:
            data = json.load(handle)
            return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def write_store(store):
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = SAVE_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as handle:
        json.dump(store, handle, ensure_ascii=False, indent=2)
    os.replace(tmp, SAVE_FILE)


def utc_now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


MAX_WORDS = 400

HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
LANGUAGE_RE = re.compile(r"^[a-z]{2,3}(-[a-z0-9]{2,8})?$")
HAIR_STYLES = {"long", "short", "twin", "ponytail", "bun", "buzz", "curly", "bald", "spiky"}
ACCESSORIES = {"none", "glasses", "headphones", "hat"}
DEFAULT_APPEARANCE = {
    "female": {"hoodie": "#8fa99a", "bottom": "#8fa99a", "hair": "#5b4436", "skin": "#f1c7a5", "hairStyle": "long", "accessory": "none"},
    "male": {"hoodie": "#7d99b5", "bottom": "#4f6577", "hair": "#3c352d", "skin": "#f0c6a4", "hairStyle": "short", "accessory": "none"},
}


def sanitize_appearance(raw, gender):
    """形象字段白名单：颜色只接受 #rrggbb，发型 / 配饰只接受枚举值。"""
    defaults = DEFAULT_APPEARANCE["male" if gender == "male" else "female"]
    item = raw if isinstance(raw, dict) else {}

    def color(key):
        value = str(item.get(key) or "").lower()
        return value if HEX_RE.match(value) else defaults[key]

    hair_style = item.get("hairStyle")
    if hair_style not in HAIR_STYLES:
        hair_style = defaults["hairStyle"]

    accessory = item.get("accessory")
    if accessory not in ACCESSORIES:
        accessory = defaults["accessory"]

    bottom = str(item.get("bottom") or "").lower()
    if not HEX_RE.match(bottom):
        # 女生旧存档没有 bottom：把原来的卫衣颜色迁移为裙子颜色
        legacy = str(item.get("hoodie") or "").lower() if gender == "female" else ""
        bottom = legacy if HEX_RE.match(legacy) else defaults["bottom"]

    return {
        "hoodie": color("hoodie"),
        "bottom": bottom,
        "hair": color("hair"),
        "skin": color("skin"),
        "hairStyle": hair_style,
        "accessory": accessory,
    }


def clamp_number(value, low, high, default):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return float(default)
    if number != number or number in (float("inf"), float("-inf")):
        return float(default)
    return max(low, min(high, number))


def sanitize_words(raw):
    """只保留 {key: {word, zh, count}} 结构，限制体积，防止存档被写爆。"""
    if not isinstance(raw, dict):
        return None
    result = {}
    for index, (key, item) in enumerate(raw.items()):
        if index >= MAX_WORDS:
            break
        if not isinstance(item, dict):
            continue
        word = str(item.get("word") or "").strip()[:60]
        if not word:
            continue
        zh = str(item.get("zh") or "").strip()[:80]
        try:
            count = int(item.get("count") or 1)
        except (TypeError, ValueError):
            count = 1
        count = max(1, min(9999, count))
        result[str(key)[:60].lower()] = {"word": word, "zh": zh, "count": count}
    return result


def sanitize_record(payload, previous):
    """payload 允许只带部分字段，缺失的部分沿用 previous（服务端合并）。"""
    prev = previous if isinstance(previous, dict) else {}

    gender = payload.get("gender", prev.get("gender"))
    if gender not in ("male", "female"):
        raise ValueError("invalid gender")

    language = str(payload.get("language") or prev.get("language") or "en").strip().lower().replace("_", "-")
    if not LANGUAGE_RE.match(language):
        language = "en"

    action = payload.get("action") if isinstance(payload.get("action"), dict) else {}

    raw_x = action.get("x", payload.get("x", prev.get("x", 620)))
    raw_y = action.get("y", payload.get("y", prev.get("y", 594)))
    x = clamp_number(raw_x, 0.0, 2800.0, 620.0)
    y = clamp_number(raw_y, 0.0, 820.0, 594.0)

    if isinstance(payload.get("dialogue"), dict):
        dialogue = payload["dialogue"]
    elif isinstance(prev.get("dialogue"), dict):
        dialogue = prev["dialogue"]
    else:
        dialogue = {}

    try:
        beat_index = int(dialogue.get("beatIndex") or 0)
    except (TypeError, ValueError):
        beat_index = 0
    beat_index = max(0, min(99, beat_index))

    try:
        turns = int(dialogue.get("turns") or 0)
    except (TypeError, ValueError):
        turns = 0
    turns = max(0, min(9999, turns))

    if "words" in payload:
        words = sanitize_words(payload.get("words")) or {}
    else:
        words = sanitize_words(prev.get("words")) or {}

    created_at = payload.get("createdAt") or prev.get("createdAt") or utc_now()

    if "appearance" in payload:
        appearance = sanitize_appearance(payload.get("appearance"), gender)
    else:
        appearance = sanitize_appearance(prev.get("appearance"), gender)

    name = str(payload.get("name") or prev.get("name") or "").strip()[:12]
    avatar = str(payload.get("avatar") or prev.get("avatar") or "")
    if not re.match(r"^data:image/(png|jpe?g|webp|gif);base64,", avatar) or len(avatar) > 400000:
        avatar = ""

    try:
        affinity = int(payload.get("affinity", prev.get("affinity", 0)) or 0)
    except (TypeError, ValueError):
        affinity = 0
    affinity = max(0, min(100, affinity))

    try:
        delivery_at = int(payload.get("deliveryAt", prev.get("deliveryAt", 0)) or 0)
    except (TypeError, ValueError):
        delivery_at = 0
    delivery_at = max(0, delivery_at)

    inventory_in = payload.get("inventory", prev.get("inventory", []))
    inventory = []
    if isinstance(inventory_in, list):
        for item in inventory_in:
            sid = str(item).strip()[:24]
            if sid and len(inventory) < 40:
                inventory.append(sid)

    fridge_in = payload.get("fridge", prev.get("fridge", {}))
    fridge = {}
    if isinstance(fridge_in, dict):
        for key, value in fridge_in.items():
            k = str(key).strip()[:24]
            if not k:
                continue
            try:
                n = int(value)
            except (TypeError, ValueError):
                n = 0
            fridge[k] = max(0, min(20, n))

    return {
        "version": 2,
        "gender": gender,
        "language": language,
        "name": name,
        "avatar": avatar,
        "affinity": affinity,
        "deliveryAt": delivery_at,
        "inventory": inventory,
        "fridge": fridge,
        "appearance": appearance,
        "x": round(x, 2),
        "y": round(y, 2),
        "scene": "dorm",
        "action": {"x": round(x, 2), "y": round(y, 2), "scene": "dorm"},
        "dialogue": {
            "beatIndex": beat_index,
            "started": bool(dialogue.get("started")),
            "turns": turns,
        },
        "words": words,
        "createdAt": created_at,
        "savedAt": utc_now(),
        "updatedAt": time.time(),
    }


class SaveHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        super().end_headers()

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _proxy_llm(self, parsed, method="POST"):
        """同源 LLM 代理：把 /api/llm/** 转发到上游 OpenAI 兼容接口，规避浏览器 CORS。"""
        upstream = load_llm_upstream(self.headers.get("X-LLM-Upstream"))
        sub_path = parsed.path[len("/api/llm"):] or "/chat/completions"
        if not sub_path.startswith("/"):
            sub_path = "/" + sub_path
        target = upstream.rstrip("/") + sub_path
        if parsed.query:
            target += "?" + parsed.query

        body = b""
        if method == "POST":
            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                length = 0
            if length > 2097152:
                self.send_json(413, {"ok": False, "error": "body too large"})
                return
            if length > 0:
                body = self.rfile.read(length)

        headers = {
            "Accept": self.headers.get("Accept") or "application/json",
            "User-Agent": "CET6-Dorm-LLM-Proxy/1.0",
        }
        if method == "POST":
            headers["Content-Type"] = self.headers.get("Content-Type") or "application/json"
        auth = self.headers.get("Authorization")
        if auth:
            headers["Authorization"] = auth

        request = urllib.request.Request(
            target,
            data=body if (method == "POST" and body) else None,
            headers=headers,
            method=method,
        )

        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                resp_body = response.read()
                status = response.getcode()
                content_type = response.headers.get("Content-Type") or "application/json"
        except urllib.error.HTTPError as exc:
            resp_body = exc.read()
            status = exc.code
            content_type = (exc.headers.get("Content-Type") if exc.headers else None) or "application/json"
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            reason = getattr(exc, "reason", exc)
            self.send_json(502, {"ok": False, "error": "llm upstream error: %s" % reason})
            return

        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(resp_body)))
        self.end_headers()
        if resp_body:
            self.wfile.write(resp_body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/llm" or parsed.path.startswith("/api/llm/"):
            self._proxy_llm(parsed, "GET")
            return
        if parsed.path == "/api/health":
            self.send_json(200, {"ok": True, "time": utc_now()})
            return
        if parsed.path == "/api/save":
            query = parse_qs(parsed.query)
            player_id = (query.get("id") or [""])[0]
            if not ID_RE.match(player_id):
                self.send_json(400, {"ok": False, "error": "invalid id"})
                return
            with LOCK:
                store = load_store()
                record = store.get(player_id)
            self.send_json(200, {"ok": True, "save": record})
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/llm" or parsed.path.startswith("/api/llm/"):
            self._proxy_llm(parsed, "POST")
            return
        if parsed.path != "/api/save":
            self.send_json(404, {"ok": False, "error": "not found"})
            return

        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > 262144:
            self.send_json(400, {"ok": False, "error": "invalid body"})
            return

        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, ValueError):
            self.send_json(400, {"ok": False, "error": "invalid json"})
            return

        player_id = str(payload.get("id") or "")
        if not ID_RE.match(player_id):
            self.send_json(400, {"ok": False, "error": "invalid id"})
            return

        save = payload.get("save")
        if not isinstance(save, dict):
            self.send_json(400, {"ok": False, "error": "missing save"})
            return

        with LOCK:
            store = load_store()
            previous = store.get(player_id)
            try:
                record = sanitize_record(save, previous)
            except ValueError as exc:
                self.send_json(400, {"ok": False, "error": str(exc)})
                return

            store[player_id] = record
            # 只保留最近的 300 个存档，避免文件无限增长
            if len(store) > 300:
                ordered = sorted(
                    store.items(),
                    key=lambda item: item[1].get("updatedAt", 0),
                    reverse=True,
                )
                store = dict(ordered[:300])
            write_store(store)

        self.send_json(200, {"ok": True, "save": record})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/save":
            self.send_json(404, {"ok": False, "error": "not found"})
            return

        query = parse_qs(parsed.query)
        player_id = (query.get("id") or [""])[0]
        if not ID_RE.match(player_id):
            self.send_json(400, {"ok": False, "error": "invalid id"})
            return

        with LOCK:
            store = load_store()
            existed = player_id in store
            if existed:
                del store[player_id]
                write_store(store)

        self.send_json(200, {"ok": True, "deleted": existed})

    def log_message(self, fmt, *args):
        sys.stdout.write("[%s] %s\n" % (time.strftime("%H:%M:%S"), fmt % args))
        sys.stdout.flush()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = ThreadingHTTPServer(("0.0.0.0", port), SaveHandler)
    print("CET-6 Dorm Talk server running:")
    print("  http://localhost:%d/" % port)
    print("  http://localhost:%d/action.html" % port)
    print("  save file: %s" % SAVE_FILE)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nserver stopped")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
