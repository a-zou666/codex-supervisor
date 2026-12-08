# 全局规则片段（追加到你的 AI 助手全局规则文件末尾）

> 常见位置参考：
> - **Antigravity**：`~/.gemini/GEMINI.md`（Windows 为 `%USERPROFILE%\.gemini\GEMINI.md`）
> - **Claude Code**：`~/.claude/CLAUDE.md`
> - **项目级规则**：仓库根目录 `AGENTS.md` 或 `.agents/rules/`

请把下面整段**追加**到对应规则文件末尾（不要覆盖你原有的规则）：

```markdown
## 外部子智能体（Codex）督工规范
- 凡通过 `agy-powertools_external`（`external_worker_run` / `external_ask`）或任何 Codex 通道派活，**无论底层模型是什么**，一律先读取并执行 `~/.agents/skills/codex-supervisor/SKILL.md`，按“高智力、强防御、爱最小 Diff、长程易走神、爱沉迷写测试”的画像全流程督工。
- 发令前由我替它拍板所有模糊边界：拆成 2~4 个编号批次、显式授权大改大删（禁微创补丁与无意义 `try-catch`/冗余判空）、锁定既有代码与视觉风格、设死测试预算锁（先改主线、仅跑指定精确验收命令、禁沉迷补无关测试）、封死早停借口，有参考图则通过 `images` 参数传图。
- 严禁把 Codex 早停、漏批或只做局部小修的答复直接转交用户：收到返回后必须核对实际改动文件与验收输出，不合格立即复用同一 `sessionId` 打回返工；若同一会话返工超 2~3 轮或出现注意力分散，果断汇总现状并新开干净会话继续推进，直到全量达标。
```
