# 全局规则片段（追加到你的 AI 助手全局规则文件末尾）

> 常见位置参考：
> - **Antigravity**：`~/.gemini/GEMINI.md`（Windows 为 `%USERPROFILE%\.gemini\GEMINI.md`）
> - **Claude Code**：`~/.claude/CLAUDE.md`
> - **项目级规则**：仓库根目录 `AGENTS.md` 或 `.agents/rules/`

请把下面整段**追加**到对应规则文件末尾（不要覆盖你原有的规则）：

```markdown
## 外部子智能体（Codex）督工规范
- 凡通过 `agy-powertools_external`（`external_worker_run` / `external_ask`）或任何 Codex 通道（`codex exec` / MCP）派活，**无论底层模型是什么**，可参考 `~/.agents/skills/codex-supervisor/SKILL.md` 选择合适的协作流程；不要把模型预设成固定缺陷，也不要把完整督工流程当作所有任务的强制仪式。
- **按风险选择督工强度**：新功能、热修、优化分别参考 Skill 中的 Mode A/B/C；流程用于组织协作，不应预先替 Codex 设计解法。改动范围、测试预算和回滚条件按任务风险设定，不作为所有任务的固定限制。
- **直面问题，不掩盖失败**：不要用吞错、假成功或无依据的边缘补丁绕开根因；也不要为了“去防御”删除接口契约要求的错误处理。改动大小由完整解决问题所需决定。
- **按需核验结果**：收到交付后核对实际改动和真实验收输出；有需要时运行 `scripts/verify-codex-turn.mjs` 检查客观事实。脚本结果只证明其检查项和命令结果，不证明设计本身正确。发现明确遗漏时提供证据并要求继续处理；会话确实混乱时整理现场后重开。
```
