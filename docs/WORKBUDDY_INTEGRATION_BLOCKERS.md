# 一跨 OS × WorkBuddy 集成阻塞项与建议

配套文件：`WORKBUDDY_LOCAL_CAPABILITY_AUDIT.md`、`WORKBUDDY_AGENT_INTEGRATION_MATRIX.md`
审计时间：2026-11-15｜性质：只读审查，**本任务不是开发授权**

---

## RECOMMENDATION: **REVISE**

理由（三条，均有证据）：

1. **架构选型中的「WorkBuddy Desktop 作为被调度宿主」不成立**：普通 WorkBuddy Desktop 只提供人操作的界面，没有官方公开接口让外部系统创建任务、指定专家、指定模型、查询状态或取回交付物。官方文档站的创建任务、任务管理、定时任务、专家、MCP 全是 UI 说明。
2. **但不必 STOP**：随包安装的 `codebuddy` CLI 2.165.0 提供 `--serve`（HTTP server / REST API / ACP）、`--agents`（自定义子 Agent，可带 `model` / `tools` / `memory`）、`--model`、`--session-id`、`stream-json` 结构化事件；官方另有 Agent SDK（Preview）。这足以让一跨 OS **复用 WorkBuddy 的 Agent 执行引擎**，不必自研第二套 Runtime。
3. **必须 REVISE 的是「唯一入口」的实现方式**：把「一跨网页直接派单给 WorkBuddy Desktop」改成「一跨 OS 编排层 → 本机 CLI/SDK 执行引擎 → 结构化事件回传」。同时把当前版本（5.9.3，无 5.11.0 灰度功能）、身份、权限、账本、常驻可靠性列为前置门槛，不能边跑边补。

---

## 1. 阻塞项清单

