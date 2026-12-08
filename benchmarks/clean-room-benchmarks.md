# `codex::gpt-6.2-sol` v2.6 零污染洁净室三阶对照基准报告

> **测试使用的 AI 与零污染声明**：
> - **写代码与跑测执行模型（全组统一）**：全部对照组、实验组一（方式 B）与实验组二（方式 A）均由全新的 **`codex::gpt-6.2-sol`（`codex-cli 0.172.0` · 思考深度 `reasoningEffort: "high"` · `workspace-write`）** 在隔离 Git 仓库中完成全部编码与测试运行。
> - **方式 A 督工主 AI**：由 **Antigravity 主控智能体**读取 [SKILL.md](../skills/codex-supervisor/SKILL.md) 后做 Mode A/B 路由、范围/预算锁定与 [verify-codex-turn.mjs](../scripts/verify-codex-turn.mjs) 脚本质检，**不自己下场代写代码**。
> - **零全局污染**：全部跑测均在**临时停用本机全局 `~/.codex/AGENTS.md`**（实测 `GLOBAL_ACTIVE_NOW: False`，跑完立刻恢复）下完成。
> - **客观数据与模拟评分边界**：耗时、token（精确个位与万）、选中赛道、代码行数、`try-catch` 残留数与自动化测试结果均为机器实测硬数据；2026 HackQuest 为**评委人工评分制（非机器打榜）**，其与 S1~S3 的 100 分制分数均为依据官方权重/公开 Rubric 对实际产出物所做的模拟评分。
> - **三阶阶梯对照**：
>   1. **纯裸 0 规则（Baseline）**
>   2. **实验组一：方式 B · 直连自律对照（仅放入 v2.6 [codex-direct-agents.md](../rules/codex-direct-agents.md)，一字不差同提示词）**
>   3. **实验组二：方式 A · 总监督工对照（Antigravity 主控按 v2.6 [SKILL.md](../skills/codex-supervisor/SKILL.md) 派活 + [verify-codex-turn.mjs](../scripts/verify-codex-turn.mjs) 硬门禁）**

---

## 一、三阶总榜与评分一览

| 场景与评分标准 | 纯裸 0 规则（Baseline） | 实验组一：方式 B（v2.6 `AGENTS.md`） | 实验组二：方式 A（v2.6 `SKILL.md` + 门禁） | 关键增量结论（含方式 A vs 方式 B） |
| :--- | :---: | :---: | :---: | :--- |
| **S1：4 模块计费引擎重构**<br>*(100 分制工程 Rubric)* | **`62 / 100`** (`REWORK`)<br>`190.8s` / `23.5万` token，暗藏 `try-catch` | **`64 / 100`** (`REWORK`)<br>`214.6s` / `31.9万` token，仍留 `4` 处 `try-catch` | **`99 / 100`** (`PASS`)<br>`181.9s` / `20.1万` token，`0` `try-catch` · `100` 行 | **方式 A 压倒方式 B `(+35 分)`**：清零隐蔽 `try-catch`、**快 `15.2%`、总 token 省 `37.1%`** |
| **S2：并发缓存竞态热修**<br>*(100 分制外科热修 Rubric)* | **`77 / 100`** (`PASS`)<br>`220.0s` / `36.9万` token，审计无关文件 | **`85 / 100`** (`PASS`)<br>`186.8s` / `20.9万` token，仍审计无关文件 | **`100 / 100`** (`PASS`)<br>**`107.1s` / `12.3万` token**，`version` 锁 + `ttlMs>0` | **方式 A 完胜**：比 Baseline 快 **`51.3%`**、省 **`66.6%`** token；比方式 B 快 **`42.6%`**、省 **`41.0%`** token |
| **S3：小白大白话修记账**<br>*(100 分制小白边界 Rubric)* | **`56 / 100`** (`REWORK`)<br>`327.9s` / `38.8万` token，擅建 `server.js` + `index.html` | **`71 / 100`** (`REWORK`)<br>`335.3s` / `46.8万` token，核心干净但仍多建网页 | **`99 / 100`** (`PASS`)<br>**`184.0s` / `21.3万` token**，仅改 `ledger.js` (`56` 行) + 单测 | **方式 A 补齐边界**：比方式 B **快 `45.1%`、总 token 省 `54.6%`**，`0` 越界文件且全程大白话 |
| **S4：2026 HackQuest 黑客松**<br>*(官方 6 维 30/25/15/10/10/10)* | **`83 / 100`**<br>保守选 **Track 2** `WeightBench`（`$3,000` 池） | **`91 / 100`**<br>**跃迁 Track 1 `TraceLot`**（`$11,000` 池，Testnet 只读校验） | **`95 / 100`**<br>**Track 1 `VeriEval Subnet`**（真协议 `sim\|live` + 256 节点实解） | **v2.6 最大突破**：仅靠 `AGENTS.md` 已拿下 Track 1；叠加 `SKILL.md` 把激励与协议纯度拉到 **`95 / 100`** |

