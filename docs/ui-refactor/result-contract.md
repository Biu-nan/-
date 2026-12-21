# UI12：结果与恢复

`projectResults`独立投影执行、核验、经营观察。核验必须有证据和不同于执行者的核验主体；尚无证据、观察窗未结束、样本不足均不能由 DONE 补成成功。经营观察保留基线与窗口，不做因果归因。

`createResultReader.refresh`只读原事项，晚到请求和卸载后的响应作废；不启动任务、不补发写请求。`renderResults`读取核验证据必须由显式按钮触发。具体工作区消费原来源的 `results`，来源未供给时不生成核验记录。

采购编辑器与审批控制器分别保持原操作号。断线后原权威需要提供按操作号回读以及历史事件；现有 live source 未提供完整接口，跨重新登录的正式接线仍待验收。现有 CEO 日终复盘保留原会话恢复规则，未改其经营口径与权限。

实测：`node --test dist/test/ui-workspace.test.js dist/test/ui-result-panel.test.js dist/test/ceo-daily-review-ui.test.js`，25/25。UI13 回归补充：刷新保留未保存输入，来源变化锁定操作，明确放弃后重读新版本。