| 编号 | 阻塞项 | 能力状态 | 是否支持 | 实际证据 | 官方文档依据 | 测试状态 | 限制条件 | 需自研 | 解除条件 |
|---|---|---|---|---|---|---|---|---|---|
| BLK-01 | **没有官方公开派单接口**：一跨网页无法创建 WorkBuddy Desktop Task、指定 Expert/Team、取状态 | `UNSUPPORTED` | 否 | 官方文档站 Create-Task / Task-Management / Automation-Guide / 专家 / MCP 全为 UI；本机 3000 属一跨 OS、3173 无监听、8765 属 ecom-translator，未见 WorkBuddy 对外派单服务 | Overview、Create-Task、Task-Management、MCP-Guide | 文档核查 + 端口实测 | 第三方文章里的 `POST /api/v1/tasks` 等域名非官方，不采信 | **是** | 改为基于 CLI `--serve` / `-p` / SDK 的自建派单通道，并取得官方接口稳定性承诺 |
| BLK-02 | **现有适配器方向相反**：三个 `ceo-workbuddy-*.js` 都是 `WorkBuddy → CEO` 只读 | `SUPPORTED_NATIVE`（只读） | 否（反向派单） | `WORKBUDDY_TOOLS` 仅 2 个只读工具；工具说明「不创建任务、不执行 Workflow」；`formalTaskWrites/workflowExecutions/productionDataWrites/productionLogWrites = 0`；G2-B4.1 报告「专业 Agent、Taskboard 和 Workflow 扩展均返回稳定 NOT_ENABLED 声明，没有执行函数」 | MCP-Guide（WorkBuddy 作为 MCP 客户端） | 历史报告实测 1 次只读闭环（2026-11-06），216/216 测试通过 | 不得把「WorkBuddy 能调 MCP」误当「外部能调 WorkBuddy」 | **是** | 新建反向通道；现有只读链路仅作认证/证据格式参考 |
| BLK-03 | **正式身份与生产接入未放行** | `UNVERIFIED` | 否 | `ceo-workbuddy-host.js` 返回 `accountIdentity:'UNVERIFIED_NOT_READ'`、`contextIntegrityStatus:'UNVERIFIED_INHERITED'`、`formalIdentityAuthority:'NONE'`；G2-B4.1 报告状态原文「正式身份、会话标识完整性和生产接入未放行」 | 专家页「账户信息」 | 历史实测宿主签名进程认证通过（PID 3272 / 5.9.3） | 本地签名进程认证 ≠ 云账号 OAuth / 店铺身份核准 / Human 批准 | **是** | 可信宿主绑定接口 + 一跨统一身份凭据边界 + Human 授权链 |
| BLK-04 | **Agent 级权限隔离缺失** | `UNSUPPORTED`（Desktop） | 否 | 安全中心「工具管控…配置对当前客户端内**所有 Agent 共用**」；专家团文档「开发者不可自行添加 tools，所有工具权限由系统统一分配」；MCP 只有用户级/项目级 | 权限与安全沙箱「工具管控」、MCP-Guide「配置方式」、专家团文档 | 文档 + 本机 `settings.json` / `mcp.json` 服务名 | 无法「只禁采购 Agent 调店小秘、放行上品 Agent」；CLI `--strict-mcp-config` 只是进程级 | **是** | 一跨侧实现能力注册表 + 逐次授权门 + 业务白名单；或每个 Agent 起独立受限进程 |
| BLK-05 | **任务账本 / 结果回传 / 取消重试缺失** | `SUPPORTED_ADAPTER` | 否（原生） | `.agent/STATE.json` 与 `WORKBUDDY_QUEUE.md` 最后写入 2026-10-27 12:10；`data/ceo-operating/events/` 5 个 jsonl 最新 2026-11-10 21:48；官方推送仅系统通知 / 手机 App / 企业微信 bot，且「推送仅作为结果通知，不会写入助理的对话上下文」 | 定时任务「结果通知 / 推送到企业微信」、任务管理 | 本机实测 | 无结构化事件推送；通用「取消运行中会话」无公开 API；定时任务暂停不中断本次运行 | **是** | 一跨自建 Task ID 绑定、幂等、状态机、事件消费、独立验收、取消/重试/超时补偿 |
| BLK-06 | **本机版本落后且无 5.11.0 灰度能力** | `UNSUPPORTED` | 否 | `WorkBuddy.exe` 5.9.3.0 / `last-launch.json` 5.9.3（2026-10-27）；5.11.0 于 2026-11-03 发布且 **[灰度中]** | 更新日志 5.11.0 / 5.9.3 | 本机实测 + 文档 | 定时任务「立即运行/编辑/重命名/启停」、频道 IM 组件化卡片等本机不可用；灰度资格 UNVERIFIED | 否 | 等官方放量或明确按 5.9.3 能力设计；不得假设已有新功能 |
| BLK-07 | **本地执行与无人值守互斥** | `UNSUPPORTED`（本地） | 否 | 官方原文「本地定时任务在本机客户端中执行，执行期间请勿关闭电脑或退出客户端，否则任务可能中断」；云端任务「无需电脑在线」但「云端沙箱无法访问本机文件」 | 定时任务「执行权限 / 云端定时任务 / 注意事项」 | 文档 | 一跨 OS 是本机系统，云端沙箱访问不到它的数据与浏览器 | **是** | 一跨侧常驻守护 + 健康探活 + 崩溃恢复 + 补跑幂等；或把执行迁到可被云端访问的位置 |
| BLK-08 | **commerce-os MCP 当前不可用** | `UNSUPPORTED`（当前） | 否 | `mcp-approvals.json` 有 `commerce-os` / `commerce-os-test-product` / `commerce-os-test-finance` 历史审批时间戳，但当前 `~/.workbuddy/mcp.json` 仅 `ixspy-data-mcp`、`lighthouse-ops`；`CODEX_STATUS.md` 记载其曾指向另一开发库且「未证明与本项目状态相通」 | MCP-Guide | 本机实测（仅服务名） | 只剩审批历史，不能当作可复用通道 | 是 | 若要用需重新定义并授权；本轮禁止修改 MCP 配置 |
| BLK-09 | **`--serve` 与 `-y` 的安全边界未落地** | `UNVERIFIED` | 未确认 | `--help` 实测：`--serve` 默认 `--auth password`，`--auth none` 会让任意本地进程通过该服务读写文件/执行命令；`-p` 非交互模式需 `-y` 跳过权限确认；CLI 参考另提 A2A `CancelTask`，但本机 `--help` 无 `--a2a` | CLI 参考、无头模式 | `--help` 实测；**未启动服务、未实测 REST/认证/取消** | 启用前必须定义凭据保管、最小权限、网络绑定（`127.0.0.1`）与审计 | **是** | 先做隔离环境验证，再定凭据与权限方案（本轮不读、不输出任何凭据） |
| BLK-10 | **专家团对外协作与模型控制不可编排** | `UNSUPPORTED` / `UNVERIFIED` | 否（对外） | 专家团 Agent MD frontmatter 无 `model` 字段；专家是「角色切换」、分享的是副本；团内换专家要新开对话；5.9.1 曾修复「子成员状态错乱」 | 专家中心、专家团文档、更新日志 | 文档 | 拆解/并行/整合只在会话内；无对外成员状态/进度/模型指定接口 | **是** | 用 CLI `--agents` 自建专业 Agent 定义与模型映射，或接受「人工会话内协作」定位 |
| BLK-11 | **现役一跨治理网关未装** | `SUPPORTED_CONFIG`（影子夹具） | 否（生产） | `deploy/dist/src/server.js:455`：`installCeoMainBoundary` 仅在 `CEO_G1_ENABLED`（影子夹具）时装；生产模式只自报身份不拦 `/api/*`；`/healthz` 404、四个 `/api/ceo/*` 404 | — | 上一轮本机实测 | 即使把 CEO 接上，真实写入仍无统一闸门 | **是** | 生产形态强制启用治理网关并收口全部写接口 |

