# CatCat 技术架构与 iOS 落地选型方案

- **文档版本**: v1.0
- **对应需求**: [docs/01-PRD.md](01-PRD.md)
- **数据规范**: [docs/03-KNOWLEDGE-SCHEMA.md](03-KNOWLEDGE-SCHEMA.md)

---

## 1. 总体分层架构

```mermaid
flowchart TD
    subgraph Client["客户端层"]
        IOS["iOS MVP App (React Native + Expo / TypeScript)<br/>拍照 / 录视频 / 语音输入 / 循证卡片 / 7天打卡"]
        DEMO["阶段 2 Web Demo (Mobile-First H5)<br/>验证多模态提问、文献抽取、视频佐证与纠偏"]
    end

    subgraph API["后端编排与服务层 (Python API Server)"]
        GW["REST API Gateway<br/>/ask  /coach/review  /knowledge/extract  /cats  /plans"]
        TRIAGE["安全分诊护栏 (Safety & Welfare Guardrail)<br/>急诊红旗规则 + 禁止体罚校验"]
        QUERY["口语→科学术语翻译器<br/>Query Normalizer & Synonym Expander"]
        RAG["循证检索引擎 (Structured RAG)<br/>BM25 / 语义检索 + 猫咪档案加权 + 证据等级排序"]
        VMATCH["案例视频匹配器 (Video Proof Matcher)<br/>步骤级时间戳匹配 + 白名单状态核验"]
        LLM["多模态模型适配层 (Multimodal LLM Adapter)<br/>Gemini Multimodal API / OpenAI 兼容 / 本地确定性回退引擎"]
    end

    subgraph Offline["离线知识生产管线"]
        INGEST["一手文献采集<br/>PubMed/PMC, AAFP, ISFM, AAHA, IAABC"]
        EXTRACT["AI 结构化抽取器<br/>原文 → MethodologyCard JSON"]
        GATE["Schema & 循证质量门禁<br/>DOI 核验 / 禁用词拦截 / 人工复核"]
    end

    subgraph Store["数据存储层"]
        KDB[("循证知识卡片库<br/>JSON / SQLite → PostgreSQL + pgvector")]
        VDB[("白名单视频切片索引库<br/>仅存元数据 + 链接 + 时间戳")]
        UDB[("猫咪档案与训练打卡库<br/>SQLite → PostgreSQL")]
        OSS[("临时媒体存储<br/>用户上传视频/图片/音频（短期留存）")]
    end

    IOS --> GW
    DEMO --> GW
    GW --> TRIAGE
    TRIAGE --> QUERY
    QUERY --> RAG
    RAG --> KDB
    RAG --> VMATCH
    VMATCH --> VDB
    GW --> UDB
    GW --> OSS
    RAG --> LLM
    LLM --> GW

    INGEST --> EXTRACT --> GATE --> KDB
```

---

## 2. 核心架构决策记录（ADR）

### ADR-01：iOS 客户端选型 —— React Native (Expo) 优先于原生 SwiftUI
- **背景**：阶段 3 要求“搭建可运行的苹果手机端 MVP 应用”。经探测，当前开发机（macOS）**未安装完整 Xcode.app**（仅安装了 Command Line Tools，已具备 Node v26 与 Python 3.14）。
- **决策**：采用 **React Native + Expo (TypeScript)** 开发 iOS MVP。
- **理由**：
  1. **真机秒级验证**：在 iPhone 上安装官方 **Expo Go** 后，扫码即可在同一局域网内真机运行，直接调用 iOS 原生相机、录像、相册、麦克风与触觉反馈（Haptics），**开发调试阶段完全无需安装 30GB+ 的 Xcode**。
  2. **原生级体验与后续上架平滑**：Expo 支持 `expo-camera`、`expo-image-picker`、`expo-av`、`expo-haptics`、`expo-linking`（一键拉起 B 站 App 播放案例视频）；后续需打包 TestFlight / App Store 时，可直接使用 Expo EAS Cloud Build 云端构建 `.ipa`，亦可随时 `expo prebuild` 导出原生 Xcode 工程。
  3. **跨端红利**：未来如需扩展 Android 端，95%+ 代码可直接复用。

