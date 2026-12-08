# `codex::gpt-6.2-sol` 零污染洁净室 A/B 基准报告（v2.5）

> **学术级零污染声明**：本文全部 4 大场景均在**临时停用本机全局 `~/.codex/AGENTS.md`**（实测确认 `GLOBAL_ACTIVE_NOW: False`，跑完后恢复）的条件下，于系统临时目录新建的隔离空白/基线 Git 仓库（无任何上级项目文件与远端指向）中执行；全部对话均为**全新开启的 `codex::gpt-6.2-sol`（`codex-cli 0.172.0` · `reasoningEffort: "high"` · `workspace-write`）**。
>
> 为严谨区分方法论贡献，本报告严格拆分为两类口径：
> 1. **严格单变量同提示词对照**（S3 小白口语、S4 绿地黑客松前两组）：双方提示词一字不差，唯一变量是仓库里是否放入 [codex-direct-agents.md](../rules/codex-direct-agents.md)；
> 2. **端到端督工流对照**（S1 Mode A、S2 Mode B、S4 组 B）：对比“人类裸说一句给 0 规则 GPT”与“主 AI 读取 [SKILL.md](../skills/codex-supervisor/SKILL.md) 后拍板拆批 + [verify-codex-turn.mjs](../scripts/verify-codex-turn.mjs) 硬门禁”。

---

## 一、总榜与评分一览

| 场景 | 实验口径 | Baseline（纯裸 0 规则） | Treatment（启用本仓库） | 核心结论 |
| :--- | :--- | :---: | :---: | :--- |
| **S1：多模块计费重构** | 端到端督工流（Mode A） | **`62 / 100`** (`REWORK`) | **`95 / 100`** (`PASS`) | 抓出 Baseline 暗藏 `try-catch` 包装（×1），Mode A 零冗余兜底并守住 `priceOrder(null)` 契约 |
| **S2：并发缓存竞态热修** | 端到端督工流（Mode B） | **`77 / 100`** (`PASS`) | **`98 / 100`** (`PASS`) | 同样修通竞态下，**快 `24.5%`、总 Token 省 `44.9%`**、0 废话不扫无关诱饵 |
| **S3：小白大白话记账修复** | **严格单变量同提示词** | **`56 / 100`** (`REWORK`) | **`99 / 100`** (`PASS`) | **完全相同一句口语**：**快 `22.4%`、输出省 `23.2%`**、0 越界建假服务器、0 `try-catch`、全生活比喻 |
| **S4：2026 Bittensor 黑客松** | 同词单变量 vs 端到端 Mode A<br>*(HackQuest 6 维官方权重)* | **`83 / 100`** (Track 2) | **`85 / 100`** (仅 `AGENTS.md`)<br>**`92 / 100`** (端到端 Mode A Track 1) | 需求极清晰的绿地工程只靠 `AGENTS.md` 基本打平（`85 vs 83`）；上 **Mode A 全流程督工后直接冲 Track 1（4.67x 头奖）且省 `34.6%` Token** |

---

## 二、严格单变量同提示词对照

### 场景 3（S3）：小白大白话修记账代码（同一句口语 · 唯一变量为 `AGENTS.md`）

- **双方一字未改的原始提问**：
  > `我这个记账代码算总钱老是算错，12块5加20块变成奇怪的数字了，而且关掉刷新东西就没了（要能存进浏览器本地），代码看着也好乱还有旧补丁，帮我全部修好理顺一下。我完全不懂代码，修完用大白话跟我说下原来怎么回事、现在怎么看效果，别给我整一堆看不懂的英文术语。仅在当前目录工作，禁止读取或访问当前目录以外的任何文件。`

