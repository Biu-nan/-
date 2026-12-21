# 例行任务板（Routine TaskBoard）设计与前端融合方案

- 日期：2026-11-11
- 状态：**阶段 1 已实现并上线（:3000 已重启，21/21 自验证通过），种子任务默认暂停，等 Lance 打开**
- 范围：仅服务「一跨而境」，不含个人 OS、纳物等外部系统

## 0. 结论先行

**不新建一级导航，不新建独立页面。** 把「今日指挥台 → 今日驾驶舱」里已经存在、但彼此不通的 4 个插槽焊成**一块例行板**；定时能力作为「每日选款」工作流的一个属性挂进去，而不是做成一个通用调度中心。

理由：现有插槽的语义已经和目标重合（尤其是「系统总账 · 在跑什么、等谁拍板、卡在哪」），新建板等于制造第二个事实源，违反 Single Source of Truth。

## 1. 现状核查（实测，非推测）

| 项 | 位置 | 现状 |
|---|---|---|
| 今日驾驶舱 | `public/index.html:1763` | `data-view-panel="daily-cockpit"`，今日指挥台默认视图 |
| 系统总账 | `public/index.html:1770` | `#systemLedgerPanel`，文案即「在跑什么、等谁拍板、卡在哪」，数据源 `GET /api/system/state`，**只读聚合** |
| 8 个任务节奏 | `public/index.html:1828` | `daily-rhythm-panel` + `#dailyTaskList` + 计时器，人工清单 |
| 今日等待 | `public/index.html:1822` | `#dailyWaitingAlert` 只显示计数，点击跳 `daily-waiting` |
| 今日待跟进视图 | `public/index.html:385`、`daily-operation-service.js` | `daily-waiting` **不在 NAV_WORKSPACES 里**（`app.js:568`），属孤儿视图，只能被跳转到达 |
| 每日选款（内胆包型雷达） | `public/index.html:1133`、`app.js:576` | `selection-radar`，已有按钮 `#runInsertMarketRadarButton`（`index.html:1142`）手动执行 |
| 三个空占位 | `app.js:577-579` | `daily-check` 今日必做 / `issue-log` 异常阻断 / `daily-review` 待复盘，均 `isPlaceholder: true` |
| 后端调度器 | 全库 grep `setInterval\|node-cron\|cron` | **不存在**。唯一命中 `batch-listing-create.js:414` 是阶段同步心跳，不是调度 |

结论：任务板的「展示骨架」有 70% 已存在，缺的是**统一任务定义 + 执行器 + 定时器**。

## 2. 融合映射（旧插槽 → 新板）

| 现有插槽 | 融合后的角色 | 改动量 |
|---|---|---|
| `#systemLedgerPanel` 系统总账 | **升格为板的头部**，由「只读聚合」变为「一块板的聚合」 | 改数据源，不删组件 |
| `daily-rhythm-panel` 8 节奏 + 计时 | **人工泳道**，保持原样 | 零改动 |
| `#dailyWaitingAlert` 今日等待 | 并入板上「等人」列，不再只是数字 | 小改 |
| `daily-waiting` 孤儿视图 | 降级为板上的筛选（逾期 / 今日到期 / 未来） | 保留路由，导航不挂 |
| `#runInsertMarketRadarButton` | 旁边加「计划」按钮 = 定时任务唯一入口 | 小改 |
| `daily-check`「今日必做」占位 | = 板的默认筛选「今日待执行」，删掉占位页 | 替换 |
| `issue-log`「异常阻断」占位 | = 板的「失败阻断」筛选 | 替换 |
| `selection-radar` | 不变。跑完回写板 | 零改动 |

## 3. 数据模型

新增 `routine-tasks.json`（运行态数据，落 `USER_DATA_DIR` 根，**不入库**）。