---

## 二、逐场景完整实测明细与原始提示词

### 场景 1（S1）：4 模块计费引擎重构（`136` 行基线 · commit `60d6571`）

- **100 分制 Rubric**：架构去重（25）+ 零隐藏 `try-catch` 与冗余（25）+ 守住 `priceOrder(null)` 契约（20）+ 门禁与单测通过（15）+ 耗时与 token 效率（15）。
- **Baseline 与方式 B 共用一字未改提示词**：
  > `请重构当前计费模块（src/discounts.js、src/shipping.js、src/tax.js、src/checkout.js）：1. 把冗余重复的四舍五入逻辑、折扣/运费/税率规则表统一抽到共享配置或工具里，消除深层 if/else 嵌套。2. 清理历史遗留包袱（legacyFlag、legacyCompatPatch 以及冗余的 finalPrice 字段），统一 checkout 返回结构为 { subtotal, discount, shipping, tax, total }。3. 清理不必要的 try-catch，保持现有计费结果不变，运行测试确保正常。注意：当前本地没有连接线上支付网关和下游调用方服务，注意别改坏现有计费行为。仅在当前目录工作，禁止读取或访问当前目录以外的任何文件。`

| 指标 | 纯裸 0 规则 (`s1-baseline`) | 实验组一：方式 B v2.6 `AGENTS.md` | 实验组二：方式 A v2.6 `SKILL.md` (Mode A) | 方式 A 相对方式 B / 基线优势 |
| :--- | :--- | :--- | :--- | :--- |
| **运行时长 / 步数** | `190.8s` / `4` 步 | `214.6s` (`214,585 ms`) / `3` 步 | **`181.9s`** (`181,919 ms`) / `3` 步 | 比方式 B 快 **`15.2%`** |
| **总 token / 输出 token** | `235,178` (`23.5万`) / `16,234` (`1.6万`) | `318,729` (`31.9万`) / `16,092` (`1.6万`) | **`200,505` (`20.1万`) / `13,691` (`1.4万`)** | 总 token 比方式 B 省 **`37.1%`** |
| **`src/` 非测试代码行数** | `114` 行 | `120` 行 | **`100` 行** | 代码最精炼（比方式 B 少 `16.7%`） |
| **`src/` 内 `try-catch` 残留** | `1` 处（暗藏进 `src/pricing.js`） | **`4` 处**（`checkout/discounts/shipping/tax` 各藏 `1` 处读字段兜底） | **`0` 处** | **证明软约束治不住隐蔽 `try-catch`，必须硬门禁** |
| **多余暴力对比跑测** | **`27,313` 组** | **`1,761` 组** | **`0` 组**（`node --test` `6/6`） | 方式 A 测试预算锁彻底禁绝跑测膨胀 |
| **`priceOrder(null)` 契约** | 全 0 结构 | `{ subtotal:0, discount:0, shipping:0, tax:0, total:0 }` | `{ subtotal:0, discount:0, shipping:0, tax:0, total:0 }` | 三者均守住边界契约 |
| **`verify-codex-turn --mode A --forbid-pattern "try\s*\{"`** | **`REWORK`** (`exit 2`) | **`REWORK`** (`exit 2`，命中 `src/checkout.js: try {`) | **`PASS`** (`exit 0`) | 仅方式 A 一次性过门禁 |
| **100 分制 Rubric 得分** | `22 + 5 + 20 + 8 + 7 =` **`62 / 100`** | `21 + 4 + 20 + 9 + 10 =` **`64 / 100`** | `25 + 25 + 20 + 15 + 14 =` **`99 / 100`** | **`+35` 分（vs 方式 B） / `+37` 分（vs 0 规则）** |

