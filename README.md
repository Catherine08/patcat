# CatCat — 科学循证养猫管家（Evidence-Based Feline Care Assistant）

> 用**一手学术/临床循证知识**替代碎片化二手营销号，用**多模态理解（拍照 / 拍视频 / 语音）**消除关键词检索门槛，用**真实成功案例视频与实操纠偏**建立新手养猫的执行信心。

---

## 项目推进阶段

- [x] **阶段 1：产品定位与方案设计文档落地**（见下方 `docs/` 目录，以 `00-PRODUCT-POSITIONING.md` 为最高纲领）
- [x] **阶段 2：小猫训练端到端 Demo 与设计语言验收**（`web-demo/` 已冻结作为视觉基线，后端已按产品定位彻底瘦身）
- [x] **阶段 3：可运行的苹果手机端（iOS）MVP 应用**（`ios-app/`：React Native + Expo TypeScript，100% 遵循 `05-DESIGN-SYSTEM.md`，支持 iPhone Expo Go 扫码直跑）

---

## 新电脑一键双击启动与苹果手机（iPhone）真机运行指南

> 电脑与苹果手机连接**同一个 Wi-Fi**，苹果手机在 App Store 安装免费应用 **Expo Go** 并登录你的 Expo 账号（无需安装 Xcode）。

### 方式 A：双击一键启动（最省事，推荐）
1. 首次拉取代码后，复制 `.env.example` 为 `.env`，填入你的 `EXPO_TOKEN`（在 https://expo.dev/settings/access-tokens 生成）、按需填代理（如 `HTTPS_PROXY=http://127.0.0.1:7897`）和可选的 `GEMINI_API_KEY`。
2. 以后每次启动测试，直接双击仓库根目录脚本即可（自动装依赖 + 自动起后端 18888 + 自动加载代理与 Token + 弹出 Expo 二维码）：
   - **Mac 电脑**：双击 `start_catcat_mac.command`
   - **Windows 电脑**：双击 `start_catcat_win.bat`

### 方式 B：手动命令行启动
```bash
# 0. 拉取代码并安装依赖（仅首次部署执行）
git clone https://github.com/Catherine08/patcat.git
cd patcat
pip3 install -r backend/requirements.txt
cd ios-app && npm install && cd ..

# 1. 终端 1：启动 CatCat 后端服务（默认监听 0.0.0.0:18888 供局域网手机直连）
python3 run_demo.py

# 2. 终端 2：启动 Expo iOS 服务，用苹果手机系统相机扫描终端二维码（在 Expo Go 打开）
cd ios-app
npx expo start
```

### 开启真实多模态看图/看视频（强烈推荐，验证第一消费点 CP-01）
复制 `.env.example` 为 `.env`，填入 `GEMINI_API_KEY`（推荐，原生支持 30 秒小猫实拍视频与配料表照片）或 `OPENAI_API_KEY`，重启 `python3 run_demo.py` 后即可在手机端实测真实拍猫视频手把手纠偏与配料表扫雷。

### 自动化验证
```bash
cd /Users/zhengxin02/Documents/AI-player/catcat
python3 -m unittest discover -s backend/tests -v
cd ios-app && npx tsc --noEmit
```

---

## 核心文档导航（Single Source of Truth）

| 文档 | 内容摘要 | 作用 |
| --- | --- | --- |
| [docs/00-PRODUCT-POSITIONING.md](docs/00-PRODUCT-POSITIONING.md) | **一阶段最高纲领**：产品定位、6 大核心消费点（痛点/边界/优先级）、反过度设计守则与 Demo 审计 | 战略北极星（一切开发不可偏离） |
| [docs/01-PRD.md](docs/01-PRD.md) | 产品需求文档、核心用户旅程、医疗安全与动物福利红线 | 产品需求基线 |
| [docs/02-ARCHITECTURE.md](docs/02-ARCHITECTURE.md) | 系统分层架构、4 项核心技术决策（ADR）、多模态与 RAG 数据流、REST API 契约、iOS 端选型 | 研发架构与接口契约 |
| [docs/03-KNOWLEDGE-SCHEMA.md](docs/03-KNOWLEDGE-SCHEMA.md) | 证据分级标准、5 大核心 JSON Schema、口语→术语映射规范、首批已核验一手文献与视频白名单、抽取质量门禁 | 知识库与数据管线规范 |
| [docs/04-DEMO-AND-MVP-PLAN.md](docs/04-DEMO-AND-MVP-PLAN.md) | 阶段 2 Demo 范围与 5 组验收测试、阶段 3 苹果手机端 MVP 优先开发路线与页面蓝图 | 迭代路线与验收清单 |
| [docs/05-DESIGN-SYSTEM.md](docs/05-DESIGN-SYSTEM.md) | **强制遵守**：暖萌活泼 × 科学权威 UI 设计语言、Design Tokens、反文字墙规则与 iOS 映射 | 视觉与交互强制规范 |
| [docs/IDEA-BOX.md](docs/IDEA-BOX.md) | **功能灵感记录箱**：随手暂存突发产品点子与趣味脑洞（附优先级与定位边界备忘） | 灵感停车场（不打断主线） |

---

## 本地环境基线（已探测）

- **OS**: macOS
- **Python**: `3.14.3`（已含 `httpx`、`jsonschema`、`PyYAML` 及标准库）
- **Node / npm**: `v26.0.0` / `11.12.1`
- **Xcode**: 本机当前未安装完整 `Xcode.app`（仅安装 Command Line Tools）→ 因此阶段 3 优先采用 **Expo (React Native) + iPhone Expo Go 真机直跑**，无需等待安装 Xcode 即可在苹果手机上实测相机、录像与语音交互。
