# WorkBuddy 本机能力适配审计（只读）

审计时间：2026-11-15（北京时间）
审计对象：本机 WorkBuddy Desktop 安装、随包 CLI、本地公开配置、官方文档、一跨 OS 现有适配器
审计性质：**只读事实核查，不是开发授权**

## 0. 边界与方法

- 本轮未修改任何代码、配置、数据库；未创建 Agent / Expert / Expert Team / 定时任务；未安装插件或 Skill；未修改 MCP 配置；未打开全局 MCP 编辑器；未重启任何服务；未调用店小秘或任何真实业务写入接口；未使用未公开内部 API。
- 未读取、未复制、未输出任何 API Key、Token、Cookie、密码。读取含密钥的本地 JSON 时，仅提取白名单非敏感字段，敏感字段一律以 `[REDACTED]` 处理。
- 唯一写操作是新建本文件及另外两份审计报告。
- 能力状态枚举（只用这五个）：`SUPPORTED_NATIVE`（产品原生能力）/ `SUPPORTED_CONFIG`（配置或官方参数即可获得）/ `SUPPORTED_ADAPTER`（需一跨自研适配层）/ `UNVERIFIED`（无法验证，不推测）/ `UNSUPPORTED`（官方不支持或明确排除）。
- 测试状态分三类：**本机实测**（进程/端口/文件/二进制 `--version`、`--help` 只读输出）、**官方文档依据**、**未实测**（本轮按只读限制未创建任务、未启动服务、未跑 SDK）。凡文档支持但未在本机运行验证者，能力状态按最保守的 `UNVERIFIED` 或标注限制。

官方文档依据统一来自：
`www.workbuddy.cn/docs/workbuddy/*`（简介 / Create-Task / Task-Management / 专家 / 模型配置 / 定时任务 / 权限与安全沙箱 / MCP / 更新日志）、
`open.workbuddy.cn/docs/expert-team`、`www.workbuddy.cn/docs/cli/headless`、`www.workbuddy.ai/docs/cli/cli-reference`、`www.codebuddy.cn/docs/cli/sdk*`。
> 检索中出现的 `api.workbuddy.example.com`、`api.workbuddy.io`、`127.0.0.1:8766/api/workflow/...`、Python SDK 创建任务等示例，均出自非官方第三方文章，且 `workbuddy.com` 是同名境外软件，**不作为依据**。

---

## A. 当前运行环境

