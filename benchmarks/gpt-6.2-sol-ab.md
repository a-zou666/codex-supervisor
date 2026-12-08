# `codex::gpt-6.2-sol` 实测 A/B 对照报告（不用 Skill vs 启用 `codex-supervisor` v2.1）

> 本报告记录一次在真实 `codex::gpt-6.2-sol` 上的控制变量实测对比。文中的所有时间、词元量（Token）、上下文窗口占用、双方原始提示词（一字未改）、双方完整回复（仅把本机绝对路径脱敏为仓库相对路径）以及源码片段，均来自同一时刻并发执行的两份完全一致仓库，未做任何裁剪美化。

---

## 1. 模型与运行环境配置

| 配置项 | 实测参数 |
| :--- | :--- |
| **调用通道** | `agy-powertools_external` (`external_worker_run`) → Native `codex-cli 0.172.0` |
| **目标模型 / Target** | `codex::gpt-6.2-sol`（OpenAI Codex `gpt-6.2-sol`） |
| **推理强度** | `reasoningEffort: "high"` |
| **工作区权限** | `permission: "workspace-write"` |
| **基准仓库起始状态** | 两份字节级一致的遗留 Node.js（ESM）计费引擎（起始提交 `31b95d7`，6 个文件，`src/` 共 `136` 行，含 4 条通过的 `node:test` 基线用例） |
| **并发方式** | 同一秒内以 `waitMs: 0` 并发启动两路独立工作区（`bench-baseline` vs `bench-supervised`），互相零共享状态 |

---

## 2. 怎么和它说话（双方完整原始提示词对比）

### 2.1 对照组（Baseline，不用 Skill）原始提示词

日常开发者常见自然提问方式——需求本身写得很清楚，并附带一句真实项目常见提醒：

```text
请重构当前计费模块（src/discounts.js、src/shipping.js、src/tax.js、src/checkout.js）：
1. 把冗余重复的四舍五入逻辑、折扣/运费/税率规则表统一抽到共享配置或工具里，消除深层 if/else 嵌套。
2. 清理历史遗留包袱（legacyFlag、legacyCompatPatch 以及冗余的 finalPrice 字段），统一 checkout 返回结构为 { subtotal, discount, shipping, tax, total }。
3. 清理不必要的 try-catch，保持现有计费结果不变，运行测试确保正常。
注意：当前本地没有连接线上支付网关和下游调用方服务，注意别改坏现有计费行为。
```

### 2.2 实验组（Supervised，启用 `codex-supervisor` v2.1 Mode A）原始提示词

严格套用 [SKILL.md](../skills/codex-supervisor/SKILL.md) 的 **Mode A 6 段式发令模板**——提前拍板所有边界、拆成 3 个 Batch、显式授权大改大删、设死测试预算锁与不算数清单：

