<div align="center">

# codex-supervisor

**让 GPT / Codex 正面解决根因，而不是用“看起来稳妥”的防御代码掩盖错误。**

[![CI](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml/badge.svg)](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml)
![Node >=20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)
![Dependencies 0](https://img.shields.io/badge/dependencies-0-blue)
![License MIT](https://img.shields.io/badge/license-MIT-lightgrey)

[核心原则](#核心原则) · [快速上手](#快速上手) · [客观验收脚本](#可选客观验收脚本) · [进阶督工](#可选外部督工-skill) · [项目结构](#项目结构)

</div>

---

## 核心原则

> 它不是“禁止防御代码”的教条清单，也不是要求每个小任务都走复杂流程。先把问题想透、解决好；需要时，再按风险启用工具核对证据。

- **错误要看见、要解释、要解决**：反对掩盖故障的静默 `try-catch` 和无依据补丁；契约与安全边界必需的异常处理照常保留。
- **改动大小由根因决定**：不为了“最小 Diff”把调用链切得支离破碎，也不借机乱改无关文件。
- **先完成目标，再用证据检查**：遇到报错顺着真实调用链推演根因，最终以实际的 `git diff` 与测试退出码为准，不轻信口头汇报。

### 一个例子：吞错假成功 vs 修复根因

<table>
<tr>
<th width="50%">❌ 防御性糊弄（把矛盾藏起来）</th>
<th width="50%">✅ 正面解决根因（理顺契约）</th>
</tr>
<tr>
<td>

```ts
// 下游传了非法状态，顺手吞掉报错
function settleOrder(order: Order) {
  try {
    return calcDiscount(order.tier);
  } catch {
    return 0; // 单测过了，账算错了
  }
}
```

</td>
<td>

```ts
// 暴露非法状态，补齐上游契约与边界校验
function settleOrder(order: Order) {
  if (!isValidTier(order.tier)) {
    throw new Error("Invalid tier");
  }
  return calcDiscount(order.tier);
}
```

</td>
</tr>
</table>

---

## 快速上手

按你的日常习惯选一种就行，**直连规则和外部督工装在不同文件里，按工具分装完全不冲突**：

| 你的使用习惯 | 怎么装 |
| :--- | :--- |
| **1. 只直连 Codex** | 把 [`rules/codex-direct-agents.md`](rules/codex-direct-agents.md) 代码围栏内正文追加到 `~/.codex/AGENTS.md`（或项目 `AGENTS.md`） |
| **2. 只用别的主控跑 Codex** | 把 `skills/codex-supervisor/` 装到 `~/.agents/skills/codex-supervisor/`，并把 [`rules/global-rule-snippet.md`](rules/global-rule-snippet.md) 追加到该主控的全局规则文件 |
| **3. 两种都会用（推荐混用）** | **按工具分开装**：Codex 装方式 1，别的主控（Antigravity / Claude Code / Cursor / Qoder / Grok 等）装方式 2，各生效各的 |

> 唯一红线：**不要把 `rules/global-rule-snippet.md` 写进 `~/.codex/AGENTS.md`**。如果你偶尔想让 Codex 自己控另一个 Codex，只装好 `~/.agents/skills/codex-supervisor/`，需要时口头让它启用即可。

---
## 可选客观验收脚本

[`scripts/verify-codex-turn.mjs`](scripts/verify-codex-turn.mjs) 是零依赖 Node.js 脚本。它检查工作区改动、可选的禁止项和验收命令；提供 `--session` 时，还能在连续失败达到阈值后提示重开会话。它只能证明配置的检查项和命令结果，不能单独证明设计正确。

```bash
node scripts/verify-codex-turn.mjs \
  --cwd /path/to/repo \
  --session task-001 \
  --cmd "npm test"
```

| 退出码 | 含义 | 后续动作 |
| :---: | :--- | :--- |
| `0` | **PASS**：配置的检查项和命令通过 | 结合需求与代码审查确认交付 |
| `2` | **REWORK**：检查未通过，尚未达到失败轮数上限 | 查看 JSON 中的原因并修复 |
| `3` | **FRESH_SESSION_REQUIRED**：失败轮数达到上限 | 整理现场并在干净会话继续 |

<details>
<summary>展开查看完整 CLI 参数（按风险按需启用）</summary>

| 参数 | 说明 |
| :--- | :--- |
| `--cwd <path>` | 目标仓库目录，默认当前目录 |
| `--session <id>` | 会话 ID，用于记录连续失败轮数 |
| `--mode <A\|B>` | 兼容用的门禁档位：A 检查实现改动，B 放宽为排障/审计检查；不代表协作流程 |
| `--read-only` | 只读审计模式；工作区有改动则失败 |
| `--touched-files <list>` | 指定本轮改动文件 CSV；传空字符串表示无改动 |
| `--forbid-pattern <regex>` | 扫描新增代码行，可重复传入 |
| `--cmd <command>` | 可选；由脚本执行并检查退出码的验收命令 |
| `--max-test-ratio <0..1>` | `A` 检查档下测试文件占改动文件比例上限 |
| `--min-code-files <n>` | `A` 检查档下至少需要改动的非测试文件数 |
| `--max-rounds <n>` | 连续失败达到此值时返回退出码 3，默认 3 |
| `--reset-session <id>` | 清除指定会话失败计数并退出 |
| `--help` | 显示帮助 |

脚本不支持 `--repo`、`--test-cmd`、`--max-files` 或 `--max-lines`。完整参数以 `--help` 输出为准。

</details>

---

## 可选外部督工 Skill

当主控 AI 需要把复杂任务委派给 Codex，并按需核验交付时，加载 [`skills/codex-supervisor/SKILL.md`](skills/codex-supervisor/SKILL.md) 即可。具体的任务分流、范围约束和多轮优化方法都收在 Skill 内；简单任务直接使用核心规则即可。

## AI 一键安装 / 更新 / 卸载

直接把下面对应的提示词发给你的 AI 助手即可（支持 Antigravity、Claude Code、Codex、Cursor、Qoder、Grok 等任意支持本地文件的客户端）。

### 安装

```text
请从 https://github.com/a-zou666/codex-supervisor 安装 codex-supervisor：
1. 先问我选择哪一种：
   - 方式 1（只装 Codex 直连）：只取 rules/codex-direct-agents.md 代码围栏内的正文，追加到 ~/.codex/AGENTS.md（或当前项目根目录 AGENTS.md）。
   - 方式 2（只装外部督工）：将 skills/codex-supervisor/ 复制到 ~/.agents/skills/codex-supervisor/，将 scripts/verify-codex-turn.mjs 复制到 ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs，并只取 rules/global-rule-snippet.md 代码围栏内正文追加到当前主控 AI 的全局规则文件（例如 Antigravity 为 ~/.gemini/GEMINI.md，Claude Code 为 ~/.claude/CLAUDE.md；Cursor、Qoder、Grok 等其他工具请先确认其实际生效的全局或项目规则文件路径再写入）。
   - 方式 3（两者都要，按工具分开装）：同时完成方式 1 和方式 2，但各自写入对应文件，互不混写。
2. 严禁将 rules/global-rule-snippet.md 写入 ~/.codex/AGENTS.md（若当前主控本身就是 Codex，仅安装 ~/.agents/skills/codex-supervisor/，不要把督工触发规则写入 ~/.codex/AGENTS.md）。
3. 保留目标文件原有内容，用 <!-- codex-supervisor:start --> 和 <!-- codex-supervisor:end --> 包裹新增段落；若已存在该标记，原位替换不重复追加。
4. 你自身严禁在目标目录创建 .bak、.backup、.old、时间戳副本或备份目录；宿主客户端自带的撤销/快照目录不要去碰。完成后汇报实际写入路径。
```

### 更新

```text
请把本地已安装的 codex-supervisor 更新到 https://github.com/a-zou666/codex-supervisor 最新版本：
1. 检查本机实际已安装的组件（~/.codex/AGENTS.md、项目 AGENTS.md、~/.agents/skills/codex-supervisor/ 以及当前和常用主控客户端的全局规则文件），只更新已存在的部分，不要擅自安装未启用过的方式。
2. 规则文件只原位替换 <!-- codex-supervisor:start --> 到 <!-- codex-supervisor:end --> 之间的区块（保留其他配置）；Skill 目录直接原位覆盖更新，并将仓库 scripts/verify-codex-turn.mjs 覆盖复制到 ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs（仅当该 Skill 目录已安装时）。
3. 你自身严禁创建任何 .bak、.backup、.old 或时间戳备份；宿主客户端自带的撤销/快照目录不要去碰。完成后汇报实际更新路径。
```

### 卸载

```text
请卸载本机的 codex-supervisor：
1. 若存在 ~/.agents/skills/codex-supervisor/，直接删除该目录；不删除本地克隆的来源仓库。
2. 检查 ~/.codex/AGENTS.md、当前项目 AGENTS.md 以及当前和常用主控客户端的全局规则文件（如 Antigravity、Claude Code、Cursor、Qoder、Grok 等），仅移除 <!-- codex-supervisor:start --> 到 <!-- codex-supervisor:end --> 区块（或旧版 codex-supervisor 专属段落），保留用户其他配置。
3. 你自身严禁创建任何 .bak、.backup、.old 或时间戳备份，也不要去碰宿主客户端自带的撤销/快照目录。完成后列出清理路径并确认无残留。
```

---
## 项目结构

```text
codex-supervisor/
├── rules/     # Codex 直连规则与主控触发片段
├── scripts/   # 零依赖客观验收与连续失败熔断脚本
└── skills/    # 外部委派与验收的进阶手册
```
