"""Slim persistent store for cats, P0 evidence cards, check-ins, and auto growth timeline."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = PROJECT_ROOT / "data"
RUNTIME_DIR = DATA_DIR / "runtime"
DEFAULT_DB_PATH = RUNTIME_DIR / "catcat_demo.db"


class CatCatStore:
    def __init__(self, db_path: Path | None = None, data_dir: Path | None = None) -> None:
        self.data_dir = data_dir or DATA_DIR
        self.db_path = db_path or DEFAULT_DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)

        self.card_schema: dict[str, Any] = self._load_json(
            self.data_dir / "schemas" / "methodology_card.schema.json"
        )
        self.primary_sources: dict[str, dict[str, Any]] = {
            src["source_id"]: src
            for src in self._load_json(self.data_dir / "raw_sources" / "primary_sources.json")
        }
        self.seed_cards: list[dict[str, Any]] = self._load_json(
            self.data_dir / "knowledge_cards" / "seed_cards.json"
        )
        self.video_clips: list[dict[str, Any]] = self._load_json(
            self.data_dir / "video_index" / "video_clips.json"
        )
        self.seed_cats: list[dict[str, Any]] = self._load_json(
            self.data_dir / "cats" / "seed_cats.json"
        )
        self._init_db()

    @staticmethod
    def _load_json(path: Path) -> Any:
        with path.open("r", encoding="utf-8") as f:
            return json.load(f)

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        try:
            with conn:
                yield conn
        finally:
            conn.close()

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS cats (
                    cat_id TEXT PRIMARY KEY,
                    payload TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS plan_checkins (
                    cat_id TEXT NOT NULL,
                    card_id TEXT NOT NULL,
                    day_number INTEGER NOT NULL,
                    status TEXT NOT NULL,
                    notes TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (cat_id, card_id, day_number)
                );
                CREATE TABLE IF NOT EXISTS growth_timeline (
                    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    cat_id TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    title_zh TEXT NOT NULL,
                    summary_zh TEXT NOT NULL,
                    media_kind TEXT,
                    created_at TEXT NOT NULL
                );
                """
            )
            now = datetime.now(timezone.utc).isoformat()
            for cat in self.seed_cats:
                conn.execute(
                    "INSERT OR IGNORE INTO cats (cat_id, payload, updated_at) VALUES (?, ?, ?)",
                    (cat["cat_id"], json.dumps(cat, ensure_ascii=False), now),
                )

    def list_cats(self) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute("SELECT payload FROM cats ORDER BY rowid ASC").fetchall()
        return [json.loads(r["payload"]) for r in rows]

    def get_cat(self, cat_id: str | None) -> dict[str, Any]:
        cats = self.list_cats()
        if cat_id:
            for cat in cats:
                if cat["cat_id"] == cat_id:
                    return cat
        return cats[0]

    def upsert_cat(self, cat: dict[str, Any]) -> dict[str, Any]:
        age_months = int(cat.get("age_months", 4))
        life_stage = (
            "kitten" if age_months < 12 else "young_adult" if age_months < 72 else "adult" if age_months < 120 else "senior"
        )
        cat_id = cat.get("cat_id") or f"cat_{int(datetime.now(timezone.utc).timestamp())}"
        normalized = {
            "cat_id": cat_id,
            "name": str(cat.get("name", "小猫")).strip() or "小猫",
            "age_months": age_months,
            "life_stage": cat.get("life_stage") or life_stage,
            "breed": str(cat.get("breed", "中华田园猫")).strip(),
            "neutered": bool(cat.get("neutered", False)),
            "food_motivated": bool(cat.get("food_motivated", True)),
            "temperament": list(cat.get("temperament") or ["好奇"]),
            "primary_motivators": list(cat.get("primary_motivators") or ["鸡肉冻干"]),
            "known_issues": list(cat.get("known_issues") or []),
            "notes": str(cat.get("notes", "")).strip(),
        }
        now = datetime.now(timezone.utc).isoformat()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO cats (cat_id, payload, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(cat_id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at
                """,
                (cat_id, json.dumps(normalized, ensure_ascii=False), now),
            )
        return normalized

    def list_cards(self, topic: str | None = None) -> list[dict[str, Any]]:
        if topic:
            return [c for c in self.seed_cards if c.get("topic") == topic]
        return list(self.seed_cards)

    def get_card(self, card_id: str) -> dict[str, Any] | None:
        for card in self.seed_cards:
            if card["card_id"] == card_id:
                return card
        return None

    def list_sources(self) -> list[dict[str, Any]]:
        return list(self.primary_sources.values())

    def resolve_citations(self, citation_ids: list[str]) -> list[dict[str, Any]]:
        return [self.primary_sources[cid] for cid in citation_ids if cid in self.primary_sources]

    def match_videos(self, card_ids: list[str]) -> list[dict[str, Any]]:
        matched: list[dict[str, Any]] = []
        seen: set[str] = set()
        for cid in card_ids:
            for clip in self.video_clips:
                if cid in clip.get("matched_card_ids", []) and clip["clip_id"] not in seen:
                    seen.add(clip["clip_id"])
                    matched.append(clip)
        return matched

    def save_checkin(
        self,
        cat_id: str,
        card_id: str,
        day_number: int,
        status: str,
        notes: str = "",
    ) -> list[dict[str, Any]]:
        now = datetime.now(timezone.utc).isoformat()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO plan_checkins (cat_id, card_id, day_number, status, notes, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(cat_id, card_id, day_number)
                DO UPDATE SET status=excluded.status, notes=excluded.notes, updated_at=excluded.updated_at
                """,
                (cat_id, card_id, int(day_number), status, notes.strip(), now),
            )
        if status == "done":
            card = self.get_card(card_id)
            title = card["title_zh"] if card else "日常训练"
            self.add_timeline_event(
                cat_id=cat_id,
                event_type="checkin",
                title_zh=f"完成打卡 · {title} 第 {day_number} 步",
                summary_zh=notes.strip() or "正向训练打卡成功，又进步了一小步！",
            )
        return self.list_checkins(cat_id, card_id)

    def list_checkins(self, cat_id: str, card_id: str) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT cat_id, card_id, day_number, status, notes, updated_at
                FROM plan_checkins
                WHERE cat_id = ? AND card_id = ?
                ORDER BY day_number ASC
                """,
                (cat_id, card_id),
            ).fetchall()
        return [dict(r) for r in rows]

    def add_timeline_event(
        self,
        cat_id: str,
        event_type: str,
        title_zh: str,
        summary_zh: str,
        media_kind: str | None = None,
    ) -> None:
        now = datetime.now(timezone.utc).isoformat()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO growth_timeline (cat_id, event_type, title_zh, summary_zh, media_kind, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (cat_id, event_type, title_zh[:80], summary_zh[:180], media_kind, now),
            )

    def list_timeline(self, cat_id: str, limit: int = 20) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT event_id, cat_id, event_type, title_zh, summary_zh, media_kind, created_at
                FROM growth_timeline
                WHERE cat_id = ?
                ORDER BY event_id DESC
                LIMIT ?
                """,
                (cat_id, int(limit)),
            ).fetchall()
        return [dict(r) for r in rows]
