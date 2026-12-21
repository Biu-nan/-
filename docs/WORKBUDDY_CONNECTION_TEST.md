# WorkBuddy 本地助理连接测试

从一跨经营指挥台的「检查 WorkBuddy 连接」或店铺 CEO 浮窗进入。测试发送一条固定的合成履约题。正式任务、店铺数据和专业 Agent 调度另行验收。

## 接入

在 WorkBuddy 开放平台确认已有应用、审核状态和所授权限。按照官方说明登记本机回调 `http://127.0.0.1:8770/api/workbuddy/callback`。平台是否允许此回调需在实际应用内验证。若平台仅接受 HTTPS，需先登记受控 HTTPS 回调，当前本机版本不能直接使用不匹配的回调地址。

服务启动环境需要 `YIKUA_WORKBUDDY_CLIENT_ID` 和 `YIKUA_WORKBUDDY_CLIENT_SECRET`。密钥由本机凭据管理方式注入。OAuth 仅申请 `user.localassistant.readable` 和 `user.localassistant.invokable`。短期授权仅保存在服务内存，重启或过期后重新授权。事项和消息编号保存在独立的本地测试库。

现有预算为所有模型及第三方合计每北京时间自然日 50 元。确认平台侧对测试身份强制零增量费用后可配置 `YIKUA_WORKBUDDY_VERIFIED_NO_CHARGE=1`。若已核实实际支出可核算，且所有渠道已由同一额度控制强制执行上述上限，可改用 `YIKUA_WORKBUDDY_SPEND_CONTROL=verified-shared-cny-50-hard-cap`。这两个配置只记录外部保障，不能创建或替代实际额度限制。默认关闭发送。

## 验收

1. 登记测试事项，刷新页面检查编号保持一致。
2. 授权与费用条件齐备后发送。只有收到官方消息编号才标记平台受理。平台受理仍需等待助理回复。
3. 点击「核对原消息回执」。回复必须来自助理，命中同一个随机事项编号，且总数、交运数、未结数与输入一致。只保存本事项核对过的结果。
4. 发送超时只查原消息；找不到时保留未知。恢复时扫描最近 100 条以找回该测试的原始消息。一次测试不重复派发。
5. 自动化契约检查使用 `node --test scripts/workbuddy-probe.test.mjs`，通过后仍需真实账号回执才能认定接通。

[WorkBuddy 官方 Open API](https://open.workbuddy.cn/docs/openapi)
