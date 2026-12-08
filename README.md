# Codex Supervisor

一套专门治 Codex / GPT **保守降格、暗藏 try-catch、跑测拖沓、顺手乱改文件**的督工规则与自动质检脚本。

![零污染洁净室 4 项三阶实测对比](./assets/benchmark-4-cards.png)

### 测试使用的 AI 与思考模型说明

- **写代码与跑测试的执行 AI（全部 4 组实验 · 纯裸 / 方式 B / 方式 A 完全一致）**：统一采用 **`codex::gpt-6.2-sol`**（`codex-cli 0.172.0`，思考强度统一设为 **`high`**），并在**临时停用本机原有全局规则**的隔离临时仓库中全部新开对话运行。
- **方式 A 的督工主 AI（只负责拍板、派活与跑门禁，不自己下场代写代码）**：由 **Antigravity 主控智能体**按 [SKILL.md](./skills/codex-supervisor/SKILL.md) 读取需求后分流 Mode A/B、编写精准派活指令，并用 [verify-codex-turn.mjs](./scripts/verify-codex-turn.mjs) 脚本做硬质检。

> 完整原始提示词、精确 token 账单与逐项扣分明细见 [clean-room-benchmarks.md](./benchmarks/clean-room-benchmarks.md)。

---

## 4 个实验分开看

### 01 · 计费模块大重构

**结论：只装规则（方式 B）照样偷偷留 try-catch；必须上全套督工（方式 A）用脚本拦截。**

| 用法 | 耗时 | 总token | 输出token | 结果与模拟分 |
| :--- | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 190.8秒 | 23.5万 | 1.6万 | 未过门禁（暗藏 try-catch · 跑 2.7万次对照）· 62/100 |
| 只装规则（方式 B） | 214.6秒 | 31.9万 | 1.6万 | 未过门禁（4处 try-catch · 跑 1,761次）· 64/100 |
| **全套督工（方式 A）** | **181.9秒** | **20.1万** | **1.4万** | **一次通过（0处 try-catch · 瘦身到100行）· 99/100** |

### 02 · 高并发缓存修 Bug

**结论：用方式 A 锁死不读无关文件、提前拍板边界，耗时砍一半、总 token 省 67%。**

| 用法 | 耗时 | 总token | 输出token | 结果与模拟分 |
| :--- | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 220.0秒 | 36.9万 | 1.5万 | 顺手审计无关旧文件，漏掉非法 TTL 检查 · 77/100 |
| 只装规则（方式 B） | 186.8秒 | 20.9万 | 1.4万 | 省 43% token，仍去看无关文件且漏 ttlMs≤0 · 85/100 |
| **全套督工（方式 A）** | **107.1秒** | **12.3万** | **1.0万** | **一次通过（0越界 · 版本号锁 + 边界全齐）· 100/100** |

### 03 · 小白大白话修记账

**结论：方式 B 说话很接地气但多建了网页；上方式 A 锁死文件边界后，0 越界、代码瘦到 56 行、总 token 省 55%。**

| 用法 | 耗时 | 总token | 输出token | 结果与模拟分 |
| :--- | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 327.9秒 | 38.8万 | 2.5万 | 未过门禁（擅建服务器与网页且含 try-catch，让小白敲命令）· 56/100 |
| 只装规则（方式 B） | 335.3秒 | 46.8万 | 2.7万 | 核心 0 try-catch + 全大白话，但因“交成品”规则多做了网页与启动脚本 · 71/100 |
| **全套督工（方式 A）** | **184.0秒** | **21.3万** | **1.6万** | **一次通过（0越界 · 仅改账本56行与单测 · 全大白话）· 99/100** |

### 04 · Bittensor 黑客松（HackQuest 评委评分制）

**结论：纯裸 0 规则因沙盒没测试网保守选 $3,000 小赛道；装上 v2.6 规则即改冲 $11,000 大奖赛道。**

| 用法 | 耗时 | 总token | 输出token | 结果与模拟分 |
| :--- | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 812.3秒 | 198.9万 | 6.0万 | 保守选 Track 2（$3,000池）WeightBench，无真链层 · 83/100 |
| **只装规则（方式 B）** | 1,139.6秒 | 403.8万 | 7.6万 | **冲进 Track 1（$11,000池）TraceLot，Testnet 只读校验 · 91/100** |
| **全套督工（方式 A）** | 1,277.2秒 | 431.5万 | 8.7万 | **锁定 Track 1（$11,000池）VeriEval，双网 256节点实解 · 95/100** |

---

## 怎么运作

![两套用法流程图](./assets/two-modes-flow.png)

## 怎么算分 & 诚实说明

- **黑客松是什么赛制**：HackQuest 是**评委评分制，不是机器打榜**，官方权重为 激励机制 30% + 技术实现 25% + 市场相关性 15% + Bittensor 适配 10% + 可扩展性 10% + 演示 10%。
- **哪些是硬数据，哪些是模拟分**：耗时、token（万）、赛道奖金池、try-catch 残留数、单测通过数全是**机器实测硬数据**；最右列的 `100 分制分数` 是依据官方权重和公开 Rubric 对实际产出物所做的**模拟评分**。
- **真实代价与边界**：在实验 04 中，方式 B 和方式 A 花了基线约 `2 倍` token——全部花在编写真实 Substrate 协议编码和连网解码 Testnet/Finney 节点上；在实验 03 中，只有经过方式 A 锁死改动文件，才能既用大白话交付又不额外多建页面。