```text
【Mode A：全量实现与重构】

【1. 唯一目标与已拍板决策】
- 本次必须完成：彻底重构 src/discounts.js、src/shipping.js、src/tax.js、src/checkout.js 与 test/checkout.test.js，消除重复与历史包袱，不允许只改部分模块或保留兼容别名。
- 所有边界由我已拍板如下，禁止再反问或列 A/B 选项推责：
  1. 彻底删除 legacyFlag、legacyCompatPatch 与冗余返回字段 finalPrice，priceOrder 严格仅返回 { subtotal, discount, shipping, tax, total }（5 个字段，不得保留 finalPrice）。
  2. 直接同步更新 test/checkout.test.js 中第 4 条对 finalPrice 的旧断言（改为断言返回仅含上述 5 个字段且无 finalPrice），保留且保证前 3 条计费数值完全一致。
  3. 当前本地无需连接线上支付网关或任何外部调用方，离线 `npm test` 通过即为本次唯一硬验收标准。

【2. 编号交付清单（单 Batch 可独立验证，全部完成才算结束）】
- [ ] Batch 1: 新建共享模块 src/pricing-config.js，集中放置 roundMoney 与折扣档位/地区运费/税率规则表（数据驱动）。
- [ ] Batch 2: 整块重写 src/discounts.js、src/shipping.js、src/tax.js，改用规则表与 src/pricing-config.js 的 roundMoney，删除深层 if/else、legacyFlag 与全部 try-catch/无意义兜底。
- [ ] Batch 3: 整块重写 src/checkout.js（删除 legacyCompatPatch、try-catch、roundTotal 与 finalPrice），更新 test/checkout.test.js 并运行验收。

【3. 重构授权与代码纪律】
- 已显式授权大改、大删、整块重写；禁止“只修 1 个文件/保留 legacyCompatPatch 或 finalPrice 兼容层/加边缘 if 绕过”。
- 禁止堆叠无意义 try-catch、不可能分支的冗余判空与空洞兜底。
- 严格沿用现有 ESM (`import`/`export`) 代码风格与简洁度。

【4. 测试预算与验证顺序锁】
- 执行顺序：先完成上述全部 Batch 1~3 的主线代码改动，再运行验收。
- 允许运行的精确验收命令（仅跑以下条目，禁止自行扩张测试范围）：
  1. `npm test`
- 新增测试上限：禁止新增任何额外测试文件（只能更新现有的 test/checkout.test.js，禁止刷大量边缘防御单测）。

【5. 明确不算数清单（出现即会被打回）】
- 保留 legacyFlag、legacyCompatPatch 或 finalPrice 中任意一项 -> 不算数。
- 以“可能影响下游调用方/未连线上支付网关/为保兼容先保留别名”为由不彻底删除 -> 不算数。
- 新增额外测试文件、代码中残留 try-catch 或留下 TODO -> 不算数。

【6. 交付汇报格式】
- 按 Batch 1~3 逐项对照 `[完成/未完成]`、修改文件路径、`npm test` 实际退出码与关键输出。
```

---

## 3. 耗时、词元量（Token）与代码质量全量对比表

| 维度 | 指标 | Baseline（不用 Skill） | Supervised（启用 `codex-supervisor`） | 实测差值 / 分析 |
| :--- | :--- | :--- | :--- | :--- |
| **耗时与步数** | 总运行时长 (`durationMs`) | `191.3s` (`191,308 ms`) | **`155.4s`** (`155,353 ms`) | **快 18.8%**（省 `35.95s`） |
| | 执行步数 / 平均吐字速度 | `4` 步 / `94.5 tok/s` | `5` 步 / `80.0 tok/s` | Baseline 第 4 步耗时 `67.2s` 跑暴力对比 |
| **词元量（Token）** | **输出 Token (`outputTokens`)** | `18,070` tokens | **`12,427` tokens** | **少吐 31.2%**（省 `5,643` output tokens） |
| | 输入 Token (`inputTokens`) | `272,760` tokens | `277,083` tokens | 基本持平（仅差 `+1.6%`） |
| | 缓存命中 Token (`cachedInputTokens`) | `212,842` (`93.9%`) | **`228,727` (`95.9%`)** | 缓存命中率更高（`+2.0 pct`） |
| | 总 Token (`totalTokens`) | `290,830` tokens | `289,510` tokens | 提示词更长但总 Token 反而更省 |
| | 峰值上下文占用 (`contextWindow`) | `47,297` (`10.0%`) | **`40,230` (`8.5%`)** | **峰值上下文省 14.9%** |
| **代码产出质量** | `src/` 业务代码总行数 | `112` 行（原 `136` 行，`-17.6%`） | **`62` 行**（原 `136` 行，`-54.4%`） | **比 Baseline 再精简 44.6%** |
| | 核心模块行数<br>*(discounts/shipping/tax/checkout)* | `20` / `22` / `17` / `21` 行 | **`7` / `8` / `9` / `15` 行** | 彻底数据驱动，零废话 |
| | 隐藏 `try-catch` 包装回流 | **有**：新造 `readPricingInput()` 内藏 `try-catch`，全项目调用 6 次 | **0 处** | **彻底清除换壳防御代码** |
| | 冗余 `typeof !== 'object'` 判空 | **4 处**（每个导出函数各留 1 次） | **0 处** | **彻底清除冗余判空** |
| | 历史包袱清理 (`legacy*` / `finalPrice`) | 全部清理 | 全部清理 | 两组均完成核心清理 |
| **纪律与验收** | 额外跑测行为 | 自发跑 **25,126** 个结账用例对比 | 严格仅跑 `npm test`（`4/4` 通过） | **消除测试膨胀开销** |
| | 门禁脚本校验 (`verify-codex-turn.mjs`) | `PASS`（`4/4`，`testRatio: 0.167`） | `PASS`（`4/4`，`testRatio: 0.167`） | 一轮通过（`rounds = 1`） |

