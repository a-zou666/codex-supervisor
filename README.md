# Codex Supervisor（Codex 外部子智能体 100x 督工手册）

> **100x Supervision Playbook & Global Rules for OpenAI Codex / Codex CLI / GPT Coding Subagents** — eliminate minimal-diff patches, over-defensive code, early exits, test bloat, and long-horizon attention drift across **Antigravity, Claude Code, Cursor, MCP, `GEMINI.md`, `CLAUDE.md`, and `AGENTS.md`**.

一套**与具体模型名无关**的 Agent 调度 Skill + 全局规则组合：只要主 Agent 通过 Codex 通道（如 `agy-powertools_external` 的 `external_worker_run` / `external_ask`、OpenAI Codex CLI `codex exec` / `codex exec resume`，或其他 MCP 子智能体包装器）向外派活，就会自动按“项目总监 + 监工”角色驱动 Codex，把产出稳定拉满。

**English Overview:** This repository pairs a compact global rule trigger with a reusable `SKILL.md` supervision playbook so your orchestrator agent enforces full-scope refactoring, strict batch delivery, a test-budget lock, and an automated `codex exec resume` rework loop—regardless of which GPT / Codex model runs underneath.

---

## 它解决什么问题？

GPT / Codex 系列模型通常具备“**强单点深度、弱全局野心、极度厌恶风险**”的工程气质：
- **最小 Diff / 微创补丁**：遇到耦合旧代码，宁可在边缘加 `if` 绕过，不敢大改大删重构。
- **过度防御编程**：热衷堆叠无关的 `try-catch`、多层判空与冗余兜底。
- **强响应式 & 借口早停**：遇到模糊点就列 A/B 选项把决策推回给你，或以“未连实机/范围太大先修一处”早停交卷。
- **沉迷写/跑大量测试**：花大量步数写低价值防御测试或反复跑全量无关套件，拖延主线。
- **长会话注意力分散**：返工轮次一多、上下文一长，容易忘规则或原地打转。

本仓库用 **两层机制** 反制以上问题：
1. **全局规则短触发器**（[rules/global-rule-snippet.md](./rules/global-rule-snippet.md)）：每次新会话自动生效，绑定在“Codex 调用入口”而非某个模型名。
2. **完整督工手册 Skill**（[skills/codex-supervisor/SKILL.md](./skills/codex-supervisor/SKILL.md)）：包含主从分工、五大反制清单、6 段式标准发令模板、**现场核查与 `sessionId` 自动打回返工闭环**、2~3 轮熔断切新会话策略，以及常见偷懒借口反制话术表。

---

## 仓库结构

```text
codex-supervisor/
├── README.md
├── LICENSE
├── rules/
│   └── global-rule-snippet.md     # 追加到全局规则文件中的触发条款
└── skills/
    └── codex-supervisor/
        └── SKILL.md               # 完整督工手册 Skill
```

---

## 给 AI 的一键安装提示词（直接复制发给你的 AI 助手）

```text
请帮我安装并使用 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 里的 Codex 督工体系：
1. 拉取该仓库，把 skills/codex-supervisor/SKILL.md 安装到我本机对应的用户级 Skill 目录（如 ~/.agents/skills/codex-supervisor/SKILL.md；若目录不同，安装到当前工具识别的全局 skills 目录）。
2. 读取仓库里的 rules/global-rule-snippet.md，将规范段落安全地追加到我当前使用的 AI 全局规则文件末尾（例如 Antigravity 的 ~/.gemini/GEMINI.md 或 Claude Code 的 ~/.claude/CLAUDE.md；不要覆盖我原有规则），并把里面的 Skill 路径替换成第 1 步实际落盘的绝对路径。
3. 完成后给我回读确认已写入的路径与内容。
```

---

## 手动安装步骤

1. **安装 Skill**：将 `skills/codex-supervisor/SKILL.md` 复制到你的全局 Skills 目录（例如 `~/.agents/skills/codex-supervisor/SKILL.md`）。
2. **接入全局规则**：打开 [rules/global-rule-snippet.md](./rules/global-rule-snippet.md)，将其中的 `## 外部子智能体（Codex）督工规范` 片段追加到你的全局规则文件（如 `~/.gemini/GEMINI.md`）末尾，并按你机器上的实际路径调整 `SKILL.md` 引用路径。
3. **完成**：之后每次开启新会话调 Codex 干活时，主 Agent 会自动读手册、按 6 段式模板发令并执行返工闭环。

---

## 适用环境 / Compatible With

- **AI 编程助手 / Orchestrators**：Antigravity (`GEMINI.md`)、Claude Code (`CLAUDE.md`)、Cursor (`cursor-rules`)、Windsurf、Copilot / 自定义 Multi-Agent 框架
- **Codex 调度通道**：`agy-powertools_external` (`external_worker_run` / `external_ask`)、OpenAI `codex` CLI (`codex exec` / `codex exec resume`)、自定义 MCP Server 与 `AGENTS.md` 工作流
- **适用模型**：所有强单点深度、高防御、保守型编码模型（如 Codex / GPT 系列及各类外部编码子智能体）

## 关键词 / Keywords

Codex 督工 · Codex 提示词 · Codex 返工闭环 · GPT 防早停 · 最小 Diff · 过度防御编程 · 测试预算锁 · Agent Skills · `codex-supervisor` · `openai-codex` · `codex-cli` · `codex-exec-resume` · `subagent` · `multi-agent` · `AGENTS.md` · `GEMINI.md` · `CLAUDE.md` · `mcp` · `prompt-engineering`