### ADR-02：知识问答架构 —— 离线结构化知识卡片 + 在线 Grounded RAG
- **背景**：纯靠通用大模型直接回答养猫问题，容易混入互联网二手伪科学、编造论文出处，且难以稳定输出可执行步骤。
- **决策**：采用 **两阶段分离架构**：
  1. **离线抽取阶段**：先将真实一手文献/指南原文通过 AI 抽取为结构化 `MethodologyCard` JSON，并过 Schema 校验与人工审核后入库。
  2. **在线推理阶段**：用户提问时，先经“口语→专业术语映射”，再检索命中的 `MethodologyCard` + `CatProfile`，强制要求多模态模型**仅基于检索卡片与上传媒体事实作答**，并原样透传引用来源（DOI/PMID/证据等级）。
- **收益**：彻底消灭“虚假文献引用”、输出结构 100% 稳定、支持离线确定性单测与零成本 Demo 回退。

### ADR-03：案例视频佐证架构 —— 白名单专业源 + 时间戳切片索引（不搬运原片）
- **背景**：直接下载搬运 B 站/YouTube 视频存在显著版权风险与存储带宽成本；全自制视频冷启动成本过高。
- **决策**：建立 `VideoProofClip` 元数据索引库：
  - 仅保存经过审核的**白名单创作者/合规视频 URL、BV 号、起止时间戳（`start_sec`–`end_sec`）、对应的方法论步骤标签、科学合规要点与审核状态**。
  - 在 App 端展示“关键观看点 + 科学核验清单”，支持合规 WebView 嵌播或一键跳转 B 站 App 精准时间点观看（`bilibili://video/...` / `https://www.bilibili.com/video/BV...?t=...`）。
  - **演进路径**：MVP 跑通后，逐步补充 Top 30 高频动作自制 15 秒微示范，以及用户打卡审核通过的 UGC 成功案例视频。

### ADR-04：多模态模型适配层 —— 双模式可切换设计
- **决策**：抽象统一的 `MultimodalAdvisor` 接口，支持两种运行模式：
  1. **Live Multimodal LLM 模式（生产 / 真机验证）**：默认适配 **Gemini Multimodal API**（原生支持视频文件/抽帧 + 音频 + 图片 + 文本联合理解，非常适合分析用户拍摄的 10–30 秒训猫视频与小猫肢体语言），同时兼容 OpenAI-compatible 视觉接口；通过环境变量 `.env` 注入 `GEMINI_API_KEY` 或 `OPENAI_API_KEY`。
  2. **Grounded Deterministic 模式（无 Key 零配置离线运行）**：当未配置外部 API Key 或离线回归测试时，仍完整运行真实的**安全分诊、术语映射、一手文献检索、个性化参数拼装、视频切片匹配与实操检核反馈**，确保 Demo 随时开箱可跑、可验证核心逻辑。

---

## 3. 核心端到端数据流

### 3.1 提问与四段式解答流程（`/api/v1/ask`）
1. **输入接收**：接收 `cat_profile_id`、`question_text`、可选 `voice_transcript`、可选 `media`（图片/视频元数据或文件流）。
2. **Step 1 · 安全红旗与福利前置校验**：
   - 匹配急诊红旗规则（尿闭、呼吸困难、毒物误食等）→ 命中则直接返回 `triage_level: "EMERGENCY"` 红色就医卡片，阻断居家教程输出。
   - 检测体罚/厌恶刺激倾向（“打它/喷水/关黑屋”）→ 标记 `welfare_correction_needed: true`，在回答中置顶科学纠偏说明。
3. **Step 2 · 口语到专业术语翻译**：
   - 例如：“教小猫坐下握手 + 拿冻干扑手” → 扩展英文/专业检索词 `["operant conditioning", "clicker training", "positive reinforcement", "target training", "impulse control", "luring", "shaping"]`。
4. **Step 3 · 循证卡片检索与个体化重排**：
   - 检索 `MethodologyCard`（结合关键词/BM25/未来向量检索），结合 `CatProfile`（如 `life_stage == "kitten"`、`primary_motivator == "food"`）与证据等级（Level A > B > C）打分排序。
5. **Step 4 · 案例视频切片精准匹配**：
   - 基于命中的 `card_id` 和步骤标签，从 `VideoProofClip` 检索对应的白名单案例视频及精准时间段。
