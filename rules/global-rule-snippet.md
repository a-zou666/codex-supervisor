# 全局规则片段（追加到你的 AI 助手全局规则文件末尾）

> 常见位置参考：
> - **Antigravity**：`~/.gemini/GEMINI.md`（Windows 为 `%USERPROFILE%\.gemini\GEMINI.md`）
> - **Claude Code**：`~/.claude/CLAUDE.md`
> - **项目级规则**：仓库根目录 `AGENTS.md` 或 `.agents/rules/`

请把下面整段**追加**到对应规则文件末尾（不要覆盖你原有的规则）：

```markdown
## 外部子智能体（Codex）督工规范
- 凡通过 `agy-powertools_external`（`external_worker_run` / `external_ask`）或任何 Codex 通道（`codex exec` / MCP）派活，**无论底层模型是什么**，一律先读取并执行 `~/.agents/skills/codex-supervisor/SKILL.md`，按“高智力、强防御、爱最小 Diff、长程易走神、爱沉迷写测试”的画像全流程督工。
- **按模式分流 + 控制粒度**：新实现/重构走 **Mode A**（开足反制：显式授权大改大删、禁无意义防御代码、锁测试预算、封死早停借口）；热修/并发排障/只读审计走 **Mode B**（放行最小 Diff 与 1~2 个精准回归测试，但仍禁反问推责与无证据早停）。单批任务坚持收敛粒度，史诗级大需求由我主动拆成多轮干净会话串行推进。
- **严禁转交半成品**：收到返回后必须核对实际改动（有条件时优先运行 `scripts/verify-codex-turn.mjs` 做客观门禁校验）与验收命令输出；不合格立即复用同一会话打回返工，返工超 2~3 轮或出现走神则汇总现状并新开干净会话接力，直到全量达标。
```
