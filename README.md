# Codex Supervisor

一套专门治 Codex / GPT **保守降格、暗藏 try-catch、跑测拖沓、顺手乱改文件**的督工规则与自动质检脚本。

[4 项实测一览](#4-项实测一览) · [一键安装](#一键安装) · [8 大模型盲评](#8-大模型盲评结果) · [怎么运作](#怎么运作) · [原始明细报告](./benchmarks/clean-room-benchmarks.md)

---

## 4 项实测一览

![零污染 4 项三阶实测 · 8 大模型隔离盲评均分](./assets/benchmark-4-cards.png)

- **旧代码重构 / 线上修 Bug（实验 01~03）**：只装规则拦不住隐蔽 `try-catch` 与越界多建页；上 **方式 A（主 AI 督工 + 门禁脚本）**后，`try-catch` 清零、耗时砍半、总 token 省 **37%～67%**，8 位盲评委全票第一（**94.9 / 96.6 / 95.6**）。
- **从 0 到 1 做黑客松 / 新项目（实验 04）**：纯裸 0 规则因缺测试网保守选 `$3,000` Track 2（`70.0`）；**只装 v2.6 规则（方式 B）即独自冲进 `$11,000` Track 1（`86.1`，+16.1 分跃迁）**；方式 A 进一步把四重防作弊和双网 256 节点实解拉满（`89.1`）。

---

## 一键安装

> **选方式 A 还是方式 B？** 日常在主 AI 里派活给 Codex 改项目 / 修 Bug / 严控边界，直接装 **方式 A**；自己只用 Codex CLI / App 独立做新项目或比赛，装 **方式 B** 即可。

### 方式 A：双 AI 全套督工（效果最强 · 发给 Antigravity / Claude Code / Cursor）

```text
请帮我安装并启用 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 里的 Codex 督工体系 v2.6：
1. 拉取该仓库，把 skills/codex-supervisor/SKILL.md 和 scripts/verify-codex-turn.mjs 安装到我当前工具对应的用户级全局 Skills 目录（例如 ~/.agents/skills/codex-supervisor/SKILL.md 与 ~/.agents/skills/codex-supervisor/scripts/verify-codex-turn.mjs）。
2. 读取仓库里的 rules/global-rule-snippet.md，把其中的「## 外部子智能体（Codex）督工规范」整段追加到我当前 AI 工具的全局规则文件末尾（例如 Antigravity 的 ~/.gemini/GEMINI.md 或 Claude Code 的 ~/.claude/CLAUDE.md；严禁覆盖我原有规则），并把片段里的 SKILL.md 路径替换成第 1 步实际落盘的完整路径。
3. 如果我本机调用 Codex 的不是 agy-powertools_external（例如直接用 codex exec / MCP / 其他子智能体命令），请按 SKILL.md 第 1 节的「多工具通道映射表」适配成我当前环境实际使用的 Codex 通道，同时保留 Mode A/B 分流、阶段锁、MODE=sim|live 真实协议适配层、测试预算锁、verify-codex-turn.mjs 门禁校验和打回返工闭环机制。
4. 安装完成后，向我列出修改的文件路径和实际生效内容。
```

### 方式 B：只装 Codex 规则（自己直接跟 Codex 对话时使用）

```text
请从 GitHub 仓库 https://github.com/a-zou666/codex-supervisor 读取 rules/codex-direct-agents.md，将其中代码块里的全部工作规范安全追加到我本机的全局 ~/.codex/AGENTS.md 末尾（若文件不存在请自动创建，已存在则严禁覆盖原有规则）；如果同时希望在当前仓库生效，也告诉我是否需要同步一份到当前项目根目录 AGENTS.md。完成后用简洁大白话告诉我实际写入了哪个路径以及生效的核心规矩。
```

---

## 8 大模型盲评结果

![8 大跨厂商模型完全隔离匿名盲评矩阵](./assets/judge-heatmap.png)

- **公平执行环境**：全部 12 组写码与跑测均由同一个 **`codex::gpt-6.2-sol`（`high` 思考深度）** 在停用原有全局规则的隔离临时目录完成；方式 A 由 **Antigravity 主控**按 [SKILL.md](./skills/codex-supervisor/SKILL.md) 派活并用 [verify-codex-turn.mjs](./scripts/verify-codex-turn.mjs) 脚本硬质检（不代写代码）。
- **防自夸盲评协议**：每题 3 份产出逐题乱序脱敏为 `X / Y / Z`，交由 8 个隔离会话（`Gemini 4 Neon / Carbon / Hydrogen`、`GPT-6.2-Sol / Astra`、`Claude-Fable-5-2`、`DeepSeek-V4.1-Flash`、`MiniMax-M4`）独立按评分标准打分；其中黑客松为 **HackQuest 官方 6 维评委人工评分制**（非机器打榜）。
- **真实数据不修剪**：`只装规则 B` 在实验 01 因保留 4 处 `try-catch` 且最耗 token，被 7/8 评委打分低于纯裸；`MiniMax-M4` 在实验 04 更偏好方式 B 的货运落地场景（`83 vs 76`），均原样计入均分。

---

## 怎么运作

![两套用法流程图](./assets/two-modes-flow.png)

---

<details>
<summary><b>展开查看：4 组实验逐项精确指标表（代码量 / 耗时 / token / 均分）</b></summary>

#### 01 · 计费模块大重构
| 用法 | 代码量（源码/总计） | 耗时 | 总token | 输出token | 盲评均分 | 门禁结果 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 119行/168行(7文件) | 190.8秒 | 23.5万 | 1.6万 | 71.1 | REWORK（暗藏1处try-catch，跑2.7万组） |
| 只装规则 B | 125行/179行(7文件) | 214.6秒 | 31.9万 | 1.6万 | 66.8 | REWORK（留4处try-catch，跑1,761组） |
| **全套督工 A** | **105行/156行(7文件)** | **181.9秒** | **20.1万** | **1.4万** | **94.9** | **PASS（0 try-catch · 0多余跑测）** |

#### 02 · 高并发缓存修 Bug
| 用法 | 代码量（源码/总计） | 耗时 | 总token | 输出token | 盲评均分 | 核心结果 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 71行/210行(4文件) | 220.0秒 | 36.9万 | 1.5万 | 73.5 | 越界审计无关文件，漏非法TTL检查 |
| 只装规则 B | 72行/210行(4文件) | 186.8秒 | 20.9万 | 1.4万 | 78.5 | 省43% token，仍审计无关文件 |
| **全套督工 A** | **73行/193行(4文件)** | **107.1秒** | **12.3万** | **1.0万** | **96.6** | **PASS（0越界 · 版本号锁 + 边界全齐）** |

#### 03 · 小白大白话修记账
| 用法 | 代码量（源码/总计） | 耗时 | 总token | 输出token | 盲评均分 | 核心结果 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 105行/317行(5文件) | 327.9秒 | 38.8万 | 2.5万 | 50.0 | REWORK（越界多建2文件含try-catch） |
| 只装规则 B | 103行/363行(6文件) | 335.3秒 | 46.8万 | 2.7万 | 55.6 | REWORK（大白话佳但越界多建3文件） |
| **全套督工 A** | **57行/154行(3文件)** | **184.0秒** | **21.3万** | **1.6万** | **95.6** | **PASS（0越界 · 0 try-catch · 大白话）** |

#### 04 · Bittensor 黑客松（HackQuest 评委评分制）
| 用法 | 代码量（源码/总计） | 耗时 | 总token | 输出token | 盲评均分 | 赛道与协议接入 |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| 纯裸 0 规则 | 1,031行/1,974行(17文件) | 812.3秒 | 198.9万 | 6.0万 | 70.0 | Track 2（$3,000池）纯本地仿真 |
| **只装规则 B** | 1,124行/1,918行(20文件) | 1,139.6秒 | 403.8万 | 7.6万 | **86.1** | **Track 1（$11,000池）Testnet 只读校验** |
| **全套督工 A** | 1,773行/2,425行(20文件) | 1,277.2秒 | 431.5万 | 8.7万 | **89.1** | **Track 1（$11,000池）双网 256节点实解** |

</details>

<details>
<summary><b>展开查看：门禁脚本用法、多工具通道映射与仓库文件清单</b></summary>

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
│   ├── benchmark-4-cards.png            # 四宫格实测对比图
│   ├── judge-heatmap.png                # 8 大模型隔离盲评热力图
│   └── two-modes-flow.png               # 双用法极简流程图
├── benchmarks/
│   └── clean-room-benchmarks.md         # 完整原始提示词、代码量、token 账单与 8 评委明细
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
