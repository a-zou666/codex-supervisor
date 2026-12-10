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

按你的使用方式选一档即可，**直连规则与外部督工无需同时安装**：

| 你想怎么用 | 适合场景 | 怎么接入 |
| :--- | :--- | :--- |
| **1. 只用核心规则** | 人类直连 Codex CLI / Desktop 写代码 | 复制 [`rules/codex-direct-agents.md`](rules/codex-direct-agents.md) 到 `~/.codex/AGENTS.md` 或项目根目录 |
| **2. 加上客观验收脚本** | 核心模块改动，需要独立核对 `git diff` 与测试 | 在每轮结束后按需运行 [`scripts/verify-codex-turn.mjs`](scripts/verify-codex-turn.mjs) |
| **3. 启用外部督工 Skill** | 用 Claude Code / Cursor / Antigravity 编排 Codex | 安装 [`skills/codex-supervisor/SKILL.md`](skills/codex-supervisor/SKILL.md) 并追加 [`rules/global-rule-snippet.md`](rules/global-rule-snippet.md) |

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

## 安装、更新与卸载

不想手动复制文件？把下面对应的提示词发给 Claude Code、Cursor、Antigravity 或 Codex CLI。安装方式二选一；更新只处理已经安装的部分。

### 安装

```text
请从 https://github.com/a-zou666/codex-supervisor 安装 codex-supervisor。

先询问我选择哪一种安装方式，不要同时安装：
1. Codex 直连规则：读取 rules/codex-direct-agents.md，只取代码围栏内的规则正文，追加到 ~/.codex/AGENTS.md，或当前项目根目录的 AGENTS.md。
2. 外部督工 Skill：将 skills/codex-supervisor/ 安装到 ~/.agents/skills/codex-supervisor/，并把 rules/global-rule-snippet.md 中的规则正文追加到当前主控 AI 的全局规则文件。Antigravity 使用 ~/.gemini/GEMINI.md；Claude Code 使用 ~/.claude/CLAUDE.md；其他客户端先确认其实际规则文件位置。

保留目标文件的所有原有内容。新增规则必须放进 <!-- codex-supervisor:start --> 和 <!-- codex-supervisor:end --> 标记之间；若标记已存在，就原位替换区块，不重复追加。不得覆盖整个规则文件。

严禁创建备份文件或备份目录，包括 .bak、.backup、.old、带时间戳的副本和临时备份目录。直接原地修改。完成后只汇报实际写入的路径和选择的安装方式。
```

### 更新

```text
请把本机已安装的 codex-supervisor 更新到 https://github.com/a-zou666/codex-supervisor 的最新版本。

先检查已安装的部分，只更新已经存在的组件，不要擅自启用另一种安装方式：
- ~/.codex/AGENTS.md 或当前项目 AGENTS.md 中的 Codex 直连规则区块
- ~/.agents/skills/codex-supervisor/ 中的 Skill 文件
- ~/.gemini/GEMINI.md、~/.claude/CLAUDE.md 或其他主控 AI 全局规则文件中的触发区块
- 其他项目中单独复制安装的 scripts/verify-codex-turn.mjs

规则文件只替换 <!-- codex-supervisor:start --> 与 <!-- codex-supervisor:end --> 之间的内容，并保留文件其他部分。若旧版没有标记，只能在能明确识别 codex-supervisor 原有段落时替换并补上标记；无法确认边界时先询问我，不要猜测删除。Skill 目录和单独安装的脚本直接原地更新。

严禁创建备份文件或备份目录，包括 .bak、.backup、.old、带时间戳的副本和临时备份目录。完成后汇报实际更新的路径及变化。
```

### 卸载

```text
请卸载本机安装的 codex-supervisor，并保留其他用户配置。

1. 如果 ~/.agents/skills/codex-supervisor/ 存在，删除该 Skill 目录。
2. 检查 ~/.codex/AGENTS.md、当前项目及其他项目的 AGENTS.md、~/.gemini/GEMINI.md、~/.claude/CLAUDE.md 和其他已识别的主控规则文件。只移除 <!-- codex-supervisor:start --> 与 <!-- codex-supervisor:end --> 之间的区块；对没有标记的旧版，只在能明确识别其专属段落时移除。完整保留其余内容。
3. 若清理后某规则文件为空，不要自行删除，先询问我。
4. 删除单独复制到项目中的 scripts/verify-codex-turn.mjs；不要删除来源仓库里的文件。

严禁创建备份文件、.bak/.backup/.old 副本、时间戳副本或回收目录。若无法确认某段是否属于 codex-supervisor，先询问，不要误删。

完成后列出实际清理的路径，并检查是否还有带上述标记或明确属于 codex-supervisor 的残留。
```

如果通过 Git 克隆了本仓库，更新仓库文件可在仓库目录运行 `git pull --ff-only`；这只更新克隆的仓库，不会自动同步此前复制到其他位置的组件。

---

## 项目结构

```text
codex-supervisor/
├── rules/     # Codex 直连规则与主控触发片段
├── scripts/   # 零依赖客观验收与连续失败熔断脚本
└── skills/    # 外部委派与验收的进阶手册
```
