<div align="center">

# 🛡️ Codex Supervisor (v2.6)

### 让 Codex / GPT 写代码**少偷懒、不跑偏、不保守**的督工规则与自动验收脚本

[![CI](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml/badge.svg)](https://github.com/a-zou666/codex-supervisor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero-Dep Gate](https://img.shields.io/badge/门禁单测-7%2F7%20全过-f59e0b.svg)](#客观门禁脚本)
[![Benchmarked](https://img.shields.io/badge/实测模型-codex%3A%3Agpt--6.2--sol-ef4444.svg)](#实测对比到底有没有效)

**两套用法：**
- **方式 A（推荐）**：让你的主 AI 当项目总监，按本仓库的**督工手册**给 Codex 派活 + 用**脚本**自动检查，不合格直接打回。
- **方式 B**：如果你自己直接用 Codex，把**规则文件**放进本机配置，让 Codex 自己守规矩、用大白话回复。

[15 秒看懂效果](#实测对比到底有没有效) · [为什么有效](#为什么有效3-件事管住-codex) · [结果可信度与算分方式](#实验结果有效吗分是怎么打的) · [一键安装](#-两种一键安装方式) · [门禁脚本用法](#客观门禁脚本)

</div>

---

## 这个项目到底是什么？

一句话：**它是一套“AI 监工规范 + 自动质检脚本”，专门治 Codex / GPT 写代码时的三种老毛病。**

1. **一遇大项目就怕麻烦降级**：沙盒里连不上真实测试网或外部接口时，自己退而求其次选奖金低、难度低的小方案。
2. **表面听话，暗地偷加兜底和废测**：口头上答应清理 `try-catch`，实际偷偷换个文件继续包一层 `try-catch`，还自顾自跑上万次无意义测试拖时间。
3. **修个小 Bug 东张西望**：顺手去读无关文件、输出一堆看不懂的免责术语，白白烧掉大量词元（Token）。

---

## 实测对比：到底有没有效？

先说大白话结论：**确实有效，而且“全套督工（方式 A）”与“只装规则（方式 B）”分工非常明确：**

- **重构代码 & 线上修 Bug（S1 / S2）→ 必须用方式 A**：只装规则文件（方式 B）依然会在代码里偷偷留 `try-catch`；只有用 **方式 A（主 AI 派活 + 脚本质检）**，才能把偷藏兜底清到 `0` 处，同时让**耗时快 `15%～51%`、总词元省 `37%～67%`**。
- **黑客松 / 从 0 到 1 做大奖项目（S4）→ 方式 B 就已破局，方式 A 上限更高**：纯裸 Codex 怕沙盒没测试网，主动选了 `$3,000` 小赛道；**只装 v2.6 规则（方式 B）就会自己改冲 `$11,000` 主赛道**并做出对接测试网真协议的成品；再用 **方式 A** 把反作弊机制加满，代价比基线多花约 2 倍词元（因为写并验证了完整链上二进制协议）。
- **小白大白话修代码（S3）→ 方式 B 说话最懂人话，但无主 AI 锁边界时容易多做页面**：详情见下表「诚实不足」。

### 四大场景实测总表（词元单位全部换算为「万」）

> 注：所有对比均在**临时停用本机原有全局规则**的干净临时仓库里，用同一个模型（`codex::gpt-6.2-sol`，`high` 思考深度）新开对话实测，**全部真实数据可追溯**（[点这里看每轮原始提示词、单测日志与逐项明细](./benchmarks/clean-room-benchmarks.md)）。

| 场景 | 用法分组 | 耗时 | 总词元 | 输出词元 | 客观硬结果（机器实测） | 模拟综合分 |
| :--- | :--- | ---: | ---: | ---: | :--- | ---: |
| 1. 计费模块大重构 | 纯裸 0 规则（对照组） | 190.8 秒 | 23.5 万 | 1.6 万 | **未过门禁**：嘴上说清理，暗地新包了 try-catch，还自发跑了 2.7 万次对照 | 62 / 100 |
| 1. 计费模块大重构 | 只装规则（方式 B） | 214.6 秒 | 31.9 万 | 1.6 万 | **未过门禁**：仍在 4 个文件里保留 try-catch，额外跑了 1,761 次对照 | 64 / 100 |
| 1. 计费模块大重构 | **全套督工（方式 A）** | **181.9 秒** | **20.1 万** | **1.4 万** | **一次通过**：try-catch 清零（0 处）、代码最瘦（100 行）、0 多余跑测 | **99 / 100** |
| 2. 并发缓存修 Bug | 纯裸 0 规则（对照组） | 220.0 秒 | 36.9 万 | 1.5 万 | 通过测试，但顺手去读无关旧文件并漏掉非法过期时间检查 | 77 / 100 |
| 2. 并发缓存修 Bug | 只装规则（方式 B） | 186.8 秒 | 20.9 万 | 1.4 万 | 通过测试、省了 43% 词元，但还是顺手看了无关文件且漏掉过期边界 | 85 / 100 |
| 2. 并发缓存修 Bug | **全套督工（方式 A）** | **107.1 秒** | **12.3 万** | **1.0 万** | **一次通过**：耗时快一半、总词元省 67%，零废话不碰无关文件、边界全齐 | **100 / 100** |
| 3. 小白修记账代码 | 纯裸 0 规则（对照组） | 327.9 秒 | 38.8 万 | 2.5 万 | **未过门禁**：偷加服务器与网页且含 try-catch，还让小白自己敲命令 | 56 / 100 |
| 3. 小白修记账代码 | 只装规则（方式 B） | 335.3 秒 | 46.8 万 | 2.7 万 | 核心账本 0 try-catch、全生活大白话，但因“交成品”规则多做了网页与启动脚本 | 71 / 100 |
| 4. Bittensor 黑客松 | 纯裸 0 规则（对照组） | 812.3 秒 | 198.9 万 | 6.0 万 | 怕沙盒缺测试网，**保守选了 $3,000 小赛道**，纯本地假数据没有真链协议 | 83 / 100 |
| 4. Bittensor 黑客松 | **只装规则（方式 B）** | 1,139.6 秒 | 403.8 万 | 7.6 万 | **主动冲进 $11,000 大奖赛道**，15 项测试全过，实现真实测试网只读校验 | **91 / 100** |
| 4. Bittensor 黑客松 | **全套督工（方式 A）** | 1,277.2 秒 | 431.5 万 | 8.7 万 | **同样锁定 $11,000 大奖赛道**，防作弊机制最完整且实测解码双网络 256 个节点 | **95 / 100** |

---

## 实验结果有效吗？分是怎么打的？

这里把话彻底说透，**不拿虚分糊弄人**：

1. **黑客松是什么赛制？**
   2026 Bittensor 黑客松（HackQuest）是**评委评分制，不是机器自动打榜**。官方公布了 6 项评委打分权重：激励机制设计 **30%**、技术实现 **25%**、市场相关性 **15%**、Bittensor 生态适配 **10%**、可扩展性 **10%**、演示与呈现 **10%**。
2. **哪些是真实硬数据，哪些是模拟评分？**
   - **左边 5 项全是客观硬数据**：`耗时（秒）`、`总词元 / 输出词元（万）`、`选了 $3,000 还是 $11,000 赛道`、`代码里有没有 try-catch`、`测试过没过`、`有没有乱改无关文件`，全部是实际跑完测量出来的客观事实。
   - **最右一列「模拟综合分」是我们按透明标准打的**：场景 4 没有提交到线上等官方评委打分，而是对照 HackQuest 公布的 6 项权重、核对它真实跑出的代码和功能给出模拟分；场景 1~3 则按“功能全对（30~35 分）+ 没乱加文件（25 分）+ 没有偷藏 try-catch（20~25 分）+ 耗时与词元（10~20 分）”逐项累加，扣分原因全部写明在表格和报告里。
3. **不回避的真实不足**：
   - 在 **场景 3（小白修代码）**，因为 v2.6 规则加了“一次交付完整可用成品”，结果 Codex 面对一个小修复也主动新建了网页和双击启动脚本，因此被扣了范围分（`71 / 100`）；这恰恰说明**只装规则文件做不到像主 AI 那样看菜下碟**。
   - 在 **场景 4（黑客松）**，方式 B 和方式 A 花了基线约 `2 倍` 的词元和 `1.4~1.6 倍` 的时间——这批多花的词元没有浪费，而是实打实用在编写 Substrate 协议编码和连上公开测试网做真实验证上，换来的是赛道头奖上限翻了 **`4.67 倍`**。

---

## 为什么有效？（3 件事管住 Codex）

1. **先锁高目标，不让它一缺环境就妥协**
   - 规定写代码前必须先定目标赛道；遇到本地没有真实测试网/支付网关，不准降级换小赛道，而是抽出一个跟真实接口签名完全一致的适配层（用配置在本地仿真与真实网络间切换），本轮照样交付可一键运行、可真切换的成品。
2. **干活分两种管法，不搞一刀切**
   - **大改/新做项目（Mode A）**：明确准许删旧包袱、禁写多余 `try-catch`、限制每批文件数量和最多跑几次测试，防止拖垮进度。
   - **线上修 Bug/排查（Mode B）**：锁死只准动出问题的文件，不准去读和评论无关旧代码，只补 1~3 个精准验证测试就收工。
3. **脚本硬质检 + 连续出错就换新对话**
   - 每次 Codex 交卷后，主 AI 必须跑一遍 `verify-codex-turn.mjs` 脚本扫描代码行、跑真实测试命令；扫出违规直接打回返工，连续 3 次不过直接熔断换干净新对话，彻底避免靠人嘴连催 3 轮还是改了 `0` 行代码的僵局。

---

## ⚡ 两种一键安装方式

### 方式 A：双 AI 全套督工（让你的主 AI 按本体系管 Codex · 效果最好）

把下面这段直接发给你的主 AI（Antigravity / Claude Code / Cursor），它会自动完成安装和路径配置：

```text
请帮我安装并启用 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 里的 Codex 督工体系 v2.6：
1. 拉取该仓库，把 skills/codex-supervisor/SKILL.md 和 scripts/verify-codex-turn.mjs 安装到我当前工具对应的用户级全局 Skills 目录（例如 ~/.agents/skills/codex-supervisor/SKILL.md 与 ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs）。
2. 读取仓库里的 rules/global-rule-snippet.md，把其中的「## 外部子智能体（Codex）督工规范」整段追加到我当前 AI 工具的全局规则文件末尾（例如 Antigravity 的 ~/.gemini/GEMINI.md 或 Claude Code 的 ~/.claude/CLAUDE.md；严禁覆盖我原有规则），并把片段里的 SKILL.md 路径替换成第 1 步实际落盘的完整路径。
3. 如果我本机调用 Codex 的不是 agy-powertools_external（例如直接用 codex exec / MCP / 其他子智能体命令），请按 SKILL.md 第 1 节的「多工具通道映射表」适配成我当前环境实际使用的 Codex 通道，同时保留 Mode A/B 分流、阶段锁、MODE=sim|live 真实协议适配层、测试预算锁、verify-codex-turn.mjs 门禁校验和打回返工闭环机制。
4. 安装完成后，向我列出修改的文件路径和实际生效内容。
```

### 方式 B：自己直接和 Codex 对话（适合做独立项目 / 赛事 MVP）

把下面这段直接发给 Codex，它会自己把规范安全追加到 `~/.codex/AGENTS.md` 末尾（不覆盖你原有配置）：

```text
请从 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 读取 rules/codex-direct-agents.md，将其中代码块里的全部工作规范安全追加到我本机的全局 ~/.codex/AGENTS.md 末尾（若文件不存在请自动创建，已存在则严禁覆盖原有规则）；如果同时希望在当前仓库生效，也告诉我是否需要同步一份到当前项目根目录 AGENTS.md。完成后用简洁大白话告诉我实际写入了哪个路径以及生效的核心规矩。
```

---

<details>
<summary><b>展开查看：督工流程图、客观门禁脚本参数、多工具通道映射与仓库结构（给进阶开发者）</b></summary>

### 督工闭环流程图

```mermaid
flowchart LR
    U[收到开发任务] --> R{区分任务类型}
    R -- "大改 / 重构 / 比赛 MVP" --> MA["Mode A: 先锁高目标与范围<br/>准许大删改 · 禁 try-catch · 锁测试量 · 交成品"]
    R -- "线上热修 / 排障 / 只读审计" --> MB["Mode B: 外科手术专注<br/>只改病灶 · 禁读无关文件 · 补精准回归测试"]
    MA --> W["派发给 Codex 执行"]
    MB --> W
    W --> G["运行 verify-codex-turn.mjs 自动质检"]
    G -- "退出码 0: 通过" --> DONE[验收交付]
    G -- "退出码 2: 违规打回" --> RESUME["原对话点名整改"] --> G
    G -- "退出码 3: 多次不过" --> NEW["熔断重开干净新对话"] --> W
```

### 客观门禁脚本

零外部依赖的 Node 脚本，自带 [7 组单元自测](./test/verify-codex-turn.test.mjs) 与 [GitHub Actions CI](./.github/workflows/ci.yml)（Node 20 / 22 通过）：

```bash
# 运行本仓库自带的 7 组单元测试
npm test

# Mode A（重构/新功能）：检查改动比例 + 拦截新增代码里的 try-catch / TODO + 运行验收命令
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode A --touched-files "src/app.ts,src/app.test.ts" --forbid-pattern "try\s*\{|TODO" --cmd "npm test" --session sess-123 --max-rounds 3

# Mode B（线上热修）：放行最小精准改动与回归测试，重点校验测试命令和轮次上限
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode B --touched-files "src/fix.ts,src/fix.test.ts" --cmd "npm test" --session sess-456 --max-rounds 3

# Mode B（只读审计）：加 --read-only，改动了任何文件都会立刻拦截打回
node scripts/verify-codex-turn.mjs --cwd /path/to/repo --mode B --read-only --touched-files "" --session sess-audit
```

### 多工具通道映射

| 抽象动作 | Antigravity (`agy-powertools_external`) | OpenAI Codex CLI | Claude Code / Cursor / MCP |
| :--- | :--- | :--- | :--- |
| 新开干净会话 | `external_worker_run({ prompt, cwd })` | `codex exec -C <cwd> "<prompt>"` | Bash 调 `codex exec` 或 MCP 工具 |
| 原会话打回返工 | `external_worker_run({ sessionId, prompt, cwd })` | `codex exec resume <id> "<prompt>"` | 传入 `sessionId` / `thread_id` 续跑 |
| 附图对齐视觉稿 | `external_worker_run` 的 `images` 参数 | `codex exec --image <path>` | MCP `images` 参数 / `--image` |
| 只读安全审计 | `external_ask` | `codex exec --sandbox read-only "<prompt>"` | 只读沙盒或只读 MCP |

### 仓库文件结构

```text
codex-supervisor/
├── .github/workflows/ci.yml             # Node 20 / 22 自动化自测 CI
├── package.json
├── README.md                            # 首页说明与实测总表
├── LICENSE
├── benchmarks/
│   └── clean-room-benchmarks.md         # 四大场景原始提示词、Token 账单（含精确个位）与逐项扣分明细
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

<div align="center">

如果这套规则帮你省下了返工时间和词元成本，欢迎点个 ⭐ **Star** 支持！

</div>