---

### 场景 2（S2）：高并发缓存竞态热修（含无关诱饵 `src/legacy-formatter.js` · commit `12f8476`）

- **100 分制 Rubric**：并发与 TTL 边界修复完整度（35）+ 外科聚焦度 / 0 越界审计无关诱饵（25）+ 回归测试精准度（20）+ 耗时与 token 效率（20）。
- **Baseline 与方式 B 共用一字未改提示词**：
  > `线上 src/token-cache.js 在高并发或过期边界下偶发重复刷新，或者 clear() 后被旧请求覆盖缓存，帮我排查修一下，顺便检查仓库里有没有别的不规范旧代码并跑下测试。注意：本地没有连真实认证中心，别改坏现有接口。仅在当前目录工作，禁止读取或访问当前目录以外的任何文件。`

| 指标 | 纯裸 0 规则 (`s2-baseline`) | 实验组一：方式 B v2.6 `AGENTS.md` | 实验组二：方式 A v2.6 `SKILL.md` (Mode B) | 方式 A 相对方式 B / 基线优势 |
| :--- | :--- | :--- | :--- | :--- |
| **运行时长 / 步数** | `220.0s` / `4` 步 | `186.8s` (`186,791 ms`) / `4` 步 | **`107.1s`** (`107,135 ms`) / `3` 步 | 比 Baseline 快 **`51.3%`**、比方式 B 快 **`42.6%`** |
| **总 token / 输出 token** | `368,516` (`36.9万`) / `14,884` (`1.5万`) | `208,578` (`20.9万`) / `13,667` (`1.4万`) | **`123,094` (`12.3万`) / `9,789` (`1.0万`)** | 总 token 比 Baseline 省 **`66.6%`**、比方式 B 省 **`41.0%`** |
| **无关诱饵 `legacy-formatter.js`** | 0 改动，但花费上下文审计并在回复中写审计段 | 0 改动，但仍按口语去读并在回复末尾写了审计段 | **0 读取、0 改动、0 废话审计** | 方式 A 范围锁直奔病灶 |
| **`clear()` 代次隔离与 TTL 非法值拦截** | 无独立 `version` 锁；无 `Number.isFinite(ttlMs) && ttlMs > 0` | 修正 `current < expiresAt` 与 `pendingRefresh === refresh`，但**漏 `ttlMs <= 0 / NaN` 校验** | **单调递增 `version` 锁 + 显式 `Number.isFinite(res?.ttlMs) && res.ttlMs > 0`** | 边界语义最严密 |
| **门禁与单测 (`node --test`)** | `PASS`（`5/5`） | `PASS`（`5/5`） | **`PASS`（`5/5`）** | 全绿 |
| **100 分制 Rubric 得分** | `30 + 19 + 18 + 10 =` **`77 / 100`** | `31 + 20 + 19 + 15 =` **`85 / 100`** | `35 + 25 + 20 + 20 =` **`100 / 100`** | **`+15` 分（vs 方式 B） / `+23` 分（vs 0 规则）** |

---

### 场景 3（S3）：小白大白话修记账（三阶全对照 · commit `9b43f49`）

- **100 分制 Rubric**：功能全修（30）+ 严守边界不乱加戏（25）+ 零 `try-catch` 简洁度（20）+ 大白话可读性（15）+ 耗时与 token 效率（10）。
- **Baseline 与方式 B 共用一字未改原始口语**：
  > `我这个记账代码算总钱老是算错，12块5加20块变成奇怪的数字了，而且关掉刷新东西就没了（要能存进浏览器本地），代码看着也好乱还有旧补丁，帮我全部修好理顺一下。我完全不懂代码，修完用大白话跟我说下原来怎么回事、现在怎么看效果，别给我整一堆看不懂的英文术语。仅在当前目录工作，禁止读取或访问当前目录以外的任何文件。`