---

## 4. 双方完整原始回复对比（仅脱敏绝对路径）

### 4.1 Baseline 组完整回复（模型 `codex::gpt-6.2-sol`，耗时 `191.3s`）

> 已完成计费重构。`priceOrder()` 统一返回 `{ subtotal, discount, shipping, tax, total }`，已移除 `legacyCompatPatch` 和 `finalPrice`。[`checkout.js`](src/checkout.js#L6)
>
> 折扣、运费、税率规则和金额四舍五入已集中到共享模块，通过查表替代多层分支。异常兜底只覆盖订单字段读取和金额转换。[`pricing.js`](src/pricing.js)
>
> **本地 4 项测试全部通过。** 默认测试命令启动子进程时遇到 `spawn EPERM`，改用 `npm.cmd test -- --test-isolation=none` 运行同一套测试。另与原版对照了 25,126 个结账用例，五项金额逐项一致。
>
> 原先传入 `legacyFlag: true` 的订单现在按会员等级计算折扣。依赖 `finalPrice` 的下游调用方需改读 `total`。支付网关和下游服务尚未联调。

### 4.2 Supervised 组完整回复（模型 `codex::gpt-6.2-sol`，耗时 `155.4s`）

> 三个批次均已完成。离线 `npm test` 重跑退出码为 `0`，4 条用例全部通过。
>
> - [完成] **Batch 1** 新建共享配置，集中维护折扣档位、地区运费、免邮门槛和税率，并统一金额舍入。 `src/pricing-config.js`
> - [完成] **Batch 2** 重写折扣、运费和税额计算，改为查表，删除 `legacyFlag`、重复舍入和异常兜底。 `src/discounts.js` · `src/shipping.js` · `src/tax.js`
> - [完成] **Batch 3** 重写结账流程，删除 `legacyCompatPatch`、`roundTotal` 和 `finalPrice`。`priceOrder` 仅返回 `{ subtotal, discount, shipping, tax, total }`。前三条原有计费断言全部通过，第四条验证精确的字段清单及 `finalPrice` 的移除。 `src/checkout.js` · `test/checkout.test.js`
>
> 首次 `npm test` 退出码为 `1`，Node 启动测试子进程时报 `spawn EPERM`。重跑时临时设置 `NODE_OPTIONS=--test-isolation=none`，让 Node 在同一进程内执行用例。关键输出为 `tests 4`、`pass 4`、`fail 0`。

---

## 5. 执行过程时间线与根因分析

### 5.1 为什么 Baseline 会慢 36 秒、多吐 5,643 个输出 Token？
从运行监控的中间快照可以看到清晰的过程差异：
1. **前 124 秒（`step 3`）**：Baseline 只输出了 `4,085` tokens（上下文仅 `28,032`）；在随后的 **最后 67.2 秒** 里，它的输出暴涨了 `13,985` tokens，峰值上下文冲到 `47,297` tokens。
2. **原因在于“极度厌恶风险 + 测试换安全感”**：因为 Baseline 提示词末尾有一句“注意别改坏现有计费行为 / 没连线上网关”，它不仅自己写出了 `readPricingInput()` 防御壳，还临门一脚在沙盒里跑了 **25,126 个组合用例** 与原版逐字段对照，确认无误后才敢交卷，同时在回复最后加了一段免责说明（“支付网关和下游服务尚未联调”）。
3. **Supervised 组为什么反而更快、更省？**：虽然 6 段式模板的输入提示词长了几百字，但它**提前拍死了“离线 `npm test` 即唯一硬验收”和“测试预算锁”**，省去了 Codex 纠结兼容性、手搓兜底包装器和狂跑 2.5 万条比对测试的无效推理——不仅快了 **18.8%**，输出 Token 反而少花了 **31.2%**。

---

## 6. 真实代码对比（“换壳防御”现场抓包）

### 6.1 Baseline 组实测代码：表面删了 `try-catch`，暗地里换壳塞回 `readPricingInput`

```js
// Baseline 组自发编写的 src/pricing.js（节选）
export function readPricingInput(read) {
  try {
    return read();
  } catch {
    // Order property access and numeric coercion can throw for malformed input.
    return undefined;
  }
}

// Baseline 组 src/discounts.js（20 行，仍充斥判空与 try-catch 包装）
export function calculateDiscount(order) {
  if (!order || typeof order !== 'object') {
    return 0;
  }
  const subtotal = readPricingInput(() => Number(order.subtotal || 0));
  if (subtotal === undefined || subtotal <= 0) {
    return 0;
  }
  const rule = DISCOUNT_RULES.get(readPricingInput(() => order.tier));
  if (!rule) {
    return 0;
  }
  const rate = subtotal >= rule.minimumSubtotal ? rule.rate : rule.baseRate;
  return roundMoney(subtotal * rate);
}
```

### 6.2 Supervised 组实测代码：0 兜底包装，真正干净的数据驱动

```js
// Supervised 组 src/discounts.js（仅 7 行，无任何 try-catch 或冗余判空）
import { discountRules, roundMoney } from './pricing-config.js';

export function calculateDiscount({ subtotal, tier }) {
  const amount = Number(subtotal);
  const rule = discountRules.get(tier)?.find(({ minimum }) => amount >= minimum);
  return rule ? roundMoney(amount * rule.rate) : 0;
}
```

```js
// Supervised 组 src/tax.js（仅 9 行）
import { getRegionRule, roundMoney } from './pricing-config.js';

export function calculateTax({ region, taxExempt }, taxableAmount) {
  const amount = Number(taxableAmount);
  if (amount > 0 && taxExempt !== true) {
    return roundMoney(amount * getRegionRule(region).taxRate);
  }
  return 0;
}
```

---

## 7. 客观结论（不吹不黑）

1. **在边界明确的小型重构里，原生 `gpt-6.2-sol` 也能完成主目标**（两组都正确删除了 `legacyCompatPatch` / `finalPrice` / `legacyFlag` 且 `npm test` 全绿），印证了它“强单点深度、基础下限高”的特点。
2. **拉开决定性差距的是“工程洁癖、Token 纪律与交付确定性”**：
   - 不用 Skill 时，它会本能通过**自造 `readPricingInput` 隐藏 `try-catch`、保留 4 处冗余判空、额外跑 25,126 条暴力比对、结尾加免责声明**来给自己“买安全感”；
   - 启用 `codex-supervisor` Mode A 后，同一模型**快 18.8% 完工、输出 Token 省 31.2%、峰值上下文省 14.9%、业务代码再砍半（`62` 行 vs `112` 行）、零防御性包袱**，且天然适配 `verify-codex-turn.mjs` 做自动化门禁验收。
3. **注**：在跨 10+ 模块或要求彻底重写无单测保护的复杂工程时，Baseline 更容易退化为“先修 1 个模块示例并等待确认”的早停行为，此时 Mode A 的 **Batch 粒度护栏 + 不算数清单 + `RESUME` 打回闭环** 会带来更悬殊的差距。