| 核查项 | 能力状态 | 是否支持 | 实际证据 | 官方文档依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|---|
| A1 精确版本 | SUPPORTED_NATIVE | 是 | `E:\软件\WorkBuddy\WorkBuddy.exe` VersionInfo `ProductVersion 5.9.3.0 / FileVersion 5.9.3`；`~/.workbuddy/last-launch.json` = `{"version":"5.9.3","timestamp":"2026-11-14T22:09:42.175Z"}` | 更新日志 5.9.3（2026-10-27） | 本机实测 | 无 | 否 |
| A2 安装路径 | SUPPORTED_NATIVE | 是 | `E:\软件\WorkBuddy\`；内含 `resources/app.asar`、`app.asar.unpacked/cli`、`version`（`37.10.3-43`，Electron 运行时版本） | — | 本机实测 | 无 | 否 |
| A3 进程状态 | SUPPORTED_NATIVE | 是 | 主进程 `WorkBuddy.exe` PID 11732，子进程 11136/12272/23696/22832/11176/18612/9652/14856/26020；node 运行时 `C:\Users\User\.workbuddy\binaries\node\versions\22.22.2-6\node.exe`（PID 9516、3172、27076） | — | 本机实测 | 端口 8765 属 `D:\ecom-translator` 的 python 服务，与 WorkBuddy 无关，勿误判 | 否 |
| A4 Windows 版本 | SUPPORTED_NATIVE | 是 | `Microsoft Windows 11 专业版`，内核 10.0.26200，DisplayVersion 25H2，UBR 9974，64 位 | — | 本机实测 | 注册表 `ProductName` 仍为 `Windows 10 Pro`（Win11 常见遗留值），以 Caption/Build 为准 | 否 |
| A5 随包 CLI | SUPPORTED_CONFIG | 是 | `resources/app.asar.unpacked/cli/package.json` = `@genie/agent-cli` **2.165.0**；`bin/codebuddy` 实测 `--version` 返回 `2.165.0`；`product.json` 中 `productName=WorkBuddy / platform=CLI / endpoint=www.workbuddy.cn` | CLI 参考、无头模式文档 | 本机实测（仅 `--version` / `--help`） | 这是**终端 Agent 引擎**，不是 WorkBuddy Desktop 的任务系统 | 否 |
| A6 当前账号与产品档位 | UNVERIFIED | 未确认 | 本地存在用户目录 `35cf55e8-...-personal`、`plugin-account-state/*.json`（顶层键 `version,identityKey,plugins`）、`user-state.json`、`settings.json`、`models.json`、`plans/`（27 项）、`mcp-approvals.json` | 专家页「账户信息」说明 | 仅只读键名 | 未读取账号标识、订阅或积分类字段；个人版 / 企业版 / Buddy One 档位无法从公开配置确认 | 否 |
| A7 5.11.0 灰度功能 | UNSUPPORTED | **否** | 本机 5.9.3；5.11.0 于 2026-11-03 发布且标注 **[灰度中]** | `更新日志` 5.11.0 条目：首页改版、定时任务支持立即运行/编辑/重命名/启停、独立文件浏览器、频道 IM 组件化卡片、图片编辑与产物默认入库 | 官方文档 + 本机版本比对 | 灰度分批推送，本机未收到；是否具备灰度资格 UNVERIFIED，不推测 | 否 |

---

## B. 专业 Agent 能力

| 核查项 | 能力状态 | 是否支持 | 实际证据 | 官方文档依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|---|
| B1 创建自定义 Expert | SUPPORTED_NATIVE | 是 | `~/.workbuddy/experts/custom/<用户>/experts.json` 存在 2 条记录；`settings.json` 的 `enabledPlugins` 含 `product-expert@my-experts` | 专家中心「我的专家 → 创建专家」 | 本机实测（存在性），未新建 | 名称创建后不可改；本轮未创建 | 否 |
| B2 创建 Expert Team | SUPPORTED_CONFIG | 有条件 | 本机未发现专家团插件包目录；开放平台定义了完整包结构 | `open.workbuddy.cn/docs/expert-team`：`plugin.json`（`expertType:"team"`、`teamInfo.leadAgent/memberAgents`、`members`）、`agents/*.md`、`.mcp.json`、`skills/`、`settings.json`、`avatars/` | 官方文档；本机未实测建包 | 需按规定打包/安装；本轮禁止创建，实际能否在本机 5.9.3 装上 UNVERIFIED | 需打包（配置类） |
| B3 Expert 独立配职责/知识/Skills/MCP | SUPPORTED_CONFIG | 有条件 | 专家包可声明 `dependencies.mcpServers`、`.mcp.json`、`dependencies.connectors`、`skills`；本机自定义专家文件存在 | 专家团文档「内置 MCP 与连接器依赖」、专家中心 | 官方文档 | **「开发者不可自行添加 tools：所有工具权限由系统统一分配」**；MCP 依赖是引导用户连接，连接后统一进自定义连接器管理 | 部分 |
| B4 专家团拆解、并行、整合 | SUPPORTED_NATIVE | 是 | 专家团主理人 MD 定义 `TeamCreate → 调度成员 → 成员回传 → 整合`，并禁止成员直连、禁止代写 | 专家中心「团长自动拆解、并行执行并整合交付」；专家团文档 SOP 示例 | 官方文档 | 仅发生在**一次会话内部**；积分消耗为单专家 3–5 倍；5.9.1 曾修复「子成员状态错乱」 | 否 |
| B5 独立长期身份与上下文隔离 | UNSUPPORTED | 否（Desktop） | 专家是「角色切换」机制；分享出去的是副本；专家团会话内切换专家必须新开对话 | 专家中心「专家是角色切换机制」「成员通过链接召唤的是副本」 | 官方文档 | CLI 的 `--agents` 子 Agent 支持 `memory: user/project/local`，属另一套体系，不等同 Desktop Expert 长期身份 | 是（若要求一跨侧身份） |
| B6 独立执行状态与交付物 | SUPPORTED_ADAPTER | 有条件 | UI 可看状态与产物；**无对外查询接口证据** | 任务管理（状态：进行中/已完成/失败/待处理/规划中/已归档）、结果区 | 官方文档 | 对外只能由一跨自建采集；CLI 侧可用 `stream-json` 事件 | 是 |
| B7 成员模型单独指定 | UNSUPPORTED | 否 | 专家团 Agent MD 示例 frontmatter 仅 `name/description/displayName/profession/maxTurns`，无 `model` | 专家团文档「Agent 定义文件」 | 官方文档 | CLI `--agents` JSON 有 `model` 字段，见 D7 | 否（CLI 侧） |

---

## C. 外部任务调度能力（最高优先级）

### C.0 先纠正一个最容易犯的错

**WorkBuddy 能调用 MCP，不等于外部系统能调用 WorkBuddy。** 现有 `ceo-workbuddy-mcp.js` 是 WorkBuddy 作为 MCP **客户端**去调一跨 CEO 的只读工具；方向是 `WorkBuddy → CEO`，与「一跨网页 → WorkBuddy 派单」相反。MCP 指南全篇讲的是把外部工具接进 WorkBuddy，没有反向被调接口。

### C.1 四类路径判定

| 路径 | 能力状态 | 实际证据 | 官方文档依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|
| ① 官方公开 HTTP API（Desktop Task） | **UNSUPPORTED** | 官方文档站 Overview / Create-Task / Task-Management / Automation-Guide / MCP / 专家 全部为 UI 操作说明，无任何「创建任务 REST API」章节；本机未发现 WorkBuddy 提供的对外派单 HTTP 服务（3000 属一跨 OS，3173 无监听，8765 属 ecom-translator） | 官方文档全量 | 文档核查 + 端口实测 | 第三方文章里的 `POST /api/v1/tasks` 等域名非官方，不采信 | — |
| ② 官方 CLI（随包，实测存在） | **SUPPORTED_CONFIG** | `bin/codebuddy --version` = 2.165.0；`--help` 实测含 `--serve`（HTTP server: Web UI, REST API, ACP over HTTP SSE）、`--port`、`--host`、`--auth password\|none`、`--acp`、`--agents <json>`、`--model`、`--session-id`、`--resume`、`--continue`、`--max-turns`、`--system-prompt`、`--json-schema`、`--output-format`、`--input-format`、`--include-partial-messages`、`--strict-mcp-config`、`--mcp-config`、`--subagent-permission-mode`、`--bg`、`--channels`、`-y` | `无头模式`、`CLI 参考` | 本机实测 `--help`（**未启动 `--serve`、未跑任何 prompt**） | `--serve` 默认 `--auth password`；`--auth none` 会让任意本地进程通过该服务读写文件/执行命令；`-y` 跳过权限确认（高危）。REST API 的实际路径、会话创建与状态回传**未实测 ⇒ UNVERIFIED** | 是（适配层） |
| ③ 官方 SDK | **UNVERIFIED** | 本机未发现 `@tencent-ai/agent-sdk` / `codebuddy-agent-sdk` 已安装 | `CodeBuddy Agent SDK`（Preview）：`query()`、`unstable_v2_createSession`、`CodeBuddySDKClient`、`canUseTool`、Hook、自定义 sub-agents、多模型 | 未实测（禁止安装） | Preview 阶段接口可能变动；默认不加载任何本地配置（settings/MCP/Skills/子 Agent），需显式 `settingSources` | 是 |
| ④ WorkBuddy 内部能力（不可外部调用） | **UNSUPPORTED** | 专家团协作、`Agent`/`TeamCreate`/`SendMessage`、定时任务、IM 频道均为客户端内部能力 | 专家中心、定时任务、任务管理 | 文档核查 | 只能由人在客户端发起；无对外触发与观测契约 | — |
| ⑤ 自定义适配器（一跨 OS 侧） | **SUPPORTED_ADAPTER** | 一跨已有 `ceo-workbuddy-local.js` / `ceo-workbuddy-mcp.js`  proving 本机进程可作为宿主被接线，但方向相反且只读 | G2-B4.1 集成报告 | 历史报告已实测一次只读闭环 | 需要新建**反向**派单通道 | **是** |

### C.2 九个调度动作逐项

| # | 动作 | 能力状态 | 是否支持 | 实际证据 / 官方依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|---|
| C1 | 创建 WorkBuddy Task | UNSUPPORTED（Desktop）/ SUPPORTED_ADAPTER（CLI 会话） | 桌面任务否；CLI 会话可 | Create-Task 仅 UI；CLI `-p` / `--serve` | 文档 + `--help` | Desktop Task 与 CLI Session 是两套体系，不能互相看见 | 是 |
| C2 | 指定 Expert / Expert Team | UNSUPPORTED（Desktop）/ SUPPORTED_CONFIG（CLI 子 Agent） | 桌面否；CLI 可自定义 | CLI `--agent`、`--agents '{"name":{"description","prompt","tools","model","memory"...}}'` | `--help` + CLI 参考 | CLI 子 Agent **不是** WorkBuddy Desktop 的 Expert/专家团；专家团包无法由外部指定 | 是 |
| C3 | 指定工作空间 | SUPPORTED_NATIVE（Desktop）/ SUPPORTED_CONFIG（CLI） | 是 | Create-Task「选择工作空间」；定时任务「工作空间」；CLI cwd + `--add-dir` | 文档 + `--help` | 默认权限以工作空间为边界 | 否 |
| C4 | 指定模型 | SUPPORTED_NATIVE（桌面任务/定时任务）/ SUPPORTED_CONFIG（CLI） | 是 | 定时任务可配「模型、专家、技能、连接器」；CLI `--model` 列出本机可用 ID | 文档 + `--help` | 模型下线会自动切换；**按 Expert / 专家团成员指定不支持**（见 D6/D7） | 否 |
| C5 | 传递一跨 OS Task ID | SUPPORTED_ADAPTER | 需约定 | 无官方字段；CLI 有 `--session-id`、stream-json `_meta.conversationRequestId`（32 位 UUIDv7）、prompt 文本 | 文档 | 必须由一跨自定义「Task ID ↔ session_id / requestId」绑定与幂等；SDK 明确「调用方负责保证唯一性」 | **是** |
| C6 | 获取运行状态 | SUPPORTED_ADAPTER | 有条件 | CLI `stream-json`：`init/user/assistant/tool_use/result` + `system/task_started`、`task_updated`；Desktop 仅 UI 状态 | 无头模式文档 | 无官方 HTTP 状态查询；终态可能只来 `task_updated` 而无 `task_notification` | 是 |
| C7 | 获取子 Agent 进度 | SUPPORTED_ADAPTER | 有条件 | CLI `system/subtype:"task_progress"`（仅 sub-agent / workflow 类，每次 tool_use 推一条，带 `usage` 与 `last_tool_name`） | 无头模式文档 | 事件驱动非轮询；后台 shell 不发 progress；Desktop 专家团成员进度无对外接口 | 是 |
| C8 | 获取交付物与证据 | SUPPORTED_ADAPTER | 有条件 | CLI `--output-format json` 的 `result` / `structured_output`（配 `--json-schema`）；`task_notification.output_file`；Desktop 结果区 | 无头模式 / CLI 参考 | 一跨需自建证据回读、哈希与独立验收 | 是 |
| C9 | 取消 / 恢复 / 重试 | SUPPORTED_ADAPTER | 部分 | CLI `--resume <sessionId>`、`--continue`、`--fork-session`、`--resume-create-missing`；定时任务「暂停/开启」只影响后续执行；CLI 参考提到 A2A `CancelTask`，但**本机 `--help` 无 `--a2a` ⇒ UNVERIFIED** | 文档 + `--help` | 通用「取消运行中会话」无官方公开接口；重试、幂等、超时补偿需自建 | 是 |

---

## D. 多模型管理

| 核查项 | 能力状态 | 是否支持 | 实际证据 | 官方文档依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|---|
| D1 已配置供应商与模型（本机） | SUPPORTED_CONFIG | 是 | `~/.workbuddy/models.json` 三条自定义：`DeepSeek-V4 Pro`（DeepSeek，工具✓/视觉✗/推理✓）、`DeepSeek-V4.1-Flash`（DeepSeek，✓/✓/✓）、`gpt-6.1-sol`（Custom，✓/✓/✗）。`product.json` 内置模型含 Hy4/Hy3、GLM-5.x、MiniMax-M2.x/M3、Kimi-K3 等，带 `credits` 系数与 `supportsToolCall/supportsImages/supportsReasoning` | 模型配置「内置模型」表 | 本机实测（仅非敏感字段） | 未输出任何密钥或接口地址 | 否 |
| D2 自定义模型 | SUPPORTED_NATIVE | 是 | UI 可视化增删改；`models.json` 本地持久化；选择标准供应商时能力标记自动写入 | 模型配置「自定义模型 / 自定义协议 / 本地部署 Ollama」 | 文档 + 本机配置 | 自定义模型费用由第三方收取；本机模型不需 API Key | 否 |
| D3 工具调用 / 视觉 / 推理 | SUPPORTED_NATIVE | 是 | `supportsToolCall`、`supportsImages`、`supportsReasoning` 为每模型显式字段；官方文档列「图片输入 / 思考模式 / 推理模型」 | 模型配置「内置模型」表 | 本机实测 + 文档 | 能力标记由模型自身决定，非按任务授权 | 否 |
| D4 复杂度路由 | SUPPORTED_NATIVE | 是 | 三档模式：快速 / 均衡 / 极致；另有思考强度、上下文窗口档位、经济模式、繁忙程度 | 模型配置 | 文档 | 是**用户在输入框选择**，不是外部系统按任务动态路由 | 部分 |
| D5 模型成本与使用记录 | SUPPORTED_ADAPTER | 有条件 | 定时任务运行记录有状态/耗时/失败原因；CLI `stream-json` 有 `usage_update`（token 与 credits）、`result.usage`；专家团积分 3–5 倍提醒 | 定时任务、流式 JSON 用量事件、专家中心 | 文档 | 未发现可导出的、按一跨 Task ID 对齐的逐次成本账本 ⇒ 该部分 UNVERIFIED | 是 |
| D6 按 Expert 指定模型 | UNVERIFIED | 未确认 | 专家中心创建项仅「头像名称/人设/擅长领域/提示词」；专家包 `agent.md` 示例无 `model` 字段 | 专家中心、专家团文档 | 文档核查 | 定时任务可按任务配模型，但**不等于按专家配** | — |
| D7 按专家团子任务指定模型 | UNSUPPORTED（Desktop）/ SUPPORTED_CONFIG（CLI） | 桌面否 | CLI `--agents` JSON 每子 Agent 可设 `model`（ID / 别名 / `lite` / `reasoning` / `inherit`）、`effort`、`maxTurns`、`tools` | CLI 参考「Agents Parameter Format」 | 文档 + `--help` 选项存在 | 未实测模型是否真按子 Agent 生效；Desktop 专家团无该字段 | 否（CLI） |
| D8 外部系统动态指定模型 | SUPPORTED_ADAPTER | 有条件 | CLI `--model` / `--settings '{"model":...}'` / SDK `options.model` | CLI 参考、SDK 文档 | 文档 + `--help` | 需一跨自建「任务复杂度 → 模型」映射与下发 | 是 |

---

## E. 权限治理

| 核查项 | 能力状态 | 是否支持 | 实际证据 | 官方文档依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|---|
| E1 权限层级 | SUPPORTED_NATIVE | 是 | **客户端级**（完全访问「对当前客户端内所有已存在任务和后续新建任务统一生效」）+ **任务级**（定时任务可单独设默认/完全访问）+ **工作空间边界**（默认权限沙箱） | 权限与安全沙箱、定时任务「执行权限」 | 文档 | 完全访问不跨设备，每台客户端独立 | 否 |
| E2 不同 Expert 不同工具权限 | **UNSUPPORTED（Desktop）** / SUPPORTED_CONFIG（CLI） | 桌面否 | 安全中心「工具管控…配置对当前客户端内**所有 Agent 共用**」；专家团文档「开发者不可自行添加 tools，所有工具权限由系统统一分配」。`~/.workbuddy/settings.json` 的 `sandbox` 含 `extraAllowWrite / orderedRules` | 权限与安全沙箱「工具管控」、专家团文档 | 文档 + 本机配置 | CLI `--agents` 的 `tools` / `disallowedTools` + `--subagent-permission-mode` 可做子 Agent 级工具白名单，但属 CLI 体系 | 是（Desktop 侧） |
| E3 MCP 按 Agent 隔离 | UNSUPPORTED | 否 | MCP 只有**用户级** `~/.workbuddy/mcp.json` 与**项目级** `<项目>/.workbuddy/mcp.json` 两级；工具管控按服务/工具启停且全局生效；专家包 `.mcp.json` 是依赖声明，连接后统一进「自定义连接器」 | MCP 指南「配置方式」、权限文档「工具管控」、专家团文档第六节 | 文档 + 本机只列服务名 | CLI `--strict-mcp-config` 是**进程级**隔离，非 Agent 级 | 是 |
| E4 高风险单独审批 | SUPPORTED_NATIVE | 是 | 默认权限对「敏感路径写入/删除/脚本命令/网络」逐次确认；安全中心支持文件/命令/网络三态规则、批量删除审批（默认 50）、AI 智能审批、MCP 域名询问、敏感保护、审计中心日志导出；`mcp-approvals.json` 有按 `hash::服务名` 的审批时间戳 | 权限与安全沙箱全文 | 文档 + 本机配置 | 审批是**交互确认**，面向人；不是一跨 OS 可编排的机器审批门 | 是（编排侧） |
| E5 禁止专业 Agent 直接执行某些业务操作 | SUPPORTED_CONFIG（客户端级）/ UNSUPPORTED（Agent 级） | 部分 | 工具管控可全局禁用某工具或某 MCP；命令/网络规则可拒绝指定前缀或域名 | 权限与安全沙箱 | 文档 | 无法「只禁止采购 Agent 调店小秘、却允许上品 Agent 调」；禁止规则对全客户端生效 | **是** |
| E6 当前 MCP 服务 | SUPPORTED_CONFIG | 是 | `~/.workbuddy/mcp.json` 当前仅两个服务条目：`ixspy-data-mcp`、`lighthouse-ops`；`mcp-approvals.json` 另有 `commerce-os`、`commerce-os-test-product`、`commerce-os-test-finance` 的**历史审批时间戳** | MCP 指南 | 本机实测（仅服务名） | commerce-os 系列已不在当前 MCP 配置中，只剩审批历史 | — |

---

## F. 状态和协作回传

| 核查项 | 能力状态 | 是否支持 | 实际证据 / 官方依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|
| F1 任务实时状态 | SUPPORTED_ADAPTER | 有条件 | Desktop 状态：进行中/已完成/失败/待处理/规划中/已归档 + 侧栏「待确认」；CLI `task_started/task_updated/task_notification` | 任务管理、无头模式 | 文档 | 仅 UI 或 stdout 事件流，无对外查询接口 | 是 |
| F2 Agent 成员进度 | SUPPORTED_ADAPTER | 有条件 | CLI `task_progress`（`usage.total_tokens/tool_uses/duration_ms`、`last_tool_name`）；专家团 UI 阶段通报 | 无头模式、专家团 SOP | 文档 | 仅 sub-agent/workflow 类；Desktop 专家团无对外进度接口 | 是 |
| F3 消息事件 | SUPPORTED_ADAPTER | 有条件 | CLI `stream-json` 逐条 JSON（`init/user/assistant/tool_use/result/system`），`--include-partial-messages` 可拿增量；会话内 IM 频道工具为内部能力 | 无头模式、CLI 参考 | 文档 | 长连接才收得到跨轮后台事件；纯 `-p` 单发不支持后台任务 | 是 |
| F4 中间产物 | SUPPORTED_ADAPTER | 有条件 | Desktop 结果区（产物/全部文件/变更/预览）；CLI `output_file` / `output_stderr_file` | 任务管理、无头模式 | 文档 | 需一跨自建产物归集与哈希回读 | 是 |
| F5 失败原因 | SUPPORTED_NATIVE（定时任务）/ SUPPORTED_ADAPTER（CLI） | 是 | 运行记录可看失败原因（连接器未授权、登录失效、电脑离线错过执行、模型排队重试耗尽）；CLI `result` 错误子类、stderr、退出码 | 定时任务、无头模式「优雅处理错误」 | 文档 | 无统一结构化失败事件推送到外部 | 是 |
| F6 取消与恢复 | SUPPORTED_ADAPTER | 部分 | 定时任务「暂停/开启」只影响后续执行，「正在运行的这一次不会中断」；删除运行中任务=「停止并删除」；CLI `--resume/--continue`；`--rewind-files` 可回退文件 | 定时任务、无头模式「会话回退」 | 文档 | 无通用取消运行中会话的公开 API；重试/补偿需自建 | 是 |
| F7 向一跨 OS 推送结构化事件 | **UNSUPPORTED（原生）/ SUPPORTED_ADAPTER** | 否（原生） | 官方推送渠道仅：系统通知、关联手机 App 通知、企业微信 bot（WebSocket 长连接）、定时任务结果通知；明确「推送仅作为结果通知，不会写入助理的对话上下文」 | 定时任务「结果通知 / 推送到企业微信」 | 文档 | 必须由一跨自建事件消费与转发，或让 Agent 写结构化文件/POST 回一跨 | **是** |

---

## G. 运行与可靠性

| 核查项 | 能力状态 | 是否支持 | 实际证据 / 官方依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|
| G1 客户端关闭后任务继续 | **UNSUPPORTED（本地）** | 否 | 官方原文：「本地定时任务在本机客户端中执行，执行期间请勿关闭电脑或退出客户端，否则任务可能中断」；CLI `--bg` 在 Windows「仍随其所属 CLI 退出」 | 定时任务「执行权限」、CLI 参考 `--bg` | 文档 | 云端定时任务可离线跑，但「云端沙箱无法访问本机文件」 | 是（常驻守护） |
| G2 Windows 睡眠/重启恢复 | UNVERIFIED | 未确认 | 运行记录把「电脑离线导致错过执行时间」列为失败原因之一；官方未见恢复/补跑语义 | 定时任务「运行记录」 | 文档 | 不推测会自动补跑 | 是 |
| G3 长期无人值守 | SUPPORTED_CONFIG | 有条件 | 完全访问权限「任务无人值守执行，工具调用无需逐次确认」；云端定时任务电脑关机也能跑 | 定时任务「执行权限 / 云端定时任务」 | 文档 | **二选一困境**：本地执行能访问本机文件但必须客户端在线；云端能离线但访问不到本机文件（一跨 OS 是本机系统） | 是 |
| G4 并发限制 | UNVERIFIED | 未确认（存在但数值未知） | 官方：「受任务频率、最大执行时长与系统并发控制限制」；Overview 称「支持同时创建和处理多个任务」；CLI 有 `--max-turns`、后台任务 `task_id` 区分并发 | 定时任务「概述」、无头模式「后台任务事件」 | 文档 | 并发上限、排队策略未公开 | 是 |
| G5 可读取健康状态 | UNVERIFIED | 未确认 | 本机未见 WorkBuddy 对外健康端点；CLI 参考把 `codebuddy doctor` 标为「currently unsupported」；`--serve` 有 HTTP 但需自行探活 | CLI 参考、本机端口实测 | 文档 + 实测 | 本轮未启动 `--serve` | 是 |
| G6 超时与重复执行风险 | SUPPORTED_NATIVE（缓解）/ SUPPORTED_ADAPTER（治理） | 部分 | 模型排队失败会自动重新排队重试，多次失败才标失败；模型下线时「避免对同一个提示词重复执行产生副作用」；CLI 可用 `timeout` / `--max-turns`；CEO 适配器历史用 285 秒超时与请求哈希幂等 | 定时任务、模型配置、无头模式「最佳实践」、G2-B4.1 报告 | 文档 + 历史报告 | 跨进程/重启的幂等与去重仍须一跨自己保证 | 是 |

---

## H. 一跨 OS 现有资产复用

| 资产 | 能力状态 | 实际证据 | 官方文档依据 | 测试状态 | 调用方向 | 能否支撑网页主动派单 |
|---|---|---|---|---|---|---|
| CEO Runtime（`ceo-isolated-runtime.js` / `ceo-conversation-cli.js`） | SUPPORTED_NATIVE（隔离只读） | `startCeoConversationCandidate()` 在临时目录造 fixture 身份、自有随机端口与 lease；注释「never attaches to a production listener」；路由 `POST /api/ceo/conversation` 默认关闭 | — | 历史报告 173/173、216/216 测试通过 | CEO 内部自调用 | **否** |
| `ceo-workbuddy-local.js` | SUPPORTED_NATIVE（只读） | 原生工具入口，只接受固定问句；缺可信宿主祖先即拒绝；读 `CODEBUDDY_SESSION_ID` 等三个公开标识 | G2-B4.1 报告 §3–§4 | 历史实测 1 次真实只读闭环（2026-11-06），`formalTaskWrites/workflowExecutions/productionDataWrites/productionLogWrites = 0` | **WorkBuddy → CEO** | **否** |
| `ceo-workbuddy-mcp.js` | SUPPORTED_NATIVE（只读） | `WORKBUDDY_TOOLS` 仅 `ceo_operational_analyze`、`ceo_capabilities`；工具说明「不创建任务、不执行 Workflow」；校验 `formalContextStatus=NOT_ELIGIBLE`、`authority=NONE`、四项写入计数全 0 | MCP 指南（作为客户端接入） | 报告记载「实际 MCP 成功次数仍为 0」 | **WorkBuddy → CEO** | **否** |
| `ceo-workbuddy-host.js` | SUPPORTED_NATIVE（本地进程认证） | 校验 WorkBuddy 可执行文件路径、SHA-256、有效签名与证书指纹、同 Windows 用户、祖先链中持有主窗口的进程；返回 `accountIdentity:'UNVERIFIED_NOT_READ'`、`contextIntegrityStatus:'UNVERIFIED_INHERITED'`、`formalIdentityAuthority:'NONE'` | — | 历史实测宿主 PID 3272 / 5.9.3 通过 | 认证用 | **否**（非正式身份） |
| commerce-os MCP | **UNSUPPORTED（当前）** | `mcp-approvals.json` 有 `commerce-os` / `commerce-os-test-product` / `commerce-os-test-finance` 历史审批时间戳，但当前 `~/.workbuddy/mcp.json` 仅 `ixspy-data-mcp`、`lighthouse-ops`；`CODEX_STATUS.md` 记载其曾指向另一开发库且「未证明与本项目状态相通」 | MCP 指南 | 本机实测 | 历史 | **否** |
| 当前任务状态 | SUPPORTED_NATIVE（文件） | `.agent/STATE.json`、`WORKBUDDY_QUEUE.md` 最后写入 2026-10-27 12:10；`data/ceo-operating/events/` 5 个 jsonl 最新 2026-11-10 21:48 | — | 本机实测 | 文本队列 | **否**（且已停更） |
| G2-B4.1 集成报告 | SUPPORTED_NATIVE（证据） | `CEO agent/CEO_G2B4_1_WorkBuddy_Integration_Report.md`：状态「真实只读功能闭环已观察到；隔离候选有条件可验收。**正式身份、会话标识完整性和生产接入未放行**」；「专业 Agent、Taskboard 和 Workflow 扩展均返回稳定 NOT_ENABLED 声明，没有执行函数」 | — | 历史实测 | — | **否** |
| 治理与身份验证 | SUPPORTED_CONFIG（生产未装） | `ceo-governance.js`、`ceo-binding-approval.js` 存在；但现役 deploy `server.js:455` 仅在影子夹具模式装网关（上一轮审计已证），生产形态不拦 `/api/*` | — | 上一轮本机实测 | 影子/隔离实例 | **否** |

### H 项结论

**现有全部资产的调用方向都是「WorkBuddy 主动发起 → CEO 返回只读影子报告」，没有任何一条是「一跨 OS 网页 → WorkBuddy 派单」。**
没有正式身份、没有任务写入、没有 Workflow 执行、没有结果回传契约、没有对外派单监听。因此：现有资产可复用为「认证/只读分析/证据格式」的参考实现，**不能**直接支撑一跨网页主动派单。

---

## 附：本轮明确未验证（UNVERIFIED）清单

1. `--serve` 的 REST API 实际路径、认证、会话创建/状态/取消是否可用（本轮未启动服务）。
2. A2A `SendMessage/GetTask/ListTasks/CancelTask` 在本机 2.165.0 是否可用（CLI 参考提及，`--help` 未列出）。
3. Agent SDK（TS/Python）是否已安装、能否在本机登录态下运行（禁止安装）。
4. 自定义 Expert Team 插件包在本机 5.9.3 是否能成功安装并运行。
5. CLI `--agents` 里 `model` / `tools` 是否真的按子 Agent 生效。
6. 按 Expert 指定模型、专家团成员独立状态与交付物的对外查询接口。
7. 并发上限、最大执行时长具体数值、睡眠/重启后的补跑行为。
8. 当前账号的产品档位与积分/成本账本可导出性。
9. 5.11.0 灰度资格。