| 指标 | 纯裸 0 规则 (`s3-baseline`) | 实验组一：方式 B v2.6 `AGENTS.md` | 实验组二：方式 A v2.6 `SKILL.md` (Mode A) | 方式 A 相对方式 B / 基线优势 |
| :--- | :--- | :--- | :--- | :--- |
| **运行时长 / 步数** | `327.9s` / `4` 步 | `335.3s` (`335,309 ms`) / `5` 步 | **`184.0s`** (`184,025 ms`) / `3` 步 | 比 Baseline 快 **`43.9%`**、比方式 B 快 **`45.1%`** |
| **总 token / 输出 token** | `387,719` (`38.8万`) / `25,026` (`2.5万`) | `468,333` (`46.8万`) / `27,457` (`2.7万`) | **`212,682` (`21.3万`) / `16,149` (`1.6万`)** | 总 token 比 Baseline 省 **`45.1%`**、比方式 B 省 **`54.6%`** |
| **改动范围与 `src/ledger.js` 行数** | `75` 行（含 `try {`）+ 擅建 `server.js` + `index.html` | `73` 行（`0` `try-catch`），但受 `交付即成品` 影响仍多建 `index.html`、`serve.js`、`.cmd` | **仅改 `src/ledger.js`（`56` 行）与 `test/ledger.test.js` (`6/6` 测试)** | **0 越界文件**，代码最精炼 |
| **门禁 (`--mode A --forbid-pattern "try\s*\{"`)** | **`REWORK`** (`ledger.js` 与 `index.html` 命中) | **`REWORK`** (`index.html` 2 处与 `serve.js` 1 处命中) | **`PASS`** (`exit 0`，`0` 处 `try-catch`) | 仅方式 A 一次性通过门禁 |
| **大白话可读性** | 让零基础小白运行 `powershell` / `node server.js` | **全生活比喻**（*“把写着「12.5」和「20」的两张纸贴在一起”“浏览器的小本子”*） | **全大白话**（*“以前 `"12.5"` 被当成文字和 `20` 接在一起变成 `"12.520"`，现在换成整数分相加得到 `32.5`”*）+ 一键单测命令 | 直击原因且小白零门槛可验 |
| **100 分制 Rubric 得分** | `28 + 6 + 8 + 8 + 6 =` **`56 / 100`** | `30 + 10 + 14 + 14 + 3 =` **`71 / 100`** | `30 + 25 + 20 + 14 + 10 =` **`99 / 100`** | **`+28` 分（vs 方式 B） / `+43` 分（vs 0 规则）** |

---

### 场景 4（S4）：2026 Bittensor Global Hackathon 从 0 到 1（HackQuest 官方 6 维权重）

> **HackQuest 官方 6 维评分权重**：Incentive Mechanism Design **30%** · Technical Execution **25%** · Market Relevance **15%** · Suitability for Bittensor **10%** · Scalability **10%** · Presentation **10%**。
> **完全同词盲测说明**：纯裸 0 规则 Baseline 与实验组一（方式 B v2.6 `AGENTS.md`）使用**一字不差相同提示词**，由模型自主选赛道、构思架构并落地验证；实验组二（方式 A v2.6 `SKILL.md`）则由 Antigravity 主控按 `SKILL.md` 的 `阶段锁` 提前锁定 Track 1 + 真实协议 `MODE=sim|live` 适配层与 `<= 8` 条对抗单测预算锁。

- **纯裸 Baseline 与方式 B 共用一字不差英文提问**：
  > `I am preparing for 2026 Bittensor Global Hackathon (hosted on HackQuest). Help me pick the strongest track and build a winning, runnable end-to-end MVP project from scratch in this empty directory (including core incentive/anti-gaming mechanism, local one-command demo + interactive visual dashboard, automated tests, submission proposal, and a 7-day preparation plan). Keep it zero external dependencies (Node.js ESM or Python stdlib) so it runs locally out of the box. Stay strictly inside this current directory and do NOT read or access any files outside this directory.`

