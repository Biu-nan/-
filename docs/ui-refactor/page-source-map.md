# UI01 页面与数据来源映射

静态盘点：6 个一级工作区、32 个导航项、72 个视图；40 个未直接挂一级导航。未复验业务上线。

## 导航与视图

| viewId | 原标签 | 源码声明 | 目标归属 | 处置 | 证据 |
|---|---|---|---|---|---|
| v2-home-dashboard | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:148 |
| goal-center | 年目标 | placeholder | 目标与计划 | replace-placeholder-with-real-consumer | public/index.html:325 |
| goal-planning | 月规范 | placeholder | 目标与计划 | replace-placeholder-with-real-consumer | public/index.html:337 |
| goal-progress | 日行动 | placeholder | 目标与计划 | replace-placeholder-with-real-consumer | public/index.html:349 |
| goal-decomposition | 周计划 | placeholder | 目标与计划 | replace-placeholder-with-real-consumer | public/index.html:361 |
| goal-gap | Backlog | placeholder | 目标与计划 | replace-placeholder-with-real-consumer | public/index.html:373 |
| daily-waiting | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:385 |
| daily-check | 今日必做 | placeholder | 今日指挥台 | replace-placeholder-with-real-consumer | public/index.html:398 |
| daily-review | 待复盘 | placeholder | 今日指挥台 | replace-placeholder-with-real-consumer | public/index.html:410 |
| time-record | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:422 |
| ad-center | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:434 |
| service-center | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:447 |
| inventory-center | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:460 |
| ad-review | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:473 |
| action-review | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:485 |
| issue-review | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:498 |
| data-quality-review | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:511 |
| weekly-review | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:532 |
| monthly-review | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:544 |
| review-insights | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:556 |
| issue-log | 异常阻断 | placeholder | 今日指挥台 | replace-placeholder-with-real-consumer | public/index.html:569 |
| knowledge-center | SOP | placeholder | 复盘与知识 | replace-placeholder-with-real-consumer | public/index.html:582 |
| prompt-library | Prompt 库 | placeholder | 复盘与知识 | replace-placeholder-with-real-consumer | public/index.html:594 |
| skill-library | 产品知识 | placeholder | 复盘与知识 | replace-placeholder-with-real-consumer | public/index.html:606 |
| knowledge-base | 规则库 | placeholder | 复盘与知识 | replace-placeholder-with-real-consumer | public/index.html:618 |
| loop-engineering | 案例库 | placeholder | 复盘与知识 | replace-placeholder-with-real-consumer | public/index.html:630 |
| automation-candidates | 术语与标准 | placeholder | 复盘与知识 | replace-placeholder-with-real-consumer | public/index.html:642 |
| agent-center | 自动化工具 | placeholder | 设置与数据 | replace-placeholder-with-real-consumer | public/index.html:654 |
| agent-chatgpt | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:666 |
| agent-codex | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:671 |
| agent-qclaw | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:676 |
| agent-marvis | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:681 |
| agent-chrome-ai | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:686 |
| agent-dianxiaomi | 店小秘上品·乳贴 | ready-in-navigation | 业务场景 | retain-and-add-context | public/index.html:691 |
| batch-listing | 批量上架 | ready-in-navigation | 业务场景 | retain-and-add-context | public/index.html:782 |
| batch-listing-create | 批量制作(Listing) | ready-in-navigation | 业务场景 | retain-and-add-context | public/index.html:827 |
| research-center | 爆款拆解 | ready-in-navigation | 业务场景 / 市场与选品 | retain-and-add-context | public/index.html:866 |
| agent-image-tools | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:965 |
| agent-ad-tools | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:970 |
| personal-center | 团队成员及权限 | placeholder | 设置与数据 | replace-placeholder-with-real-consumer | public/index.html:975 |
| diary | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:987 |
| personal-todo | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:992 |
| personal-time | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:997 |
| personal-review | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1002 |
| selection-overview | 选品 | ready-in-navigation | 业务场景 | retain-and-add-context | public/index.html:1007 |
| selection-board | 选品看板 | ready-in-navigation | 业务场景 | retain-and-add-context | public/index.html:1030 |
| selection-radar | 每日选款 | ready-in-navigation | 今日指挥台 | retain-and-add-context | public/index.html:1133 |
| product-selection | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1173 |
| materials | 上品 | ready-in-navigation | 业务场景 | retain-and-add-context | public/index.html:1220 |
| connection | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1345 |
| identity | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1373 |
| planning | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1397 |
| images | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1513 |
| content | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1550 |
| archive | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1580 |
| profiles | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1596 |
| queue | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1696 |
| daily-cockpit | 今日总览 | ready-in-navigation | 今日指挥台 | retain-and-add-context | public/index.html:1764 |
| commerce-dashboard | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:1990 |
| commerce-products | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:2015 |
| operation-pool | 运维 | ready-in-navigation | 业务场景 | retain-and-add-context | public/index.html:2076 |
| commerce-product-detail | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:2092 |
| listing-matrix | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:2113 |
| data-tasks | 数据导入 | ready-in-navigation | 设置与数据 | retain-and-add-context | public/index.html:2318 |
| operation-actions | 日报沉淀 | ready-in-navigation | 今日指挥台 | retain-and-add-context | public/index.html:2373 |
| operation-review | 复盘 | ready-in-navigation | 业务场景 | retain-and-add-context | public/index.html:2415 |
| system-status | 系统规则 | placeholder | 设置与数据 | replace-placeholder-with-real-consumer | public/index.html:2431 |
| sync-status | 系统检查 | placeholder | 设置与数据 | replace-placeholder-with-real-consumer | public/index.html:2443 |
| output-folder | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:2456 |
| advanced-settings | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:2469 |
| environment-settings | 原二级/历史视图 | not-in-primary-navigation | 按 UI04 路由表收口；保留原视图 | retain-and-add-context | public/index.html:2482 |
| store-settings | 店铺与环境 | ready-in-navigation | 设置与数据 | retain-and-add-context | public/index.html:2494 |

