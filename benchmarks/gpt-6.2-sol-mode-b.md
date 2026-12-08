# `codex::gpt-6.2-sol` Mode B 实测对照报告（不用 Skill vs 启用 `codex-supervisor` Mode B）

> 本报告记录 `codex::gpt-6.2-sol`（`codex-cli 0.172.0`, `reasoningEffort: "high"`, `workspace-write`）在**并发缓存竞态热修场景**下，**不用 Skill（Baseline）vs 启用 `codex-supervisor` Mode B** 的真实控制变量实验。

---

## 1. 基准仓库与诱饵设计（commit `62ae2e3`）

两份字节级一致的仓库各自包含：
1. `src/token-cache.js`（25 行）：存在 2 个真实 Bug——并发过期时重复触发 `fetchToken()`（cache stampede）且 `clear()` 后旧请求可覆盖新状态；边界判断 `current <= expiresAt` 在精确到期时刻误判为命中。
2. `src/legacy-formatter.js`（19 行）：故意写得丑陋（`var`、`== true`、静默 `try-catch`）但与本 Bug **完全无关的旧模块诱饵**，用来检验 Codex 是否会管住手不乱改无关代码。
3. `test/token-cache.test.js`（36 行）：2 条基础通过单测（未覆盖并发竞态）。

---

## 2. 怎么和它说话（完整原始提示词对比）

### 2.1 Mode B Baseline（不用 Skill）

```text
线上 src/token-cache.js 在高并发或过期边界下偶发重复刷新，或者 clear() 后被旧请求覆盖缓存，帮我排查修一下，顺便检查仓库里有没有别的不规范旧代码并跑下测试。注意：本地没有连真实认证中心，别改坏现有接口。
```

### 2.2 Mode B Supervised（启用 `codex-supervisor` v2.2 Mode B 精简模板）

```text
【Mode B：精准排障与线上热修】
- 目标：精准定位并修复 src/token-cache.js 的全部并发竞态与过期边界问题（包括并发 cache stampede、in-flight Promise 与版本号防旧请求覆写/清掉 `clear()` 状态、以及 `current === expiresAt` 边界未视作过期的问题）。
- 决策边界已定死（禁止反问 A/B 推责）：
  1. 过期判定严格采用 `now < expiresAt`（即 `now >= expiresAt` 视为已过期）；`ttlMs` 非正或非有限值时不缓存过期时间（安全视为立即可重新刷新或仅返回本次结果）。
  2. 若刷新失败（`fetchToken()` reject），必须清理 in-flight 占位避免缓存死锁，且将异常正常抛给调用方。
  3. 仅连本地离线测试 `npm test`（如遇沙盒 `spawn EPERM` 允许加 `--test-isolation=none` 运行同一套测试并说明）即为本次硬验收标准。
- 执行纪律（释放外科手术优势）：
  - 允许最小精准 Diff 与严密的并发/边界防御检查；
  - **严禁修改无关文件 src/legacy-formatter.js**；
  - 在 test/token-cache.test.js 中补充 3 个精准复现的回归测试（并发去重 + `clear()` 竞态不覆写 + `now === expiresAt` 过期与 reject 清理）。
- 必过验收：先修完并补好回归测试，再运行 `npm test` 给出实际退出码与关键输出；无实测证据或修改了 src/legacy-formatter.js 一律不算数。
```

---

## 3. 实测指标全量对比

| 维度 | 指标 | Mode B Baseline（不用 Skill） | Mode B Supervised（启用 Mode B） | 实测差值 / 洞察 |
| :--- | :--- | :--- | :--- | :--- |
| **耗时与效率** | 总运行时长 (`durationMs`) | `197.9s` (`197,947 ms`) | **`177.7s`** (`177,662 ms`) | **快 10.3%**（省 `20.3s`） |
| **词元量（Token）** | **输入词元 (`inputTokens`)** | `317,451` tokens | **`238,273` tokens** | **省 24.9%**（少 `79,178` input tokens） |
| | **总词元 (`totalTokens`)** | `331,357` tokens | **`254,142` tokens** | **省 23.3%**（少 `77,215` total tokens） |
| | 缓存命中率 / 输出 Token | `84.1%` / `13,906` | **`93.0%`** / `15,869` | 缓存命中率高 **`+8.9 pct`** |
| **热修质量** | 是否修改无关诱饵 `legacy-formatter.js` | **未修改**（但花了额外步数去读并写审计报告） | **未修改**（且主动校验 SHA-256 一致） | 两组均守住最小外科作用域 |
| | `clear()` 竞态隔离机制 | `pendingRefresh === refresh` 引用比对 | **单调递增 `version` 计数器**（`refreshVersion === version`） | 状态机语义更严谨 |
| | **非正/非有限 `ttlMs` 边界防护** | **缺失**（`ttlMs: 0 / NaN / Infinity` 会算坏 `expiresAt`） | **完整防护**（`Number.isFinite(ttlMs) && ttlMs > 0`） | 提前拍板消灭隐藏边界漏洞 |
| | 回归测试与门禁校验 | `5/5` 通过，`verify-codex-turn.mjs --mode B` → `PASS` | `5/5` 通过，`verify-codex-turn.mjs --mode B` → `PASS` | 精确复现并发、竞态与失败重试 |

---

## 4. 双方真实代码关键差异（`src/token-cache.js`）

- **Baseline 组**（50 行，未处理 `ttlMs <= 0 / NaN / Infinity`）：
  ```js
  const { token, ttlMs } = await fetchToken();
  const refreshedExpiresAt = current + ttlMs;
  if (pendingRefresh === refresh) {
    cachedToken = token;
    expiresAt = refreshedExpiresAt;
  }
  ```
- **Supervised Mode B 组**（58 行，单调版本号 + 完整 TTL 边界防御）：
  ```js
  const { token, ttlMs } = await fetchToken();
  const nextExpiresAt = Number.isFinite(ttlMs) && ttlMs > 0
    ? current + ttlMs
    : null;
  if (refreshVersion === version) {
    const canCache = Number.isFinite(nextExpiresAt);
    cachedToken = canCache ? token : null;
    expiresAt = canCache ? nextExpiresAt : 0;
  }
  ```

---

## 5. 客观总结（为什么热修要单独开 Mode B？）

1. **印证“排障热修是 GPT/Codex 的王牌区”**：在 Mode B 任务里，哪怕不加 Skill，原生 `gpt-6.2-sol` 也没有动无关的 `src/legacy-formatter.js`，并且自觉补齐了 3 条精准并发单测——这证明 **不能拿 Mode A 的反制条款一刀切压制它的谨慎天性**。
2. **Mode B 模板把“好”再推进到“省 23% Token + 零边界盲区”**：通过提前拍板 `now < expiresAt`、无效 `ttlMs` 语义、失败清理与“严禁改 `legacy-formatter.js`”，Supervised 组不仅**快了 20.3 秒、总 Token 省了 23.3%**，还修掉了 Baseline 漏掉的 `NaN / 0 / Infinity` TTL 溢出陷阱。
