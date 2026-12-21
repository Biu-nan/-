# 全分支独立评审与修复记录

按 executing-plans / requesting-code-review，独立 fresh-context reviewer `/root/ui_v1_final_review` 对新UI及旧页面窄集成只读评审。来源dirty叠加不计本轮改动。初评：With fixes，0 Critical / 4 Important；初评时UI专项179/179，额外不落盘复现发现以下缺陷。

|问题|初评触发|本轮修复|证据|
|---|---|---|---|
|已提交状态可清空而重复创建|submit→reject→approve→submit；协作→人工→协作重新构造controller|已接受提交禁止reject/updateRequest；task生命周期保留controller，视角只销毁DOM；返回后按钮禁用并显示原pending-verification|ui-approval-panel / ui-pilot-flow 新反例|
|批准/拒绝/撤销超时未锁定|两次approve timeout发两次请求；其他变更不标pending|所有变更串行、独立operationId和pendingAction；明确拒绝与未知分开；未知只读原操作；在途即锁定离开/放弃|ui-approval-panel 新反例|
|同店其他草稿可错绑当前对象|context.objectId与draft.draftId不同仍保存|加载即拒绝 DRAFT_CONTEXT_MISMATCH，不挂载可写对象|ui-purchase-manual 新反例|
|费用币种/日界错配仍可自动放行|USD/纽约费用减CNY/上海预算|费用与预算同币种、同日界、有来源、同日期才算known；否则spent/remaining未知，autoCall=false|ui-agent-operations 新反例|

四组专项先RED后GREEN，40/40，日志 UI-review-fix-red.txt / UI-review-fix-green.txt。同一轮再核对导航生命周期：慢页不得覆盖新页、上下文回调有isCurrent、同事项选择/返回恢复、键盘焦点和未知操作保留；日志 UI33-navigation-green.txt。未再发起每卡review或扩建后端。

父代理复核：4个Important在上述已覆盖路径已解决；不把专项通过写成生产/业务验收。真实接口缺口、原Listing三项基线失败、200%缩放和可比交互性能基线仍阻塞完整发布。

Minor / Backlog：原例行 CONFIRMED 在通用 state-projection 尚无显式语义映射；保持unknown-source-state，不误标核验/经营完成。后续独立补“人工已确认”语义。
