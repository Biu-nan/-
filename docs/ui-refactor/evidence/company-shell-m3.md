# UI14–17 工程和真实只读核验

隔离预览：`http://127.0.0.1:3181/company-ui.html`。主页面按 `?ui=v1` 渐进启用七工作区，默认原导航保留；独立预览不加载旧任务执行脚本。原 32 个菜单身份与 readiness 保留，爆款研究归到业务。关闭新入口返回原工作台，不迁移数据或重装调度。

UI14：导航专项4例，旧入口保留/非法路由拒绝/未保存拦截/卸载后回调隔离。app.js仅新增导航选择、视图事件，index.html新增独立挂载槽和资源。没有整体改写 app.js。

UI15：专项4例，重点最多3项且硬风险/截止不截断、不同权威同名事项不合并、来源局部失效、事项精确打开。浏览器实际显示 ledger/routine 成功、CEO HTTP503；原任务 rt-insert-selection 从指挥台打开，刷新仍恢复同来源 key。正式目标/经营优先级/完整版本缺口保持可见，整卡待验收。

UI16：专项4例，有效目标/草案/冲突、单位与范围、容量取舍、来源缺失；复用原 renderCeoOperatingBrief。实际 CEO 目标/简报来源不可用，未取磁盘旧数值伪装在线。完整目标版本适配待原来源接通，整卡待验收。

UI17：专项3例，AWAITING_CONFIRM/SKIPPED_BUSY/MISSED/STALE不等于完成；查看不触发任何执行。浏览器实际读取原例行任务、run id、失败原因 MODEL_MENU_UNOPENED、原09:00调度和下次时间；仅展示，不修改它们。原设置入口给出实际操作路径。

联合检查：`node --test dist/test/ui-shell.test.js dist/test/ui-company-cockpit.test.js dist/test/ui-goals-plans.test.js dist/test/ui-routine-projection.test.js dist/test/ceo-operating-brief-ui.test.js dist/test/ceo-replanning-ui.test.js`，24/24。截图 UI14-15-company-cockpit.jpg / UI17-live-routine.jpg。未做生产切换或真实业务写。
