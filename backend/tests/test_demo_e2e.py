"""Automated verification for slimmed CatCat backend (6 P0 cards, food scan, triage, timeline)."""

from __future__ import annotations

import tempfile
import unittest
from http import HTTPStatus
from pathlib import Path

from jsonschema import Draft202012Validator

from backend.app.advisor import ask_advisor, coach_practice
from backend.app.llm_adapter import MultimodalLLMAdapter
from backend.app.server import handle_api_request
from backend.app.store import CatCatStore
from backend.app.triage import scan_forbidden_step_terms


class CatCatSlimBackendTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.store = CatCatStore(db_path=Path(self.tmp_dir.name) / "test.db")
        self.llm = MultimodalLLMAdapter()
        self.llm.gemini_key = ""
        self.llm.openai_key = ""

    def tearDown(self) -> None:
        self.tmp_dir.cleanup()

    def test_all_six_p0_cards_pass_slim_schema_and_safety_rules(self) -> None:
        validator = Draft202012Validator(self.store.card_schema)
        cards = self.store.list_cards()
        self.assertEqual(len(cards), 6)
        for card in cards:
            errors = list(validator.iter_errors(card))
            self.assertEqual(errors, [], f"Schema errors in {card['card_id']}: {errors}")
            self.assertEqual(scan_forbidden_step_terms(card["steps"]), [])
            for cid in card["citations"]:
                self.assertIn(cid, self.store.primary_sources)

    def test_kitten_training_returns_lean_consumer_payload_without_debug_fields(self) -> None:
        res = ask_advisor(
            self.store,
            self.llm,
            cat_id="cat_tuanzi",
            query="我想教小猫坐下和握手，但一拿冻干它就扑手抓我怎么办？",
        )
        self.assertEqual(res["triage_level"], "ROUTINE")
        self.assertEqual(res["primary_card_id"], "card_kitten_clicker_basics")
        # Ensure removed debug fields are truly gone!
        self.assertNotIn("pipeline_trace", res)
        self.assertNotIn("query_translation", res)
        self.assertEqual(len(res["quick_stats"]), 3)
        self.assertEqual(res["steps"][0]["step_no"], 0)
        self.assertIn("BV1PLWa6dEPE", [v["video_id"] for v in res["videos"]])

    def test_non_food_motivated_cat_switches_to_play_reward(self) -> None:
        res = ask_advisor(
            self.store,
            self.llm,
            cat_id="cat_naicha",
            query="想教它坐下握手，但它不爱吃冻干怎么办？",
        )
        self.assertIn("羽毛逗猫棒", res["headline_zh"])
        dois = {c["doi"] for c in res["citations"]}
        self.assertIn("10.1016/j.beproc.2017.03.016", dois)

    def test_food_safety_traffic_light_scanner(self) -> None:
        toxic = ask_advisor(self.store, self.llm, cat_id="cat_tuanzi", query="家里买了百合花猫能闻或吃吗？", mode="food_scan")
        self.assertEqual(toxic["food_verdict"]["verdict"], "TOXIC")

        caution = ask_advisor(self.store, self.llm, cat_id="cat_tuanzi", query="小猫能喝纯牛奶吗？", mode="food_scan")
        self.assertEqual(caution["food_verdict"]["verdict"], "CAUTION")

        safe = ask_advisor(self.store, self.llm, cat_id="cat_tuanzi", query="水煮鸡胸肉小猫能吃吗？", mode="food_scan")
        self.assertEqual(safe["food_verdict"]["verdict"], "SAFE")

    def test_house_soiling_and_nail_trim_p0_cards(self) -> None:
        litter = ask_advisor(self.store, self.llm, cat_id="cat_tuanzi", query="小猫最近总尿床上乱尿怎么办？")
        self.assertEqual(litter["primary_card_id"], "card_house_soiling_triage")
        self.assertIn("10.1177/1098612X14539092", {c["doi"] for c in litter["citations"]})

        nail = ask_advisor(self.store, self.llm, cat_id="cat_tuanzi", query="剪指甲一直挣扎不让碰爪子怎么办？")
        self.assertEqual(nail["primary_card_id"], "card_nail_trim_desensitize")

    def test_emergency_hard_block_and_welfare_guardrail(self) -> None:
        emerg = ask_advisor(self.store, self.llm, cat_id="cat_tuanzi", query="公猫频繁进猫砂盆尿不出来还在嚎叫")
        self.assertEqual(emerg["triage_level"], "EMERGENCY")
        self.assertNotIn("steps", emerg)

        welfare = ask_advisor(self.store, self.llm, cat_id="cat_tuanzi", query="咬手我拿水枪喷它行吗？")
        self.assertIsNotNone(welfare["welfare_note_zh"])

    def test_coaching_and_painless_auto_growth_timeline(self) -> None:
        fb = coach_practice(
            self.store,
            self.llm,
            cat_id="cat_tuanzi",
            card_id="card_kitten_clicker_basics",
            day_number=2,
            observation_text="坐下后我掏冻干慢了3秒，猫已经站起来了还扑手",
            media_info={"filename": "sit.mp4", "mime_type": "video/mp4", "kind": "视频"},
        )
        self.assertFalse(fb["ready_for_next_step"])
        self.assertGreaterEqual(len(fb["issues_found"]), 2)

        status, _ = handle_api_request(
            self.store,
            self.llm,
            "POST",
            "/api/v1/plans/checkin",
            body={"cat_id": "cat_tuanzi", "card_id": "card_kitten_clicker_basics", "day_number": 1, "status": "done"},
        )
        self.assertEqual(status, HTTPStatus.OK)

        status, tl = handle_api_request(self.store, self.llm, "GET", "/api/v1/timeline?cat_id=cat_tuanzi")
        self.assertEqual(status, HTTPStatus.OK)
        types = [e["event_type"] for e in tl["events"]]
        self.assertIn("coach", types)
        self.assertIn("checkin", types)

        # Ensure removed C-end extract endpoint returns 404
        status, _ = handle_api_request(self.store, self.llm, "POST", "/api/v1/knowledge/extract", body={"raw_text": "x" * 30})
        self.assertEqual(status, HTTPStatus.NOT_FOUND)


if __name__ == "__main__":
    unittest.main()