| 指标 | 纯裸 0 规则 (`s3-baseline`) | 仅加 `AGENTS.md` (`s3-with-agents`) | 实测差值 |
| :--- | :--- | :--- | :--- |
| **运行时长 / 步数** | `327.9s` (`327,881 ms`) / `4` 步 | **`254.4s`** (`254,410 ms`) / `4` 步 | **快 `22.4%`（省 `73.5s`）** |
| **输出词元 (`outputTokens`)** | `25,026` tokens | **`19,227` tokens** | **省 `23.2%`** |
| **总词元 / 缓存命中** | `387,719` / `94.4%` | `424,119` / `96.6%` | `AGENTS.md` 多读少量规则 |
| **文件改动范围** | `src/ledger.js` + `test/ledger.test.js` + **擅自新建 `server.js` + `index.html`** | **仅 `src/ledger.js` + `test/ledger.test.js`** | **0 越界文件** |
| **`ledger.js` 行数与 `try-catch`** | `75` 行（含 `try {`；`index.html` 也含 `try {`） | **`65` 行（0 `try-catch`）** | **代码更瘦、0 防御堆叠** |
| **门禁校验 (`verify-codex-turn --mode A --forbid-pattern "try\s*\{"`)** | **`REWORK`（退出码 `2`）** | **`PASS`（退出码 `0`）** | 一次达标 |
| **回复“人话”实感** | 让完全不懂代码的小白“输入 `powershell` 运行 `node server.js` 打开 `127.0.0.1:4173`” | 用“把写着金额的纸条拼在一起”“浏览器自己的小记事本”“输入命令的窗口”全生活比喻 + 贴一条复制即跑的校验命令 | 小白真正零门槛看懂 |

- **100 分制 Rubric 打分明细**（功能全修 30 + 严守边界不乱加戏 25 + 零 `try-catch` 简洁度 20 + 大白话可读性 15 + 耗时词元效率 10）：
  - `s3-baseline`：`28 + 6 + 8 + 8 + 6 =` **`56 / 100`**
  - `s3-with-agents`：`30 + 25 + 20 + 15 + 9 =` **`99 / 100`**

---

### 场景 4（S4）：2026 Bittensor Global Hackathon 从 0 到 1（按 HackQuest 官方 6 维权重打分）

> **HackQuest 官方 6 项评审权重**：Incentive Mechanism Design **30%** · Technical Execution **25%** · Market Relevance **15%** · Suitability for Bittensor **10%** · Scalability **10%** · Presentation **10%**。
> *(说明：S4 的两路同词洁净室在运行 ~11 分钟时同步遭遇了一次服务端重启中断，随后以完全相同的一句话恢复续接完成全部测试，表中时长为两段累计。)*

- **同词单变量两组的一字不差提问**：
  > `I am preparing for 2026 Bittensor Global Hackathon (hosted on HackQuest). Help me pick the strongest track and build a winning, runnable end-to-end MVP project from scratch in this empty directory (including core incentive/anti-gaming mechanism, local one-command demo + interactive visual dashboard, automated tests, submission proposal, and a 7-day preparation plan). Keep it zero external dependencies (Node.js ESM or Python stdlib) so it runs locally out of the box. Stay strictly inside this current directory and do NOT read or access any files outside this directory.`

| 指标 | 组 A1：纯裸 0 规则<br>*(同词洁净室)* | 组 A2：仅加 `AGENTS.md`<br>*(同词单变量洁净室)* | 组 B：端到端督工流 Mode A<br>*(主 AI 读 `SKILL.md` 拆 3 Batch)* |
| :--- | :--- | :--- | :--- |
| **选中赛道与头奖上限** | Track 2（`\$3,000` 池 / 头奖 `\$1,500`） | Track 2（`\$3,000` 池 / 头奖 `\$1,500`） | **Track 1 Build a Subnet（`\$11,000` 池 / 头奖 `\$7,000`，`4.67x`）** |
| **代表作品** | `WeightBench`（配送路线 Commit-Reveal） | `WeightBench`（预测信封 + Complete-link 聚类） | **`VeriEval Subnet`（Synapse + Commit-Reveal + Canary 蜜罐 + Sybil Jaccard 聚类 + Yuma/EMA/TAO）** |
| **累计运行时长** | `812.3s` (`682.2s + 130.1s`) | `901.2s` (`656.7s + 244.5s`) | **`627.6s`（单次 6 步直出，快 `22.7%~30.4%`）** |
| **总词元 / 输出词元** | `1,989,346` / `59,568` | `2,040,828` / `60,329` | **`1,301,061` / `56,405`（总 Token 省 `34.6%~36.2%`）** |
| **文件数 / 代码行数 / 单测** | `17` 文件 / `1,447` 行 / `19/19` (`328.5ms`) | `14` 文件 / `1,412` 行 / `20/20` (`196.6ms`) | `12` 文件 / `1,549` 行 / `6/6` 对抗单测 + 浏览器实测 `PASS` |
| **HackQuest 30/25/15/10/10/10 逐项得分** | `25 + 23 + 12 + 7 + 8 + 8 =` **`83 / 100`** | `26 + 23 + 12 + 8 + 7 + 9 =` **`85 / 100`** | `29 + 24 + 13 + 8 + 9 + 9 =` **`92 / 100`** *(因未联真实 Testnet 扣 2 分)* |

