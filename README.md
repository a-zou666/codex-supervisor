# Codex Supervisor（Codex 外部子智能体 100x 督工手册 v2）

> **100x Supervision Playbook, Objective Gate & Global Rules for OpenAI Codex / Codex CLI / GPT Coding Subagents** — eliminate minimal-diff patches, over-defensive code, early exits, test bloat, and long-horizon attention drift across **Antigravity, Claude Code, Cursor, MCP, `GEMINI.md`, `CLAUDE.md`, and `AGENTS.md`**.

一套**与具体模型名无关**的 Agent 调度 Skill + 客观门禁脚本 + 全局规则组合：只要主 Agent 通过任何 Codex 通道（Antigravity `agy-powertools_external`、OpenAI `codex exec` / `codex exec resume`、Claude Code / Cursor / 自定义 MCP）向外派活，就会自动按“项目总监 + 监工”角色驱动 Codex，把产出稳定拉满。

**English Overview:** This v2 repository pairs a compact global rule trigger, a multi-tool `SKILL.md` playbook (with **Mode A Refactor vs. Mode B Surgical Debug/Audit** routing and batch granularity guardrails), and a zero-dependency Node gate script (`scripts/verify-codex-turn.mjs`) to enforce full-scope delivery, test-budget compliance, and automated rework/circuit-breaking loops—regardless of which GPT / Codex model runs underneath.

---

## v2 核心升级亮点

1. **Mode A / Mode B 极简模式分流**：不再一刀切压制谨慎长处——功能实现/大块重构走 **Mode A**（全火力反制最小 Diff、测试预算锁、大改授权）；线上热修/并发 Bug 排查/只读安全审计走 **Mode B**（放行最小精准 Diff 与回归测试王牌）。
2. **Batch 粒度护栏**：明确单 Batch 收敛到可独立编译/验证的小粒度，史诗级大工程由主 Agent 主动拆成多轮干净会话串行推进，避免 Codex 在“偷懒早停”与“强行烂尾”间二选一。
3. **客观半脚本硬门禁（`scripts/verify-codex-turn.mjs`，v2.1 已加固三大边界）**：零依赖 Node 脚本，优先通过 `--touched-files` 精准隔离本轮改动（避免工作区旧改动蒙混过关）、支持 `--read-only` 拦截只读审计误改代码、跑指定验收命令核对退出码，并在校验失败且 `rounds >= max-rounds` 时立即熔断（`FRESH_SESSION_REQUIRED`），省下一轮无效 Token（最后一轮修绿则直接放行）。
4. **多工具通道映射表**：把动作抽象为 `RUN` / `RESUME` / `ATTACH_IMAGE` / `ASK`，直接映射 Antigravity、OpenAI Codex CLI、Claude Code、Cursor 与自定义 MCP，开箱即抄。

---

## 实测 A/B 对比（`codex::gpt-6.2-sol`：不用 Skill vs 启用 `codex-supervisor`）

在**完全一致的两份遗留 Node.js 计费引擎**（起始 4 模块 `src/` 共 `136` 行 + 4 条基线单测）上，以 `codex-cli 0.172.0` + `codex::gpt-6.2-sol`（`reasoningEffort: high`）并发实测：

| 实测指标 | Baseline（不用 Skill，普通提示词） | Supervised（启用 `codex-supervisor` Mode A） | 实测变化 |
| :--- | :--- | :--- | :--- |
| **运行时长 / 步数** | `191.3s` (`191,308 ms`) / `4` 步 | **`155.4s`** (`155,353 ms`) / `5` 步 | **快 18.8%**（省 `35.95s`） |
| **输出词元 (`outputTokens`)** | `18,070` tokens | **`12,427` tokens** | **省 31.2% 输出 Token** |
| **峰值上下文 / 缓存命中率** | `47,297` (`10.0%`) / `93.9%` | **`40,230` (`8.5%`) / `95.9%`** | **上下文省 14.9%，命中率 `+2.0 pct`** |
| **`src/` 精简后总行数** | `112` 行（原 `136` 行，`-17.6%`） | **`62` 行**（原 `136` 行，`-54.4%`） | **代码再精简 44.6%**（核心函数仅 7~15 行） |
| **隐藏 `try-catch` 包装回流** | **有**：表面删了 `try-catch`，却暗地新造 `readPricingInput()` 把属性读取全包进 `try-catch`（调用 6 次） | **0 处** | **彻底清除换壳防御代码** |
| **冗余 `typeof !== 'object'` 判空** | **4 处**（每个导出函数各留 1 次） | **0 处** | **彻底清除冗余判空** |
| **跑测纪律与免责话术** | 第 4 步多花 `67.2s` 额外跑 `25,126` 个暴力比对用例；结尾仍加“未联调”免责声明 | 严格按预算跑 `npm test`（`4/4` 通过），按 Batch 1~3 `[完成]` 交付 | **消除跑测膨胀与免责推责** |

