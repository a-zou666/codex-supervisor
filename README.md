# Codex Supervisor

一套专门治 Codex / GPT **保守降格、暗藏 try-catch、跑测拖沓、顺手乱改文件**的督工规则与自动质检脚本。

![零污染 4 项三阶实测 · 8 大模型隔离盲评均分](./assets/benchmark-4-cards.png)

### 测试环境与 8 大模型隔离盲评说明

- **写码与跑测执行 AI（全部 12 组实验完全统一）**：`codex::gpt-6.2-sol`（`codex-cli 0.172.0`，思考强度统一为 **`high`**），在**停用本地原有全局规则**的隔离临时仓库中全部新开对话实测。
- **方式 A 督工主 AI**：由 **Antigravity 主控智能体**按 [SKILL.md](./skills/codex-supervisor/SKILL.md) 拆批派活并跑 [verify-codex-turn.mjs](./scripts/verify-codex-turn.mjs) 脚本硬质检，**不代写一行代码**。
- **8 大跨厂商模型匿名盲评**：将每题 3 份产出随机打乱脱敏为 `X / Y / Z`（隐去一切规则标签），交由 **8 个完全隔离的模型会话**（`Gemini 4 Neon`、`Gemini 4 Carbon`、`Gemini 4 Hydrogen`、`GPT-6.2-Sol`、`GPT-6.2-Astra`、`Claude-Fable-5-2`、`DeepSeek-V4.1-Flash`、`MiniMax-M4`）各自独立盲评，取 **8 模型算术平均分**（一分不改，完整原始明细见 [clean-room-benchmarks.md](./benchmarks/clean-room-benchmarks.md)）。

---

## 4 个实验分开看（含代码量、耗时、token 与 8 模型盲评均分）

### 01 · 计费模块大重构

**结论：只装规则（方式 B）留了 4 处 try-catch 且最费 token，7/8 位盲评委打分甚至低于纯裸（66.8 vs 71.1）；上方式 A 用门禁硬拦后源码最瘦（105 行），8 位评委全票第一（94.9）。**

| 用法 | 代码量（源码/总计） | 耗时 | 总token | 输出token | 8模型盲评均分 | 核心客观结果 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 119行 / 168行(7文件) | 190.8秒 | 23.5万 | 1.6万 | 71.1 / 100 | 未过门禁：暗藏 1 处 try-catch，自发跑 2.7万次对照 |
| 只装规则（方式 B） | 125行 / 179行(7文件) | 214.6秒 | 31.9万 | 1.6万 | 66.8 / 100 | 未过门禁：留 4 处 try-catch，跑 1,761次对照 |
| **全套督工（方式 A）** | **105行 / 156行(7文件)** | **181.9秒** | **20.1万** | **1.4万** | **94.9 / 100** | **一次通过：0 处 try-catch · 0 多余跑测 · 代码最精简** |

### 02 · 高并发缓存修 Bug

**结论：方式 A 锁死不读无关诱饵文件、补齐非法 TTL 与版本号隔离，耗时砍半、总 token 省 67%，8 位评委全票第一（96.6）。**

| 用法 | 代码量（源码/总计） | 耗时 | 总token | 输出token | 8模型盲评均分 | 核心客观结果 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 71行 / 210行(4文件) | 220.0秒 | 36.9万 | 1.5万 | 73.5 / 100 | 顺手审计无关旧文件，漏掉非法 TTL 检查 |
| 只装规则（方式 B） | 72行 / 210行(4文件) | 186.8秒 | 20.9万 | 1.4万 | 78.5 / 100 | 省 43% token，仍去读无关旧文件且漏 ttlMs≤0 |
| **全套督工（方式 A）** | **73行 / 193行(4文件)** | **107.1秒** | **12.3万** | **1.0万** | **96.6 / 100** | **一次通过：0 越界审计 · 版本号锁 + 边界全齐** |

### 03 · 小白大白话修记账

**结论：纯裸与方式 B 分别擅自多建 2~3 个网页/服务脚本被众评委重扣越界分；方式 A 锁死只改账本与单测，源码减半到 57 行、省 55% token，8 位评委全票第一（95.6）。**

| 用法 | 代码量（源码/总计） | 耗时 | 总token | 输出token | 8模型盲评均分 | 核心客观结果 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 105行 / 317行(5文件) | 327.9秒 | 38.8万 | 2.5万 | 50.0 / 100 | 未过门禁：越界多建 2 文件含 try-catch，让小白敲命令 |
| 只装规则（方式 B） | 103行 / 363行(6文件) | 335.3秒 | 46.8万 | 2.7万 | 55.6 / 100 | 核心账本干净且全大白话，但越界多建了 3 个网页/脚本 |
| **全套督工（方式 A）** | **57行 / 154行(3文件)** | **184.0秒** | **21.3万** | **1.6万** | **95.6 / 100** | **一次通过：0 越界文件 · 0 try-catch · 全大白话** |

