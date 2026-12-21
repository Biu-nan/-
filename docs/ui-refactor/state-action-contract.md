# UI03 来源状态、核验与动作契约

接口：projectWorkState(sourceRecord, capabilities, now)；canDisplayAction(projection, action)。纯展示模块 public/ui/state-projection.js 不修改业务状态、不充当鉴权。

输入 sourceRecord：sourceKind 为 ceo/routine/ledger；status 为原枚举；sourceRef/asOf 来自对应权威；maxAgeMs 是经来源策略确认的时效值，不默认给所有业务同一个时间；allowedActions 为实际源已支持动作。capabilities.allowedActions 是当前身份有效能力，两者取交集。没有来源或权限声明时不开放动作。

来源状态分别映射；CEO DONE 只能表示来源声明执行结束，独立 verification 必须有明确结果与证据引用。AWAITING_CONFIRM 等人、SKIPPED_BUSY 跳过、MISSED 漏跑、PENDING_VERIFICATION 待核验、RESULT_UNKNOWN 结果未知分别显示。RUNNING 不推断进程健康；没有心跳或活性证据显示 liveness=unknown。

时间缺失、未来时间、未知时效策略或过期均 stale=true；HTTP 401/403/409/503 分别表现会话失效/权限拒绝/版本冲突/来源不可用，绝不返回“空列表等于没有工作”。受影响工作只保留查看、刷新、检查证据/结果等只读动作。刷新与结果检查仍须走原后端权限。

阻塞原因 human/data/dependency/resource 保留，不统一伪装成等待人工。display labels 可本地化，底层状态不因为 UI 一致而覆盖。

经营效果在本模块保持 pending-observation；UI12 消费独立 Outcome 记录和观察期，不从任务状态推断“改善”。源 record 的 task/run/version 关联由 UI02/UI05 负责核对。多个来源互相冲突时，读投影报告冲突，不按最后到达的结果随意选真相。

写操作的权限、唯一操作号、expectedVersion、审批绑定、预算、执行占用以及拒绝码均由现有服务负责；canDisplayAction 只决定 UI 可呈现哪些入口。暂停/交接请求不表示已停止，未知结果不得自动 retry/start/approve。
