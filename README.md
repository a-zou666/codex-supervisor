# Codex Supervisor

**核心想法：让 GPT 正面处理问题，不要用“看起来稳妥”的做法掩盖错误或绕开目标。**

它不是“禁止防御代码”的清单，也不是要求每个任务都走一套复杂督工流程。先把问题解决好；需要时，再用验收脚本核对改动和测试证据。

## 核心原则

1. **错误要看见、要解释、要解决。** 不要捕获错误后悄悄返回假成功值，也不要只把报错贴给用户就停工。先追到原因，再修复并验证。
2. **改动大小由根因决定。** 不要因为怕改多而绕开根因；也不要为了“彻底”重写无关代码。`try-catch` 不是禁词：如果接口约定要求处理某类错误，就应正确处理；如果只是吞错或掩盖失败，就应去掉。
3. **先完成目标，再用证据检查。** 不把没有跑过的测试说成通过；上下文混乱时，先整理已知事实和未完成事项，再开干净会话继续。

### 一个例子

不好的做法：

```js
try {
  return chargeOrder(order);
} catch {
  return { paid: true };
}
```

这样把真实失败伪装成支付成功。正确做法是查明失败原因并修复；若业务确实要求处理支付异常，就按接口约定返回明确的失败状态，而不是假成功。

## 可选：客观验收脚本

`scripts/verify-codex-turn.mjs` 是一个可选的事实核查器。按项目风险启用它，可以检查本轮改了哪些文件、指定命令是否成功、是否触发了明确设置的门槛。它**不负责替模型设计方案，也不能单凭 PASS 证明设计正确**；最终仍要结合代码审查、测试覆盖和需求判断。

```bash
npm test
node scripts/verify-codex-turn.mjs --cwd . --mode B --touched-files "src/fix.ts,src/fix.test.ts" --cmd "npm test"
```

小任务直接按核心原则协作即可，不必先安装脚本或 Skill。脚本只依赖 Node.js，可直接运行，无需 `npm install`：

```bash
npm test
node scripts/verify-codex-turn.mjs --help
```

## 进阶：督工 Skill 与任务模式

如果你通过 Antigravity、Claude Code、Cursor 等主 AI 委派 Codex，可以使用 [督工 Skill](./skills/codex-supervisor/SKILL.md)。它提供多客户端调用方式和三种任务流程：

- **Mode A：实现与较大改造**，主 AI 定目标、按需拆批，Codex 自主完成实现。
- **Mode B：排障、热修与只读审计**，聚焦根因，控制改动范围。
- **Mode C：多轮优化与打榜**，Codex 根据客观结果自主迭代，主 AI 监测回归和停滞。

这些是进阶工作流，不是使用核心原则的前提。范围限制、测试预算和回滚策略应按风险设置，不应机械套用到所有任务。

若你直接使用 Codex CLI 或桌面端，可单独参考 [直连规则](./rules/codex-direct-agents.md)。它与督工 Skill 是两种使用入口；不需要同时安装。

## 实测结果与边界

仓库记录了 4 个场景中“纯裸、只装规则、督工加验收”的对照结果，完整指标见[实测报告](./benchmarks/clean-room-benchmarks.md)。报告中的耗时、token、代码量和命令结果是记录到的实验数据；盲评均分是模型依据公开 rubric 给出的评价，**不是客观正确性证明，也不是外部官方认证**。样本只有 4 个场景，结果说明这些案例里发生了什么，不能保证所有项目都会有同样收益。

![四个场景的对照结果](./assets/benchmark-4-cards.png)

![8 个模型的匿名盲评结果](./assets/judge-heatmap.png)

## 项目文件

- [直连规则](./rules/codex-direct-agents.md)：直接与 Codex 对话时参考。
- [督工 Skill](./skills/codex-supervisor/SKILL.md)：委派 Codex 时参考，含 Mode A/B/C。
- [验收脚本](./scripts/verify-codex-turn.mjs)：按需使用的命令与改动核查器。
- [完整实测报告](./benchmarks/clean-room-benchmarks.md)：任务、数据、评分标准与局限。