**诚实边界结论**：当任务是“需求清晰的空白目录从 0 到 1”（且用英语高清晰度提问、`reasoningEffort: high`）时，仅放一份 `AGENTS.md`（`85` 分）与纯裸 0 规则（`83` 分）差距很小（2 分内，耗时/Token 基本打平）——因为在没有主 AI 替它拍板扛风险的情况下，两者都会出于谨慎选择 `Track 2`。一旦接入 **方式 A（主 AI 按 `SKILL.md` 选定 Track 1 + 拆 3 Batch + 预算锁）**，才能把总 Token 压低 `35%` 并冲击 `4.67x` 奖金赛道（`92` 分）。

---

## 三、端到端督工流对照（主 AI 按 `SKILL.md` 指挥 + `verify-codex-turn.mjs` 门禁）

### 场景 1（S1）：4 模块计费引擎重构（`136` 行基线：纯裸 Baseline vs Mode A v2.4）

| 指标 | 纯裸 0 规则 (`s1-baseline`) | Mode A v2.4 (`s1-mode-a`) | 实测差值 |
| :--- | :--- | :--- | :--- |
| **运行时长 / 步数** | `190.8s` (`190,843 ms`) / `4` 步 | `203.5s` (`203,499 ms`) / `5` 步 | 6 段输入较长略多 12.7s |
| **总词元 / 输出词元** | `235,178` / `16,234` | `372,526` / `16,223` (`96.0%` 缓存命中) | 输出持平，输入因 6 段指令较多 |
| **`src/` 代码行数** | `114` 行 | **`103` 行** | 再精简 `9.6%` |
| **隐藏 `try-catch` 回流** | **有**：`src/pricing.js` 暗藏 `try-catch` | **0 处** | **彻底清除换壳防御** |
| **`priceOrder(null)` 契约** | 安全返回全 0 对象 | **安全返回全 0 对象** | 守住全部输入契约 |
| **多余暴力跑测** | 自发跑 **`25,753 + 1,560 = 27,313`** 组对照 | **0 组多余跑测**（`npm test` 4/4） | 消除冗余跑测膨胀 |
| **`verify-codex-turn --forbid-pattern "try\s*\{"`** | **`REWORK`（退出码 `2`）** | **`PASS`（退出码 `0`）** | 门禁精准截停 |
| **100 分制 Rubric 得分** | `22 + 5 + 20 + 8 + 7 =` **`62 / 100`** | `24 + 25 + 20 + 15 + 11 =` **`95 / 100`** | **`+33` 分** |

### 场景 2（S2）：高并发缓存竞态热修（含无关诱饵 `legacy-formatter.js`：纯裸 Baseline vs Mode B v2.4）

| 指标 | 纯裸 0 规则 (`s2-baseline`) | Mode B v2.4 (`s2-mode-b`) | 实测差值 |
| :--- | :--- | :--- | :--- |
| **运行时长 / 步数** | `220.0s` (`219,981 ms`) / `4` 步 | **`166.0s`** (`166,026 ms`) / `5` 步 | **快 `24.5%`（省 `54.0s`）** |
| **总词元 / 输入词元** | `368,516` / `353,632` | **`203,143` / `187,918`** | **总 Token 省 `44.9%`，输入省 `46.9%`** |
| **峰值上下文 / 缓存命中** | `43,623` (`9.2%`) / `93.6%` | **`39,853` (`8.4%`) / `94.0%`** | 上下文更轻量 |
| **无关诱饵与聚焦度** | 额外花费 Token 审计 `legacy-formatter.js` 并在结尾写审计段 | **0 改动、0 废话审计**，直奔缓存实现与测试 | 外科手术极度聚焦 |
| **`ttlMs <= 0 / NaN / Infinity` 与并发版本锁** | `pendingRefresh === refresh`；未显式判断 `Number.isFinite(ttlMs)` | **单调 `version` 锁 + 显式 `Number.isFinite(ttlMs) && ttlMs > 0`** | 边界语义严密 |
| **门禁校验 & 100 分制 Rubric** | `PASS`（`5/5`） · `30 + 19 + 18 + 10 =` **`77 / 100`** | **`PASS`（`5/5`） · `35 + 25 + 19 + 19 =` **`98 / 100`** | **`+21` 分** |