6. **Step 5 · 四段式结构化合成**：
   - 若配置了多模态 LLM API：将媒体 + 猫咪档案 + 命中的循证卡片原文作为 Grounding Context，要求严格输出 JSON Schema 格式的四段式回答。
   - 若为离线模式：基于命中的循证卡片与猫咪参数，确定性装配四段式结构化响应，并清晰标注当前运行模式（`live_llm` / `grounded_local`）。

### 3.2 实操练习视频复盘流程（`/api/v1/coach/review`）
1. 用户针对某个训练计划的当前步骤（例如 `Day 2: 诱饵引导坐下`）上传 10–30 秒练习视频/照片，并可补充简短文字观察（如“给了冻干但它扑手/站起来才吃到”）。
2. 系统读取该步骤的标准动作要点（`coaching_rubric`：标记时机 ≤ 1 秒、诱饵高度略高于鼻尖、观察耳朵/尾巴/瞳孔无紧张信号、单次时长 ≤ 3 分钟）。
3. 多模态模型（或离线诊断规则引擎）逐项评估，输出：
   - 做得好的地方（强化用户信心）
   - 最关键的 1–2 个实操偏差与精确修正方法
   - 是否建议进入下一天步骤（`ready_for_next_step: true/false`）

---

## 4. REST API 契约（阶段 2 Demo 与阶段 3 iOS MVP 共享）

> 阶段 2 Demo 后端将直接实现以下接口；阶段 3 iOS App 直接复用同一套 API 契约，避免推倒重来。

| Method & Path | 用途 | 核心请求字段 | 核心响应字段 |
| --- | --- | --- | --- |
| `GET /api/v1/health` | 服务与模型模式探测 | - | `status`, `ai_mode`, `cards_count`, `videos_count` |
| `GET /api/v1/cats` | 获取猫咪档案列表 | - | `cats[]` (`CatProfile`) |
| `POST /api/v1/cats` | 创建/更新猫咪档案 | `name`, `age_months`, `motivators`, `temperament` | `cat` (`CatProfile`) |
| `POST /api/v1/ask` | 多模态科学提问（核心） | `cat_id`, `query`, `input_mode`, `media_info`, `media_base64?` | `ConsultationResponse`（含 `pipeline_trace`、四段式内容、证据列表、案例视频） |
| `POST /api/v1/coach/review` | 实操视频/练习复盘纠偏 | `cat_id`, `card_id`, `day_number`, `observation_text`, `media_info?`, `media_base64?` | `CoachFeedback`（亮点、偏差纠偏、情绪信号评估、是否进阶） |
| `POST /api/v1/knowledge/extract` | 一手文献→方法论卡片抽取 | `raw_text`, `source_meta` | `extracted_card` (`MethodologyCard`), `validation_report` |
| `GET /api/v1/knowledge/cards` | 查看所有已入库循证卡片 | `topic?` | `cards[]` |
| `POST /api/v1/plans/checkin` | 记录训练计划打卡进度 | `cat_id`, `card_id`, `day_number`, `status`, `notes` | `plan_progress` |

---

## 5. 目录结构规划（全周期演进）

```text
catcat/
├── README.md
├── docs/                          # 阶段 1：产品与技术原始设计文档（已完成）
│   ├── 01-PRD.md
│   ├── 02-ARCHITECTURE.md
│   ├── 03-KNOWLEDGE-SCHEMA.md
│   └── 04-DEMO-AND-MVP-PLAN.md
├── data/                          # 阶段 2 起：一手原文、结构化知识卡片、视频索引与 Schema
│   ├── schemas/                   # 正式 JSON Schema 校验文件
│   ├── raw_sources/               # 真实一手文献/指南英文摘录（带 DOI/PMID）
│   ├── knowledge_cards/           # 抽取并审核后的结构化方法论卡片
│   └── video_index/               # 白名单案例视频切片索引
├── backend/                       # 阶段 2 起：循证问答、文献抽取、复盘纠偏与 API 服务
│   ├── app/                       # 核心引擎（triage, query_mapper, rag, extractor, coach, llm_adapter, server）
│   └── tests/                     # 自动化回归测试（覆盖 5 组核心验收用例）
├── web-demo/                      # 阶段 2：手机端比例可交互演示前端（零构建依赖，即开即用）
└── ios-app/                       # 阶段 3（待 Demo 通过后启动）：React Native + Expo 苹果手机端 MVP
```
