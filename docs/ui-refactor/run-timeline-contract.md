# UI11 实际运行时间线

buildRunTimeline({runId,taskId,events,sourceRef,asOf}) 与 renderRunTimeline(root,packet) 只处理实际事件。事件必须带 eventId/runId/taskId；跨任务或跨运行拒绝，冲突重复拒绝，同一事件一致副本去重。

seq 有效时按序排列；缺 seq、缺号或同 seq 不同事件分别报告，不以时间相同或工具相同合并重试。不同 attempt 保留。没有实际事件显示明确空状态，不能展开计划节点成为完成轨迹。

显示主体、输入/输出摘要、类型、时间、证据引用与来源。只读取专门摘要，不倾倒原 payload、Prompt 或工具私有数据。已识别 token/口令/Authorization 等字段和 Bearer 内容脱敏；所有内容用 textContent，不自动转链接或 HTML。

本模块不是独立事件链核验器；integrityStatus 默认 not-verified，不把来源提供的 hash 当作本模块已验证。旧 AgentEventStore 与 VerificationChannel 仍负责证据/校验机制。当前真实例行源提供 run 记录但不提供节点事件，CEO 源不可连接；实际节点 wiring 仍待 H05 接入，整卡待验收，工程可继续。
