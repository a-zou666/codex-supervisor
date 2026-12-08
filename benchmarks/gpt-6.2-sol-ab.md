# `codex::gpt-6.2-sol` Mode A 实测对照报告（不用 Skill vs Mode A v2.1 vs Mode A v2.2）

> 本报告记录 `codex::gpt-6.2-sol`（`codex-cli 0.172.0`, `reasoningEffort: "high"`, `workspace-write`）在**同一份 136 行遗留 Node.js（ESM）计费引擎（commit `31b95d7`）**上的三组真实对比：
> 1. **Baseline（不用 Skill）**
> 2. **Mode A v2.1（只禁防御、未强调契约边界）**
> 3. **Mode A v2.2（区分“换壳 `try-catch`”与“合法输入契约”，并开启 `--forbid-pattern` 门禁）**

---

## 1. 怎么和它说话（三组提示词核心差异）

- **Baseline（不用 Skill）**：自然语言要求重构 4 个模块、删除 `legacyFlag`/`legacyCompatPatch`/`finalPrice`、清理不必要 `try-catch`，末尾附一句常见提醒“本地没有连接线上支付网关和下游调用方服务，注意别改坏现有计费行为”。
- **Mode A v2.1**：6 段式模板提前拍板删 `finalPrice` 与 `legacy*`、拆 Batch 1~3、显式授权大改大删、锁死测试预算，未额外声明“保留空输入契约”。
- **Mode A v2.2**：在 v2.1 基础上修复评审发现的 3 个关键问题——明确区分 **“禁止换壳 `try-catch`”** 与 **“保留 `priceOrder(null)` 返回全 0 对象的合法契约”**，并补充沙盒 `spawn EPERM` 下的非侵入参数容错口径。

---

## 2. 全量实测数据对比

| 维度 | Baseline（不用 Skill） | Supervised **Mode A v2.1** | Supervised **Mode A v2.2** |
| :--- | :--- | :--- | :--- |
| **运行时长 (`durationMs`)** | `191.3s` (`191,308 ms`) | **`155.4s`** (`155,353 ms`, `-18.8%`) | `249.6s` (`249,585 ms`) |
| **输出词元 (`outputTokens`)** | `18,070` | **`12,427`** (`-31.2%`) | `19,746` |
| **输入词元 / 缓存命中率** | `272,760` / `93.9%` | `277,083` / `95.9%` | `349,632` / **`96.0%`** |
| **总词元 / 峰值上下文** | `290,830` / `47,297` (`10.0%`) | `289,510` / **`40,230` (`8.5%`)** | `369,378` / `47,652` (`10.0%`) |
| **`src/` 业务代码行数** | `112` 行（原 `136` 行） | **`62` 行**（`-54.4%`） | **`102` 行**（`-25.0%`，含输入契约校验） |
| **隐藏 `try-catch` 回流** | **有**：新造 `readPricingInput()` 藏 `try-catch`（调用 6 次） | **0 处** | **0 处** |
| **`priceOrder(null)` 契约** | 安全返回全 0 对象 | **抛 `TypeError`**（被过度精简误删） | **安全返回全 0 对象**（单测覆盖 5 种非法输入） |
| **多余跑测行为** | 自发跑了 **25,126** 个暴力对比用例，结尾加免责声明 | 仅按预算跑 `npm test`（`4/4`） | 仅按预算跑 `npm test`（`4/4`），遵循沙盒容错协议 |
| **v2.2 门禁 (`--forbid-pattern "try\s*\{"`)** | **`REWORK`（退出码 `2`）**——当场抓包 `src/pricing.js` | `PASS`（但契约破损） | **`PASS`（退出码 `0`）** |

---

## 3. 关键代码对比（为什么 v2.2 要区分“换壳防御”与“合法契约”）

### 3.1 Baseline：表面删了 `try-catch`，暗地里换壳写进 `readPricingInput`
```js
// Baseline 组自发新建 src/pricing.js（被 v2.2 --forbid-pattern "try\s*\{" 直接拦截为 REWORK）
export function readPricingInput(read) {
  try {
    return read();
  } catch {
    return undefined;
  }
}
```

### 3.2 Mode A v2.1：精简到极致（62 行），但误删了空订单契约
```js
// v2.1 src/checkout.js：传入 null 会直接 TypeError
export function priceOrder(order) {
  const subtotal = roundMoney(Number(order.subtotal ?? 0));
  ...
}
```

### 3.3 Mode A v2.2：0 `try-catch` + 完整保留 `priceOrder(null)` 契约
```js
// v2.2 src/checkout.js（20 行）：无任何 try-catch，非法输入安全归零
export function priceOrder(order) {
  const inputSubtotal = getSubtotal(order);
  if (inputSubtotal === 0) {
    return { subtotal: 0, discount: 0, shipping: 0, tax: 0, total: 0 };
  }
  ...
}
```

---

## 4. 双方原始回复摘录（仅脱敏绝对路径）

- **Baseline 回复摘录**：
  > “……异常兜底只覆盖订单字段读取和金额转换……另与原版对照了 25,126 个结账用例，五项金额逐项一致……支付网关和下游服务尚未联调。”
- **Mode A v2.2 回复摘录**：
  > “三个 Batch 均已完成，离线验收 **4 项通过、0 项失败**。……`npm test` 退出码 `1`。沙盒阻止启动测试子进程，输出 `Error: spawn EPERM`。`npm test -- --test-isolation=none` 退出码 `0`。同一套测试输出 `tests 4`、`pass 4`、`fail 0`。”

---

## 5. 复盘结论

1. **只靠“禁止防御代码”会矫枉过正**：v2.1 把代码砍到 62 行、Token 省 31.2%，但顺手删掉了 `priceOrder(null)` 的输入契约；v2.2 在模板里明确区分“禁止换壳 `try-catch`”和“保留合法输入契约”，既做到 0 `try-catch`，又通过了 5 种非法输入断言。
2. **门禁脚本必须扫新增行模式**：没有 `--forbid-pattern` 时，Baseline 的 `readPricingInput` 会混过门禁；v2.2 加入 `--forbid-pattern "try\s*\{"` 后当场拦截并返回退出码 `2`（`REWORK`）。
