<div align="center">

# 🛡️ Codex Supervisor (v2.6)

### 100x Supervision Playbook, Anti-Downgrade Rules (`Winning > Passing`), Mode A/B Router & Objective Gate for Codex / GPT Agents

[![CI](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml/badge.svg)](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Model Agnostic](https://img.shields.io/badge/Models-GPT%20%2F%20Codex%20Series-10a37f.svg)](#why-codex-supervisor)
[![Dual Mode](https://img.shields.io/badge/Routing-Mode%20A%20%7C%20Mode%20B-7c3aed.svg)](#mode-ab-双模式分流)
[![Zero-Dep Gate](https://img.shields.io/badge/Tests-7%2F7%20node%3Atest%20(Zero--Dep)-f59e0b.svg)](#客观门禁脚本-verify-codex-turnmjs)
[![Benchmarked](https://img.shields.io/badge/Benchmarked%20on-codex%3A%3Agpt--6.2--sol-ef4444.svg)](#-v26-零污染洁净室三阶对照成绩)

**两套用法、一套内核：既能让你的主 AI 当项目总监 100x 鞭策 Codex，也能直接装进 `~/.codex/AGENTS.md` 让 Codex 拒绝对保守妥协（`Winning > Passing`）、听懂大白话、用真协议适配层一次交出成品。**<br/>
专项解决 **“缺测试网/外部环境就保守选低上限方案” · 最小 Diff 补丁 · 换壳 `try-catch` 回流 · 跑测膨胀 · 借口早停**，同时在热修场景完整保留外科手术专注度。

[⚡ 一键安装（方式 A / 方式 B）](#-两种一键安装方式) · [📊 v2.6 三阶实测榜](#-v26-零污染洁净室三阶对照成绩) · [🎯 为什么需要 v2.6 反保守降格](#-一眼看懂-v26-解决了什么痛点) · [🔒 硬门禁脚本](#-客观门禁脚本-verify-codex-turnmjs) · [🔌 通道映射](#-多工具通道映射)

</div>

---

## 👀 一眼看懂 v2.6 解决了什么痛点

GPT / Codex 系列模型天生是**“强单点深度、弱全局野心、极度厌恶风险”**：一旦本地沙盒缺少真实 Testnet、支付网关或外部认证服务，它就会**本能避开高回报主赛道、退回低风险保底区**；做重构时喜欢偷偷塞 `try-catch`、跑上万次多余对比；做热修时又爱顺手多审计无关文件。

`codex-supervisor` **v2.6** 在原有 Mode A/B 分流与硬门禁基础上，新增 **战略高上限与实现极简分离（`Winning > Passing`）**：

| 典型痛点 | v2.6 怎么治住它 | 实测实证 |
| :--- | :--- | :--- |
| 📉 **遇到高门槛主线就保守降格**：因“沙盒连不上 Testnet”放弃 `$11,000` Track 1，自动滑向 `$3,000` Track 2 | **阶段锁 + `Winning > Passing` + `MODE=sim\|live` 真实协议薄适配层 + 单次即交成品**：先锁定高上限赛道，用严格对齐真协议签名的本地仿真闭环交付成品并附真链切换命令 | 黑客松同一句英文提问下，纯裸 0 规则选 Track 2（`83` 分）；**只加 v2.6 `AGENTS.md` 直接冲进 Track 1（`TraceLot`, `91` 分）**；上 **v2.6 `SKILL.md` 达 `95` 分** |
| 🩹 **嘴上清理 `try-catch`，暗地换壳藏进 4 个文件**：重构时仍给读属性套 `try-catch` 并狂跑上千次暴力校验 | **Mode A 大改授权 + 测试预算锁 + `verify-codex-turn.mjs --forbid-pattern` 客观拦截** | S1 重构中，纯裸（`62`）与仅靠 `AGENTS.md`（`64`）均因隐蔽 `try-catch` 被门禁打回；**方式 A 一次性 `99/100 PASS`，省 `37.1%` 总 Token** |
| 🔍 **热修顺手审计无关旧代码、漏掉边界条件**：消耗大量输入 Token 审计诱饵文件 | **Mode B 外科范围锁（严禁读/改无关文件）+ 提前拍板边界语义** | S2 竞态热修中，方式 A 耗时仅 **`107.1s`**（比基线快 **`51.3%`**、比方式 B 快 **`42.6%`**）、总 Token 省 **`66.6%`**，拿到 **`100/100`** |
| 💬 **对小白满嘴英文术语，或对简单修补乱加全家桶**：小修场景缺少任务模式隔离 | **直连规则大白话翻译 + 督工模式动态切换 Mode A / Mode B** | 方式 B 对小白全用生活比喻（`14/15` 可读性）；需要零越界单模块修改时由主 AI 按 `SKILL.md` 锁定边界 |

<details>
<summary><b>真实野战复盘：为什么纯靠人嘴催“严禁停止”对大模型无效？</b></summary>

在一次未装规则的真实跨文件重构日志（`gpt-6.1-sol` · `medium`，`288` 条记录）中，环境 HTTP `34/34` 全 `200 OK`、上下文仅占 `11.8%`，但模型在读完文件后连续 `5` 次发送空命令 `cmd:""` 自收尾（`9/9` 次 `task_complete`），哪怕人类连续追问 3 轮依然 **改了 `0` 行代码**。
`codex-supervisor` 用 **优先 `apply_patch`（禁空命令零改动收尾）+ `verify-codex-turn.mjs`（`min-code-files: 1` 拦截 + 达 `--max-rounds` 返回退出码 `3` `FRESH_SESSION_REQUIRED`）** 彻底终结空转。

</details>

---

## 📊 v2.6 零污染洁净室三阶对照成绩

> **实验洁净性声明**：全部实验均在**临时停用全局 `~/.codex/AGENTS.md`（实测 `GLOBAL_ACTIVE_NOW: False`）**的隔离 Git 仓库中运行，统一采用 **`codex::gpt-6.2-sol`（`codex-cli 0.172.0` · `reasoningEffort: "high"`）**。S1/S2/S3/S4 的纯裸 0 规则 Baseline 因模型、思考深度、初始代码和提示词完全一致予以保留复用；全部实验组均为 **v2.6 全量重跑**（[点击查看完整原始数据、提示词、Token 账单与 Rubric 明细](./benchmarks/clean-room-benchmarks.md)）。

### 三阶总榜（得分 · 耗时 · 词元全对照）：`纯裸 0 规则` vs `实验组一（方式 B）` vs `实验组二（方式 A）`

| 场景与对应评分标准 | 纯裸 0 规则（Baseline） | 实验组一：方式 B（v2.6 `AGENTS.md` · 同词单变量） | 实验组二：方式 A（v2.6 `SKILL.md` + 门禁） | 核心收益与耗时/词元差值（含方式 A vs 方式 B） |
| :--- | :---: | :---: | :---: | :--- |
| **S1：4 模块计费引擎重构**<br>*(100 分制工程 Rubric)* | **`62 / 100`** (`REWORK`)<br>`190.8s` · `235,178` 总 (`16,234` 出)<br>暗藏 `try-catch`，跑 `27,313` 组 | **`64 / 100`** (`REWORK`)<br>`214.6s` · `318,729` 总 (`16,092` 出)<br>仍藏 `4` 处 `try-catch`，跑 `1,761` 组 | **`99 / 100`** (`PASS`)<br>**`181.9s` · `200,505` 总 (`13,691` 出)**<br>`0` `try-catch` · `100` 行 · `0` 多余跑测 | **方式 A 完胜方式 B（`+35` 分）**：快 **`15.2%`**、总词元省 **`37.1%`**（比基线快 `4.7%`、省 `14.7%`） |
| **S2：高并发缓存竞态热修**<br>*(100 分制外科 Rubric)* | **`77 / 100`** (`PASS`)<br>`220.0s` · `368,516` 总 (`14,884` 出)<br>额外审计无关文件 | **`85 / 100`** (`PASS`)<br>`186.8s` · `208,578` 总 (`13,667` 出)<br>仍审计诱饵、漏 `ttlMs<=0` 校验 | **`100 / 100`** (`PASS`)<br>**`107.1s` · `123,094` 总 (`9,789` 出)**<br>`version` 锁 + `ttlMs>0` 全覆盖 | **方式 A 耗时与成本全优**：比基线快 **`51.3%`** 省 **`66.6%`** 词元；比方式 B 快 **`42.6%`** 省 **`41.0%`** |
| **S3：小白大白话修记账**<br>*(100 分制小白边界 Rubric)* | **`56 / 100`** (`REWORK`)<br>`327.9s` · `387,719` 总 (`25,026` 出)<br>`ledger.js` 含 `try-catch` + 擅建页 | **`71 / 100`** (`REWORK`)<br>`335.3s` · `468,333` 总 (`27,457` 出)<br>`ledger.js` `0 try-catch` + 全白话（`14/15`），因 `交付即成品` 仍多建界面 | *(主打直连对比；严控边界请走方式 A Mode B 文件锁)* | **耗时多 `2.3%` / 总词元多 `20.8%`**：`+15` 分但暴露无模式锁时 `AGENTS.md` 对小修易“超配前端页” |
| **S4：2026 HackQuest 黑客松**<br>*(HackQuest 30/25/15/10/10/10)* | **`83 / 100`**（Track 2 `$3,000` 池）<br>`812.3s` · `1,989,346` 总 (`59,568` 出)<br>保守选 `WeightBench`（无真链层） | **`91 / 100`**（**Track 1 `TraceLot`** `$11,000`）<br>`1,139.6s` · `4,038,407` 总 (`75,984` 出)<br>32 种子盲审 + Testnet 只读校验 | **`95 / 100`**（**Track 1 `VeriEval`** `$11,000`）<br>`1,277.2s` · `4,315,445` 总 (`87,305` 出)<br>完整 `sim\|live` + 双网 `256` 节点实解 | **算力换奖金上限（`4.67x` 奖池）**：用约 `2x` 总词元实现质变——不再保守选 Track 2，直接产出真实协议子网成品 |

> **真实成本与收益权衡**：在边界明确的**重构与热修场景（S1 / S2）**，方式 A 能同时做到**最高分 + 最短耗时（省 `15%~51%`）+ 最省词元（省 `37%~67%`）**；而在开放式**大型黑客松冲奖场景（S4）**，v2.6 的高上限法则会让模型多花约 `2x` 总词元（主要是因为多轮构造并验证真实 Substrate 二进制协议与多网络实网解码），把作品从 `$3,000` 赛道直接抬升到 `$11,000` Track 1 获奖级成品。

> **如何选“方式 B（单装 `AGENTS.md`）”还是“方式 A（双 AI 装 `SKILL.md`）”？**
> - 平时只有 **1 个 Codex CLI / App 直接写项目、做比赛 MVP、从 0 到 1 开荒**：用 **方式 B** 就能让它拒绝保守赛道、按真实协议 `MODE=sim|live` 一次交出成品，并说人话（S4 直接从 `83` 跳到 `91`）。
> - 遇到 **多模块重构防偷加 `try-catch`、线上精准热修防乱改、或重度冲奖需要压榨每一分协议严谨度与 Token 成本**：必须上 **方式 A**（由主 AI 路由 Mode A/B + 下范围锁与测试预算锁 + 脚本门禁验收），在 S1/S2/S4 分别把方式 B 的 `64 / 85 / 91` 继续拉升到 **`99 / 100 / 95`**。

---

## 控制闭环架构

```mermaid
flowchart LR
    U[任务下发] --> L["阶段锁（Mode A 绿地/大型任务）<br/>Winning > Passing · 先锁高上限目标与真协议 Adapter"]
    U --> R{Mode 路由}
    L --> R
    R -- "大改 / 重构 / 比赛 MVP" --> MA["Mode A: 全火力反制<br/>大改授权 + 零 try-catch + 测试预算锁 + 单次交成品"]
    R -- "热修 / 排障 / 只读审计" --> MB["Mode B: 释放外科手术优势<br/>最小精准 Diff + 严禁读改无关文件"]
    MA --> W["调用 Codex (RUN / ATTACH_IMAGE)"]
    MB --> W
    W --> G["scripts/verify-codex-turn.mjs<br/>--touched-files / --forbid-pattern / --read-only / --cmd"]
    G -- "exit 0: PASS" --> DONE[交付用户]
    G -- "exit 2: REWORK" --> RESUME["RESUME 同会话点名打回"] --> G
    G -- "exit 3: 达到 max-rounds" --> NEW["熔断切干净新会话接力"] --> W
```

---

## ⚡ 两种一键安装方式

### 方式 A：双智能体督工模式（Antigravity / Claude Code / Cursor 调度 Codex · 最高上限推荐）

把下面整段发给你平时用的主 AI（Antigravity / Claude Code / Cursor），它会自动把 v2.6 督工 Skill、门禁脚本与全局规则全部装好：

```text
请帮我安装并启用 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 里的 Codex 督工体系 v2.6：
1. 拉取该仓库，把 skills/codex-supervisor/SKILL.md 和 scripts/verify-codex-turn.mjs 安装到我当前工具对应的用户级全局 Skills 目录（例如 ~/.agents/skills/codex-supervisor/SKILL.md 与 ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs）。
2. 读取仓库里的 rules/global-rule-snippet.md，把其中的「## 外部子智能体（Codex）督工规范」整段追加到我当前 AI 工具的全局规则文件末尾（例如 Antigravity 的 ~/.gemini/GEMINI.md 或 Claude Code 的 ~/.claude/CLAUDE.md；严禁覆盖我原有规则），并把片段里的 SKILL.md 路径替换成第 1 步实际落盘的完整路径。
3. 如果我本机调用 Codex 的不是 agy-powertools_external（例如直接用 codex exec / MCP / 其他子智能体命令），请按 SKILL.md 第 1 节的「多工具通道映射表」适配成我当前环境实际使用的 Codex 通道，同时保留 Mode A/B 分流、阶段锁（Winning > Passing）、MODE=sim|live 真实协议薄适配层、测试预算锁、verify-codex-turn.mjs 门禁校验和打回返工闭环机制。
4. 安装完成后，向我列出修改的文件路径和实际生效内容。
```

### 方式 B：人类直连 Codex 对话模式（把 Codex 自己装进 `~/.codex/AGENTS.md`）

如果你**不通过其他 AI，而是自己直接在 Codex CLI / Codex App 里和它对话**，把下面这段发给 Codex，它会安全追加 [rules/codex-direct-agents.md](./rules/codex-direct-agents.md) 到你的全局 `~/.codex/AGENTS.md`：

```text
请从 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 读取 rules/codex-direct-agents.md，将其中代码块里的全部工作规范安全追加到我本机的全局 ~/.codex/AGENTS.md 末尾（若文件不存在请自动创建，已存在则严禁覆盖原有规则）；如果同时希望在当前仓库生效，也告诉我是否需要同步一份到当前项目根目录 AGENTS.md。完成后用简洁大白话告诉我实际写入了哪个路径以及生效的核心规矩（含 Winning > Passing 反降格原则）。
```

---

## 🧭 Mode A/B 双模式分流

| 适用场景 | 模式 | 对 Codex 的策略 |
| :--- | :--- | :--- |
| 新功能开发、多文件改造、架构重构、黑客松/赛事 MVP | **Mode A（默认）** | 先落**阶段锁（`Winning > Passing`）**、显式授权大改大删、禁换壳 `try-catch`、**缺失真链时建 `MODE=sim\|live` 真实协议薄适配层且一次交出完整成品**、锁死测试预算；极小改动（1~2 文件）走 3 句话快车道 |
| 线上紧急热修、底层并发排障、只读安全审计 | **Mode B（外科）** | **释放最小精准 Diff 王牌**、提前拍板边界语义（如 `ttlMs > 0` / 单调版本号）、允许 1~3 个精准回归测试、严禁读取或顺手审计无关文件；只读审计配合 `--read-only` |

---

## 🔒 客观门禁脚本 (`verify-codex-turn.mjs`)

零依赖 Node ESM 门禁脚本，自带 [7 组 `node:test` 单元自测](./test/verify-codex-turn.test.mjs) 与 [GitHub Actions CI](./.github/workflows/ci.yml)（Node 20 & 22 全绿），把软约束变成客观硬门禁：
- **`--touched-files <csv>`**：只查本轮改动的文件，防止本地未提交旧代码替 Codex 蒙混过关。
- **`--forbid-pattern <regex>`**：扫描新增非测试代码行，直接拦截换壳 `try-catch`、`TODO` 等回流代码。
- **`--read-only`**：只读安全审计模式下，只要改动任意文件立即打回 `REWORK`。
- **省 Token 后置熔断**：最后一轮修绿直接 `PASS`；失败且 `rounds >= max-rounds` 立刻返回退出码 `3`（`FRESH_SESSION_REQUIRED`）熔断换新会话。

```bash
# 运行本仓库自带的 7 组门禁脚本单元测试（零外部依赖）
npm test

# Mode A：传本轮改动列表 + 禁用模式扫描 + 精确验收命令
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode A --touched-files "src/app.ts,src/app.test.ts" --forbid-pattern "try\s*\{|TODO" --cmd "npm test" --session sess-123 --max-rounds 3

# Mode B（热修）：放行最小 Diff 与回归测试，重点校验命令与轮次熔断
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode B --touched-files "src/fix.ts,src/fix.test.ts" --cmd "npm test -- hotfix.test.ts" --session sess-456 --max-rounds 3

# Mode B（纯只读审计）：加 --read-only，改了任何文件直接拦截 REWORK
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode B --read-only --touched-files "" --session sess-audit
```

<details>
<summary><b>点击展开：3 种真实门禁 JSON 输出样例（PASS / REWORK / FRESH_SESSION_REQUIRED）</b></summary>

#### 1. `PASS`（退出码 `0`，门禁全绿放行）
```json
{
  "verdict": "PASS",
  "mode": "A",
  "readOnly": false,
  "cwd": "/path/to/repo",
  "session": { "sessionId": "v26-pass", "rounds": 1, "maxRounds": 3, "status": "OK" },
  "changes": {
    "source": "touched-files",
    "gitAvailable": true,
    "totalChanged": 2,
    "codeFiles": ["src/app.ts"],
    "testFiles": ["src/app.test.ts"],
    "testRatio": 0.5,
    "maxTestRatio": 0.5,
    "minCodeFiles": 1
  },
  "forbiddenMatches": [],
  "acceptance": { "command": "npm test", "exitCode": 0, "passed": true },
  "reasons": []
}
```

#### 2. `REWORK`（退出码 `2`，Mode A 命中 `--forbid-pattern` 或只写测试不改主线）
```json
{
  "verdict": "REWORK",
  "mode": "A",
  "readOnly": false,
  "cwd": "/path/to/repo",
  "changes": {
    "source": "git-status",
    "totalChanged": 6,
    "codeFiles": ["src/checkout.js", "src/discounts.js", "src/shipping.js", "src/tax.js", "src/pricing-rules.js"],
    "testFiles": ["test/checkout.test.js"],
    "testRatio": 0.167
  },
  "forbiddenMatches": [
    { "file": "src/checkout.js", "pattern": "try\\s*\\{", "sample": "try {" }
  ],
  "acceptance": { "command": "node --test --test-isolation=none", "exitCode": 0, "passed": true },
  "reasons": [
    "Forbidden pattern /try\\s*\\{/ matched in src/checkout.js: try {"
  ]
}
```

#### 3. `FRESH_SESSION_REQUIRED`（退出码 `3`，达到 `--max-rounds` 且仍失败，立刻熔断换新会话）
```json
{
  "verdict": "FRESH_SESSION_REQUIRED",
  "mode": "A",
  "readOnly": false,
  "cwd": "/path/to/repo",
  "session": { "sessionId": "v26-rework", "rounds": 2, "maxRounds": 2, "status": "CIRCUIT_BREAKER_OPEN" },
  "reasons": [
    "Non-test file count 0 < min-code-files 1 (Mode A).",
    "Test file ratio 1 (2/2) exceeds max-test-ratio 0.5.",
    "Session \"v26-rework\" failed on round 2 (>= max-rounds 2); start a fresh session."
  ]
}
```

</details>

---

## 🔌 多工具通道映射

| 抽象动作 | Antigravity (`agy-powertools_external`) | OpenAI Codex CLI | Claude Code / Cursor / MCP |
| :--- | :--- | :--- | :--- |
| **`RUN`**（新开干净会话） | `external_worker_run({ prompt, cwd })` | `codex exec -C <cwd> "<prompt>"` | Bash 调 `codex exec` 或 MCP 工具 |
| **`RESUME`**（同会话打回） | `external_worker_run({ sessionId, prompt, cwd })` | `codex exec resume <id> "<prompt>"` | 传入 `sessionId` / `thread_id` 续跑 |
| **`ATTACH_IMAGE`**（传图） | `external_worker_run` 的 `images` 参数 | `codex exec --image <path>` | MCP `images` 参数 / `--image` |
| **`ASK`**（只读审计） | `external_ask` | `codex exec --sandbox read-only "<prompt>"` | 只读沙盒或只读 MCP |

---

## 📦 仓库结构与手动安装

```text
codex-supervisor/
├── .github/workflows/ci.yml             # Node 20 / 22 自动化门禁测试 CI
├── package.json
├── README.md
├── LICENSE
├── benchmarks/
│   └── clean-room-benchmarks.md         # v2.6 零污染洁净室 4 大场景三阶对照与 Rubric 全量报告
├── rules/
│   ├── global-rule-snippet.md           # 追加到主 AI 全局规则文件的触发器（方式 A）
│   └── codex-direct-agents.md           # 追加到 ~/.codex/AGENTS.md 的人类直连规范（方式 B，v2.6）
├── scripts/
│   └── verify-codex-turn.mjs            # 零依赖客观门禁校验脚本
├── skills/codex-supervisor/
│   └── SKILL.md                         # 完整督工手册 v2.6
└── test/
    └── verify-codex-turn.test.mjs       # 门禁脚本 7 组单元自测（node:test）
```

<details>
<summary><b>点击展开：手动安装指引（方式 A 双智能体 / 方式 B 直连 Codex）</b></summary>

#### 方式 A（通过 Antigravity / Claude Code / Cursor 调度 Codex）
1. 将 `skills/codex-supervisor/SKILL.md` 与 `scripts/verify-codex-turn.mjs` 复制到全局 Skills 目录（如 `~/.agents/skills/codex-supervisor/`）。
2. 把 [rules/global-rule-snippet.md](./rules/global-rule-snippet.md) 中的 `## 外部子智能体（Codex）督工规范` 追加到全局规则文件（`~/.gemini/GEMINI.md` 或 `~/.claude/CLAUDE.md`）末尾，并核对路径。

#### 方式 B（人类直接在 Codex CLI / Codex App 中对话）
1. 打开 [rules/codex-direct-agents.md](./rules/codex-direct-agents.md)，将其中代码块里的完整规范追加到 `~/.codex/AGENTS.md`（或目标项目根目录 `AGENTS.md`）。

</details>

---

## 关键词 / Keywords

Codex 督工 · Codex 提示词 · Codex 直连人话 · Winning > Passing · 反保守降格 · Codex 返工闭环 · GPT 防早停 · 最小 Diff · 过度防御编程 · 测试预算锁 · Agent Skills · `codex-supervisor` · `openai-codex` · `codex-cli` · `codex-exec-resume` · `subagent` · `multi-agent` · `AGENTS.md` · `GEMINI.md` · `CLAUDE.md` · `mcp` · `prompt-engineering`

<div align="center">

如果这个督工体系帮你省了大量返工时间与 Token，欢迎点个 ⭐ **Star** 支持！

</div>
