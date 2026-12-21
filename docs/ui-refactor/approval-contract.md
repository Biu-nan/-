# UI09 具体审批与结果待核验

approvalDigest(content) 使用 SHA-256 对完整 JSON 内容做规范化摘要；数组顺序保留、对象键排序。createApprovalController({context,request,adapter,clock,operationId}) 与 renderApproval(root,options) 绑定 taskId/expectedVersion/contentDigest/店铺对象动作/有效期。

当前动作限定 purchase-draft.create，不扩大为采购下单/付款。批准和实际提交必须是两个明确动作。服务端批准回执需匹配请求、版本、摘要、scope 和不延长的有效期；前端只展示，不签发批准。内容或版本变化使批准失效。

串行锁在异步摘要验证前建立，解决同刻点击竞态；提交已接受但独立核验未完成时不允许再次提交。外部超时保持同 operationId，只按原操作回读确认；读回 created 回执仅表示 pending-verification，不能直接结束业务或声称效果改善。

adapter.approve/reject/revoke/submit/getOperation 均须由现有正式接口提供；缺失返回明确不可用，不更改前端状态伪造审批。当前真实源未连接，工程验收通过但整卡仍待真实接线；没有触发实际业务批准或提交。
