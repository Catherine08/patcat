"""Slim consumer advisor: grounded P0 answers, multimodal photo/video coaching, and auto timeline."""

from __future__ import annotations

import json
from typing import Any

from .llm_adapter import MultimodalLLMAdapter
from .store import CatCatStore
from .triage import evaluate_safety_and_welfare


def _select_cards(
    store: CatCatStore,
    query: str,
    cat: dict[str, Any],
    mode: str = "general",
    has_food_verdict: bool = False,
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    cards = store.list_cards()
    if mode == "food_scan" or has_food_verdict:
        food_card = store.get_card("card_food_safety_scanner")
        if food_card:
            return food_card, None

    scored: list[tuple[int, dict[str, Any]]] = []
    for card in cards:
        score = sum(5 for kw in card.get("triggers_zh", []) if kw in query)
        if any(w in query for w in card["title_zh"].split()):
            score += 2
        scored.append((score, card))
    scored.sort(key=lambda pair: pair[0], reverse=True)

    primary = scored[0][1] if scored[0][0] > 0 else (store.get_card("card_kitten_clicker_basics") or cards[0])
    secondary: dict[str, Any] | None = None

    # Layer impulse-control step if training + hand-grabbing coexist
    wants_impulse = any(k in query for k in ("扑手", "抓手", "抢冻干", "咬手")) or any(
        "扑手" in iss for iss in (cat.get("known_issues") or [])
    )
    if primary["card_id"] == "card_kitten_clicker_basics" and wants_impulse:
        secondary = store.get_card("card_impulse_control_play")

    return primary, secondary


def ask_advisor(
    store: CatCatStore,
    llm: MultimodalLLMAdapter,
    query: str,
    cat_id: str | None = None,
    mode: str = "general",
    media_info: dict[str, Any] | None = None,
    media_base64: str | None = None,
) -> dict[str, Any]:
    cat = store.get_cat(cat_id)
    media_info = media_info or {}

    # 1. Hard deterministic safety & food-toxin check
    triage = evaluate_safety_and_welfare(query, mode=mode)
    if triage.triage_level == "EMERGENCY":
        store.add_timeline_event(
            cat_id=cat["cat_id"],
            event_type="emergency",
            title_zh=f"🚨 急诊预警 · {triage.emergency_alert['title_zh']}",
            summary_zh=query[:100],
            media_kind=media_info.get("kind"),
        )
        return {
            "triage_level": "EMERGENCY",
            "ai_mode": llm.ai_mode,
            "cat_profile": cat,
            "emergency_alert": triage.emergency_alert,
        }

    # 2. Match slim P0 evidence cards
    primary, secondary = _select_cards(
        store, query=query, cat=cat, mode=mode, has_food_verdict=bool(triage.food_verdict)
    )
    card_ids = [primary["card_id"]] + ([secondary["card_id"]] if secondary else [])

    # 3. Citations & videos
    citation_ids: list[str] = []
    for c in [primary] + ([secondary] if secondary else []):
        for cid in c.get("citations", []):
            if cid not in citation_ids:
                citation_ids.append(cid)
    if not cat.get("food_motivated", True) and "src_vitale_2017_preference" not in citation_ids:
        citation_ids.append("src_vitale_2017_preference")
    citations = store.resolve_citations(citation_ids)
    videos = store.match_videos(card_ids)

    # 4. Personalize crisp consumer output
    is_kitten = cat.get("life_stage") == "kitten"
    max_minutes = min(3, primary["session_minutes"]) if is_kitten else primary["session_minutes"]
    food_motivated = bool(cat.get("food_motivated", True))
    top_motivator = (cat.get("primary_motivators") or ["鸡肉冻干"])[0]

    if triage.food_verdict:
        headline_zh = triage.food_verdict["headline_zh"]
        one_liner_zh = triage.food_verdict["reason_zh"]
    elif secondary:
        headline_zh = "扑手不是淘气，先立「坐稳才有冻干」规矩再学指令"
        one_liner_zh = f"给「{cat['name']}」先用逗猫棒放电 5 分钟 + 握拳克制防扑手，再用响片 1 秒锁定坐下与握手。"
    elif not food_motivated and primary["topic"] == "training":
        headline_zh = f"不爱吃冻干也能训！换「{top_motivator}」当奖励"
        one_liner_zh = "猫偏好研究证明社交与玩具同样高效：把冻干换成 3 秒逗猫棒互动或挠下巴，照样 5 天学会。"
    else:
        headline_zh = primary["headline_zh"]
        one_liner_zh = primary["one_liner_zh"]

    steps: list[dict[str, Any]] = []
    if secondary:
        s0 = secondary["steps"][0]
        steps.append(
            {
                "step_no": 0,
                "day_range": "先解扑手",
                "title": s0["title"],
                "action_zh": s0["action_zh"],
                "pass_tip": s0["pass_tip"],
                "avoid_tip": s0["avoid_tip"],
            }
        )
    for step in primary["steps"]:
        item = dict(step)
        if not food_motivated and primary["topic"] == "training":
            item["action_zh"] = item["action_zh"] + f"（将零食替换为「{top_motivator}」3 秒短互动）"
        steps.append(item)

    quick_stats = [
        {"icon": "⏱", "label": f"每次 ≤{max_minutes}分钟"},
        {"icon": "🍗" if food_motivated else "🪶", "label": f"绿豆大{top_motivator}" if food_motivated else top_motivator},
        {"icon": "📅", "label": primary["expected_timeline_zh"]},
    ]
    if primary["topic"] == "food_safety":
        quick_stats = [
            {"icon": "⚡", "label": "3秒排雷"},
            {"icon": "🛡", "label": "WSAVA/ASPCA"},
            {"icon": "🥩", "label": "零食≤10%热量"},
        ]

    dont_do_pills = list(primary["dont_do_pills"])
    if secondary:
        for p in secondary["dont_do_pills"]:
            if p not in dont_do_pills and len(dont_do_pills) < 4:
                dont_do_pills.append(p)

    # 5. Live Multimodal LLM enhancement (real photo/video/ingredient vision when key is configured!)
    media_observation_zh: str | None = None
    ai_mode_used = "grounded_local"
    food_verdict = triage.food_verdict

    if llm.is_live:
        system_prompt = (
            "你是 CatCat 科学养猫管家（严格遵守大白话、极简、零体罚原则）。"
            "如果用户上传了图片或视频（如小猫动作、猫砂盆环境、食物/猫粮配料表），请基于画面真实细节给出精准、通俗、不超过 2 句的观察与建议。"
            "严格返回 JSON：{\"headline_zh\": string, \"one_liner_zh\": string, \"media_observation_zh\": string|null, "
            "\"food_verdict\": {\"verdict\":\"SAFE\"|\"CAUTION\"|\"TOXIC\",\"badge_zh\":string,\"headline_zh\":string,\"reason_zh\":string,\"action_zh\":string}|null}。"
            "严禁编造文献、严禁推荐打骂/喷水、严禁给处方药剂量。"
        )
        user_prompt = json.dumps(
            {
                "cat_profile": cat,
                "mode": mode,
                "query": query,
                "grounded_card": {"title": primary["title_zh"], "headline": headline_zh, "one_liner": one_liner_zh},
                "deterministic_food_check": food_verdict,
            },
            ensure_ascii=False,
        )
        live = llm.generate_json(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            media_base64=media_base64,
            media_mime_type=media_info.get("mime_type"),
        )
        if live:
            ai_mode_used = llm.ai_mode
            if live.get("headline_zh"):
                headline_zh = str(live["headline_zh"])
            if live.get("one_liner_zh"):
                one_liner_zh = str(live["one_liner_zh"])
            if live.get("media_observation_zh"):
                media_observation_zh = str(live["media_observation_zh"])
            if live.get("food_verdict") and not food_verdict:
                food_verdict = live["food_verdict"]

    if not media_observation_zh and media_info.get("filename"):
        media_observation_zh = (
            f"已收到你拍的{media_info.get('kind', '素材')}（{media_info['filename']}）。"
            "在电脑端 .env 填入 GEMINI_API_KEY 后即可开启逐帧实拍视觉识别，目前先结合你的描述与猫咪档案为你给出循证方案。"
        )

    authority_badge = (
        f"{'AAFP/国际权威指南' if primary['evidence_level'] == 'A' else '同行评审研究'} · {len(citations)} 篇一手文献背书"
    )

    # 6. Painless auto growth timeline log (CP-04)
    event_type = "food_scan" if (mode == "food_scan" or food_verdict) else "ask"
    store.add_timeline_event(
        cat_id=cat["cat_id"],
        event_type=event_type,
        title_zh=f"{primary['emoji']} {primary['title_zh']}",
        summary_zh=headline_zh,
        media_kind=media_info.get("kind"),
    )

    return {
        "triage_level": "ROUTINE",
        "ai_mode": ai_mode_used,
        "cat_profile": cat,
        "primary_card_id": primary["card_id"],
        "food_verdict": food_verdict,
        "welfare_note_zh": triage.welfare_note_zh,
        "media_observation_zh": media_observation_zh,
        "headline_zh": headline_zh,
        "one_liner_zh": one_liner_zh,
        "quick_stats": quick_stats,
        "authority_badge_zh": authority_badge,
        "citations": citations,
        "videos": videos,
        "steps": steps,
        "dont_do_pills": dont_do_pills,
        "checkins": store.list_checkins(cat["cat_id"], primary["card_id"]),
        "disclaimer_zh": "科普与正向训练参考基于公开国际猫科循证资料；如遇疾病疼痛请咨询执业兽医。",
    }


def coach_practice(
    store: CatCatStore,
    llm: MultimodalLLMAdapter,
    cat_id: str | None,
    card_id: str,
    day_number: int,
    observation_text: str,
    media_info: dict[str, Any] | None = None,
    media_base64: str | None = None,
) -> dict[str, Any]:
    cat = store.get_cat(cat_id)
    card = store.get_card(card_id) or store.list_cards()[0]
    media_info = media_info or {}
    text = (observation_text or "").strip()

    # Prefer genuine multimodal video/image coaching when API key is configured
    if llm.is_live:
        system_prompt = (
            "你是温柔专业的正向无压猫行为教练。结合用户拍的练习视频/照片和描述，给出极简、大白话、立刻能改的复盘。"
            "严格返回 JSON：{\"strength_zh\": string, \"issues_found\": [{\"dimension\": string, \"diagnosis_zh\": string, \"fix_action_zh\": string}], "
            "\"ready_for_next_step\": bool, \"next_session_goal_zh\": string}。最多挑 2 个最核心偏差，每条不超过 2 句话。"
        )
        user_prompt = json.dumps(
            {
                "cat_profile": cat,
                "card_title": card["title_zh"],
                "day_number": day_number,
                "rubric": card["coaching_rubric"],
                "observation_text": text,
            },
            ensure_ascii=False,
        )
        live = llm.generate_json(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            media_base64=media_base64,
            media_mime_type=media_info.get("mime_type"),
        )
        if live and "issues_found" in live:
            store.add_timeline_event(
                cat_id=cat["cat_id"],
                event_type="coach",
                title_zh=f"🎬 Day {day_number} 练习复盘 · {card['title_zh']}",
                summary_zh=str(live.get("next_session_goal_zh", "完成一次实操复盘")),
                media_kind=media_info.get("kind"),
            )
            return {
                "ai_mode": llm.ai_mode,
                "cat_name": cat["name"],
                "card_id": card["card_id"],
                "day_number": day_number,
                "media_attached": bool(media_info.get("filename")),
                **live,
            }

    # Ultra-concise local fallback when running without an API key
    strength_zh = f"坚持正向短时互动、没强按或呵斥「{cat['name']}」，方向非常对！"
    issues: list[dict[str, str]] = []

    if any(k in text for k in ("慢", "延迟", "3秒", "2秒", "找冻干", "掏零食", "站起")):
        issues.append(
            {
                "dimension": "奖励慢了那 2 秒",
                "diagnosis_zh": "低头掏冻干时小猫已经站起来，它误以为“站起”才是换零食的密码。",
                "fix_action_zh": "提前把 5 颗绿豆大冻干抓在左手 → 屁股触地 0.5 秒内按响片 → 2 秒内递到嘴边。",
            }
        )
    if any(k in text for k in ("扑手", "抓手", "跳起来", "抢", "咬手", "举高")):
        issues.append(
            {
                "dimension": "手举高了，诱发扑爪",
                "diagnosis_zh": "零食悬空高于鼻尖，小猫会本能起跳扑抓（冲动控制还没练熟）。",
                "fix_action_zh": "手贴鼻尖 2 厘米水平慢移；扑爪就握紧拳头不动，四脚落地瞬间再按响片给吃。",
            }
        )
    if any(k in text for k in ("飞机耳", "甩尾", "走开", "不想练", "哈气", "5分钟", "10分钟")):
        issues.append(
            {
                "dimension": "练太久了，小猫有点累",
                "diagnosis_zh": "飞机耳/甩尾/走开说明幼猫专注力见底（有效窗口仅 2–3 分钟）。",
                "fix_action_zh": "缩短成每次 2 分钟（约 5 颗零食），挑一次成功立刻夸奖收尾。",
            }
        )
    if any(k in text for k in ("不吃", "闻一下", "没兴趣", "不爱吃")):
        issues.append(
            {
                "dimension": "零食吸引力不够",
                "diagnosis_zh": "可能刚吃饱，或这只猫更看重陪玩/抚摸（Vitale Shreve 2017）。",
                "fix_action_zh": "改在饭前 1.5 小时练，或换成肉泥舔一口 / 逗猫棒快扑 3 秒当奖励。",
            }
        )

    ready = len(issues) == 0
    next_goal = (
        f"可以进阶 Day {day_number + 1} 啦！继续保持每次 ≤ 3 分钟。"
        if ready
        else f"明天继续练 2 分钟 Day {day_number}，先改掉「{issues[0]['dimension']}」，顺了再进阶～"
    )

    store.add_timeline_event(
        cat_id=cat["cat_id"],
        event_type="coach",
        title_zh=f"🎬 Day {day_number} 练习复盘 · {card['title_zh']}",
        summary_zh=next_goal,
        media_kind=media_info.get("kind"),
    )

    return {
        "ai_mode": "grounded_local",
        "cat_name": cat["name"],
        "card_id": card["card_id"],
        "day_number": day_number,
        "media_attached": bool(media_info.get("filename")),
        "strength_zh": strength_zh,
        "issues_found": issues,
        "ready_for_next_step": ready,
        "next_session_goal_zh": next_goal,
    }