---

## 怎么安装

### 方式 A：双 AI 全套督工（发给你的主 AI：Antigravity / Claude Code / Cursor）

```text
请帮我安装并启用 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 里的 Codex 督工体系 v2.6：
1. 拉取该仓库，把 skills/codex-supervisor/SKILL.md 和 scripts/verify-codex-turn.mjs 安装到我当前工具对应的用户级全局 Skills 目录（例如 ~/.agents/skills/codex-supervisor/SKILL.md 与 ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs）。
2. 读取仓库里的 rules/global-rule-snippet.md，把其中的「## 外部子智能体（Codex）督工规范」整段追加到我当前 AI 工具的全局规则文件末尾（例如 Antigravity 的 ~/.gemini/GEMINI.md 或 Claude Code 的 ~/.claude/CLAUDE.md；严禁覆盖我原有规则），并把片段里的 SKILL.md 路径替换成第 1 步实际落盘的完整路径。
3. 如果我本机调用 Codex 的不是 agy-powertools_external（例如直接用 codex exec / MCP / 其他子智能体命令），请按 SKILL.md 第 1 节的「多工具通道映射表」适配成我当前环境实际使用的 Codex 通道，同时保留 Mode A/B 分流、阶段锁、MODE=sim|live 真实协议适配层、测试预算锁、verify-codex-turn.mjs 门禁校验和打回返工闭环机制。
4. 安装完成后，向我列出修改的文件路径和实际生效内容。
```

### 方式 B：只装 Codex 规则（自己直接对 Codex CLI / App 说话时使用）

```text
请从 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 读取 rules/codex-direct-agents.md，将其中代码块里的全部工作规范安全追加到我本机的全局 ~/.codex/AGENTS.md 末尾（若文件不存在请自动创建，已存在则严禁覆盖原有规则）；如果同时希望在当前仓库生效，也告诉我是否需要同步一份到当前项目根目录 AGENTS.md。完成后用简洁大白话告诉我实际写入了哪个路径以及生效的核心规矩。
```

---

<details>
<summary><b>展开查看：门禁脚本命令、多工具通道映射与仓库文件清单</b></summary>

### 客观门禁脚本（`verify-codex-turn.mjs`）

零外部依赖 Node 脚本，自带 [7 组单元自测](./test/verify-codex-turn.test.mjs) 与 [GitHub Actions CI](./.github/workflows/ci.yml)：

```bash
npm test
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode A --touched-files "src/app.ts,src/app.test.ts" --forbid-pattern "try\s*\{|TODO" --cmd "npm test" --session sess-123 --max-rounds 3
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode B --touched-files "src/fix.ts,src/fix.test.ts" --cmd "npm test" --session sess-456 --max-rounds 3
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode B --read-only --touched-files "" --session sess-audit
```

### 多工具通道映射

| 抽象动作 | Antigravity (`agy-powertools_external`) | OpenAI Codex CLI | Claude Code / Cursor / MCP |
| :--- | :--- | :--- | :--- |
| 新开干净会话 | `external_worker_run({ prompt, cwd })` | `codex exec -C <cwd> "<prompt>"` | Bash 调 `codex exec` 或 MCP 工具 |
| 原会话打回返工 | `external_worker_run({ sessionId, prompt, cwd })` | `codex exec resume <id> "<prompt>"` | 传入 `sessionId` / `thread_id` 续跑 |
| 附图对齐视觉稿 | `external_worker_run` 的 `images` 参数 | `codex exec --image <path>` | MCP `images` 参数 / `--image` |
| 只读安全审计 | `external_ask` | `codex exec --sandbox read-only "<prompt>"` | 只读沙盒或只读 MCP |

### 仓库结构

```text
codex-supervisor/
├── .github/workflows/ci.yml             # Node 20 / 22 自动化自测 CI
├── assets/
│   ├── benchmark-4-cards.png            # 四宫格零污染实测对比图
│   └── two-modes-flow.png               # 双用法极简流程图
├── benchmarks/
│   └── clean-room-benchmarks.md         # 完整原始提示词、精确 token 账单与逐项扣分明细
├── rules/
│   ├── global-rule-snippet.md           # 给主 AI 追加的全局触发规则（方式 A）
│   └── codex-direct-agents.md           # 给 ~/.codex/AGENTS.md 追加的直连规则（方式 B，v2.6）
├── scripts/
│   └── verify-codex-turn.mjs            # 零依赖硬门禁质检脚本
├── skills/codex-supervisor/
│   └── SKILL.md                         # 督工完整手册（v2.6）
└── test/
    └── verify-codex-turn.test.mjs       # 门禁脚本 7 组单元测试
```

</details>
