# UI08 人工采购草稿

createPurchaseDraftEditor({context,draft,limits,adapter,operationId}) 是前端编辑控制器；mountPurchaseWorkspace(root,{context,purchaseActions}) 是完整人工编辑面板。没有 Agent 判断也能编辑既有可用事实产生的明细。

DraftView 是 UI 适配契约：draftId/storeId/version/sourceRef/quantityDim/items；items 复用现有建议结构的 skuId、orderIndex、suggestQty，并保留用于核验的 evidenceRefs。相同 SKU 的不同拆单序号可存在，相同 SKU+orderIndex 重复拒绝。金额/平台订单不在本面板能力内；人工输入整数件数、来源证据与既有数量限制校验，限制必须来自实际 limits，不默设上限或放宽。

purchaseActions.loadDraft(context) 从原权威读取草稿；saveDraft({context,expectedVersion,operationId,draft}) 返回原权威 draftId 和新 version；getOperation(operationId) 只核对原请求结果。这是适配器所需接口，**不声明当前运行应用已有对应 HTTP API**。后端需继续独立鉴权、验证完整内容与原规则。

保存失败保留输入；不确定结果冻结再提交并保留原 operationId，唯有回读确认才显示已保存。内容改变清除旧批准引用；重复点击和已保存但无新修改不会产生第二次写。版本冲突保留差异等待核对，不覆盖服务端版本。

当前真实接线缺口：主应用源码未定位可供此面板完整草稿编辑/保存的正式接口；原采购 Agent 的 runPurchaseWorkflow 是建议/本地产物/HUMAN_GATE 事件流，不得把它假作平台采购创建。CEO :3173 当前不可连接。工程组件和合成场景已验证，真实保存保持 blocked，不新建采购库或以 localStorage 冒充正式保存。

UI08 卡片：engineering passed，wiring blocked，整卡待验收。其后独立工程可消费已验证接口契约；真实业务写依赖不自动解除。