> 完整实验设计、**双方一字未改的原始提示词（怎么和它说话）**、**完整回复文本**、全量 Token 账单与过程时间线分析见：[benchmarks/gpt-6.2-sol-ab.md](./benchmarks/gpt-6.2-sol-ab.md)。

---

## 仓库结构

```text
codex-supervisor/
├── README.md
├── LICENSE
├── benchmarks/
│   └── gpt-6.2-sol-ab.md                # codex::gpt-6.2-sol 真实 A/B 控制变量实测报告
├── rules/
│   └── global-rule-snippet.md           # 追加到全局规则文件中的触发条款
├── scripts/
│   └── verify-codex-turn.mjs            # 零依赖客观门禁校验脚本（改动分布/测试占比/命令退出码/轮次熔断）
└── skills/
    └── codex-supervisor/
        └── SKILL.md                     # 完整督工手册 v2（Mode A/B、通道映射表、发令模板、打回话术）
```

---

## 给 AI 的一键安装提示词（直接复制发给你的 AI 助手）

```text
请帮我安装并启用 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 里的 Codex 督工体系 v2：
1. 拉取该仓库，把 skills/codex-supervisor/SKILL.md 和 scripts/verify-codex-turn.mjs 安装到我当前工具对应的用户级全局 Skills 目录（例如 ~/.agents/skills/codex-supervisor/SKILL.md 与 ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs）。
2. 读取仓库里的 rules/global-rule-snippet.md，把其中的「## 外部子智能体（Codex）督工规范」整段追加到我当前 AI 工具的全局规则文件末尾（例如 Antigravity 的 ~/.gemini/GEMINI.md 或 Claude Code 的 ~/.claude/CLAUDE.md；严禁覆盖我原有规则），并把片段里的 SKILL.md 路径替换成第 1 步实际落盘的完整路径。
3. 如果我本机调用 Codex 的不是 agy-powertools_external（例如直接用 codex exec / MCP / 其他子智能体命令），请按 SKILL.md 第 1 节的「多工具通道映射表」适配成我当前环境实际使用的 Codex 通道，同时保留 Mode A/B 分流、粒度护栏、测试预算锁、verify-codex-turn.mjs 门禁校验和打回返工闭环机制。
4. 安装完成后，向我列出修改的文件路径和实际生效内容。
```

---

## 门禁脚本快速用法（可选 / 推荐）

```bash
# Mode A：传 --touched-files 只校验本轮改动，要求主线代码 >= 1、测试占比 <= 50%、命令退出码 0
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode A --touched-files "src/app.ts,src/app.test.ts" --cmd "npm run build" --session sess-123 --max-rounds 3

# Mode B（热修/排障）：放行最小 Diff 与测试占比，重点校验指定命令与轮次熔断
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode B --touched-files "src/fix.ts,src/fix.test.ts" --cmd "npm test -- hotfix.test.ts" --session sess-456 --max-rounds 3

# Mode B（纯只读审计）：加 --read-only，只要手痒改了任何文件直接拦截 REWORK
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode B --read-only --touched-files "" --session sess-audit
```

### 真实输出样例（`PASS` / `REWORK` / `FRESH_SESSION_REQUIRED`）

**1. `PASS`（退出码 `0`，门禁全绿放行）**

```json
{
  "verdict": "PASS",
  "mode": "A",
  "readOnly": false,
  "cwd": "/path/to/repo",
  "session": {
    "sessionId": "v21-pass",
    "rounds": 1,
    "maxRounds": 3,
    "status": "OK"
  },
  "changes": {
    "source": "touched-files",
    "gitAvailable": true,
    "totalChanged": 2,
    "codeFiles": [
      "src/app.ts"
    ],
    "testFiles": [
      "src/app.test.ts"
    ],
    "testRatio": 0.5,
    "maxTestRatio": 0.5,
    "minCodeFiles": 1
  },
  "acceptance": {
    "command": "node -e \"console.log('build ok')\"",
    "exitCode": 0,
    "passed": true,
    "stdoutTail": "build ok",
    "stderrTail": ""
  },
  "reasons": []
}
```

