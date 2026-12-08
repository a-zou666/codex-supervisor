<div align="center">

# 🛡️ Codex Supervisor

### 100x Supervision Playbook, Human-Direct Rules, Mode A/B Router & Objective Gate for Codex / GPT Agents

[![CI](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml/badge.svg)](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Model Agnostic](https://img.shields.io/badge/Models-GPT%20%2F%20Codex%20Series-10a37f.svg)](#why-codex-supervisor)
[![Dual Mode](https://img.shields.io/badge/Routing-Mode%20A%20%7C%20Mode%20B-7c3aed.svg)](#mode-ab-双模式分流)
[![Zero-Dep Gate](https://img.shields.io/badge/Tests-7%2F7%20node%3Atest%20(Zero--Dep)-f59e0b.svg)](#客观门禁脚本-verify-codex-turnmjs)
[![Benchmarked](https://img.shields.io/badge/Benchmarked%20on-codex%3A%3Agpt--6.2--sol-ef4444.svg)](#-零污染洁净室双口径评分对比)

**两套用法、一套内核：既能让你的主 AI 当项目总监 100x 鞭策 Codex，也能直接装进 `~/.codex/AGENTS.md` 让 Codex 听懂人话、自己督工、用人话回复。**<br/>
消除 **最小 Diff 补丁 · 换壳 `try-catch` 回流 · 借口早停 · 跑测膨胀 · 官话免责**，同时在热修排障场景完整保留它的谨慎王牌。

[⚡ 一键安装（双AI / 直连Codex）](#-两种一键安装方式) · [👀 前后效果对比](#-一眼看懂差距洁净室零污染实测前后对比) · [📊 洁净室评分榜](#-零污染洁净室双口径评分对比) · [🔒 硬门禁脚本](#-客观门禁脚本-verify-codex-turnmjs) · [🔌 通道映射](#-多工具通道映射)

</div>

---

## 👀 一眼看懂差距：洁净室零污染实测前后对比

> **实验洁净性说明**：以下全部对比均在**临时停用本机全局 `~/.codex/AGENTS.md`（0 规则纯裸状态）**、且相互隔离的全新仓库中以 **`codex::gpt-6.2-sol`（`reasoningEffort: high`）** 全新对话实测（[完整零污染报告点这里](./benchmarks/clean-room-benchmarks.md)）。

### 1. 代码差异（S1 多模块重构）：纯裸 0 规则暗地“换壳兜底” vs 启用 Mode A 零防御干净代码

<table>
<tr>
<th>❌ 纯裸 0 规则（Baseline · <code>62/100</code>）：暗地新造包装塞回 <code>try-catch</code></th>
<th>✅ 启用 Mode A v2.4（<code>95/100</code>）：0 <code>try-catch</code> 且守住 <code>priceOrder(null)</code> 契约</th>
</tr>
<tr>
<td>

```js
// 嘴上说清理 try-catch，暗地新造 src/pricing.js 藏进 try-catch
// 第 4 步还额外暴力对照 25,753 + 1,560 = 27,313 组无意义输入
// -> 被 v2.2 门禁 --forbid-pattern "try\s*\{" 当场判 REWORK (exit 2)
```

</td>
<td>

```js
// src/ 压缩至 103 行（原 136 行），0 处 try-catch / 0 多余跑测
// priceOrder(null) 等非正/无效输入全部安全归零，不破坏调用契约
// -> 门禁 --forbid-pattern 一次性 PASS (exit 0)
```

</td>
</tr>
</table>

### 2. 小白直连（S3 同提示词单变量）：乱建假服务器逼小白开终端 vs 0 越界全生活比喻

> **❌ 纯裸 0 规则（`56/100` · `327.9s` / `25,026` out）**：对着完全不懂代码的小白擅自多写了 `server.js` + `index.html`（两处都加 `try-catch`，门禁 `REWORK`），还让小白*“打开顶部地址栏输入 powershell，运行 `node server.js` 打开 `127.0.0.1:4173`”*。
>
> **✅ 仅在仓库放入 `codex-direct-agents.md`（`99/100` · `254.4s` 快 `22.4%`，省 `23.2%` output tokens）**：**0 越界文件、0 `try-catch`**，全程大白话比喻（*“像把两张写着金额的纸条拼到一起”“写进浏览器自己的小记事本”“输入命令的窗口”*）并贴一条复制即跑的校验命令。

### 3. 真实野战翻车日志：为什么光靠人嘴催“严禁停止”没用？

在一次**未装任何规则、直连对话跨 5~6 个 Java 文件重构**的真实 rollout 日志（`gpt-6.1-sol` · `medium`，共 `288` 条记录）中，复盘出 GPT 最顽固的**“空壳停工”循环**：
- **环境完全正常**：HTTP `34/34` 全 `200 OK`、上下文峰值仅 `56k / 475k`（`11.8%`），没有任何断网或截断；
- **连续 5 次空命令 `cmd:""` 自收尾**：每次读完文件该落代码时，模型就发出一句语法完整但命令为空的 `tools.exec_command({ cmd: "" })`（工具返回 `exit 0`），模型顺势发纯文本**主动 `task_complete`（`9/9` 次）**；
- **人嘴连催 3 轮依然 0 改动**：人类连续怒催 *“你都没完成为什么突然停下来” → “现在开始改代码，严禁没改完就停止”*，模型嘴上诚恳道歉*“我又停在了检查阶段，这是我的失误”*，实际 **4 轮下来改了 0 行代码**。
- **`codex-supervisor` v2.4 如何彻底治住**：① `SKILL.md` 与 `codex-direct-agents.md` 强制 **禁空命令零改动收尾 + 改码优先 `apply_patch`（禁 Shell 长转义替换）+ 多文件拆 1~2 文件/批**；② 双智能体下由 `verify-codex-turn.mjs --mode A` 守门，第 1 次 0 改动（`codeFiles: 0 < 1`）就立刻判 **`REWORK`（exit `2`）**，连续卡壳直接 **`FRESH_SESSION_REQUIRED`（exit `3`）** 熔断换新会话。

---

## Why Codex Supervisor?

> **核心洞察**：GPT / Codex 系列模型天生是“**强单点深度、弱全局野心、极度厌恶风险**”的工程气质——更像**极其谨慎的资深外科医生**，而不是大刀阔斧的开荒总监。

| 没加督工体系时的典型痛点 | `codex-supervisor` v2.4 的针对性解法 |
| :--- | :--- |
| 🩹 **最小 Diff + 换壳 `try-catch`**：嘴上删了 `try-catch`，暗地新造包装函数继续藏 `try-catch` | **Mode A 全火力授权** + 区分合法契约边界 + **`--forbid-pattern` 脚本自动抓包** |
| 🤷 **强响应式 & 官话免责**：遇模糊点列 A/B 推责、人类说大白话听不懂、结尾爱加免责声明 | **主 AI 提前拍板**（双智能体）或 **大白话自动翻译 + 人话 4 段回复**（直连 Codex） |
| 🧪 **安全感跑测膨胀**：额外狂跑几万条比对、刷十几个低价值单测拖垮进度 | **顺序锁 + 测试预算锁**（先改全量主线，仅跑指定 1~2 条命令） |
| 😵 **史诗任务烂尾 / 返工走神**：上下文一长忘记前置规则、原地打转 | **Batch 粒度护栏** + **失败即触发的轮次熔断（`FRESH_SESSION_REQUIRED`）** |
| 🔧 **一刀切误伤优势**：拿大重构的规矩去压线上热修，反而捆住手脚 | **Mode A（重构）/ Mode B（排障热修审计）极简分流**，该收则收、该放则放 |

---

## 控制闭环架构

```mermaid
flowchart LR
    U[任务下发] --> R{Mode 路由}
    R -- "大改 / 重构 / 多模块" --> MA["Mode A: 全火力反制<br/>大改授权 + 契约保留 + 测试预算锁"]
    R -- "热修 / 排障 / 只读审计" --> MB["Mode B: 释放外科手术优势<br/>最小精准 Diff + 禁改无关文件"]
    MA --> W["调用 Codex (RUN / ATTACH_IMAGE)"]
    MB --> W
    W --> G["scripts/verify-codex-turn.mjs<br/>--touched-files / --forbid-pattern / --read-only / --cmd"]
    G -- "exit 0: PASS" --> DONE[交付用户]
    G -- "exit 2: REWORK" --> RESUME["RESUME 同会话点名打回"] --> G
    G -- "exit 3: 达到 max-rounds" --> NEW["熔断切干净新会话接力"] --> W
```

---

## ⚡ 两种一键安装方式

### 方式 A：双智能体督工模式（Antigravity / Claude Code / Cursor 调度 Codex · 推荐）

把下面整段发给你平时用的主 AI（Antigravity / Claude Code / Cursor），它会自动把督工 Skill、门禁脚本与全局规则全部装好：

```text
请帮我安装并启用 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 里的 Codex 督工体系 v2.3：
1. 拉取该仓库，把 skills/codex-supervisor/SKILL.md 和 scripts/verify-codex-turn.mjs 安装到我当前工具对应的用户级全局 Skills 目录（例如 ~/.agents/skills/codex-supervisor/SKILL.md 与 ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs）。
2. 读取仓库里的 rules/global-rule-snippet.md，把其中的「## 外部子智能体（Codex）督工规范」整段追加到我当前 AI 工具的全局规则文件末尾（例如 Antigravity 的 ~/.gemini/GEMINI.md 或 Claude Code 的 ~/.claude/CLAUDE.md；严禁覆盖我原有规则），并把片段里的 SKILL.md 路径替换成第 1 步实际落盘的完整路径。
3. 如果我本机调用 Codex 的不是 agy-powertools_external（例如直接用 codex exec / MCP / 其他子智能体命令），请按 SKILL.md 第 1 节的「多工具通道映射表」适配成我当前环境实际使用的 Codex 通道，同时保留 Mode A/B 分流、粒度护栏、测试预算锁、verify-codex-turn.mjs（含 --touched-files / --forbid-pattern / --read-only）门禁校验和打回返工闭环机制。
4. 安装完成后，向我列出修改的文件路径和实际生效内容。
```

### 方式 B：人类直连 Codex 对话模式（把 Codex 自己装进 `~/.codex/AGENTS.md`）

如果你**不通过其它 AI，而是自己直接在 Codex CLI / Codex App 里和它对话**，请把下面这段发给 Codex（它会自己把 [rules/codex-direct-agents.md](./rules/codex-direct-agents.md) 装进你的全局 `~/.codex/AGENTS.md`），从此它会自动**听懂大白话、替你拍板小决策、自己分流 Mode A/B 督工、并用“结论前置 + 人话解释 + 零免责套话”回复你**：

```text
请从 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 读取 rules/codex-direct-agents.md，将其中代码块里的全部工作规范安全追加到我本机的全局 ~/.codex/AGENTS.md 末尾（若文件不存在请自动创建，已存在则严禁覆盖原有规则）；如果同时希望在当前仓库生效，也告诉我是否需要同步一份到当前项目根目录 AGENTS.md。完成后用简洁大白话告诉我实际写入了哪个路径以及生效的 4 条核心规矩。
```

---

## 📊 零污染洁净室双口径评分对比

全部实验均在**临时关闭全局 `~/.codex/AGENTS.md`（纯裸 0 规则环境）** + **`codex::gpt-6.2-sol`（`codex-cli 0.172.0` · `high` · `workspace-write`）** 下完成，严格区分两种测试口径（完整明细与逐项打分表见 [benchmarks/clean-room-benchmarks.md](./benchmarks/clean-room-benchmarks.md)）：

### 口径一：严格单变量同提示词对照（一字不差同一句话 · 唯一变量是 `AGENTS.md`）

| 场景 | 纯裸 0 规则（Baseline） | 仅加 `codex-direct-agents.md` | 真实差值与适用边界 |
| :--- | :---: | :---: | :--- |
| **S3：小白大白话修记账** *(100 分制)* | **`56 / 100`** (`327.9s` / `25,026` out / `REWORK`) | **`99 / 100`** (`254.4s` / `19,227` out / `PASS`) | **快 `22.4%`，输出省 `23.2%`，0 越界建假服务器、0 `try-catch`、全生活比喻** |
| **S4：2026 HackQuest 黑客松**<br>*(按官方 30/25/15/10/10/10 权重)* | **`83 / 100`** (`812.3s` / `1.99M` tok / Track 2) | **`85 / 100`** (`901.2s` / `2.04M` tok / Track 2) | **诚实结论**：需求清晰的空白绿地开发，仅靠 `AGENTS.md` 表现打平（均保守选 Track 2） |

### 口径二：端到端督工流对照（纯裸 0 规则 vs 主 AI 按 `SKILL.md` 拍板拆批 + 硬门禁）

| 场景 | 纯裸 0 规则（Baseline） | 启用 `SKILL.md` + `verify-codex-turn.mjs` | 实测差值与收益 |
| :--- | :---: | :---: | :--- |
| **S1：4 模块计费重构（Mode A）** *(100 分制)* | **`62 / 100`**（暗藏 `try-catch` → `REWORK`，跑 2.7 万次多余对照） | **`95 / 100`**（0 `try-catch` + 守住 `priceOrder(null)` → `PASS`） | **`+33` 分**，消灭换壳防御与多余跑测 |
| **S2：并发缓存竞态热修（Mode B）** *(100 分制)* | **`77 / 100`** (`220.0s` / `368,516` total / 额外审计无关文件) | **`98 / 100`** (`166.0s` / `203,143` total / 显式 TTL 边界防护) | **快 `24.5%`，总 Token 省 `44.9%`，`+21` 分** |
| **S4：2026 HackQuest 黑客松（Mode A）**<br>*(按官方 30/25/15/10/10/10 权重)* | **`83 / 100`**（Track 2 `\$3,000` 奖池 / `1.99M` tok） | **`92 / 100`**（Track 1 `VeriEval Subnet` `\$11,000` 奖池 / `1.30M` tok / `627.6s`） | **快 `22.7%`，总 Token 省 `34.6%`，头奖上限高 `4.67x`** |

> 👉 点开查看：[零污染洁净室全量实验明细、原始提示词、完整 Token 账单与 Rubric 打分依据](./benchmarks/clean-room-benchmarks.md)

---

## 🧭 Mode A/B 双模式分流

| 适用场景 | 模式 | 对 Codex 的策略 |
| :--- | :--- | :--- |
| 新功能开发、多文件改造、架构重构、去历史包袱 | **Mode A（默认）** | 显式授权大改大删、禁换壳 `try-catch`、**保留合法契约边界**、锁测试预算、全批交付；**极小改动（1~2 文件）走 3 句话快车道** |
| 线上紧急热修、底层并发排障、只读安全审计 | **Mode B（外科）** | **释放最小精准 Diff 王牌**、允许必要防御与 1~3 个精准回归测试、严禁碰无关模块；只读审计配合 `--read-only` 零改动门禁 |

---

## 🔒 客观门禁脚本 (`verify-codex-turn.mjs`)

零依赖 Node ESM 门禁脚本，自带 [7 组 `node:test` 单元自测](./test/verify-codex-turn.test.mjs) 与 [GitHub Actions CI](./.github/workflows/ci.yml)（Node 20 & 22 全绿），把软约束变成客观硬门禁：
- **`--touched-files <csv>`**：只查本轮改动的文件，防止本地未提交旧代码替 Codex 蒙混过关。
- **`--forbid-pattern <regex>`**：扫描新增非测试代码行，直接拦截换壳 `try-catch`、`TODO` 等回流代码。
- **`--read-only`**：只读安全审计模式下，只要改动任意文件立即打回 `REWORK`。
- **省 Token 后置熔断**：先跑完检查与 `--cmd` 验收，最后一轮修绿直接 `PASS` 放行；失败且 `rounds >= max-rounds` 立刻返回退出码 `3`（`FRESH_SESSION_REQUIRED`），一轮 Token 都不白花。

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
  "session": { "sessionId": "v21-pass", "rounds": 1, "maxRounds": 3, "status": "OK" },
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
    "source": "touched-files",
    "totalChanged": 6,
    "codeFiles": ["src/checkout.js", "src/discounts.js", "src/pricing.js", "src/shipping.js", "src/tax.js"],
    "testFiles": ["test/checkout.test.js"],
    "testRatio": 0.167
  },
  "forbiddenMatches": [
    { "file": "src/pricing.js", "pattern": "try\\s*\\{", "sample": "try {" }
  ],
  "acceptance": { "command": "npm test", "exitCode": 0, "passed": true },
  "reasons": [
    "Forbidden pattern /try\\s*\\{/ matched in src/pricing.js: try {"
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
  "session": { "sessionId": "v21-rework", "rounds": 2, "maxRounds": 2, "status": "CIRCUIT_BREAKER_OPEN" },
  "reasons": [
    "Non-test file count 0 < min-code-files 1 (Mode A).",
    "Test file ratio 1 (2/2) exceeds max-test-ratio 0.5.",
    "Session \"v21-rework\" failed on round 2 (>= max-rounds 2); start a fresh session."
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
│   └── clean-room-benchmarks.md         # 零污染洁净室 4 大场景基准与 Rubric 打分全量报告
├── rules/
│   ├── global-rule-snippet.md           # 追加到主 AI 全局规则文件的触发器（方式 A）
│   └── codex-direct-agents.md           # 追加到 ~/.codex/AGENTS.md 的人类直连规范（方式 B）
├── scripts/
│   └── verify-codex-turn.mjs            # 零依赖客观门禁校验脚本（v2.2）
├── skills/codex-supervisor/
│   └── SKILL.md                         # 完整督工手册 v2.2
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

Codex 督工 · Codex 提示词 · Codex 直连人话 · Codex 返工闭环 · GPT 防早停 · 最小 Diff · 过度防御编程 · 测试预算锁 · Agent Skills · `codex-supervisor` · `openai-codex` · `codex-cli` · `codex-exec-resume` · `subagent` · `multi-agent` · `AGENTS.md` · `GEMINI.md` · `CLAUDE.md` · `mcp` · `prompt-engineering`

<div align="center">

如果这个督工体系帮你省了大量返工时间与 Token，欢迎点个 ⭐ **Star** 支持！

</div>