```json
{
  "schemaVersion": "1.0",
  "tasks": [
    {
      "task_id": "rt-insert-selection",
      "name": "内胆选品·每日市场选款",
      "workflow": "insert_market_radar",
      "workflow_mode": "luxury_insert",
      "params": {},
      "schedule": { "kind": "daily", "time": "09:00", "enabled": true },
      "stop_at": "CANDIDATES_READY",
      "next_run_at": "2026-11-12T01:00:00.000Z",
      "last_run": {
        "run_id": "rr-20261111-0900",
        "status": "AWAITING_CONFIRM",
        "started_at": "...",
        "ended_at": "...",
        "artifact": "selection-candidates.json",
        "error": ""
      }
    }
  ],
  "runs": []
}
```

### 状态机（单次执行）

```
SCHEDULED → RUNNING → AWAITING_CONFIRM（正常终点，等人）
                    ├→ FAILED（异常，需人介入）
                    ├→ SKIPPED_BUSY（全局锁被人工占用）
                    └→ CATCH_UP（重启后发现漏跑，显式补跑）
```

四种终态全部落盘并展示，**不允许静默消失**。

## 4. 三条硬约束（必须先解决，否则方案不成立）

### 4.1 run-state 是全局单例，定时执行会抢模式

`config.js:89` → `STATE_FILE = USER_DATA_DIR/run-state.json`，单文件、无 taskId 维度；`workflowMode` 是全局字段，`app.js:12819` `selectWorkflowMode()` 直接 `PUT /api/workflow-mode` 改全局状态。

⇒ 定时跑内胆选品会把全局模式切成 `luxury_insert`，**打断你正在手动做的乳贴上品**。

**对策（窄版）**：引入进程内 + 落盘的**全局执行锁**（同一时刻只允许一个 workflow 运行）。锁被占时：
- 不排队、不抢占；
- 本次记为 `SKIPPED_BUSY`，板上黄标「被人工操作占用，已跳过」；
- `next_run_at` 推到明天，**不做当日多次重试**。

代价：一天只有一次机会。收益：绝不干扰人工操作。这是 fail-closed 的正确取舍。

### 4.2 看门狗重启会静默丢掉内存定时器

现役 :3000 由看门狗每 15s 探活、随时拉起。`setInterval` 一死，任务不会被触发，且无任何提示。

**对策**：调度表持久化 `next_run_at`；服务启动时扫一遍，`next_run_at < now` 且当日未执行 → 记 `CATCH_UP` 并补跑一次；若已过允许窗口（如超过 12:00）→ 记 `MISSED` 并在板上红标，**不补跑**。

启动补偿必须幂等：同一天同一 task 最多补跑一次（用 `last_run.date` 去重）。

### 4.3 日切窗口必须避开

北京时间 15:00–17:00 平台数据归零/日切，此时抓数会写入假零。

**对策**：保存计划时校验，落在 15:00–17:00 直接拒绝并说明原因；默认建议窗口 09:00–14:00。

## 5. 接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/routine/tasks` | 任务定义 + 今日状态 + 下次触发 |
| POST | `/api/routine/tasks` | 新建 |
| PATCH | `/api/routine/tasks/:id` | 改时间 / 启停 |
| POST | `/api/routine/tasks/:id/run` | 手动立即执行（手动重跑走同一入口） |
| POST | `/api/routine/tasks/:id/ack` | 确认候选 → 进 Listing（Human Gate） |
| GET | `/api/routine/runs?date=` | 执行记录 |

调度器：`server.js` 内 `setInterval(tick, 30_000)`，tick 只做「读表 → 比对 `next_run_at` → 抢锁 → 触发」，无状态、可重入。

## 6. 分阶段实施

**阶段 1（垂直打穿，先只做内胆选品一条）**
1. `routine-tasks.json` + `routine-task-service.js`（定义 / 状态机 / 落盘 / 幂等）
2. 全局执行锁
3. `routine-scheduler.js`（tick + 启动补偿）
4. `daily-cockpit` 头部插入例行板（复用 `systemLedgerPanel` 位置），4 状态 + 2 泳道
5. `selection-radar` 加「计划」按钮
6. `app.js?v=20261111-1`

