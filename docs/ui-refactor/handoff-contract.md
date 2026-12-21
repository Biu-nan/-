# UI10 安全交接

createHandoffController({context,execution,adapter}) 只消费真实控制状态。execution 绑定 storeId/taskId/taskVersion，带 executionOwner、inFlight、pendingVerification、allowedActions。未明确 false 的在途/待核验均不能接手。

requestTakeover 返回 pausing 仅表明请求处理中；refresh 从原控制权威读回同任务/店铺/版本和 safetyToken。takeover 只有在途已核清、无待核验、原源允许且后端确认 human 持有时才完成。handBack 先 getLatest，核对对象/任务、读取新版本及 resume 许可，再调用 resume；原服务仍须执行身份、资源锁和权限检查。

renderHandoff 显示持有者、在途及未知状态，缺真实适配器的动作禁用。不会通过切换 tab、前端修改字符串或伪造停止来转移控制权。重复请求串行合并。

真实接口尚未确认，UI10 为工程实现与合成验证，整卡保持待接线。原 K05/K06 是运行时控制依赖；本卡没有新增或绕过执行锁。