**2. `REWORK`（退出码 `2`，Mode A 只改了测试文件未改主线，拦截打回）**

```json
{
  "verdict": "REWORK",
  "mode": "A",
  "readOnly": false,
  "cwd": "/path/to/repo",
  "session": {
    "sessionId": "v21-rework",
    "rounds": 1,
    "maxRounds": 2,
    "status": "OK"
  },
  "changes": {
    "source": "touched-files",
    "gitAvailable": true,
    "totalChanged": 2,
    "codeFiles": [],
    "testFiles": [
      "src/a.test.ts",
      "src/b.test.ts"
    ],
    "testRatio": 1,
    "maxTestRatio": 0.5,
    "minCodeFiles": 1
  },
  "acceptance": null,
  "reasons": [
    "Non-test file count 0 < min-code-files 1 (Mode A).",
    "Test file ratio 1 (2/2) exceeds max-test-ratio 0.5."
  ]
}
```

**3. `FRESH_SESSION_REQUIRED`（退出码 `3`，达到 `--max-rounds` 且仍未过关，立刻熔断换新会话）**

```json
{
  "verdict": "FRESH_SESSION_REQUIRED",
  "mode": "A",
  "readOnly": false,
  "cwd": "/path/to/repo",
  "session": {
    "sessionId": "v21-rework",
    "rounds": 2,
    "maxRounds": 2,
    "status": "CIRCUIT_BREAKER_OPEN"
  },
  "changes": {
    "source": "touched-files",
    "gitAvailable": true,
    "totalChanged": 2,
    "codeFiles": [],
    "testFiles": [
      "src/a.test.ts",
      "src/b.test.ts"
    ],
    "testRatio": 1,
    "maxTestRatio": 0.5,
    "minCodeFiles": 1
  },
  "acceptance": null,
  "reasons": [
    "Non-test file count 0 < min-code-files 1 (Mode A).",
    "Test file ratio 1 (2/2) exceeds max-test-ratio 0.5.",
    "Session \"v21-rework\" failed on round 2 (>= max-rounds 2); start a fresh session."
  ]
}
```

---

## 手动安装步骤

1. **安装 Skill 与门禁脚本**：将 `skills/codex-supervisor/SKILL.md` 与 `scripts/verify-codex-turn.mjs` 复制到你的全局 Skills 目录（例如 `~/.agents/skills/codex-supervisor/`）。
2. **接入全局规则**：打开 [rules/global-rule-snippet.md](./rules/global-rule-snippet.md)，将其中的 `## 外部子智能体（Codex）督工规范` 片段追加到你的全局规则文件（如 `~/.gemini/GEMINI.md`）末尾，并按你机器上的实际路径调整引用路径。
3. **完成**：之后每次开启新会话调 Codex 干活时，主 Agent 会自动分流 Mode A/B、按模板发令并执行门禁校验与返工闭环。

---

## 适用环境 / Compatible With

- **AI 编程助手 / Orchestrators**：Antigravity (`GEMINI.md`)、Claude Code (`CLAUDE.md`)、Cursor (`cursor-rules`)、Windsurf、Copilot / 自定义 Multi-Agent 框架
- **Codex 调度通道**：`agy-powertools_external` (`external_worker_run` / `external_ask`)、OpenAI `codex` CLI (`codex exec` / `codex exec resume`)、自定义 MCP Server 与 `AGENTS.md` 工作流
- **适用模型**：所有强单点深度、高防御、保守型编码模型（如 Codex / GPT 系列及各类外部编码子智能体）

## 关键词 / Keywords

Codex 督工 · Codex 提示词 · Codex 返工闭环 · GPT 防早停 · 最小 Diff · 过度防御编程 · 测试预算锁 · Agent Skills · `codex-supervisor` · `openai-codex` · `codex-cli` · `codex-exec-resume` · `subagent` · `multi-agent` · `AGENTS.md` · `GEMINI.md` · `CLAUDE.md` · `mcp` · `prompt-engineering`
