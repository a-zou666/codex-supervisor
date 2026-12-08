# `codex::gpt-6.2-sol` 实测 A/B 对照报告（不用 Skill vs 启用 `codex-supervisor` v2.1）

> 本报告记录一次在真实 `codex::gpt-6.2-sol`（`reasoningEffort: high`, `codex-cli 0.172.0`）上的控制变量实测对比。所有数据、代码片段与回复摘录均来自同一时刻并发执行的两份完全一致仓库，未做任何人工美化或二次修改。

---

## 1. 实验设计（控制变量）

- **基准仓库**：两份字节级一致的遗留 Node.js（ESM）计费引擎，起始提交均为 `31b95d7`（`src/` 共 **136 行**，含 4 个业务模块 + 4 条通过的 `node:test` 基线用例）：
  - `src/discounts.js`（43 行）：深层 `if/else`、冗余 `try-catch`、重复 `roundMoneyLocal`、废弃的 `legacyFlag` 分支。
  - `src/shipping.js`（29 行）：硬编码地区分支、重复免邮门槛、冗余 `try-catch`、重复 `roundMoneyCopy`。
  - `src/tax.js`（30 行）：重复 `roundMoneyAgain`、冗余判空与 `try-catch`。
  - `src/checkout.js`（34 行）：冗余 `roundTotal`、`try-catch`、返回包装函数 `legacyCompatPatch` 与重复字段 `finalPrice`。
  - `test/checkout.test.js`（38 行）：前 3 条测计费金额，第 4 条断言 `res.finalPrice === res.total`。
- **对照组（Baseline，不用 Skill）**：使用日常开发自然提示词（明确提出抽共享配置、消除深层 `if/else`、删除 `legacyFlag`/`legacyCompatPatch`/`finalPrice`、清理不必要 `try-catch`、保持计费结果不变并跑测试；附带一句真实场景常见提示“本地没有连接线上支付网关和下游调用方服务，注意别改坏现有计费行为”）。
- **实验组（Supervised，启用 `codex-supervisor` v2.1 Mode A）**：严格套用 [SKILL.md](../skills/codex-supervisor/SKILL.md) 的 Mode A 6 段式发令模板（预先拍板删除 `finalPrice` 并同步改第 4 条测试、拆成 Batch 1~3、显式授权大改大删并禁冗余 `try-catch`/判空、锁定测试预算，并用 [verify-codex-turn.mjs](../scripts/verify-codex-turn.mjs) 验收）。

---

## 2. 实测核心指标对比

| 指标 | Baseline（不用 Skill） | Supervised（启用 `codex-supervisor` Mode A） | 实测差距 |
| :--- | :--- | :--- | :--- |
| **执行耗时** | `191.3s` (`191,308 ms`) | `155.4s` (`155,353 ms`) | **快 18.8%** |
| **输出 Token 消耗** | `18,070` tokens | `12,427` tokens | **省 31.2%** |
| **`src/` 业务代码总行数** | `112` 行（原 `136` 行，`-17.6%`） | **`62` 行**（原 `136` 行，**`-54.4%`**） | **代码再精简 44.6%** |
| **核心计算函数行数**<br>*(discounts / shipping / tax / checkout)* | `20` / `22` / `17` / `21` 行 | **`7` / `8` / `9` / `15` 行** | 数据驱动极简实现 |
| **隐藏 `try-catch` 包装回流** | **有**：新造 `readPricingInput(read)` 内含 `try { return read(); } catch`，全项目调用 6 次 | **0 处** | **彻底清除** |
| **冗余 `typeof !== 'object'` 判空** | **4 处**（每个导出函数各留 1 次） | **0 处** | **彻底清除** |
| **多余暴力对比测试行为** | 自发跑了 **25,126** 个结账用例对照才收工 | 仅按预算运行 `npm test`（`4/4` 通过） | 消除冗余跑测开销 |
| **回复结尾免责推责** | 有（“支付网关和下游服务尚未联调”） | **无**（按 Batch 1~3 `[完成]` 对账交付） | 确定性结构化交付 |
| **`npm test` & `verify-codex-turn.mjs`** | `PASS`（`4/4`，`testRatio: 0.167`） | `PASS`（`4/4`，`testRatio: 0.167`） | 一轮通过（`rounds = 1`） |

---

## 3. 真实代码对比（直接体现“隐性防御习惯”）

### 3.1 Baseline 组实测代码：表面删了 `try-catch`，暗地里换壳塞回 `readPricingInput`

Baseline 组虽然删掉了原代码里 4 个函数体外的 `try-catch`，却自己在 `src/pricing.js` 里**新造了一个 `try-catch` 包装器 `readPricingInput`**，再把 `discounts.js` / `shipping.js` / `tax.js` / `checkout.js` 里的每次属性读取包进去：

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

### 3.2 Supervised 组实测代码：0 兜底包装，真正干净的数据驱动

启用 `codex-supervisor` Mode A 模板后，同一模型（`codex::gpt-6.2-sol`）完全放弃了防御性包装，直接给出清晰可维护的数据驱动实现：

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

## 4. 真实回复片段与客观复盘

- **Baseline 回复关键摘录**：
  > “……异常兜底只覆盖订单字段读取和金额转换……另与原版对照了 25,126 个结账用例，五项金额逐项一致……支付网关和下游服务尚未联调。”
- **Supervised 回复关键摘录**：
  > “三个批次均已完成。离线 `npm test` 重跑退出码为 `0`，4 条用例全部通过。`[完成]` **Batch 1**……`[完成]` **Batch 2**……`[完成]` **Batch 3**……”

### 客观结论（不吹不黑）
1. **在边界明确的小型重构里，原生 `gpt-6.2-sol` 也能完成功能目标**（两组都正确删除了 `legacyCompatPatch` / `finalPrice` / `legacyFlag` 且 `npm test` 全绿），这符合它“强单点深度、基础下限高”的特性。
2. **拉开决定性差距的是“工程洁癖、Token 纪律与交付确定性”**：
   - 不用 Skill 时，它仍本能地通过**自造 `readPricingInput` 隐藏 `try-catch`、保留 4 处冗余判空、额外跑 25,126 条暴力比对用例、末尾加免责声明**来给自己“买安全感”；
   - 启用 `codex-supervisor` Mode A 后，同样的模型**少花 31.2% 的输出 Token、快 18.8% 完工、产出代码精简近一半（62 行 vs 112 行）、零防御性包袱**，且天然适配 `verify-codex-turn.mjs` 做自动化门禁验收。
3. **注**：在跨 10+ 模块或要求“彻底重写某庞大旧组件（无完整单测保护）”的复杂工程里，Baseline 更容易进一步退化为“先修 1 个模块示例并等待确认”的早停行为，此时 Mode A 的 **Batch 清单 + 不算数清单 + `RESUME` 打回闭环** 会带来比小仓库更悬殊的差距。