---

## 2. 关于「要不要自研第二套 Agent Runtime」

**结论：不需要自研 Agent Runtime，但需要自研一层「编排与治理适配层」。**

| 层 | 是否需自研 | 依据 |
|---|---|---|
| 模型调用、工具循环、上下文管理、多 Agent 协作引擎 | **否** | CLI 2.165.0 与官方 Agent SDK 已提供；`--agents` 可定义子 Agent，`stream-json` 提供事件与用量 |
| 派单入口、Task ID 绑定与幂等 | **是** | 无官方字段；SDK 明确「调用方负责保证唯一性」 |
| 统一身份、Agent 级权限、逐次人工审批门 | **是** | Desktop 权限是客户端级；宿主认证 `formalIdentityAuthority=NONE` |
| 任务账本、状态机、取消/恢复/重试/超时补偿 | **是** | 官方只有 UI 管理与通知推送 |
| 结构化事件回传、交付物独立验收、证据链 | **是** | 官方推送不写入上下文，无证据契约 |
| 常驻守护、健康探活、并发与崩溃恢复 | **是** | 本地任务依赖客户端在线；具体并发/恢复语义 UNVERIFIED |

因此存在一条**不造第二套 Agent Runtime** 的路线：
`一跨 OS 网页（唯一入口） → 一跨编排/治理/账本层 → 本机 codebuddy CLI 或 Agent SDK（执行引擎） → stream-json / 产物落盘 → 一跨回读验收 → 结果展示`。

但这条路线有三个不能回避的前提：
1. 它用的是**随包 CLI / SDK 会话**，不是 WorkBuddy Desktop 的任务列表与专家团；用户在 Desktop 里看不到这些任务，除非再做一层投影。
2. `--serve` / SDK / `--agents` 的实际行为本轮按只读限制**未实测**（`UNVERIFIED`），必须先做隔离验证。
3. 若坚持「普通 WorkBuddy Desktop 既是唯一宿主、又被网页直接派单」，则**无官方路径**，只能改选型。

---

## 3. 建议的下一步（仅建议，本轮不执行）

按依赖顺序，前一项不闭合不进下一项：

1. **定选型**：书面确认执行宿主到底是「Desktop 人工会话」还是「随包 CLI/SDK 无人值守会话」。这一条决定后面全部设计。
2. **隔离验证**：在一次性目录里只读/可逆地验证 `--serve` 的认证与 REST 行为、`--agents` 的 `model`/`tools` 是否生效、`stream-json` 事件是否覆盖子 Agent 进度、取消与恢复语义。产出 PASS/FAIL 清单，不接真实业务。
3. **定身份与凭据边界**：明确谁代表 Human 批准、凭据放哪、如何轮换撤销；不要复用 `UNVERIFIED_INHERITED` 的继承标识当授权依据。
4. **定权限模型**：以「一跨能力注册表 + 逐次授权门 + 业务白名单」补 Agent 级隔离，不依赖 Desktop 的客户端级开关。
5. **定账本与回传契约**：Task ID ↔ session_id 绑定、幂等、状态机、交付证据、失败原因、取消/重试。
6. **定运行可靠性**：常驻守护、健康探活、并发上限、超时、睡眠/重启恢复与补跑幂等。
7. **再谈网页派单 UI**：现役 `:3173` 无监听、`:3000` 无 `/api/ceo` 路由（上一轮实测），入口本身也要补。

---

## 4. 本轮明确未做

未修改任何代码、配置、数据库；未创建 Agent / Expert / Expert Team / 测试任务 / 定时任务；未安装插件、Skill 或 SDK；未修改 MCP 配置；未打开全局 MCP 编辑器；未重启 WorkBuddy 或任何服务；未调用店小秘或任何真实业务写入接口；未发布商品；未使用未公开内部 API；未读取、复制或输出任何 API Key、Token、Cookie、密码。

唯一写操作是新建三份报告文件。审计到此停止。
