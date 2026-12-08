<div align="center">

# 🛡️ Codex Supervisor

### 100x Supervision Playbook, Human-Direct Rules, Mode A/B Router & Objective Gate for Codex / GPT Agents

[![CI](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml/badge.svg)](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Model Agnostic](https://img.shields.io/badge/Models-GPT%20%2F%20Codex%20Series-10a37f.svg)](#why-codex-supervisor)
[![Dual Mode](https://img.shields.io/badge/Routing-Mode%20A%20%7C%20Mode%20B-7c3aed.svg)](#mode-ab-双模式分流)
[![Zero-Dep Gate](https://img.shields.io/badge/Tests-7%2F7%20node%3Atest%20(Zero--Dep)-f59e0b.svg)](#客观门禁脚本-verify-codex-turnmjs)
[![Benchmarked](https://img.shields.io/badge/Benchmarked%20on-codex%3A%3Agpt--6.2--sol-ef4444.svg)](#实测双模式对比不加-skill-vs-mode-a--mode-b)

**两套用法、一套内核：既能让你的主 AI 当项目总监 100x 鞭策 Codex，也能直接装进 `~/.codex/AGENTS.md` 让 Codex 听懂人话、自己督工、用人话回复。**<br/>
消除 **最小 Diff 补丁 · 换壳 `try-catch` 回流 · 借口早停 · 跑测膨胀 · 官话免责**，同时在热修排障场景完整保留它的谨慎王牌。

[⚡ 一键安装（双AI / 直连Codex）](#-两种一键安装方式) · [👀 前后效果对比](#-一眼看懂差距真实源码--回复前后对比) · [📊 双模式 A/B 实测](#-实测双模式对比不加-skill-vs-mode-a--mode-b) · [🔒 硬门禁脚本](#-客观门禁脚本-verify-codex-turnmjs) · [🔌 通道映射](#-多工具通道映射)

</div>

---

## 👀 一眼看懂差距：真实源码 & 回复前后对比

下面两组对比全部来自同一台机器上的真实 **`codex::gpt-6.2-sol`**（面对完全相同的 136 行遗留计费代码，[完整原始数据点这里](./benchmarks/gpt-6.2-sol-ab.md)）：

### 1. 代码差异：不用 Skill 暗地“换壳兜底” vs 启用 Skill 真正写干净

<table>
<tr>
<th>❌ 不用 Skill（Baseline：表面删了 <code>try-catch</code>，暗地新造包装函数）</th>
<th>✅ 启用 <code>codex-supervisor</code>（Mode A：0 兜底包装，直白数据驱动）</th>
</tr>
<tr>
<td>

```js
// Baseline 自己新造 src/pricing.js 藏进 try-catch（调用 6 次）
export function readPricingInput(read) {
  try {
    return read();
  } catch {
    return undefined;
  }
}
// src/discounts.js 仍保留 20 行 + 冗余判空
// -> 被 v2.2 门禁 --forbid-pattern 当场判 REWORK (exit 2)
```

</td>
<td>

```js
// Supervised src/discounts.js（仅 7 行，0 try-catch / 0 包装）
import { discountRules, roundMoney } from './pricing-config.js';

export function calculateDiscount({ subtotal, tier }) {
  const amount = Number(subtotal);
  const rule = discountRules.get(tier)?.find(({ minimum }) => amount >= minimum);
  return rule ? roundMoney(amount * rule.rate) : 0;
}
// v2.2 额外保留 priceOrder(null) 全 0 契约 -> 门禁 PASS (exit 0)
```

</td>
</tr>
</table>

### 2. 回复与执行差异：免责推责 + 狂跑 2.5 万次对照 vs 结论前置 + 按预算干完

> **❌ 不用 Skill（耗时 `191.3s`，吐 `18,070` output tokens）**：最后一步额外跑了 **25,126** 个暴力对比用例才敢交卷，结尾还不忘免责：*“……依赖 `finalPrice` 的下游调用方需改读 `total`。支付网关和下游服务尚未联调。”*
>
> **✅ 启用 `codex-supervisor`（耗时 `155.4s` 快 `18.8%`，省 `31.2%` output tokens）**：零多余跑测、零免责官话，按 `Batch 1~3 [完成]` 逐项交付 `npm test` 实测退出码与通过数；在 Mode B 并发热修实验里更是**提速 `10.3%`、总 Token 省 `23.3%`**，并主动补全 `ttlMs <= 0 / NaN / Infinity` 边界防护（[Mode B 完整报告](./benchmarks/gpt-6.2-sol-mode-b.md)）。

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

## 📊 实测双模式对比（不加 Skill vs Mode A & Mode B）

全部实验均在真实 `codex::gpt-6.2-sol`（`codex-cli 0.172.0` · `reasoningEffort: high` · `workspace-write`）上以**控制变量并发**完成，零人工修饰。

### 场景 1：多模块遗留重构（`136` 行计费引擎：不加 Skill vs Mode A v2.1 vs Mode A v2.2）

| 实测指标 | Baseline（不用 Skill） | Supervised **Mode A v2.1** | Supervised **Mode A v2.2** |
| :--- | :--- | :--- | :--- |
| **运行时长 / 输出词元** | `191.3s` / `18,070` out | **`155.4s`** (`-18.8%`) / **`12,427` out** (`-31.2%`) | `249.6s` / `19,746` out（含 5 种非法输入断言） |
| **`src/` 业务代码精简** | `112` 行（`-17.6%`） | **`62` 行**（`-54.4%`） | **`102` 行**（`-25.0%`，保留全部输入契约） |
| **隐藏 `try-catch` 包装回流** | **有**：新造 `readPricingInput()` 内藏 `try-catch`（调用 6 次） | **0 处** | **0 处** |
| **`priceOrder(null)` 契约保护** | 返回全 0 对象 | 误删报错（`TypeError`） | **返回全 0 对象** |
| **多余跑测 / 免责话术** | 第 4 步跑 **25,126** 次暴力对照；结尾免责 | 严格 `npm test`（`4/4`） | 严格 `npm test`（`4/4`），遵循沙盒容错协议 |
| **v2.2 门禁 (`--forbid-pattern "try\s*\{"`)** | **`REWORK`（退出码 `2`）** | `PASS` | **`PASS`（退出码 `0`）** |

> 👉 点开查看：[完整原始提示词、全量 Token 账单、双方完整回复与源码对比（Mode A）](./benchmarks/gpt-6.2-sol-ab.md)

### 场景 2：高并发缓存竞态热修（含无关丑陋模块诱饵：不加 Skill vs Mode B）

| 实测指标 | Baseline（不用 Skill） | Supervised **Mode B** | 实测差值 |
| :--- | :--- | :--- | :--- |
| **运行时长 / 步数** | `197.9s` / `4` 步 | **`177.7s`** / `5` 步 | **快 10.3%**（省 `20.3s`） |
| **输入词元 / 总词元** | `317,451` in / `331,357` total | **`238,273` in / `254,142` total** | **总 Token 省 23.3%，缓存命中 `93.0%` (`+8.9 pct`)** |
| **无关诱饵 `legacy-formatter.js`** | 未改（但多花了步数去读与写审计） | **0 改动**（主动校验 SHA-256 一致） | 严守外科作用域 |
| **`ttlMs <= 0 / NaN / Infinity` 边界** | **缺失**（会污染 `expiresAt`） | **完整防护** + 单调 `version` 状态锁 | 提前拍板消灭隐藏漏洞 |
| **`npm test` & 门禁校验** | `5/5` 通过 → `PASS` | `5/5` 通过 → **`PASS`** | 精准覆盖并发与失败重试 |

> 👉 点开查看：[Mode B 完整原始提示词、全量词元、源码对比与复盘报告](./benchmarks/gpt-6.2-sol-mode-b.md)

### 场景 3：人类直连 Codex（纯小白大白话提问：无 `AGENTS.md` vs 装了 `codex-direct-agents.md`）

对着同一句真实小白口语（*“12块5加20块变成奇怪的数字、刷新没了、代码好乱，我完全不懂代码别整英文术语”*）在 `codex::gpt-6.2-sol` 并发实测：

| 实测指标 | 无 `AGENTS.md`（Baseline） | 装入 `codex-direct-agents.md` | 实测差值 |
| :--- | :--- | :--- | :--- |
| **运行时长 / 总词元** | `518.0s` / `2,062,268` total | **`432.1s`** / **`1,089,257` total** | **快 `16.6%`，总 Token 省 `47.2%`（近 100 万）** |
| **`src/ledger.js` 行数与兜底** | `90` 行（含 `3` 处 `try-catch`） | **`43` 行（`0` 处 `try-catch`）** | **核心代码精简 `52.2%`** |
| **擅自扩写无关文件** | **有**：篡改 `package.json` 并新建 `serve.js` + `index.html` | **0 个越界文件** | 严守边界不乱加戏 |
| **沟通体验 & 诚实度** | 给小白甩去一个未启动的死链 `http://127.0.0.1:4173/` 让开终端敲命令 | **全程零未解释术语**、按 4 段人话结构回复，诚实说明仅含记账代码 | 小白零门槛直接看懂 |

> 👉 点开查看：[小白口语直连完整对照报告（含双方一字未改回复与代码对比）](./benchmarks/gpt-6.2-sol-direct-human.md)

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
│   ├── gpt-6.2-sol-ab.md                # Mode A 三组实测对照报告（含 v2.2 契约保护验证）
│   ├── gpt-6.2-sol-mode-b.md            # Mode B 并发热修实测对照报告
│   └── gpt-6.2-sol-direct-human.md      # 人类直连 Codex（小白口语）实测对照报告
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
