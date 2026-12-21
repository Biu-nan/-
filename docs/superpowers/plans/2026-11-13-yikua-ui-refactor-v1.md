# 一跨 UI 改造 1.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. 用户明确指定协作方式后才切换为 superpowers:subagent-driven-development。Steps use checkbox syntax for tracking.

**Goal:** 将一跨公司级 UI 1.0 落为可操作、可协作、可观察并可管理流程与 Agent 的经营工作系统。

**Architecture:** 复用现有专业页面，以对象/任务/运行契约关联三视角；先完成首条人工、协作、核验闭环，再推广公司级界面。流程、Agent、授权策略分别版本化，不新增正式任务或日志权威。

**Tech Stack:** 现有 HTML/CSS/ESM、Node/Express/SQLite；dist/src 为实际服务源码；不新增框架。

**Spec:** docs/UI_REFACTOR_V1_SPEC.md

**Authority:** docs/UI_REFACTOR_BACKLOG_V1.json（revision 58），本 Markdown 与看板由同源生成；修改任务先改 JSON，再运行生成器。

## Global Constraints

- 当前已授权连续推进 UI 1.0 工程。按真实交付与证据更新；隔离实现不等于现役应用已上线。
- 技术沿用原生 HTML/CSS/ESM + Node/Express/SQLite；dist/src 是实际服务源码，无 npm run build。
- 复用现有经营任务、审批、事件、核验与正式资源权威；不新造 ERP、任务库、日志或 Agent 框架。
- 应用实施前选合适隔离工作区并核对当前修改者，保留已有未提交代码；不擅自派发协作者。
- 每项外部业务写、生产切换、身份/权限变更按已有有效具体授权；看板不自动放行。
- 工程实现、真实接线、验证、业务验收、发布分列；资料缺失只阻塞依赖域。
- 拟新增文件/命令是未来交付，不宣称本轮已存在或已运行；工时为估算，不承诺日历工期。
- 更新进度先改 docs/UI_REFACTOR_BACKLOG_V1.json 的状态/证据/history/revision，再执行生成器；不在 HTML 维护第二份状态。

## Review Focus

- 跨店同 SKU/多任务/多 run 错关联：UI02/UI07/UI28 用例验证独立 ID 与版本。
- 切视角被误认接管、在途未知后重复写：UI09/UI10/UI12/UI13 验证请求/占用/核验/继续。
- 旧数据、晚到事件、403/409/503 被渲染成成功：UI03/UI05/UI11/UI26 验证失效和局部降级。
- 未发布配置影响在途流程、回退被误认为撤销外部动作：UI19/UI20/UI22/UI23 验证版本生效边界。
- 迁移破坏人工编辑、批量部分成功与键盘焦点：UI08/UI28/UI33 验证保存、恢复、部分失败和可访问性。

## 当前源码与拟新增文件责任

