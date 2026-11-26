# CatCat 循证知识库与视频佐证数据规范

- **文档版本**: v1.0
- **核心目标**: 确保 App 给出的每一条科学方法论都能溯源到真实一手文献，每一条推荐视频都有明确科学校验点与合规时间戳，彻底杜绝 AI 幻觉与伪科学混入。

---

## 1. 证据分级体系（Evidence Hierarchy）

借鉴循证医学（Evidence-Based Veterinary Medicine, EBVM）分级标准，CatCat 所有知识卡片必须标注最高支撑证据等级：

| 证据等级 | 定义 | 典型权威来源 | 在产品中的呈现 |
| --- | --- | --- | --- |
| **Level A（共识指南）** | 国际权威猫科/兽医专业学会发布的循证临床或行为共识指南 | AAFP（现 FelineVMA）、ISFM、AAHA、WSAVA | 蓝色徽章：`国际权威指南` |
| **Level B（同行评审研究）** | 发表在同行评审学术期刊的实证研究、随机对照试验或系统综述 | *Journal of Feline Medicine and Surgery (JFMS)*、*Applied Animal Behaviour Science*、*Behavioural Processes*、*Animals* (PubMed/PMC) | 绿色徽章：`同行评审论文` |
| **Level C（认证专家实务）** | 执业兽医、兽医行为专科医生（DACVB/ECAWBM）、IAABC 认证猫行为顾问撰写的专业实务教程 | Cornell Feline Health Center、IAABC Foundation、Karen Pryor Clicker Training | 琥珀徽章：`认证专家实务` |
| **禁止入库（Blocked）** | 无文献依据的个人经验贴、拟人化臆测、含惩罚/恐吓手段（打骂、喷水、按头、电击项圈等）的二手营销号 | 各类未核验自媒体搬运号 | **门禁直接拦截，严禁入库** |

---

## 2. 核心数据 Schema 定义

### 2.1 `PrimarySource`（一手文献登记）
```json
{
  "source_id": "src_kogan_2017_clicker",
  "title": "Assessment of Clicker Training for Shelter Cats",
  "authors": ["Lori Kogan", "Cheryl Kolus", "Regina Schoenfeld-Tacher"],
  "organization_or_journal": "Animals (Basel)",
  "year": 2017,
  "evidence_level": "B",
  "doi": "10.3390/ani7100073",
  "pmid": "28937608",
  "pmcid": "PMC5664032",
  "url": "https://doi.org/10.3390/ani7100073",
  "key_findings": [
    "猫咪可通过短时正向强化响片训练掌握触碰目标（target）、坐下（sit）、转圈（spin）和击掌（high-five）等指令。",
    "响片训练还能降低应激水平并提升探索意愿，起到认知丰容作用。"
  ]
}
```

### 2.2 `MethodologyCard`（AI 从一手知识提取的结构化方法论卡片）
> 正式校验文件将落地至 `data/schemas/methodology_card.schema.json`。