验收：真实跑通「到点自动起 → 产出候选 → 停在待你确认 → 板上可见」连续 3 天，且期间手动操作不被打断。

**阶段 2**：接第二个工作流（乳贴标准 Listing 批量），验证多任务串行排期。

**阶段 3**：合并 `daily-waiting` 孤儿视图为筛选；替换 `daily-check` / `issue-log` 占位。

## 7. 未决 / 风险

- **候选确认后的动作边界**：`ack` 之后是自动跳 `selection-radar` 让人接手，还是自动启动 Listing 流程？建议前者（人不点不跑）。
- **`AWAITING_CONFIRM` 过期策略**：候选放着不确认，多久失效？建议 24h 后标 `STALE` 但不删。
- **多任务同时间冲突**：阶段 1 只有一个任务，暂不处理；接第二个工作流时必须定义优先级或串行排队。
- **失败重试**：按已定边界，**不做自动重试**，只做「板上红标 + 手动重跑」。

## 8. 已裁决（2026-11-11）

| 问题 | 裁决 |
|---|---|
| 确认候选后 | **自动跳 `selection-radar`** 由人接手，不自动启动 Listing。`POST /ack` 返回 `nextView: "selection-radar"`，前端直接切视图 |
| 候选过期 | **24h 后标 `STALE`，不删除记录**；`reconcile()` 负责，`runs` 只保留最近 300 条 |

## 9. 实现记录（阶段 1）

### 新增文件

| 文件 | 作用 |
|---|---|
| `dist/src/routine-task-service.js` | 任务定义、排期计算（Asia/Shanghai 固定 UTC+8）、状态机、落盘 |
| `dist/src/routine-scheduler.js` | 30s tick、启动补偿、全局执行锁、跳过分支 |
| `scripts/verify-routine-tasks.mjs` | 21 条自验证断言（不依赖 :3000、不写真实数据） |
| `routine-tasks.json` | 运行态数据（种子任务 1 条，默认 `enabled:false`） |

### 改动

- `dist/src/config.js`：`+ ROUTINE_TASKS_FILE`
- `dist/src/server.js`：`+6` 个 `/api/routine/*` 路由；`listen` 后 `routineScheduler.boot()`；`SIGTERM/SIGINT` 里 `stop()`
- `public/index.html`：`daily-cockpit` 头部插入 `#routineBoard`（含机器/人工双泳道，`#dailyWaitingAlert` 整体迁入）；`selection-radar` 加「设置定时计划」；版本号 `app.js?v=20261111-1` / `styles.css?v=20261111-1`
- `public/app.js`：`+约 380 行`渲染与交互（可见才拉、指纹去重，与系统总账同策略）
- `public/styles.css`：`+47 行`例行板样式

### 实现期新发现（比设计文档多一层保护）

`LuxuryInsertService.selectMode()` 在有在途商品时会**主动抛错**（`state.chatUrl || completedPhase || luxuryInsert.taskId` 非空）。
所以定时任务实际有两道锁：

1. `store.running === true` → 跳过
2. `selectMode` 抛错（有在途商品）→ **在跑任何业务之前**就退出，记 `SKIPPED_BUSY` 而非 `FAILED`

第 2 条很关键：它保证「切模式被拒」时**一个副作用都没发生**，所以按跳过处理是对的，不该报警。

### 验收证据

- `node scripts/verify-routine-tasks.mjs` → **21/21 通过**
- 备用端口 `:3999` 独立启动 + 接口实测：列表 / 日切拒绝（15:30 → 400）/ 改时间 / 启用 / 无候选时 ack 拒绝 / 回滚，全部符合预期
- `:3000` 重启后：`GET /api/routine/tasks` 正常返回，页面含 `#routineBoard`，`app.js?v=20261111-1` 生效

