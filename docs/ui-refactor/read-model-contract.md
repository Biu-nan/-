# UI05 同源只读投影

createReadModel({sources,clock,timeoutMs=5000}) 提供 listWork/getWork/getRun，只调用来源 load，不创建正式记录。每个 source 具有静态 id 和 load({signal})，返回 {items,asOf,version,warnings?}。返回列表保留每来源状态，部分不可用不伪装成健康空列表，也不复用上次成功数据冒充当前。期限必须是1–60000毫秒整数；覆盖完整加载和正文解析。单源超时返回SOURCE_TIMEOUT并中止底层请求，其他健康来源继续可见；调用者取消返回REQUEST_ABORTED，不自动重试，清理计时器/监听器，晚到结果不替换已返回快照。

来源摘要键为 sourceId:originalId；同名、同 SKU 或相同局部 taskId 不自动合并。缺来源店铺、任务版本或上下文时保留 null，不能捏造 WorkContext 或可写动作。getWork 使用限定 sourceRef 与 storeId，带 taskVersion 时必须匹配；getRun 只返回实际存在运行的事件，不从预期流程生成。

createHttpSources 仅产生固定 GET：/api/system/state、/api/routine/tasks、:3173/api/ceo/tasks。默认CEO端点保持当前协议与hostname，避免127.0.0.1页面误连localhost会话；3181预览使用既有同源GET代理。使用原会话、no-store 和请求取消，不转发明文凭据；schema 错误、403/503/READ_MODEL_UNCONFIGURED 均成为显式不可用来源。

总账的生成时间只表示投影读取时间，业务 updatedAt 原样保留；生成一份新投影不证明旧任务仍在运行。例行任务的排期、today_run、latest_run 与历史 runs 分开。maxAgeMs 未确认前保持未知，当前主体只读，不据此开放业务写。

实际接线证据：主服务总账与例行来源有有效 GET；CEO :3173 连接不可用。此项局部降级已在真实投影验证，不能据两个来源可读就声称 CEO、三视角写或生产经营通过。原 CEO 挂载尚未变更，后续工作区消费此模块。