```json
{
  "card_id": "card_kitten_clicker_basics",
  "topic": "training",
  "subtopic": "clicker_and_simple_tasks",
  "title_zh": "小猫正向强化与响片基础训练（坐下 / 握手 / 目标引导）",
  "life_stages": ["kitten", "young_adult", "adult"],
  "evidence_level": "A",
  "colloquial_triggers_zh": ["教小猫坐下", "训练小猫握手", "小猫听懂指令", "拿冻干扑手", "响片训练"],
  "scientific_terms_en": ["operant conditioning", "positive reinforcement", "clicker training", "marker timing", "shaping", "target training"],
  "scientific_mechanism_zh": "基于操作性条件反射与正向强化：清晰短促的标记音（响片咔哒声或固定口令）作为次级强化物，精确锁定猫咪做出正确动作的那一瞬间，随后立即给予高价值初级强化物（零食/互动），大幅降低沟通延迟并避免惩罚带来的恐惧应激。",
  "prerequisites": ["挑选猫咪最偏好的高价值奖励（小块冻干/肉泥，或依个体偏好选用逗猫棒/抚摸）", "在安静无干扰房间进行，优先选在饭前微饿时"],
  "session_rules": {
    "max_duration_minutes": 3,
    "sessions_per_day": "1-2",
    "marker_window_seconds": 1.0,
    "reward_delivery_window_seconds": 3.0
  },
  "steps": [
    {
      "step_no": 1,
      "day_range": "Day 1",
      "title": "充能标记音（建立声音与奖励联结）",
      "action_zh": "按下响片（或清晰说“好”）→ 1-2 秒内立刻给一颗绿豆大小的冻干；重复 10 次，无需小猫做任何动作。当它听到声音就立刻回头看你找零食，即充能成功。",
      "success_criteria": "连续 5 次听到标记音在 1 秒内转头寻找奖励",
      "common_mistake": "先掏出零食晃动再按响片（顺序颠倒会导致响片失效）"
    }
  ],
  "contraindications_zh": [
    "严禁因为小猫没做对而大声呵斥、弹鼻子、拍打或喷水（AAHA/AAFP 2021 明确指出惩罚仅引发恐惧与信任破裂）。",
    "幼猫单次训练严禁超过 3-5 分钟，一旦出现甩尾、飞机耳、转身离开必须立刻在一次简单成功后结束。"
  ],
  "coaching_rubric": [
    "标记音是否发生在目标动作完成瞬间（≤ 1 秒）",
    "零食颗粒是否足够小（避免咀嚼过久打断节奏）",
    "是否先出现扑手抓咬而未被握拳克制引导",
    "小猫是否存在应激或疲劳肢体信号"
  ],
  "citations": ["src_kogan_2017_clicker", "src_quimby_2021_lifestage", "src_vitale_2017_preference", "src_rodan_2022_catfriendly"]
}
```

### 2.3 `VideoProofClip`（真实成功案例视频切片）
```json
{
  "clip_id": "vid_bili_bv1plwa6depe_01",
  "platform": "bilibili",
  "video_id": "BV1PLWa6dEPE",
  "url": "https://www.bilibili.com/video/BV1PLWa6dEPE",
  "title": "专业猫行为训练参考案例（用户指定白名单示例）",
  "creator_credential": "待人工复核确认专业背景（用户初步筛选推荐）",
  "curation_status": "user_seeded_pending_timestamp_review",
  "matched_card_ids": ["card_kitten_clicker_basics"],
  "matched_steps": [1, 2, 3, 4],
  "segments": [
    {
      "label": "整体正向训练实操示范",
      "start_sec": 0,
      "end_sec": null,
      "watch_focus_zh": "重点观察：1）动作达成瞬间标记音与递送零食的先后顺序；2）手势诱饵高度是否避免诱发扑抓；3）小猫耳朵朝前、主动贴近的放松状态。"
    }
  ],
  "scientific_alignment_checks": [
    "全程采用正向强化（食物/互动奖励），无体罚或恐吓",
    "单步拆解清晰，符合操作性条件反射塑形（Shaping）原则"
  ]
}
```

### 2.4 `CatProfile`（猫咪档案）
```json
{
  "cat_id": "cat_tuanzi",
  "name": "团子",
  "age_months": 4,
  "life_stage": "kitten",
  "breed": "英国短毛猫",
  "neutered": false,
  "temperament": ["好奇心强", "注意力容易分散", "对陌生声音略敏感"],
  "primary_motivators": ["鸡肉冻干", "肉泥", "羽毛逗猫棒"],
  "known_issues": ["拿零食时会扑手抓咬"],
  "notes": "刚到家 3 周，已打第一针猫三联"
}
```

---

## 3. 口语到科学术语映射词表设计（解决“缺少关键词”痛点）

系统维护一份可扩展的 `Colloquial-to-Scientific Taxonomy`，将新手日常表达自动映射为中英专业检索词：

| 新手常见口语表达 | 映射专业概念（中文） | 映射专业检索词（英文） | 关联卡片方向 |
| --- | --- | --- | --- |
| 教小猫坐下 / 握手 / 击掌 / 听懂指令 / 学技能 | 操作性条件反射、响片训练、正向强化、塑形 | `operant conditioning`, `clicker training`, `positive reinforcement`, `shaping`, `target training` | `card_kitten_clicker_basics` |
| 拿零食就扑手 / 抢吃的 / 咬手抓人 | 冲动控制、玩耍性攻击、替代行为引导 | `impulse control`, `food grabbing`, `play-related aggression`, `redirected play` | `card_impulse_control_play` |
| 不吃零食怎么训练 / 不贪吃 | 个体偏好评估、社交强化、游戏强化 | `preference assessment`, `social reinforcement`, `non-food motivator` | `card_kitten_clicker_basics` |
| 进航空箱就哈气 / 剪指甲挣扎 | 系统脱敏、反条件反射、合作护理 | `carrier training`, `cooperative care`, `desensitization`, `counterconditioning` | `card_carrier_cooperative_care` |
| 打屁股 / 喷水 / 弹鼻子管用吗 | 正向惩罚危害、低压力交互 | `aversive handling`, `positive punishment harm`, `cat friendly interaction` | 安全/福利纠偏 + 正向替代 |