- public/app.js、public/index.html、public/styles.css：现有导航/挂载/样式，只做窄接线，业务模块逐项迁移。
- public/ceo-*.js：现有经营任务、计划、复盘与核验 UI；按契约适配，不复制其权威。
- dist/src/ceo-task-http.js、ceo-task-workspace.js、routine-task-service.js：现有读写与状态能力，只引用/最小必要适配；不默认已生产接通。
- public/ui/*.js、*.css：拟新增的 UI 外壳、投影和工作区模块，按单一责任拆分。
- dist/test/ui-*.test.js、scripts/verify-ui-*.mjs：拟新增的行为/浏览器验证入口，随对应任务实现。
- docs/ui-refactor/*：拟新增基线、契约、来源映射、验收与发布证据。

## 里程碑与排期

- M0 基线与施工契约：页面/来源地图、对象状态契约、完整交互与异常用例齐备。
- M1 共享数据与工作区：具体事项定位、来源投影、生命周期和三视角骨架可独立验证。
- M2 首条完整业务：人工处理、审批交接、实际轨迹与结果核验组成端到端工程闭环。
- M3 公司级前端外壳：旧路由可达，指挥台可行动，目标计划和例行任务接入。
- M4 流程与Agent管理：真实目录、草稿差异、测试发布、在途版本、运行控制和成长可追溯。
- M5 知识设置与业务迁移：各业务有明确复用与人工路径，缺能力显式列依赖；不把目录当交付。
- M6 回归与受控交付：可访问性、旧功能、恢复与发布演练完成，真实使用和批准关口分别验收。

工时是纯开发工作量区间，单执行者串行不等于日历工期；真实接线、业务观察与发布等待单列。不因业务批准未到而阻塞可独立验证工程。

总计 35 项。任务全部从真实状态开始记录；计划录入不计应用实现完成。

## 有序任务

### UI01 冻结现状、页面与数据权威映射

**阶段 / 状态：** M0 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 3–6 小时。
**目标：** 建立可复用页面/接口/记录的真实地图，并保护当前其他开发者改动。
**依赖：** 无。
**外部条件 / 原任务复用：** CEO 旧看板仅引用；不修改其同步源或原卡状态。

**Files：**
- 新增 docs/ui-refactor/baseline.json
- 新增 docs/ui-refactor/page-source-map.md
- 读取 public/app.js:568 与 public/index.html
- 读取 public/ceo-command-center.js、dist/src/ceo-task-http.js、dist/src/routine-task-service.js

**Interfaces：** 输出 PageSourceMap：viewId、旧路径、领域、sourceOwner、read/write 接口、ID/版本、状态、能力证据、当前修改者。

**交付物：**
- 逐页面保留/聚合/补视角/待建清单
- 已有任务与接口复用关系
- 改动前源码摘要和回归清单

**实施步骤：**
- [ ] 记录受影响文件现状摘要和当前开发归属；检查实际源码，不能只抄旧报告。
- [ ] 逐项列出公司业务、现有页面与 CEO/例行任务/总账的状态来源。
- [ ] 把现有 H/I/J/K/L 工作映射为复用依赖，标注缺口的局部影响。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI01-AC01：全部 NAV_WORKSPACES 项和孤立已挂载工作区都有归属
- [ ] UI01-AC02：ready/placeholder/已实现/已接线/已业务验收分别记录
- [ ] UI01-AC03：不读取凭据值，不重写现有任务或源码；当前未提交变更保留

**检查：**
- node scripts/build-ui-refactor-board.mjs --check
- 人工核对地图引用路径、接口及权威记录来源

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/baseline.json；docs/ui-refactor/page-source-map.md；docs/ui-refactor/api-calls.md；docs/ui-refactor/evidence/source-overlay.json；docs/ui-refactor/evidence/UI01-baseline-tests.txt

### UI02 定义业务对象、任务与运行关联契约

**阶段 / 状态：** M0 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 4–8 小时。
**目标：** 让三视角、对话与旧专业页能定位同一项具体工作。
**依赖：** UI01。
**外部条件 / 原任务复用：** H04/H06：消费有效任务权威；其真实接线缺失不阻塞纯契约测试。

**Files：**
- 新增 docs/ui-refactor/work-context-contract.md
- 拟新增 public/ui/work-context.js
- 拟新增 dist/test/ui-work-context.test.js

**Interfaces：** WorkContext={storeId,domain,objectType,objectId,taskId,taskVersion,contextVersion,runId?,workflowVersion?,agentConfigVersion?,asOf,sourceRef}；encodeWorkContext/parseWorkContext 保留未知值，不从标题猜 ID。

**交付物：**
- 可追溯上下文契约
- 深链接编码/解析模块
- 跨视角测试夹具

**实施步骤：**
- [ ] 先写同 SKU 跨店、同任务多 run、缺 ID 与深链接反例。
- [ ] 实现只处理上下文关联的纯模块，不新建任务库。
- [ ] 为每个字段指定真实来源和未知原因，记录与现有权威 ID 的映射。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI02-AC01：同一对象可有多任务，同一任务可有多次运行且不会覆盖
- [ ] UI02-AC02：跨店、缺少必要 ID、未知枚举和过期版本被明确拒绝或降级
- [ ] UI02-AC03：三个视角、刷新与返回后仍定位同一任务/对象

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-work-context.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/work-context-contract.md；docs/ui-refactor/evidence/UI02-red.txt；docs/ui-refactor/evidence/UI02-green.txt

### UI03 定义状态、权限和可执行动作矩阵

**阶段 / 状态：** M0 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 4–8 小时。
**目标：** 统一展示语义，保留来源差异和服务端实际可用动作。
**依赖：** UI01, UI02。
**外部条件 / 原任务复用：** K04/K05、H02：实际治理与验收机制沿用原任务。

**Files：**
- 新增 docs/ui-refactor/state-action-contract.md
- 拟新增 public/ui/state-projection.js
- 拟新增 dist/test/ui-state-projection.test.js

**Interfaces：** projectWorkState(sourceRecord,capabilities,now) → {executionStatus,verificationStatus,outcomeStatus,blockedReasons,stale,allowedActions,sourceRef}；canDisplayAction 不替代后端鉴权。

**交付物：**
- 来源状态到显示状态映射
- 动作/身份/条件/失败码矩阵
- 陈旧/未知/待核验夹具

**实施步骤：**
- [ ] 写外部结果未知、同 revision 冲突、审批过期和时效反例。
- [ ] 映射 CEO、routine、总账的实际枚举，保留各来源标识。
- [ ] 定义展示动作与服务端实际命令的对应及不支持状态。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI03-AC01：未核验不映射为完成，RUNNING 不等于当前存活
- [ ] UI03-AC02：人/数据/依赖/资源阻塞分开；未知状态不显示成功
- [ ] UI03-AC03：403/409/503、撤权与预算拒绝均有可解释 UI，禁止盲目自动重发

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-state-projection.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/state-action-contract.md；docs/ui-refactor/evidence/UI03-red.txt；docs/ui-refactor/evidence/UI03-hardening-red.txt；docs/ui-refactor/evidence/UI03-green.txt

### UI04 完成首条工作与管理变更的交互施工稿

**阶段 / 状态：** M0 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–10 小时。
**目标：** 补齐评审 F1–F6，避免先铺只有说明文字的新页面。
**依赖：** UI02, UI03。
**外部条件 / 原任务复用：** 设计细节由实施者依据已定 1.0 收敛；改变核心目标或授权范围才提交决策。

**Files：**
- 新增 docs/ui-refactor/interaction-spec.md
- 新增 docs/ui-refactor/acceptance-cases.json

**Interfaces：** 按 WorkContext + StateProjection 定义视图、输入、动作、反馈、恢复；用例 ID 固定为 UX01…，管理变更区分 workflow/agentConfig/policy。

**交付物：**
- 公司首页与具体事项交互图
- 人工/协作/轨迹、暂停和发布状态图
- 可执行验收案例与产品文案

**实施步骤：**
- [ ] 按现有采购草稿验收边界绘制每屏和每个动作的实际效果。
- [ ] 把无资料、空任务、断线、过期、冲突、部分成功和恢复写成明确场景。
- [ ] 明确七个入口和现有路由迁移关系；专业页面保留适用密度。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI04-AC01：采购草稿人工处理、授权协作和未知结果三个完整路径均可逐步追踪
- [ ] UI04-AC02：切换视角不改变执行权；在途接管、错误恢复与返回路径明确
- [ ] UI04-AC03：流程和 Agent 修改包含草稿/差异/验证/发布/版本影响，配置回退不撤销外部业务

**检查：**
- 人工按 acceptance-cases.json 逐步核对界面输入输出
- node scripts/build-ui-refactor-board.mjs --check

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/interaction-spec.md；docs/ui-refactor/acceptance-cases.json；docs/ui-refactor/evidence/UI04-verification.json

### UI05 实现同源只读投影与失效处理

**阶段 / 状态：** M1 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 将现有经营、例行和总账读接口关联为可追溯视图，不制造第二权威。
**依赖：** UI02, UI03, UI04。
**外部条件 / 原任务复用：** H04/H06、I01/I02、H05：对应真实来源未验收时，本卡 wiring 待核验。

**Files：**
- 拟新增 public/ui/read-model.js
- 修改 public/ceo-command-center.js（最小接线）
- 读取 dist/src/ceo-task-http.js
- 拟新增 dist/test/ui-read-model.test.js

**Interfaces：** createReadModel({sources,clock}) → listWork/getWork/getRun；响应带 sourceRef、asOf、version、availability，不可用明确 READ_MODEL_UNCONFIGURED。

**交付物：**
- 来源适配器
- 同截点/陈旧状态处理
- 真实 GET 连接证据（条件具备时）

**实施步骤：**
- [ ] 以实际源枚举构建夹具，先测乱序/陈旧/不可用。
- [ ] 实现来源注册、请求生命周期和版本关联；不改原数据库。
- [ ] 条件具备时接入只读真实消费者，记录权威 ID 与 UI 数据对照。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI05-AC01：503、断线、部分来源失效不显示零或历史成功
- [ ] UI05-AC02：重复任务按权威键识别，异源记录不按标题合并
- [ ] UI05-AC03：只有 GET；未确认源只阻塞对应真实接线，不阻塞夹具与独立页面开发

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-read-model.test.js
- 已有回归：node --test dist/test/ceo-task-http.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/read-model-contract.md；docs/ui-refactor/evidence/UI05-red.txt；docs/ui-refactor/evidence/UI05-green.txt；docs/ui-refactor/evidence/UI05-live-read.json；docs/ui-refactor/evidence/UI-source-authority-audit.json；docs/ui-refactor/evidence/UI33-source-loading-and-performance.md

### UI06 实现视图生命周期、身份隔离与草稿保护

**阶段 / 状态：** M1 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 4–8 小时。
**目标：** 切换页面时清理旧监听和敏感状态，同时保护合法未提交内容。
**依赖：** UI04, UI05。
**外部条件 / 原任务复用：** H02/H06：身份策略复用原实现；不新建凭据机制。

**Files：**
- 拟新增 public/ui/view-lifecycle.js
- 修改 public/ceo-tasks.js（只在必要边界）
- 拟新增 dist/test/ui-view-lifecycle.test.js

**Interfaces：** mountView(root,context,{signal}) → {dispose,hasUnsavedChanges}；identity/store/version 变更触发失效，不在本地存访问凭据。

**交付物：**
- mount/dispose 约定
- 未保存提示与来源变更冲突策略
- 断线/换店隔离用例

**实施步骤：**
- [ ] 写同对象换店、渲染后迟到响应和重复挂载反例。
- [ ] 实现 AbortSignal、订阅清理和未提交草稿边界。
- [ ] 复用现有身份会话处理，验证旧页能独立使用。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI06-AC01：切换 10 次无重复订阅、重复请求和旧页面回写
- [ ] UI06-AC02：换店、退出或撤权清除受保护数据，旧草稿不串店
- [ ] UI06-AC03：返回、刷新和请求取消不将未确认动作重新提交

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-view-lifecycle.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/view-lifecycle-contract.md；docs/ui-refactor/evidence/UI06-red.txt；docs/ui-refactor/evidence/UI06-green.txt

### UI07 建立具体工作区与三视角骨架

**阶段 / 状态：** M1 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 先以真实工作实例承载操作、协作与运行详情。
**依赖：** UI04, UI05, UI06。
**外部条件 / 原任务复用：** 无额外条件。

**Files：**
- 拟新增 public/ui/workspace.js
- 拟新增 public/ui/workspace.css
- 修改 public/index.html（增加挂载槽）
- 拟新增 dist/test/ui-workspace.test.js

**Interfaces：** mountWorkWorkspace(root,{context,readModel,actions})；onSelectWork 保留 taskId/version，默认视角按用户当前工作恢复。

**交付物：**
- 实例选择列表
- 固定上下文头部
- 三视角与核验结果区域

**实施步骤：**
- [ ] 按 UX 场景构建同任务三视角浏览用例。
- [ ] 实现事项列表、上下文头部与运行选择，保留旧业务入口。
- [ ] 将已有专业视图以受控挂载接入，不一次拆散 app.js。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI07-AC01：不是从领域目录直接假装进入“本次运行”；必须先选择具体事项
- [ ] UI07-AC02：三视角使用同一实例；run 选择不覆盖 task 历史
- [ ] UI07-AC03：无运行、无权限、来源不可用有明确状态，不出现空白成功页面

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-workspace.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/UI07-red.txt；docs/ui-refactor/evidence/UI07-green.txt；docs/ui-refactor/evidence/UI07-verification.json；docs/ui-refactor/evidence/UI07-live-preview.jpg

### UI08 实现采购草稿的完整人工操作路径

**阶段 / 状态：** M2 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 8–16 小时。
**目标：** 人不依赖 Agent 生成新判断，也能核对输入、编辑草稿并完成适用步骤。
**依赖：** UI07。
**外部条件 / 原任务复用：** K03/K04 与现有采购草稿 API；缺少必要接口只提出最小适配依赖，不重造采购引擎。

**Files：**
- 拟新增 public/ui/purchase-workspace.js
- 拟新增 public/ui/purchase-workspace.css
- 读取 agents/purchase-inventory/README.md
- 拟新增 dist/test/ui-purchase-manual.test.js

**Interfaces：** mountPurchaseWorkspace(root,{context,readModel,purchaseActions})；purchaseActions 消费现有完整草稿契约，不自行发明下单接口。

**交付物：**
- 库存/需求来源核对界面
- 完整明细编辑、校验与保存
- 草稿差异及人工回执入口

**实施步骤：**
- [ ] 写零/缺失/冲突库存、重复 SKU、错误数量和版本过期用例。
- [ ] 复用采购 Agent/Workflow 的确定性校验与草稿内容结构。
- [ ] 接入人工编辑、保存、预览与回执，记录实际读写所有者。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI08-AC01：相同可用事实下，不启用 Agent 决策也能形成完整有效草稿
- [ ] UI08-AC02：数量/单位/供应对象错误给出字段反馈且保留用户输入
- [ ] UI08-AC03：改动使旧批准失效；不通过页面按钮执行正式下单或付款

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-purchase-manual.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/purchase-draft-contract.md；docs/ui-refactor/evidence/UI08-red.txt；docs/ui-refactor/evidence/UI08-panel-red.txt；docs/ui-refactor/evidence/UI08-green.txt；docs/ui-refactor/evidence/UI08-suite.txt

### UI09 实现具体审批与提交后待核验反馈

**阶段 / 状态：** M2 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–10 小时。
**目标：** 让用户清楚批准对象、内容和有效范围，并区分请求与真实结果。
**依赖：** UI08, UI03。
**外部条件 / 原任务复用：** H02、K04/K05：业务批准必须由经营者对具体内容作出。

**Files：**
- 拟新增 public/ui/approval-panel.js
- 修改 public/ceo-evidence-check.js（适配复用）
- 拟新增 dist/test/ui-approval-panel.test.js

**Interfaces：** renderApproval({requestId,taskId,expectedVersion,contentDigest,scope,expiresAt},actions)；动作严格调用既有服务契约。

**交付物：**
- 完整内容确认界面
- 批准/拒绝/撤销及冲突反馈
- 提交、结果未知和核验分态

**实施步骤：**
- [ ] 先测过期批准、修改后再提交、连击和外部请求超时。
- [ ] 呈现对象/内容/版本/有效期及后果，绑定既有命令。
- [ ] 实现 pending/unknown/verified 的反馈与返回继续。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI09-AC01：摘要、参数或版本改变不能沿用原批准
- [ ] UI09-AC02：连击只产生一个操作请求；超时保留待核验，不自动重发
- [ ] UI09-AC03：拒绝、过期、跨店、撤权及预算拦截显示服务端原因

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-approval-panel.test.js
- 已有回归：node --test dist/test/ceo-evidence-check-ui.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/approval-contract.md；docs/ui-refactor/evidence/UI09-red.txt；docs/ui-refactor/evidence/UI09-idempotency-red.txt；docs/ui-refactor/evidence/UI09-green.txt

### UI10 实现协作分工、安全接管与交回

**阶段 / 状态：** M2 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 查看与控制分离，让人工介入不与在途 Agent 动作竞争。
**依赖：** UI07, UI08, UI09。
**外部条件 / 原任务复用：** K03/K05/K06：执行锁与恢复由原工程实现，不由前端模拟。

**Files：**
- 拟新增 public/ui/handoff-panel.js
- 拟新增 dist/test/ui-handoff-panel.test.js
- 读取 dist/src/ceo-task-workspace.js

**Interfaces：** renderHandoff(context,{executionOwner,inFlight,pendingVerification,allowedActions},actions)；不支持的暂停能力明确不可用。

**交付物：**
- 负责人/依赖/等待原因与交接材料
- 请求接管→核对→接手→交回交互
- 恢复时版本重读与冲突反馈

**实施步骤：**
- [ ] 写 Agent 在途、外部结果未知、人工改版本后交回反例。
- [ ] 绑定现有 K05/K06 控制与回读；仅呈现真实支持动作。
- [ ] 明确请求中/已暂停/人工持有/恢复核对等状态。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI10-AC01：切到人工页不等于接管成功；在途或未知结果不能直接重做
- [ ] UI10-AC02：有安全点回执才交出执行占用，人工变更留痕
- [ ] UI10-AC03：交回后重读对象、版本和权限，不从头重复有副作用步骤

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-handoff-panel.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/handoff-contract.md；docs/ui-refactor/evidence/UI10-red.txt；docs/ui-refactor/evidence/UI10-green.txt

### UI11 实现实际运行时间线与节点证据

**阶段 / 状态：** M2 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 把 Agent 执行中的真实路径展开，同时保留计划与实际的区别。
**依赖：** UI07, UI05, UI03。
**外部条件 / 原任务复用：** H05：事件链与可回读身份；缺少真实轨迹只影响 wiring。

**Files：**
- 拟新增 public/ui/run-timeline.js
- 拟新增 public/ui/run-timeline.css
- 读取 scripts/render-run-timeline.mjs
- 拟新增 dist/test/ui-run-timeline.test.js

**Interfaces：** renderRunTimeline(root,{runId,taskId,events,sourceRef,asOf})；事件关联对象、身份、版本、时间、输入/输出摘要与证据引用。

**交付物：**
- 本次与历史运行选择
- 实际分支、重试、并行、失败节点
- 受权限控制的节点证据详情

**实施步骤：**
- [ ] 构造正常、失败恢复、并行、乱序与重复事件夹具。
- [ ] 复用事件关联和已有轨迹约定实现可展开节点。
- [ ] 条件具备时对照同 runId 原事件，验证真正来源。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI11-AC01：不按预定流程伪造已执行节点，重试按 attempt 区分
- [ ] UI11-AC02：迟到/重复事件不使轨迹倒退或多计完成
- [ ] UI11-AC03：敏感凭据不展示；缺证、源过期和断线明确标注

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-run-timeline.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/run-timeline-contract.md；docs/ui-refactor/evidence/UI11-red.txt；docs/ui-refactor/evidence/UI11-green.txt

### UI12 实现独立核验、效果观察与刷新恢复

**阶段 / 状态：** M2 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 5–10 小时。
**目标：** 动作已提交、外部生效、交付核验和经营效果各自清楚。
**依赖：** UI09, UI10, UI11。
**外部条件 / 原任务复用：** K04/K06、J05：结果来源复用。

**Files：**
- 拟新增 public/ui/result-panel.js
- 修改 public/ceo-daily-review.js（最小投影适配）
- 拟新增 dist/test/ui-result-panel.test.js

**Interfaces：** renderResults({execution,verification,outcome,observationWindow,evidence},actions)；恢复只读实际状态，不自动补发写请求。

**交付物：**
- 三层结果显示
- 失败/待核验/证据不足处理入口
- 刷新和重新登录后接续

**实施步骤：**
- [ ] 定义独立核验成功但效果未知等对照场景。
- [ ] 接入原证据检查与复盘结果，不重算或覆盖经营口径。
- [ ] 做刷新/断线/重新连接后的只读恢复路径。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI12-AC01：动作结束未回读仍待核验；核验完成不自动判效果改善
- [ ] UI12-AC02：未到观察期、样本不足、事实缺失分别显示原因
- [ ] UI12-AC03：重启或刷新后同任务和版本接续，保留原证据与失败历史

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-result-panel.test.js
- 已有回归：node --test dist/test/ceo-daily-review-ui.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/result-contract.md；docs/ui-refactor/evidence/UI12-UI13-green.txt

### UI13 首条工作端到端工程验收

**阶段 / 状态：** M2 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 以采购草稿链证明共享结构可用，再推广导航和业务。
**依赖：** UI08, UI09, UI10, UI11, UI12。
**外部条件 / 原任务复用：** 独立业务批准只约束真实写；合成工程验收可先完成。

**Files：**
- 新增 docs/ui-refactor/evidence/pilot-engineering.md
- 拟新增 scripts/verify-ui-pilot.mjs
- 拟新增 dist/test/ui-pilot-flow.test.js

**Interfaces：** 用固定同源 fixture 走人工/协作/异常；真实只读接线证据单列；每个 UX 用例引用 task/run/version。

**交付物：**
- 采购工作完整交互录像/截图与日志
- 旧页面回归和拒绝路径证据
- 工程/真实接线/业务批准差距表

**实施步骤：**
- [ ] 运行 UX01…验收场景并逐步保存输入输出与截图。
- [ ] 核对同一事项在三个视角和原记录中的 ID/版本一致。
- [ ] 修复当前闭环阻塞；对非阻塞问题登记 Backlog，不提前扩大到全公司后端。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI13-AC01：人可独立完成合成草稿处理，Agent 停用不破坏人工路径
- [ ] UI13-AC02：接管、未知结果和部分失败能恢复且不重复外部副作用
- [ ] UI13-AC03：未实际批准的真实采购保持待业务验收，不用模拟记录顶替

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-pilot-flow.test.js
- 拟新增工程浏览器核验：node scripts/verify-ui-pilot.mjs

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/pilot-engineering.md；docs/ui-refactor/evidence/UI13-pilot-report.json；docs/ui-refactor/evidence/UI13-pilot-green.txt；docs/ui-refactor/evidence/UI13-manual-saved.jpg；docs/ui-refactor/evidence/UI13-approved-verified.jpg

### UI14 重组公司级导航与渐进迁移外壳

**阶段 / 状态：** M3 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 将既有页面组织到公司级入口，保持旧路由可达。
**依赖：** UI13。
**外部条件 / 原任务复用：** 无额外条件。

**Files：**
- 拟新增 public/ui/shell.js
- 拟新增 public/ui/shell.css
- 修改 public/app.js:568 附近导航注册（窄改）
- 修改 public/index.html、public/styles.css
- 拟新增 dist/test/ui-shell.test.js

**Interfaces：** createShell({navigation,legacyRoutes,onNavigate})；新增逻辑集中在独立模块，旧 viewAlias 与页面挂载保持兼容。

**交付物：**
- 七个主入口与分组
- 旧 viewId 到新导航映射
- 渐进启用与退出开关

**实施步骤：**
- [ ] 按 UI01 映射冻结旧路由回归用例。
- [ ] 只改导航注册和挂载槽，避免整体重写 app.js。
- [ ] 接入显式可回退的新外壳入口；在隔离服务验证旧模式。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI14-AC01：原选品/上品/批量/运维/研究入口全部仍可到达
- [ ] UI14-AC02：权限、占位和待建能力清楚，不把全部菜单标成可用
- [ ] UI14-AC03：导航可返回并恢复上下文，关闭新外壳回到旧布局

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-shell.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/company-shell-m3.md；docs/ui-refactor/evidence/UI14-17-green.txt；docs/ui-refactor/evidence/UI14-15-company-cockpit.jpg

### UI15 把首页改为可行动的公司指挥台

**阶段 / 状态：** M3 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 以真实目标差距、重点、待决和在途工作代替能力说明首页。
**依赖：** UI05, UI07, UI13, UI14。
**外部条件 / 原任务复用：** I01/I02/I05、J06：有效来源缺失局部降级。

**Files：**
- 拟新增 public/ui/company-cockpit.js
- 修改 public/index.html 驾驶舱挂载
- 拟新增 dist/test/ui-company-cockpit.test.js

**Interfaces：** mountCompanyCockpit(root,{readModel,onOpenWork})；重点最多三项但不截断硬风险/截止事项，来源质量同步显示。

**交付物：**
- 经营与行动优先的首屏
- 总账、CEO 经营任务、例行板同区呈现
- 事项到具体工作深链接

**实施步骤：**
- [ ] 先测空公司、三个来源部分失效及同事项重复投影。
- [ ] 组合现有总账和经营任务/例行板，保持各权威状态。
- [ ] 将重点与审批入口连接到具体工作实例。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI15-AC01：首页能回答哪里偏离、需谁处理、下一步是什么
- [ ] UI15-AC02：缺数据不写零；目标未设置、过期、冲突均有专门状态
- [ ] UI15-AC03：不创建第二经营待办，多个来源归属和更新时间可查

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-company-cockpit.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/company-shell-m3.md；docs/ui-refactor/evidence/UI14-17-green.txt；docs/ui-refactor/evidence/UI-source-authority-audit.json；docs/ui-refactor/evidence/UI33-source-loading-and-performance.md

### UI16 接入目标树、活动日历与多周期计划

**阶段 / 状态：** M3 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 把目标管理占位变为可追到具体任务的计划界面。
**依赖：** UI14, UI05, UI02。
**外部条件 / 原任务复用：** J01–J03、J06、G03：目标/计划权威；非前端重建引擎。

**Files：**
- 拟新增 public/ui/goals-plans.js
- 修改 public/ceo-operating-brief.js、public/ceo-replanning.js（复用）
- 拟新增 dist/test/ui-goals-plans.test.js

**Interfaces：** renderGoalPlan(root,{goalVersions,plans,calendar,capacity},actions)；实际批准目标与计划草案分开，不使用硬编码旧值。

**交付物：**
- 年季月周日关联与变更原因
- 活动截止/时区与依赖视图
- 计划到任务深链接

**实施步骤：**
- [ ] 构造目标口径冲突、跨周期、活动改期和未知容量场景。
- [ ] 复用既有简报/计划/接续契约绘制关联。
- [ ] 接入已支持的草案操作，其余编辑能力按真实后端开放。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI16-AC01：首店/多店、件/单、目标/预测不混淆
- [ ] UI16-AC02：采用实际有效目标版本，不覆盖冲突或缺失
- [ ] UI16-AC03：容量不足显示取舍，原截止与历史计划不被刷新抹掉

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-goals-plans.test.js
- 已有回归：node --test dist/test/ceo-operating-brief-ui.test.js dist/test/ceo-replanning-ui.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/company-shell-m3.md；docs/ui-refactor/evidence/UI14-17-green.txt

### UI17 例行板、待办与异常入口归并显示

**阶段 / 状态：** M3 / done。**责任：** Codex · feature/yikua-ui-v1。**估算：** 4–8 小时。
**目标：** 保留人工节奏和定时执行能力，避免新导航制造平行任务板。
**依赖：** UI14, UI05, UI15。
**外部条件 / 原任务复用：** 沿用 routine-task-service / routine-scheduler 的实际规则。

**Files：**
- 修改 public/app.js 例行板挂载区（窄改）
- 拟新增 public/ui/routine-projection.js
- 拟新增 dist/test/ui-routine-projection.test.js

**Interfaces：** 例行 task_id/run_id 与 CEO taskId 分命名空间关联；读取 /api/routine/tasks，调度设置仍由原接口负责。

**交付物：**
- 今日必做/等待/失败筛选
- 每日选款计划入口
- 旧孤立等待页面兼容跳转

**实施步骤：**
- [ ] 写抢占跳过、陈旧候选、漏跑与重复运行场景。
- [ ] 把现有例行板和等待筛选嵌回同一指挥台。
- [ ] 验证旧手动工作、定时配置和产物链接保留。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI17-AC01：AWAITING_CONFIRM、SKIPPED_BUSY、MISSED、STALE 不映射成已完成
- [ ] UI17-AC02：定时启停和手动执行不因查看页面自动触发
- [ ] UI17-AC03：显示人工占用与运行冲突原因，不另装定时器

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-routine-projection.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/company-shell-m3.md；docs/ui-refactor/evidence/UI14-17-green.txt；docs/ui-refactor/evidence/UI17-live-routine.jpg

### UI18 流程目录与运行绑定视图

**阶段 / 状态：** M4 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 4–8 小时。
**目标：** 把现行 Workflow 显性化为可追版本、输入产物和当前运行的目录。
**依赖：** UI03, UI14, UI11。
**外部条件 / 原任务复用：** K01/K02：能力登记；缺少定义优先归档最小描述，不编新运行时。

**Files：**
- 拟新增 public/ui/workflow-registry.js
- 新增 docs/ui-refactor/workflow-source-map.json
- 拟新增 dist/test/ui-workflow-registry.test.js

**Interfaces：** WorkflowView={workflowId,version,status,steps,inputs,outputs,actors,acceptance,sourceRef,runs}；目录来自现行登记，不从六个领域名称捏造执行流程。

**交付物：**
- 已有 Workflow 可用性目录
- 定义与实际运行双向链接
- 未登记/未验证能力标识

**实施步骤：**
- [ ] 盘点实际 Workflow 描述与代码入口，不按部门数量生成。
- [ ] 将定义版本与 run 关系呈现到详情。
- [ ] 验证同流程历史版本及无运行状态。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI18-AC01：每条流程都有真实定义来源和版本，运行绑定可追
- [ ] UI18-AC02：例行工作流和外部采购薄入口保留原职责边界
- [ ] UI18-AC03：计划节点与实际执行路径分开

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-workflow-registry.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/governance-m4.md；docs/ui-refactor/evidence/UI18-24-green.txt；docs/ui-refactor/workflow-source-map.json；docs/ui-refactor/workflow-change-contract.md；docs/ui-refactor/agent-change-contract.md

### UI19 流程草稿编辑、差异与验证

**阶段 / 状态：** M4 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 8–16 小时。
**目标：** 让经营者调整现行步骤和分工，而不直接改动正在执行的定义。
**依赖：** UI18, UI04。
**外部条件 / 原任务复用：** 流程持久权威与授权接口需 UI01/UI18 核实；不新增第二正式配置源。

**Files：**
- 拟新增 public/ui/workflow-editor.js
- 新增 docs/ui-refactor/workflow-change-contract.md
- 拟新增 dist/test/ui-workflow-editor.test.js

**Interfaces：** WorkflowChange={baseVersion,draftVersion,diff,inputOutputChecks,affectedCapabilities,tests,status}；草稿持久化须接原定义管理权威，缺接口列精确适配单。

**交付物：**
- 步骤/分工/条件编辑
- 草稿保存和结构验证
- 基线冲突与影响分析

**实施步骤：**
- [ ] 先测非法依赖、输入输出不匹配和并发编辑。
- [ ] 实现受约束编辑和差异预览，不直接生成任意代码。
- [ ] 接入经过确认的配置草稿接口；接口缺失记录原工作包依赖。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI19-AC01：未发布草稿不影响当前运行
- [ ] UI19-AC02：循环/缺输入/未登记能力/版本冲突阻止发布准备
- [ ] UI19-AC03：无权编辑时保留只读与原因，不能通过改前端绕权

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-workflow-editor.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/governance-m4.md；docs/ui-refactor/evidence/UI18-24-green.txt；docs/ui-refactor/workflow-source-map.json；docs/ui-refactor/workflow-change-contract.md；docs/ui-refactor/agent-change-contract.md

### UI20 流程发布、在途版本与回退

**阶段 / 状态：** M4 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 控制流程调整何时生效以及对在途工作的影响。
**依赖：** UI19, UI09。
**外部条件 / 原任务复用：** K03/K06/H02：运行版本与治理；真实发布在相应授权范围内。

**Files：**
- 拟新增 public/ui/workflow-release.js
- 拟新增 dist/test/ui-workflow-release.test.js

**Interfaces：** ReleaseView={draftVersion,validationEvidence,impactScope,effectiveAt,approval,rollbackVersion}；runtime 版本绑定由已有后端维护。

**交付物：**
- 发布前差异/证据/影响确认
- 当前版本与历史发布
- 版本回退及外部补偿区别提示

**实施步骤：**
- [ ] 写验证缺失、并发发布、发布超时与在途迁移反例。
- [ ] 呈现有效发布动作及版本绑定，未知支持能力不显示承诺。
- [ ] 验证回退和原任务接续，保留审批与历史证据。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI20-AC01：不通过测试不能发布；在途任务默认继续原版本
- [ ] UI20-AC02：发布失联先查实际版本，不盲目重新发布
- [ ] UI20-AC03：回退不声称撤销采购/发布等外部效果

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-workflow-release.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/governance-m4.md；docs/ui-refactor/evidence/UI18-24-green.txt；docs/ui-refactor/workflow-source-map.json；docs/ui-refactor/workflow-change-contract.md；docs/ui-refactor/agent-change-contract.md

### UI21 Agent 与专业能力目录

**阶段 / 状态：** M4 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 4–8 小时。
**目标：** 管理实际已登记能力，避免为了导航先建多个部门 Agent。
**依赖：** UI14, UI18。
**外部条件 / 原任务复用：** K01/K02：注册契约；不重建调度或 agent runner。

**Files：**
- 拟新增 public/ui/agent-registry.js
- 拟新增 dist/test/ui-agent-registry.test.js
- 读取 config/ceo-capabilities.v1.json

**Interfaces：** AgentView={id,responsibility,capabilities,configVersion,policyVersion,availability,evidence,sourceRef}；Skill/程序/Workflow/Agent 类型保持区分。

**交付物：**
- 统一 CEO 与现有专业能力目录
- 可用、候选、受限和未验证状态
- 能力到业务/流程的关联

**实施步骤：**
- [ ] 对照真实配置和原 K01 登记关系。
- [ ] 实现按能力显示的目录与详情。
- [ ] 核对“角色名称”和真实执行主体不混淆。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI21-AC01：条目来自实际登记与证据，不按业务域推定 Agent 已存在
- [ ] UI21-AC02：旧只读/影子/人工权限不因新页面扩大
- [ ] UI21-AC03：同一能力复用到不同业务，版本与责任可查

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-agent-registry.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/governance-m4.md；docs/ui-refactor/evidence/UI18-24-green.txt；docs/ui-refactor/workflow-source-map.json；docs/ui-refactor/workflow-change-contract.md；docs/ui-refactor/agent-change-contract.md

### UI22 Agent 核心配置与受控版本修改

**阶段 / 状态：** M4 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 8–16 小时。
**目标：** 让人查看和调整职责、模型、指令、技能、工具与知识配置。
**依赖：** UI21, UI09。
**外部条件 / 原任务复用：** H02/K01：身份、策略与配置权威；工程配置和业务权限分开。

**Files：**
- 拟新增 public/ui/agent-config.js
- 新增 docs/ui-refactor/agent-change-contract.md
- 拟新增 dist/test/ui-agent-config.test.js

**Interfaces：** AgentConfigChange={agentId,baseVersion,draftVersion,diff,validation,affectedRuns}；policyVersion 独立，凭据仅引用不显值。

**交付物：**
- 当前有效配置与只读边界
- 草稿差异、校验与发布
- 运行配置版本追溯

**实施步骤：**
- [ ] 写指令注入式越权字段、撤权、配置冲突和密钥展示反例。
- [ ] 构建配置表单和安全摘要，不放入任意 shell/SQL/CDP 编辑入口。
- [ ] 接原版本/策略权威，验证发布与回退语义。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI22-AC01：模型/指令/技能变更有差异、测试与批准范围
- [ ] UI22-AC02：权限与预算不能随普通 Prompt 编辑被放宽
- [ ] UI22-AC03：在途调用保持版本关联；未应用配置不显示已生效

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-agent-config.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/governance-m4.md；docs/ui-refactor/evidence/UI18-24-green.txt；docs/ui-refactor/workflow-source-map.json；docs/ui-refactor/workflow-change-contract.md；docs/ui-refactor/agent-change-contract.md；docs/ui-refactor/evidence/UI22-agent-config.jpg

### UI23 Agent 运维、运行控制与成本限额

**阶段 / 状态：** M4 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 看到当前运行、故障、调度与成本，并操作真正支持的控制。
**依赖：** UI21, UI10, UI11, UI22。
**外部条件 / 原任务复用：** H03/H06/K03/K05/K06：实际运行控制与硬预算为原后端责任。

**Files：**
- 拟新增 public/ui/agent-operations.js
- 拟新增 dist/test/ui-agent-operations.test.js

**Interfaces：** OperationsView={runs,health,schedules,budgetLimit,spent,remaining,costKnown,allowedControls}；预算来源与日界绑定 Asia/Shanghai。

**交付物：**
- 运行列表与具体任务跳转
- 暂停请求/完成/恢复反馈
- 日预算和耗时成本来源

**实施步骤：**
- [ ] 测跨日、未知费用、限额拦截、暂停失败和进程失联。
- [ ] 复用原调度/治理/运行状态源，不引入新守护服务。
- [ ] 把运行详情连接到同 runId 工作区，验证控制回执。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI23-AC01：显示已批准 50 元/北京时间自然日上限的实际来源；未知收费不启用自动调用
- [ ] UI23-AC02：支出展示不替代后端硬限制，服务端拒绝有解释
- [ ] UI23-AC03：不支持暂停的能力不显示可立即停止承诺

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-agent-operations.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/governance-m4.md；docs/ui-refactor/evidence/UI18-24-green.txt；docs/ui-refactor/workflow-source-map.json；docs/ui-refactor/workflow-change-contract.md；docs/ui-refactor/agent-change-contract.md；docs/ui-refactor/evidence/UI23-budget.jpg

### UI24 Agent 成长候选、评测与发布比较

**阶段 / 状态：** M4 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 把人工纠正与真实失败变成可检验的能力改进，而非主观评分。
**依赖：** UI22, UI12。
**外部条件 / 原任务复用：** I07/J05/L05：复用评测与学习治理，不另造评分器。

**Files：**
- 拟新增 public/ui/agent-improvements.js
- 拟新增 dist/test/ui-agent-improvements.test.js

**Interfaces：** ImprovementView={candidateId,problem,evidence,baseVersion,diff,cases,regressions,approval,releasedVersion,outcomes}；指标按实际样本展示。

**交付物：**
- 候选详情与关联案例
- 旧新版本评测与成本对比
- 发布/回退与效果观察链接

**实施步骤：**
- [ ] 写样本不足、测试退化、无人工批准和观测未满场景。
- [ ] 接入原复盘/知识候选与评测记录。
- [ ] 以版本差异和真实案例验证成长详情及发布状态。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI24-AC01：重复错误、完成率、返工与成本分别显示分母/样本/窗口
- [ ] UI24-AC02：模型自评不能单独当业务验收，候选未批准不写正式 SOP
- [ ] UI24-AC03：升级不修改自身权限/评分标准；学习不声称模型自动训练

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-agent-improvements.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/governance-m4.md；docs/ui-refactor/evidence/UI18-24-green.txt；docs/ui-refactor/workflow-source-map.json；docs/ui-refactor/workflow-change-contract.md；docs/ui-refactor/agent-change-contract.md

### UI25 复盘与知识的闭环入口

**阶段 / 状态：** M5 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 将日周复盘、案例、SOP、Prompt 与规则连接到工作和能力变更。
**依赖：** UI14, UI12, UI24。
**外部条件 / 原任务复用：** J05、I04、L05：知识权威与评测治理。

**Files：**
- 拟新增 public/ui/review-knowledge.js
- 修改 public/ceo-daily-review.js、public/ceo-replanning.js（最小适配）
- 拟新增 dist/test/ui-review-knowledge.test.js

**Interfaces：** KnowledgeView={id,type,scope,version,status,evidence,sourceTasks,applicability}；区分假设/实验/候选/正式。

**交付物：**
- 日周复盘及任务追溯
- 知识六类入口复用
- 流程/能力优化双向链接

**实施步骤：**
- [ ] 盘点已有知识/复盘源，不把占位标可用。
- [ ] 实现任务、复盘、候选与正式版本关联。
- [ ] 验证复盘到次日安排及错误恢复。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI25-AC01：正式与待验证内容不混用，旧知识有适用范围与版本
- [ ] UI25-AC02：复盘提交失败保留输入且不伪造提交成功
- [ ] UI25-AC03：执行/核验/经营效果分开，异常可回原事项处理

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-review-knowledge.test.js
- 已有回归：node --test dist/test/ceo-daily-review-ui.test.js dist/test/ceo-replanning-ui.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-m5.md；docs/ui-refactor/evidence/UI25-26-green.txt；docs/ui-refactor/evidence/UI27-32-green.txt；docs/ui-refactor/orders-capability-map.md；docs/ui-refactor/finance-capability-map.md

### UI26 店铺、数据质量与系统设置整合

**阶段 / 状态：** M5 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 5–10 小时。
**目标：** 让经营上下文、数据可信度与系统运行边界可见可核对。
**依赖：** UI14, UI05, UI23。
**外部条件 / 原任务复用：** I01/I02/H02：数据、身份与策略实际权威。

**Files：**
- 拟新增 public/ui/settings-data.js
- 修改 public/app.js 店铺/数据入口（窄改）
- 拟新增 dist/test/ui-settings-data.test.js

**Interfaces：** SettingsDataView={storeMappings,sources,periods,freshness,quality,identity,policies,health}；来源不足不填旧数，凭据脱敏。

**交付物：**
- 店铺环境与数据导入入口
- 数据来源/质量/新鲜度详情
- 系统检查与策略生效范围

**实施步骤：**
- [ ] 写导入成功但来源过期、跨店错配和凭据泄露反例。
- [ ] 复用店铺、导入与检查页面及身份信息。
- [ ] 验证设置变更、受限权限与清理行为。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI26-AC01：跨店切换隔离，数据时期与口径清楚
- [ ] UI26-AC02：导入失败/冲突不冒充实时成功，未知原因可读
- [ ] UI26-AC03：普通 UI 设置不修改受保护策略或泄露会话凭据

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-settings-data.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-m5.md；docs/ui-refactor/evidence/UI25-26-green.txt；docs/ui-refactor/evidence/UI27-32-green.txt；docs/ui-refactor/orders-capability-map.md；docs/ui-refactor/finance-capability-map.md

### UI27 迁移市场选品与爆款研究

**阶段 / 状态：** M5 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 把选品、选品看板、每日选款和研究入口关联到具体事项。
**依赖：** UI14, UI07, UI17。
**外部条件 / 原任务复用：** 无额外条件。

**Files：**
- 修改 public/selection-board.js
- 修改 public/app.js 选品/研究注册（窄改）
- 修改 public/index.html 对应视图
- 拟新增 dist/test/ui-market-migration.test.js

**Interfaces：** 旧 selection-overview / selection-board / selection-radar / research-center 兼容；通过 WorkContext 关联候选和任务，不改原选品规则。

**交付物：**
- 市场选品工作区与旧页桥接
- 研究结论到验证任务关联
- 人工/Agent 输入产物对照

**实施步骤：**
- [ ] 先固定旧页关键操作与路由回归。
- [ ] 只迁移入口和上下文，保留原操作与业务计算。
- [ ] 补研究、候选、任务三者关联与人工接续。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI27-AC01：四个原入口与原操作仍可用，候选确认不自动发布
- [ ] UI27-AC02：实际已支持的人工路径可走完，Agent 不可用时原人工操作保留
- [ ] UI27-AC03：研究假设与已验证事实区分，不因卡片创建计为选品有效

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-market-migration.test.js
- 已有回归：node --test dist/test/product-selection-service.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-m5.md；docs/ui-refactor/evidence/UI25-26-green.txt；docs/ui-refactor/evidence/UI27-32-green.txt；docs/ui-refactor/orders-capability-map.md；docs/ui-refactor/finance-capability-map.md

### UI28 迁移商品、素材与多模式上品

**阶段 / 状态：** M5 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 8–16 小时。
**目标：** 保留现有上品深度功能，并纳入公司商品工作区。
**依赖：** UI14, UI07, UI27。
**外部条件 / 原任务复用：** 正式外部发布沿用原确认门，不因迁移扩大权限。

**Files：**
- 修改 public/app.js 素材/Listing 挂载（窄改）
- 修改 public/index.html 对应视图
- 修改 public/charm-listing-workspace.css（仅必要隔离）
- 拟新增 dist/test/ui-product-migration.test.js

**Interfaces：** 商品身份、素材版本、Listing/店铺/SKU 映射保持原权威；标准/内胆/挂件、批量制作与批量上架复用原流程。

**交付物：**
- 商品与刊登关系视图
- 原专业编辑器嵌入
- 批量运行与部分成功恢复

**实施步骤：**
- [ ] 建立原模式/批量/审核回归夹具。
- [ ] 以桥接方式挂载专业页面，保留 DOM/监听依赖。
- [ ] 校验商品到 Listing、素材版本到 run 的关联。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI28-AC01：三种既有模式、SEO-only 和原审核门行为保持
- [ ] UI28-AC02：同商品多店刊登区分，切换任务不串素材
- [ ] UI28-AC03：批量部分成功只处理未完成/待核验项，不整批重复发布

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-product-migration.test.js
- 已有回归：node --test dist/test/charm-listing-workspace.test.js dist/test/automation-service-listing.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-m5.md；docs/ui-refactor/evidence/UI25-26-green.txt；docs/ui-refactor/evidence/UI27-32-green.txt；docs/ui-refactor/orders-capability-map.md；docs/ui-refactor/finance-capability-map.md

### UI29 迁移店铺运营、活动与增长任务

**阶段 / 状态：** M5 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 连接经营诊断、运营动作与效果观察，保留原运营池。
**依赖：** UI14, UI07, UI16。
**外部条件 / 原任务复用：** I05/J03/J05：诊断、计划与效果来源。

**Files：**
- 修改 public/app.js operation-pool/operation-review 挂载
- 拟新增 public/ui/sales-workspace.js
- 拟新增 dist/test/ui-sales-migration.test.js

**Interfaces：** 运营动作引用目标、商品/店铺、计划、执行和效果，不把广告/活动占位页面当实际执行能力。

**交付物：**
- 运营池与任务关联
- 活动截止/计划到动作
- 动作效果观察及人工处理路径

**实施步骤：**
- [ ] 盘点运营动作实际可用范围及平台人工入口。
- [ ] 将计划、原运营池和结果观察接入同对象工作区。
- [ ] 验证改期、已过截止与人工补证接续。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI29-AC01：原运营记录可查且不重复生成任务
- [ ] UI29-AC02：广告等未接通能力明确状态，并提供现有人工平台渠道和结果回填
- [ ] UI29-AC03：效果窗口、样本和数据不足可见，不能以动作数代替增长

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-sales-migration.test.js
- 已有回归：node --test dist/test/operation-service.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-m5.md；docs/ui-refactor/evidence/UI25-26-green.txt；docs/ui-refactor/evidence/UI27-32-green.txt；docs/ui-refactor/orders-capability-map.md；docs/ui-refactor/finance-capability-map.md

### UI30 迁移采购库存与外部流程入口

**阶段 / 状态：** M5 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 将首条已验证结构推广到实际供应链入口，并保留外部流程职责。
**依赖：** UI14, UI13, UI17。
**外部条件 / 原任务复用：** 原采购 Workflow 触发/结果接口需核实；不擅自替代外部执行者。

**Files：**
- 拟新增 public/ui/supply-workspace.js
- 修改 public/app.js 对应业务入口（窄改）
- 读取 docs/superpowers/specs/2026-10-27-daily-procurement-workflow-entry-design.md
- 拟新增 dist/test/ui-supply-migration.test.js

**Interfaces：** 本机 CEO 采购草稿与外部每日采购用不同 sourceOwner/task namespace；薄入口只触发和展示原流程，不迁入 C7 计算。

**交付物：**
- 补货/库存/采购事项统一入口
- 外部流程触发与状态关联
- 人工回执到核验记录

**实施步骤：**
- [ ] 明确两种采购场景来源及状态语义。
- [ ] 将 UI08–UI12 组件接入原业务入口和实际产物。
- [ ] 验证人工、定时和 Agent 启动不会重复运行。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI30-AC01：已发送不计采购完成，外部完成需真实回执
- [ ] UI30-AC02：正式采购、付款、调拨动作各守原授权，原定时不重复安装
- [ ] UI30-AC03：库存额度与物理库存、在途与可用库存不混淆

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-supply-migration.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-m5.md；docs/ui-refactor/evidence/UI25-26-green.txt；docs/ui-refactor/evidence/UI27-32-green.txt；docs/ui-refactor/orders-capability-map.md；docs/ui-refactor/finance-capability-map.md；docs/ui-refactor/evidence/UI-source-authority-audit.json；docs/ui-refactor/evidence/UI33-source-loading-and-performance.md

### UI31 订单客户工作区与人工渠道接续

**阶段 / 状态：** M5 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 公司框架覆盖订单履约与客户事务，按已接通能力提供完整人工路径。
**依赖：** UI14, UI07, UI26。
**外部条件 / 原任务复用：** 新增外部写适配和完整订单引擎不在 UI 范围；无现成来源时数据接线待核验。

**Files：**
- 拟新增 public/ui/orders-customers.js
- 新增 docs/ui-refactor/orders-capability-map.md
- 拟新增 dist/test/ui-orders-customers.test.js

**Interfaces：** 订单/物流/客户事项引用原平台对象与原任务；未接入写能力通过已授权原平台人工入口处理、留回执、核验，不新增订单 ERP。

**交付物：**
- 实际能力/缺口清单
- 人工业务入口与返回接续
- 订单问题到任务/证据关联

**实施步骤：**
- [ ] 核查真实订单/履约/售后来源及已授权人工渠道。
- [ ] 以现有平台作为权威提供具体事项导航与人工接续。
- [ ] 验证部分发货、处理中售后、待核验与断线恢复。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI31-AC01：未接通平台不展示假订单或成功状态
- [ ] UI31-AC02：已支持事项可独立完成并核对结果；需外部人工渠道时说明位置及回执要求
- [ ] UI31-AC03：缺失后端能力明确独立依赖卡，本卡不能宣称全业务覆盖已达成

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-orders-customers.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-m5.md；docs/ui-refactor/evidence/UI25-26-green.txt；docs/ui-refactor/evidence/UI27-32-green.txt；docs/ui-refactor/orders-capability-map.md；docs/ui-refactor/finance-capability-map.md

### UI32 财务风险工作区与口径核验路径

**阶段 / 状态：** M5 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 6–12 小时。
**目标：** 让利润、费用、现金和风险可溯源，并承接人工对账与处置。
**依赖：** UI14, UI07, UI26, UI16。
**外部条件 / 原任务复用：** I03 真实成本桥、G03/经营财务约束；缺失只影响相关结论。

**Files：**
- 拟新增 public/ui/finance-risk.js
- 新增 docs/ui-refactor/finance-capability-map.md
- 拟新增 dist/test/ui-finance-risk.test.js

**Interfaces：** 财务投影消费既有核准指标/账单来源；人工对账沿用原系统，回执和证据引用原对象；不在前端计算唯一经营真相。

**交付物：**
- 收益/现金流/风险来源展示
- 人工对账与处置入口
- 核准/估算/缺失口径区别

**实施步骤：**
- [ ] 核对 I03 的已核准范围和未决口径。
- [ ] 实现财务事实/分析与人工渠道之间的具体工作连接。
- [ ] 验证缺成本、错期、估算和风险硬线提示。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI32-AC01：毛利、平台 net、经营净利和现金流不混用
- [ ] UI32-AC02：缺成本/币种/期间不输出假净利，单域缺数不冻结全部工作
- [ ] UI32-AC03：财务操作权限遵循原系统；数据/规则变更留可追溯版本

**检查：**
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-finance-risk.test.js

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-m5.md；docs/ui-refactor/evidence/UI25-26-green.txt；docs/ui-refactor/evidence/UI27-32-green.txt；docs/ui-refactor/orders-capability-map.md；docs/ui-refactor/finance-capability-map.md

### UI33 全站可访问性、旧功能与性能回归

**阶段 / 状态：** M6 / blocked。**责任：** Codex · feature/yikua-ui-v1。**估算：** 8–16 小时。
**目标：** 证明新外壳和工作区不破坏已有操作且能在真实设备使用。
**依赖：** UI15, UI16, UI17, UI20, UI23, UI24, UI25, UI26, UI27, UI28, UI29, UI30, UI31, UI32。
**外部条件 / 原任务复用：** 无额外条件。

**Files：**
- 拟新增 scripts/verify-ui-regression.mjs
- 新增 docs/ui-refactor/evidence/regression-report.md
- 拟新增 dist/test/ui-navigation-regression.test.js

**Interfaces：** 回归清单来自 UI01 + UX 场景；记录 viewport、身份、店铺、任务、来源质量、耗时和网络情况，不预编测试分数。

**交付物：**
- 旧路由/专业操作回归
- 键盘、焦点、缩放、屏幕阅读器与对比报告
- 窄屏/加载/大列表性能证据

**实施步骤：**
- [ ] 在隔离环境覆盖旧页和新工作区，逐步记录截图/动作。
- [ ] 验证键盘、缩放与大列表，测量实际基线和差异。
- [ ] 修复当前迁移回归，未测项明确列出不算通过。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI33-AC01：键盘完成核心任务；切页焦点合理，错误可感知且输入保留
- [ ] UI33-AC02：320/736/1024 宽度和 200% 缩放无操作丢失；表格按业务允许受控滚动
- [ ] UI33-AC03：真实数据大列表与多次切换无重复监听/请求；性能预算按 UI01 基线对比

**检查：**
- 拟新增：node scripts/verify-ui-regression.mjs
- 拟新增专项（实现本卡后运行）：node --test dist/test/ui-navigation-regression.test.js
- 受影响服务专项及 npm run test:reliability（先核实当前依赖闭包，再执行）

**风险：** 新增UI201/201、旧功能53/53通过；合成5000条驾驶舱分页前后1179.9→31.8ms（中位），硬风险全显。正式来源待H02/H04；200%缩放、真实大列表/旧版可比基线、屏幕阅读器/对比与完整人工业务验收未闭合。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/regression-report.md；docs/ui-refactor/evidence/UI33-regression.json；docs/ui-refactor/evidence/UI33-new-ui.txt；docs/ui-refactor/evidence/UI33-legacy.txt；docs/ui-refactor/evidence/UI33-source-baseline-listing.txt；docs/ui-refactor/evidence/UI33-reliability.txt；docs/ui-refactor/evidence/final-review.md；docs/ui-refactor/evidence/UI-review-fix-green.txt；docs/ui-refactor/evidence/UI33-responsive.json；docs/ui-refactor/evidence/UI33-business-320.jpg；docs/ui-refactor/evidence/UI33-business-736.jpg；docs/ui-refactor/evidence/UI33-business-1024.jpg；docs/ui-refactor/evidence/UI33-return-same-work.jpg；docs/ui-refactor/evidence/UI-review-no-repeat.jpg；docs/ui-refactor/evidence/UI33-listing-fixtures-green.txt；docs/ui-refactor/evidence/UI33-source-repaired-isolated.txt；docs/ui-refactor/evidence/UI33-test-isolation-red.txt；docs/ui-refactor/evidence/UI33-test-only-repair.json；docs/ui-refactor/evidence/UI33-baseline-diagnostic.txt；docs/ui-refactor/evidence/root-test-side-effect-audit.json；docs/ui-refactor/evidence/root-test-side-effects.md；docs/ui-refactor/evidence/UI33-data-isolation-verification.json；docs/ui-refactor/evidence/UI33-zoom-attempt.json；docs/ui-refactor/evidence/UI33-chrome-zoom-attempt.jpg；docs/ui-refactor/evidence/UI33-projection-performance.json；docs/ui-refactor/evidence/UI33-live-source-check.json；docs/ui-refactor/evidence/UI33-source-loading-and-performance.md；docs/ui-refactor/evidence/UI33-source-loading-red.txt；docs/ui-refactor/evidence/UI33-source-hostname-red.txt；docs/ui-refactor/evidence/UI33-source-loading-green.txt；docs/ui-refactor/evidence/UI33-cockpit-pagination-red.txt；docs/ui-refactor/evidence/UI33-cockpit-pagination-green.txt；docs/ui-refactor/evidence/UI33-browser-stress-before.json；docs/ui-refactor/evidence/UI33-browser-stress-after.json；docs/ui-refactor/evidence/UI33-browser-stress-after.jpg；docs/ui-refactor/evidence/UI33-source-timeout-browser.jpg；docs/ui-refactor/evidence/UI-source-authority-audit.json；docs/ui-refactor/read-model-contract.md；docs/ui-refactor/evidence/UI33-focus-contrast.md；docs/ui-refactor/evidence/UI33-contrast-before.json；docs/ui-refactor/evidence/UI33-contrast-after.json；docs/ui-refactor/evidence/UI33-focus-before.jpg；docs/ui-refactor/evidence/UI33-focus-after.jpg；docs/ui-refactor/release-manifest.json；docs/ui-refactor/evidence/release-dry-run.json

### UI34 发布清单、回退演练与使用交接

**阶段 / 状态：** M6 / review。**责任：** Codex · feature/yikua-ui-v1。**估算：** 4–8 小时。
**目标：** 准备可核实的增量发布和回退，避免前端静态资源与后端版本错配。
**依赖：** UI33。
**外部条件 / 原任务复用：** H03/H04 资源所有者与发布规范复用；本卡不自动切换现役服务。

**Files：**
- 新增 docs/ui-refactor/release-runbook.md
- 新增 docs/ui-refactor/evidence/release-dry-run.md
- 读取原发布/备份/启动规范

**Interfaces：** ReleaseManifest 绑定静态文件摘要、接口/契约版本、开关和兼容范围；回退仅针对本次应用变更。

**交付物：**
- 发布文件白名单与版本清单
- 备份/恢复/开关回退演练
- 面向经营者的操作和限制说明

**实施步骤：**
- [ ] 确认实际待发布文件和所有者，记录版本和摘要。
- [ ] 在隔离环境演练增量升级、开关退回和数据兼容。
- [ ] 核对使用手册、已知缺口与生产步骤有效授权。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI34-AC01：干净环境能加载必要资源；旧开关回退后原入口可用
- [ ] UI34-AC02：不覆盖其他开发者未提交修改或回滚无关成果
- [ ] UI34-AC03：文件更新、服务所有者和接口兼容明确；不能回退的外部效果写明补偿路径

**检查：**
- 按 release-runbook.md 在隔离环境执行资源校验、健康与恢复演练
- node scripts/build-ui-refactor-board.mjs --check

**风险：** 仅发布准备与隔离演练；UI33及正式来源未闭合，不切换现役服务。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/release-runbook.md；docs/ui-refactor/release-manifest.json；docs/ui-refactor/evidence/release-dry-run.md；docs/ui-refactor/evidence/release-dry-run.json；docs/ui-refactor/evidence/regression-report.md；docs/ui-refactor/evidence/root-test-side-effects.md；docs/ui-refactor/evidence/release-receipt.json

### UI35 受控上线与首轮真实使用验收

**阶段 / 状态：** M6 / blocked。**责任：** Codex · feature/yikua-ui-v1。**估算：** 4–8 小时。
**目标：** 在有效授权范围内发布并用真实工作确认可用性，保留后续问题。
**依赖：** UI34。
**外部条件 / 原任务复用：** 经营者业务验收；生产部署与外部写按有效具体授权，不由计划卡自动批准。

**Files：**
- 新增 docs/ui-refactor/evidence/business-acceptance.md
- 新增 docs/ui-refactor/evidence/release-receipt.json
- 更新 docs/UI_REFACTOR_BACKLOG_V1.json

**Interfaces：** 发布回执绑定版本、文件摘要、环境、操作人和时间；业务验收绑定真实工作与独立证据，不能拿浏览器合成测试替代。

**交付物：**
- 实际发布或明确未发布状态
- 经营者核心工作验收
- 问题分级与后续任务

**实施步骤：**
- [ ] 先核对已具备授权与发布条件；未具备只保持本卡等待，不冻结独立工程。
- [ ] 受控发布后只读核对版本与健康，再按具体授权验证业务。
- [ ] 收集真实使用证据，关闭满足标准的卡片并登记后续改善。
- [ ] 运行本卡专项与受影响旧功能回归，记录命令、退出码和实际调用证据。
- [ ] 核对验收条款，区分实现/接线/业务/发布状态；补证后更新看板 revision，未满足保持待验收。

**验收：**
- [ ] UI35-AC01：服务切换/部署和真实业务动作各有有效授权及所有者
- [ ] UI35-AC02：首店采购草稿及至少一项其他迁移业务人工路径完成实际验收；未观察经营效果明确待观察
- [ ] UI35-AC03：达不到标准按演练回退；公司完整人工覆盖仍有缺口时不得宣布全部业务完成

**检查：**
- 按 release-runbook.md 实际核验；保存命令/退出码/版本/截图
- 人工按 UX 场景签收真实工作与恢复路径

**风险：** 误把页面演示或局部测试当作真实业务能力。
**回退：** 撤回本卡新增视图/适配层，保持原入口和权威状态不变。
**证据：** docs/ui-refactor/evidence/business-acceptance.md；docs/ui-refactor/evidence/release-receipt.json；docs/ui-refactor/evidence/regression-report.md；docs/ui-refactor/evidence/root-test-side-effects.md

## 执行与更新约定

- 认领第一项依赖闭合的任务，记录执行工作区和当前修改者。开始实现前读取本卡、设计基线及外部依赖实际状态。
- 交付记录区分 implementation / wiring / verification / business / release。前端测试通过不等于真实接线或经营有效。
- 状态变更、原因、证据和 revision 一同更新 JSON history。只有依赖闭合、验收完成且证据存在才能设 done。
- 新增或改动接口必须补对应真实调用/失败路径验证；不得用 UI 隐藏按钮替代服务端权限。
- 同一任务失败留在原 ID 返工，保留旧证据；范围外问题进入 Backlog，不膨胀当前任务。
- 不自动提交、推送、启动调度或执行外部业务；生产切换按有效授权和发布任务处理。

## Backlog

- 公司全业务人工覆盖逐项核定；缺少外部平台接口时采用已授权人工渠道，不能造假已支持能力。
- 新增订单/客服/财务后端引擎、完整 PLM、多店扩权、全无人值守不因 UI 改造自动立项。
- 现行蓝图签署描述及旧目标数字漂移交原目标治理处理，UI 读取有效版本不擅自裁定。
- 可用性打磨与视觉细节随首条闭环调整，低影响问题不阻塞整体契约收口。
- UI33剩余验收：200%浏览器缩放、真实大列表、可比交互性能基线、完整旧模式人工流程。
- 正式来源接线：原草稿/审批及operationId回读/配置草稿与发布/运行版本与控制/硬预算费用/独立核验。
- 平台身份与公司业务：未核准店铺映射、订单客户专用来源、真实财务成本桥。
- Minor：routine.CONFIRMED的通用状态投影保留人工已确认语义，不代替独立核验或经营效果。
- 本地测试副作用：原目录两份文本与旧测试产物哈希一致；manifest执行前精确元数据缺依据，已保全，未推测还原。
- 合成5000条驾驶舱卡顿已用50条分页修复；真实业务规模/旧版可比预算仍待验收；工作区5000条浏览器中位203.6ms、DOM10010，按真实规模再决定分页。
- 正式来源依赖已核实：批准的管理库路径当前不存在，原CEO接口默认不开放正式任务；沿H02/H04交付消费，不新建替代权威。