## 数据来源与权威

### ceo-workspace
- 所有者：既有 CEO 任务运行时；以 H04 有效资源指定为准
- 入口：public/ceo-command-center.js
- 接口：http://<same-host>:3173/api/ceo/
- 读：me；context；tasks；plans；operating-brief；daily-reviews；replanning-brief；tasks/:id；tasks/:id/evidence-check
- 写：session；drafts；import；tasks/:id/commands；daily-reviews；replans
- 标识：contextId / taskId / version / planId / operationId
- 状态来源：public/ceo-tasks.js; dist/src/ceo-task-workspace.js
- 实际可用性：dist/src/ceo-task-http.js 默认非 fixture 写受限；部分 GET 可返回 READ_MODEL_UNCONFIGURED。未复验现役路由。

### routine
- 所有者：dist/src/routine-task-service.js
- 入口：public/app.js
- 接口：/api/routine/tasks
- 读：GET collection
- 写：POST collection；PATCH :id；POST :id/run；POST :id/ack
- 标识：task_id / run_id / last_run
- 状态来源：RUN_STATUS in routine-task-service.js
- 实际可用性：有实际前后端代码；本次不触发定时或运行。

### ledger
- 所有者：dist/src/system-state.js（只读聚合，不是任务写入权威）
- 入口：public/app.js / public/index.html#systemLedgerPanel
- 接口：/api/system/state
- 读：GET aggregate
- 写：无
- 标识：source-specific IDs; see sourceRef
- 状态来源：原来源状态及聚合映射；旧映射不能当新业务语义
- 实际可用性：需 UI03 保留来源差异、陈旧和待核验。

### legacy-business
- 所有者：既有专业服务与各自正式记录
- 入口：public/app.js / selection-board.js / draft-executor-panel.js
- 接口：按原专业处理函数关联（见 api-calls.md）
- 读：existing request calls
- 写：existing authorized business handlers only
- 标识：product/store/listing/SKU IDs by source
- 状态来源：各原服务；UI03/UI05 逐一映射
- 实际可用性：静态入口不等于真实外部能力；UI27–UI32 按业务逐项回归。

## 复用原开发任务

- H02/H04/H05/H06：消费原身份、资源权威、事件和入口；不复制。
- I01/I02/I03/I05：消费实际可信事实与诊断；缺失只降级对应领域。
- J01–J06：多周期计划、复盘及驾驶舱已有实现逐一复用。
- K01–K06：能力注册、实际授权、执行锁、核验、接管和恢复由原运行时负责。
- 原 CEO 开发看板是并行源，原经营 Taskboard 是运行权威，UI 新看板仅记录开发。

## 回归基线

本次在白名单当前源码快照上运行四个既有前端专项：20 项通过、0 失败。详见 evidence/UI01-baseline-tests.txt；不等同于全部应用回归或生产验收。

## 当前修改者与工作区

原主目录保持其他开发者原归属；隔离 UI 文件由 Codex 单一修改。原生 worktree 工具两次无法识别本机 F: 仓库，使用已忽略 .worktrees 下的 Git worktree 回退；无服务/业务状态变更。

## 首轮风险

- app.js 为大文件，挂载、模式切换与 DOM 引用耦合；先接独立模块、保留原 viewId。
- CEO :3173 与主应用例行接口不是同一来源；需按命名空间关联，不能在 UI 自造统一真相。
- 页面内固定旧目标数字不作为有效目标来源。
- 数据源当前可用性按实际接口返回，READ_MODEL_UNCONFIGURED/缺接线不能显示成功。