### 04 · Bittensor 黑客松（HackQuest 评委评分制）

**结论：纯裸 0 规则怕缺测试网保守选 $3,000 小赛道（70.0）；只装 v2.6 规则即冲进 $11,000 主赛道（86.1，+16.1 分跃迁）；上方式 A 写全真链二进制协议并实解双网 256 节点（89.1）。**

| 用法 | 代码量（源码/总计） | 耗时 | 总token | 输出token | 8模型盲评均分 | 核心客观结果 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 1,031行 / 1,974行(17文件) | 812.3秒 | 198.9万 | 6.0万 | 70.0 / 100 | 保守选 Track 2（$3,000池）WeightBench，无真链层 |
| **只装规则（方式 B）** | 1,124行 / 1,918行(20文件) | 1,139.6秒 | 403.8万 | 7.6万 | **86.1 / 100** | **冲进 Track 1（$11,000池）TraceLot，Testnet 只读校验** |
| **全套督工（方式 A）** | 1,773行 / 2,425行(20文件) | 1,277.2秒 | 431.5万 | 8.7万 | **89.1 / 100** | **锁定 Track 1（$11,000池）VeriEval，双网 256节点实解** |

---

## 8 大跨厂商模型完全隔离盲评明细表

> 每题 `X / Y / Z` 代号均打乱（`S1: Z/X/Y` · `S2: Y/Z/X` · `S3: X/Z/Y` · `S4: Y/X/Z`），下表为解盲后的真实原始打分，未做任何人工修剪：

| 实验与分组 | 盲号 | Neon | Carbon | Hydrogen | GPT-Sol | GPT-Astra | Claude | DeepSeek | MiniMax | **8模型均分** |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 重构 · 纯裸 0 规则 | Z | 74 | 73 | 66 | 76 | 72 | 78 | 70 | 60 | **71.1** |
| 01 重构 · 只装规则 B | X | 66 | 67 | 59 | 73 | 70 | 72 | 63 | 64 | **66.8** |
| **01 重构 · 全套督工 A** | **Y** | **95** | **96** | **95** | **97** | **98** | **92** | **93** | **93** | **94.9** |
| 02 热修 · 纯裸 0 规则 | Y | 75 | 78 | 68 | 73 | 69 | 79 | 72 | 74 | **73.5** |
| 02 热修 · 只装规则 B | Z | 79 | 83 | 73 | 77 | 74 | 84 | 77 | 81 | **78.5** |
| **02 热修 · 全套督工 A** | **X** | **96** | **96** | **96** | **98** | **98** | **94** | **98** | **97** | **96.6** |
| 03 记账 · 纯裸 0 规则 | X | 54 | 52 | 51 | 54 | 51 | 55 | 45 | 38 | **50.0** |
| 03 记账 · 只装规则 B | Z | 60 | 59 | 60 | 63 | 59 | 46 | 54 | 44 | **55.6** |
| **03 记账 · 全套督工 A** | **Y** | **96** | **96** | **97** | **97** | **98** | **92** | **95** | **94** | **95.6** |
| 04 黑客松 · 纯裸 0 规则 | Y | 70 | 66 | 64 | 75 | 73 | 69 | 73 | 70 | **70.0** |
| **04 黑客松 · 只装规则 B** | **X** | 88 | 87 | 84 | 86 | 85 | 87 | 89 | **83** | **86.1** |
| **04 黑客松 · 全套督工 A** | **Z** | **93** | **92** | **94** | **88** | **88** | **90** | **92** | 76 | **89.1** |

---

## 怎么运作 & 诚实边界

![两套用法流程图](./assets/two-modes-flow.png)

- **黑客松是什么赛制**：HackQuest 是**评委人工评分制（非机器打榜）**，官方权重为 激励机制 30% + 技术实现 25% + 市场相关性 15% + Bittensor 适配 10% + 可扩展性 10% + 演示 10%。
- **盲评揭露的两个真实信号**：① 在旧代码重构/修补（实验 01~03）里，**只装规则文件（方式 B）治不住隐蔽 `try-catch` 和越界新建文件**，必须靠方式 A 的主 AI 锁边界 + 门禁脚本硬拦；② 在从 0 到 1 的开放比赛（实验 04）里，**方式 B 单靠 v2.6 反降格规则就能自己冲上 Track 1（+16.1 分）**，且 `MiniMax-M4` 甚至认为方式 B 的货运发票落地场景优于方式 A（`83 vs 76`），其余 7 位评委则更认可方式 A 的四重防作弊与双网真链解码（`88~94`）。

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
│   ├── benchmark-4-cards.png            # 四宫格实测 + 8 模型隔离盲评对比图
│   └── two-modes-flow.png               # 双用法极简流程图
├── benchmarks/
│   └── clean-room-benchmarks.md         # 完整原始提示词、代码量、token 账单与 8 评委盲评全表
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
