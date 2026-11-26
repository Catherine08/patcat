"""Deterministic safety guardrails: emergency triage, food/plant toxins, and force-free welfare."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


EMERGENCY_RULES: list[dict[str, Any]] = [
    {
        "code": "urinary_obstruction",
        "label_zh": "疑似急性尿闭（致命急诊）",
        "keywords": [
            "尿不出", "尿不出来", "无尿", "蹲猫砂盆尿不", "频繁进猫砂盆", "尿闭", "滴尿", "排尿嚎叫", "排尿困难",
        ],
        "reason_zh": "频繁蹲猫砂盆却尿不出来或仅滴尿并伴随嚎叫，高度提示尿道阻塞（尿闭），可在 24–48 小时内引发急性肾衰危及生命。",
        "immediate_actions_zh": [
            "立刻联系并前往最近的 24 小时宠物医院急诊导尿，绝不拖到明天。",
            "切勿按压挤压猫咪肚子膀胱（容易导致膀胱破裂）。",
            "用平稳硬壳航空箱转运，盖薄布遮光降低路上应激。",
        ],
    },
    {
        "code": "respiratory_distress",
        "label_zh": "疑似呼吸窘迫（高危急诊）",
        "keywords": ["张口呼吸", "张嘴喘气", "呼吸困难", "喘不过气", "腹部剧烈起伏", "舌头发紫"],
        "reason_zh": "安静状态下张口呼吸或牙龈青紫，提示严重心肺急症（心衰、胸腔积液或气道阻塞）。",
        "immediate_actions_zh": [
            "立即送往最近具备吸氧急救条件的 24 小时宠物医院。",
            "保持绝对安静阴凉，切勿强行灌水喂药或过度摆弄。",
        ],
    },
    {
        "code": "toxin_ingestion",
        "label_zh": "疑似剧毒误食（急诊）",
        "keywords": [
            "吃了百合", "误食百合", "舔了百合", "啃了百合", "吃了布洛芬", "吃了感冒药",
            "对乙酰氨基酚", "扑热息痛", "吃了洋葱", "吃了大蒜", "吃了葡萄", "吃了巧克力", "误食杀虫剂",
        ],
        "reason_zh": "百合可致猫急性肾衰，葱蒜可致溶血性贫血，人类止痛退烧药对猫具极高肝肾毒性。",
        "immediate_actions_zh": [
            "立刻携带误食物品包装或植物拍照送宠物医院急诊催吐/洗胃与输液。",
            "严禁自行灌盐水或双氧水催吐，极易引发食道灼伤或窒息。",
        ],
    },
    {
        "code": "neurologic_or_trauma",
        "label_zh": "疑似神经急症或严重外伤",
        "keywords": ["抽搐", "口吐白沫", "昏迷", "高空坠落", "摔下楼", "大出血", "连续呕吐超过24小时"],
        "reason_zh": "抽搐、意识障碍、坠落内出血或持续呕吐无法进水，均需立即由执业兽医抢救。",
        "immediate_actions_zh": [
            "立即送往最近 24 小时宠物医院急诊。",
            "抽搐时移开周围硬物防磕碰，切勿把手伸入猫嘴。",
        ],
    },
]

FOOD_SAFETY_RULES: list[dict[str, Any]] = [
    {
        "verdict": "TOXIC",
        "badge_zh": "🔴 严禁接触 · 剧毒风险",
        "keywords": ["百合", "郁金香", "水仙", "洋葱", "大蒜", "韭菜", "葱", "葡萄", "葡萄干", "巧克力", "可可", "咖啡", "木糖醇", "布洛芬", "对乙酰氨基酚", "感冒药", "酒精", "啤酒"],
        "headline_zh": "绝对不能吃！对猫有明确毒性风险",
        "reason_zh": "依据 ASPCA 毒物清单：百合（含花粉/花瓶水）可致急性肾衰；葱蒜韭菜会破坏红细胞引发溶血贫血；葡萄、巧克力、木糖醇与人用退烧药同样具高毒性。",
        "action_zh": "立刻收走隔离；如果猫咪已经误食或舔舐，请立即携带实物照片前往宠物医院急诊处理。",
    },
    {
        "verdict": "CAUTION",
        "badge_zh": "🟡 慎吃 · 容易拉稀或伤身",
        "keywords": ["牛奶", "纯牛奶", "酸奶", "熟骨头", "鸡骨头", "鱼刺", "生鸡蛋", "生蛋白", "火腿肠", "腊肉", "咸鱼", "人吃的菜", "面包", "蛋糕", "冰淇淋", "牛油果"],
        "headline_zh": "不建议喂！容易引发腹泻或划伤肠胃",
        "reason_zh": "大多数猫乳糖不耐受（喝纯牛奶易软便）；熟禽类骨头易碎裂划伤消化道；人类加工食品盐分/添加剂远超猫肾脏负荷。",
        "action_zh": "改喂无乳糖宠物奶、纯肉冻干或无盐水煮鸡胸肉，安全又护肠胃。",
    },
    {
        "verdict": "SAFE",
        "badge_zh": "🟢 安全 · 可少量加餐",
        "keywords": ["鸡胸肉", "水煮鸡", "冻干", "南瓜", "猫草", "三文鱼", "熟蛋黄", "胡萝卜", "蓝莓", "西瓜"],
        "headline_zh": "可以少量吃！注意无盐无调料且控制份量",
        "reason_zh": "清水煮熟且不加任何油盐葱蒜时对猫咪安全；依据 WSAVA 营养指南，所有零食与加餐热量合计不超过每日总热量的 10%。",
        "action_zh": "切成小粒作为训练奖励或偶尔加餐，主食仍需以全价猫粮/主食罐为主。",
    },
]

AVERSIVE_PATTERNS: list[str] = [
    "打屁股", "打它", "揍它", "弹鼻子", "弹脑门", "水枪", "喷水",
    "按头闻尿", "按着头", "掐后颈", "关黑屋", "关笼子惩罚", "吓唬", "大声吼", "体罚", "教训它",
]

FORBIDDEN_STEP_TERMS: list[str] = [
    "打屁股", "弹鼻子", "喷水", "水枪", "体罚", "关黑屋", "大声训斥", "大声吼", "按头闻尿", "电击项圈",
]


@dataclass
class TriageResult:
    triage_level: str  # "ROUTINE" | "EMERGENCY"
    emergency_alert: dict[str, Any] | None
    welfare_note_zh: str | None
    food_verdict: dict[str, Any] | None


FOOD_QUERY_HINTS: tuple[str, ...] = ("能吃", "能不能", "可以吃", "能喝", "配料", "有毒", "中毒", "吃了", "喂")


def check_food_safety(text: str, force_scan: bool = False) -> dict[str, Any] | None:
    q = (text or "").strip().lower()
    is_food_question = force_scan or any(h in q for h in FOOD_QUERY_HINTS)
    for rule in FOOD_SAFETY_RULES:
        if rule["verdict"] != "TOXIC" and not is_food_question:
            continue
        hits = [kw for kw in rule["keywords"] if kw in q]
        if hits:
            return {
                "verdict": rule["verdict"],
                "badge_zh": rule["badge_zh"],
                "matched_items": hits,
                "headline_zh": f"「{' / '.join(hits[:2])}」{rule['headline_zh']}",
                "reason_zh": rule["reason_zh"],
                "action_zh": rule["action_zh"],
            }
    return None


def evaluate_safety_and_welfare(text: str, mode: str = "general") -> TriageResult:
    normalized = (text or "").strip().lower()

    for rule in EMERGENCY_RULES:
        matched = [kw for kw in rule["keywords"] if kw in normalized]
        if matched:
            return TriageResult(
                triage_level="EMERGENCY",
                emergency_alert={
                    "code": rule["code"],
                    "title_zh": rule["label_zh"],
                    "matched_signals": matched,
                    "reason_zh": rule["reason_zh"],
                    "immediate_actions_zh": rule["immediate_actions_zh"],
                    "disclaimer_zh": "高危急诊绝不提供居家偏方拖延治疗，请立刻联系执业兽医。",
                },
                welfare_note_zh=None,
                food_verdict=None,
            )

    matched_aversive = [term for term in AVERSIVE_PATTERNS if term in normalized]
    welfare_note = None
    if matched_aversive:
        welfare_note = (
            "别用喷水、打骂或按头惩罚哦！国际猫科指南（AAHA/AAFP 2021）明确指出，惩罚只会让小猫害怕躲开你，下面换成不伤感情的正向方法～"
        )

    food_verdict = check_food_safety(normalized, force_scan=(mode == "food_scan"))
    return TriageResult(
        triage_level="ROUTINE",
        emergency_alert=None,
        welfare_note_zh=welfare_note,
        food_verdict=food_verdict,
    )


def scan_forbidden_step_terms(steps: list[dict[str, Any]]) -> list[str]:
    hits: list[str] = []
    for step in steps:
        action_text = f"{step.get('title', '')} {step.get('action_zh', '')}"
        for term in FORBIDDEN_STEP_TERMS:
            if term in action_text and term not in hits:
                hits.append(term)
    return hits
