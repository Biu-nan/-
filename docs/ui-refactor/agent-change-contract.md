# UI21–24 Agent 管理契约

源码发现的 purchase-inventory、ae-product-design 与正式运行登记分开；config/ceo-capabilities.v1.json 中 legacy/shadow/human 是治理profile，不是三个Agent。目录保留来源快照hash、角色类型、策略版本、证据和不确定性。purchase契约写“未实现”而workflow代码已存在，明确标记来源冲突。

核心配置只可修改职责、模型、指令、已允许技能/工具/知识引用。权限、policyVersion、预算、身份和凭据值不属于普通编辑。工具引用须落在原策略允许集合，后端仍作授权决定；指令文字不能放宽权限。

草稿保存需 agentId/expectedBaseVersion/policyVersion/operationId/diff 与完整草稿；回执需实体/baseVersion/draftVersion/sourceRef。当前没有正式配置读写/发布接口，页面只读、不冒充生效。不展示未知模型或凭据值。在途版本保持原绑定，变更先评测、具体批准、受控发布；通用版本门禁复用 workflow-release 的 kind 绑定。

运维按原运行源的 runId/version/allowedControls 显示；未知控制无立即停止承诺。费用按 Asia/Shanghai 自然日核对，缺收费/硬限制/调用费用上界时不能据此启用自动收费调用。已批准50元政策与后端限额是否已接通分开。

成长候选显示问题、版本差异、案例、回归、分母/样本窗口/来源和批准。自评不能独立验收，样本不足或回归退化不进入发布准备。学习不声称自动训练模型，不自动写正式SOP或修改权限/评分规则。

待接线：K01正式能力登记与在线版本；原配置草稿/发布权威；H03/H06运行控制及硬预算；独立评测/复盘候选源。未新增Agent框架、能力调度器或正式配置库。
