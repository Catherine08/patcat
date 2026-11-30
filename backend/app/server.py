"""Slim HTTP REST API server powering CatCat Phase 3 iOS MVP."""

from __future__ import annotations

import argparse
import json
import mimetypes
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, urlparse

from .advisor import ask_advisor, coach_practice
from .llm_adapter import MultimodalLLMAdapter
from .store import CatCatStore, PROJECT_ROOT

WEB_DEMO_DIR = PROJECT_ROOT / "web-demo"


def handle_api_request(
    store: CatCatStore,
    llm: MultimodalLLMAdapter,
    method: str,
    raw_path: str,
    body: dict[str, Any] | None = None,
) -> tuple[int, dict[str, Any]]:
    parsed = urlparse(raw_path)
    path = parsed.path
    qs = parse_qs(parsed.query)
    body = body or {}

    if method == "GET":
        if path == "/api/v1/health":
            return HTTPStatus.OK, {
                "status": "ok",
                "service": "CatCat API",
                "ai_mode": llm.ai_mode,
                "live_multimodal": llm.is_live,
                "cards_count": len(store.list_cards()),
                "sources_count": len(store.list_sources()),
                "cats_count": len(store.list_cats()),
            }

        if path == "/api/v1/cats":
            return HTTPStatus.OK, {"cats": store.list_cats()}

        if path == "/api/v1/knowledge/cards":
            topic = qs.get("topic", [None])[0]
            return HTTPStatus.OK, {
                "cards": store.list_cards(topic=topic),
                "sources": store.list_sources(),
                "videos": store.video_clips,
            }

        if path == "/api/v1/plans/checkins":
            cat_id = qs.get("cat_id", [store.list_cats()[0]["cat_id"]])[0]
            card_id = qs.get("card_id", ["card_kitten_clicker_basics"])[0]
            return HTTPStatus.OK, {"checkins": store.list_checkins(cat_id, card_id)}

        if path == "/api/v1/timeline":
            cat_id = qs.get("cat_id", [store.list_cats()[0]["cat_id"]])[0]
            limit = int(qs.get("limit", ["20"])[0])
            return HTTPStatus.OK, {"events": store.list_timeline(cat_id, limit=limit)}

        return HTTPStatus.NOT_FOUND, {"error": f"Unknown API endpoint: {path}"}

    if method == "POST":
        if path == "/api/v1/cats":
            return HTTPStatus.CREATED, {"cat": store.upsert_cat(body)}

        if path == "/api/v1/ask":
            query = str(body.get("query", "")).strip()
            if not query:
                return HTTPStatus.BAD_REQUEST, {"error": "请先输入你想问的问题"}
            result = ask_advisor(
                store=store,
                llm=llm,
                query=query,
                cat_id=body.get("cat_id"),
                mode=str(body.get("mode", "general")),
                media_info=body.get("media_info"),
                media_base64=body.get("media_base64"),
            )
            return HTTPStatus.OK, result

        if path == "/api/v1/coach/review":
            result = coach_practice(
                store=store,
                llm=llm,
                cat_id=body.get("cat_id"),
                card_id=str(body.get("card_id", "card_kitten_clicker_basics")),
                day_number=int(body.get("day_number", 2)),
                observation_text=str(body.get("observation_text", "")),
                media_info=body.get("media_info"),
                media_base64=body.get("media_base64"),
            )
            return HTTPStatus.OK, result

        if path == "/api/v1/plans/checkin":
            cat_id = str(body.get("cat_id") or store.list_cats()[0]["cat_id"])
            card_id = str(body.get("card_id") or "card_kitten_clicker_basics")
            day_number = int(body.get("day_number", 1))
            status = str(body.get("status", "done"))
            notes = str(body.get("notes", ""))
            checkins = store.save_checkin(cat_id, card_id, day_number, status, notes)
            return HTTPStatus.OK, {"checkins": checkins}

        return HTTPStatus.NOT_FOUND, {"error": f"Unknown API endpoint: {path}"}

    return HTTPStatus.METHOD_NOT_ALLOWED, {"error": f"Unsupported method: {method}"}


def resolve_static_asset(rel_path: str) -> tuple[bytes, str] | None:
    clean = urlparse(rel_path).path.lstrip("/") or "index.html"
    target = (WEB_DEMO_DIR / clean).resolve()
    if not str(target).startswith(str(WEB_DEMO_DIR.resolve())) or not target.is_file():
        return None
    mime, _ = mimetypes.guess_type(str(target))
    content_type = mime or "application/octet-stream"
    if content_type.startswith("text/") or content_type in ("application/javascript", "application/json"):
        content_type = f"{content_type}; charset=utf-8"
    return target.read_bytes(), content_type


class CatCatHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def create_handler(store: CatCatStore, llm: MultimodalLLMAdapter):
    class CatCatHandler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        server_version = "CatCatAPI/2.0"

        def _send_cors(self) -> None:
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Connection", "close")

        def _send_json(self, payload: Any, status: int = HTTPStatus.OK) -> None:
            raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self._send_cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def _read_json_body(self) -> dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0:
                return {}
            return json.loads(self.rfile.read(length).decode("utf-8"))

        def do_OPTIONS(self) -> None:
            self.send_response(HTTPStatus.NO_CONTENT)
            self._send_cors()
            self.send_header("Content-Length", "0")
            self.end_headers()

        def do_GET(self) -> None:
            if urlparse(self.path).path.startswith("/api/"):
                status, payload = handle_api_request(store, llm, "GET", self.path)
                self._send_json(payload, status=status)
                return
            asset = resolve_static_asset(self.path)
            if not asset:
                self._send_json({"error": "Not found"}, status=HTTPStatus.NOT_FOUND)
                return
            data, content_type = asset
            self.send_response(HTTPStatus.OK)
            self._send_cors()
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self) -> None:
            try:
                body = self._read_json_body()
            except Exception as exc:
                self._send_json({"error": f"Invalid JSON: {exc}"}, status=HTTPStatus.BAD_REQUEST)
                return
            status, payload = handle_api_request(store, llm, "POST", self.path, body=body)
            self._send_json(payload, status=status)

        def log_message(self, format: str, *args: Any) -> None:
            print(f"[CatCat] {self.address_string()} - {format % args}")

    return CatCatHandler


def run_server(host: str = "0.0.0.0", port: int = 18888) -> None:
    store = CatCatStore()
    llm = MultimodalLLMAdapter()
    server = CatCatHTTPServer((host, port), create_handler(store, llm))
    print(f"CatCat API Server listening on http://{host}:{port} (AI mode: {llm.ai_mode})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down CatCat server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run CatCat Slim API Server")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=18888)
    args = parser.parse_args()
    run_server(host=args.host, port=args.port)
