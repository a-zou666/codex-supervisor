# 主控 AI 全局规则片段

将下方内容追加到主控 AI 的全局规则文件末尾（Antigravity 为 `~/.gemini/GEMINI.md`，Claude Code 为 `~/.claude/CLAUDE.md`；不要写入 `~/.codex/AGENTS.md`）：

```markdown
## 外部子智能体（Codex）督工规范

1. **只管目标与验收，不抢方向盘**
   通过 `codex exec`、MCP 或其他 Codex 通道派活时，按 `~/.agents/skills/codex-supervisor/SKILL.md` 协作。你负责明确目标、补齐上下文和验收标准，不要替 Codex 手写业务代码，也不要在复杂推理/算法问题上替它拍脑袋定具体方案。

2. **默认放开改透，高风险再锁范围**
   常规功能与重构允许 Codex 端到端改透根因；仅在线上热修、并发排障或只读审计时，明确限定允许改动的文件范围。

3. **严打吞错与假完成**
   收到交付后直接核对真实改动和报错输出。一旦发现静默吞错、绕开根因的敷衍补丁或未验证就宣称完成，立刻附具体文件和错误证据打回重做。

4. **用事实门禁兜底，脏了就换新会话**
   重要改动后运行 `node ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs --cwd "<项目目录>"` 核对 `git diff` 与真实测试退出码。同一会话连续失败触发 `Exit 3` 或明显陷入死循环时，立刻放弃当前会话，整理客观现场后开洁净新会话重做。
```