---

## 4. 首批已核验一手权威文献登记表（阶段 2 Demo 实装）

以下 6 篇均为**经核验真实存在的同行评审文献或国际权威指南**，将直接作为阶段 2 Demo 的种子一手知识源：

| Source ID | 文献标题 | 作者 / 机构与年份 | 证据等级 | DOI / PMID | 核心提取知识点 |
| --- | --- | --- | --- | --- | --- |
| `src_kogan_2017_clicker` | *Assessment of Clicker Training for Shelter Cats* | Kogan, Kolus, & Schoenfeld-Tacher (*Animals*, 2017) | **Level B** | DOI: `10.3390/ani7100073` / PMID: `28937608` / PMCID: `PMC5664032` | 猫咪可通过短时响片正向训练掌握触碰目标、坐下、转圈、击掌等任务，且能降低应激 |
| `src_vitale_2017_preference` | *Social interaction, food, scent or toys? A formal assessment of domestic pet and shelter cat preferences* | Vitale Shreve, Mehrkam, & Udell (*Behavioural Processes*, 2017) | **Level B** | DOI: `10.1016/j.beproc.2017.03.016` / PMID: `28343989` | 猫咪的激励偏好存在显著个体差异，社交抚摸与食物同样重要，训练前应做个体偏好测试 |
| `src_quimby_2021_lifestage` | *2021 AAHA/AAFP Feline Life Stage Guidelines* | Quimby et al. (*JFMS* / *JAAHA*, 2021) | **Level A** | DOI: `10.1177/1098612X21993657` / PMID: `33627003` / PMCID: `PMC10812130` | 幼猫社会化与正向脱敏原则；明确禁止任何形式的厌恶刺激或体罚 |
| `src_rodan_2022_catfriendly` | *2022 AAFP/ISFM Cat Friendly Veterinary Interaction Guidelines: Approach and Handling Techniques* | Rodan et al. (*JFMS*, 2022) | **Level A** | DOI: `10.1177/1098612X221128760` | 尊重猫咪自主选择权与控制感；通过耳朵、尾巴、瞳孔等肢体信号提前识别压力阈值 |
| `src_ellis_2013_five_pillars` | *AAFP and ISFM Feline Environmental Needs Guidelines* | Ellis et al. (*JFMS*, 2013) | **Level A** | DOI: `10.1177/1098612X13477537` | 猫科健康环境五大支柱（安全空间、多点分离资源、模拟捕猎游戏、可预测正向人猫互动、尊重嗅觉） |
| `src_pratsch_2018_carrier` | *Carrier training cats reduces stress on transport to a veterinary practice* | Pratsch et al. (*Applied Animal Behaviour Science*, 2018) | **Level B** | DOI: `10.1016/j.applanim.2018.05.025` | 通过循序渐进的正向强化航空箱训练，显著降低猫咪出行就医时的应激反应 |

---

## 5. AI 离线抽取质量门禁（Quality Gate）

任何通过 `/api/v1/knowledge/extract` 从原始论文/指南文本生成的 `MethodologyCard`，在允许入库前必须通过 4 道自动校验：
1. **JSON Schema 完整性校验**：必填字段（原理、步骤、禁忌、引用、时长参数）无缺失、类型正确。
2. **引用真实性校验**：`citations` 非空，且每条引用必须关联有效的 `doi` / `pmid` / 权威机构 URL。
3. **零惩罚安全词扫描**：`steps` 中严禁出现“打屁股、弹鼻子、喷水、大声训斥、强行按住、关禁闭”等违禁动作词（只允许出现在 `contraindications_zh` 禁忌说明中）。
4. **可执行性参数校验**：训练/脱敏类卡片必须明确单次时长上限（≤ 5 分钟）与清晰的成功判据（`success_criteria`）。