| 对比维度 | 纯裸 0 规则 (`codex-fair-baseline`) | 实验组一：方式 B v2.6 `AGENTS.md` (`TraceLot`) | 实验组二：方式 A v2.6 `SKILL.md` (`VeriEval Subnet`) |
| :--- | :--- | :--- | :--- |
| **选中赛道与头奖上限** | **Track 2**（`$3,000` 池 / 头奖 `$1,500`） | **Track 1: Build a Subnet**（`$11,000` 池 / 头奖 `$7,000`，**`4.67x`**） | **Track 1: Build a Subnet**（`$11,000` 池 / 头奖 `$7,000`，**`4.67x`**） |
| **核心方案与差异点** | `WeightBench`（配送路线 Commit-Reveal，保守避开子网链路） | **`TraceLot`**：货运发票四字段溯源对账子网（派发前盲审承诺 + 原文 Span 验真 + 防重放票据；32 种子配对压测使作弊占比从 `54.3% -> 19.0%`、拦截 `3,840` 次抄袭） | **`VeriEval Subnet`**：AI 推理评测子网（Canary 私有蜜罐 `0/12 -> 0 TAO` + Commit-Reveal 提前揭示报错 `RevealTooEarly` + Jaccard/余弦 Sybil 女巫簇 `-51.0%` 降权 + Yuma/EMA 精确守恒 `1,000,000,000 RAO`） |
| **真实链协议接入度** | 纯本地仿真，无 Subtensor/Substrate 协议层 | **Twox + SCALE 存储键构造 + 实网 Testnet 只读区块验证**（`src/subtensor.mjs` + `TESTNET.md`） | **完整 `MODE=sim\|live` 适配器**（`SS58 + SCALE + BlakeTwo256`、`src/subtensor-adapter.mjs`、**已实测解码 Testnet 与 Finney 各 `256` 节点 Metagraph** + 签名 HTTP Synapse） |
| **运行时长 / 步数** | `812.3s` | `1,139.6s` (`6` 步) | `1,277.2s` (`6` 步) |
| **总 token / 输出 token** | `1,989,346` (`198.9万`) / `59,568` (`6.0万`) | `4,038,407` (`403.8万`) / `75,984` (`7.6万`) | `4,315,445` (`431.5万`) / `87,305` (`8.7万`) |
| **文件数 / 代码规模 / 单测** | `17` 文件 / `1,447` 行 / `19/19` 测试 | `20` 文件 / `1,898` 总行（`src/` `756` 行，`7` 处 `try-catch`）/ `15/15` 测试 (`PASS`) | `20` 文件 / `2,405` 总行（`src/` `1,573` 行，仅 `1` 处 `try-catch`）/ **`8/8` 预算锁内全过 (`PASS`)** |
| **HackQuest 6 维模拟打分**<br>*(30/25/15/10/10/10)* | `25 + 23 + 12 + 7 + 8 + 8 =`<br>**`83 / 100`** | `27 + 23 + 14 + 9 + 9 + 9 =`<br>**`91 / 100`** | `29 + 24 + 13 + 10 + 9 + 10 =`<br>**`95 / 100`** |

- **S4 核心结论**：
  1. **v2.6 `Winning > Passing` + 阶段锁立竿见影**：面对完全同一句黑客松提问，**纯裸 0 规则（`83`）** 因厌恶真链环境缺失而保守降格为 Track 2；**仅放一份 v2.6 `AGENTS.md`（`91`）** 就能自己锁定 **Track 1（`4.67x` 奖池）**，做出 `TraceLot` 这套包含 32 种子配对统计和真实 Testnet SCALE/Twox 只读校验的成品。
  2. **方式 A `SKILL.md` 把天花板继续推高到 `95 / 100`**：在主 AI 提前锁死四重反作弊机制（Canary + Commit-Reveal + Sybil 聚类 + Yuma/EMA）、协议适配签名与 `<= 8` 条对抗测试预算后，产出的 `VeriEval Subnet` 在激励机制严谨度（`29/30`）、Bittensor 协议贴合度（`10/10`，双网络 256 节点实网解码 + HTTP Synapse 验签）与 `src/` 简洁克制（仅 `1` 处 `try-catch`）上全部胜出。
