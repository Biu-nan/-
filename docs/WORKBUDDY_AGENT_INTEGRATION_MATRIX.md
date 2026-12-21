# 一跨 OS × WorkBuddy 集成能力矩阵

配套文件：`WORKBUDDY_LOCAL_CAPABILITY_AUDIT.md`（逐项证据）、`WORKBUDDY_INTEGRATION_BLOCKERS.md`（阻塞项与建议）
审计时间：2026-11-15｜性质：只读审查，不是开发授权

## 0. 判读规则

| 状态 | 含义 |
|---|---|
| `SUPPORTED_NATIVE` | 产品原生就有，人在客户端里可直接用 |
| `SUPPORTED_CONFIG` | 通过官方配置项 / CLI 参数 / 官方包规范即可获得 |
| `SUPPORTED_ADAPTER` | 官方提供原料，但一跨 OS 必须自己写适配层才能用 |
| `UNVERIFIED` | 无法验证，不推测（含「文档支持但本机未实测」） |
| `UNSUPPORTED` | 官方不支持、明确排除，或只有内部能力对外不可用 |

表中「证据」= 本机实测或项目文件；「文档」= 官方产品文档依据；「测试」= 本机实测 / 官方文档 / 未实测。
**不输出任何凭据**：涉及 `mcp.json`、`models.json`、连接器的地方只列服务名、模型名与能力字段。

---

## 1. 主矩阵：外部任务调度九动作 × 四类路径（C 项，最高优先级）

| # | 一跨 OS 需要的动作 | ① 官方公开接口 | ② 官方 CLI / SDK | ③ WorkBuddy 内部能力 | ④ 自定义适配器 | 结论 | 实际证据 | 官方文档依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 创建 WorkBuddy Task | `UNSUPPORTED` | `SUPPORTED_CONFIG`（CLI 会话，非 Desktop Task） | `SUPPORTED_NATIVE`（人点 UI） | `SUPPORTED_ADAPTER` | 桌面任务无对外创建接口；CLI 可起会话 | `bin/codebuddy --version 2.165.0`；本机无对外派单 HTTP 服务 | Create-Task、CLI 参考 | `--help` 实测；文档核查 | Desktop Task 与 CLI Session 互不可见 | **是** |
| C2 | 指定 Expert / Expert Team | `UNSUPPORTED` | `SUPPORTED_CONFIG`（`--agent` / `--agents` JSON 自定义子 Agent） | `SUPPORTED_NATIVE`（专家团会话） | `SUPPORTED_ADAPTER` | 外部无法指定 Desktop 专家/专家团 | `--help` 含 `--agent`、`--agents`；本机无专家团包目录 | 专家中心、专家团包规范、CLI 参考「Agents Parameter Format」 | 文档 + `--help` | CLI 子 Agent ≠ Desktop Expert；专家团包不能由外部绑定 | **是** |
| C3 | 指定工作空间 | `UNSUPPORTED`（无接口） | `SUPPORTED_CONFIG`（cwd / `--add-dir`） | `SUPPORTED_NATIVE`（选工作空间） | 不需要 | 支持 | Create-Task「选择工作空间」；定时任务「工作空间」 | Create-Task、Automation-Guide、CLI 参考 | 文档 + `--help` | 默认权限以工作空间为边界 | 否 |
| C4 | 指定模型 | `UNSUPPORTED`（无接口） | `SUPPORTED_CONFIG`（`--model` / `--settings`） | `SUPPORTED_NATIVE`（任务/定时任务选模型） | 不需要 | 支持，但**只能按任务，不能按 Agent** | `--model` 列出本机可用 ID；`models.json` 3 个自定义模型 | 模型配置、定时任务、CLI 参考 | 本机实测 + 文档 | 模型下线会自动切换；按 Expert / 团成员指定不支持 | 否 |
| C5 | 传一跨 OS Task ID | `UNSUPPORTED` | `SUPPORTED_ADAPTER` | `UNSUPPORTED` | `SUPPORTED_ADAPTER` | 无官方 Task ID 字段，必须自定义绑定 | CLI `--session-id`、stream-json `_meta.conversationRequestId` | 无头模式「流式 JSON 输入」、CLI 参考 | 文档 | SDK 明确「调用方负责保证唯一性」；幂等需自建 | **是** |
| C6 | 获取运行状态 | `UNSUPPORTED` | `SUPPORTED_ADAPTER`（`stream-json` 事件） | `SUPPORTED_NATIVE`（UI 六态） | `SUPPORTED_ADAPTER` | 只有 stdout 事件流，无 HTTP 状态查询 | `task_started` / `task_updated` / `task_notification` | 任务管理、无头模式「后台任务事件」 | 文档 | 终态可能只来 `task_updated`，消费方须两种都认 | **是** |
| C7 | 获取子 Agent 进度 | `UNSUPPORTED` | `SUPPORTED_ADAPTER`（`task_progress`） | `SUPPORTED_NATIVE`（专家团 UI） | `SUPPORTED_ADAPTER` | 仅 CLI 侧，且仅 sub-agent/workflow 类 | 事件带 `usage.total_tokens/tool_uses/duration_ms`、`last_tool_name` | 无头模式「后台任务事件」 | 文档 | 事件驱动非轮询；后台 shell 不发进度 | **是** |
| C8 | 获取交付物与证据 | `UNSUPPORTED` | `SUPPORTED_ADAPTER`（`result` / `structured_output` / `output_file`） | `SUPPORTED_NATIVE`（结果区） | `SUPPORTED_ADAPTER` | 需一跨回读 + 哈希 + 独立验收 | `--json-schema`、`--output-format json`、`task_notification.output_file` | 无头模式「输出格式」、CLI 参考 | 文档 | 无官方证据契约 | **是** |
| C9 | 取消 / 恢复 / 重试 | `UNSUPPORTED` | `SUPPORTED_ADAPTER`（`--resume` / `--continue`；取消 UNVERIFIED） | `SUPPORTED_NATIVE`（定时任务暂停/开启/删除） | `SUPPORTED_ADAPTER` | 恢复有、取消与重试缺 | `--help` 有 `--resume`、`--continue`、`--fork-session`；**无 `--a2a`** | 定时任务、无头模式「会话回退」、CLI 参考 | 文档 + `--help` | 暂停只影响后续执行，不中断本次；A2A `CancelTask` 本机未验证 | **是** |

> **方向校验（C 项红线）**：现有 `ceo-workbuddy-mcp.js` 是 WorkBuddy 作为 MCP **客户端**调用一跨 CEO 的只读工具，方向为 `WorkBuddy → CEO`。把它当成「一跨可以调用 WorkBuddy」是错的。MCP 指南讲的是把外部工具接进 WorkBuddy，不是把 WorkBuddy 暴露给外部。

---

## 2. A–H 关键能力矩阵

| 方面 | 能力 | 能力状态 | 是否支持 | 实际证据 | 官方文档依据 | 测试状态 | 限制条件 | 需自研 |
|---|---|---|---|---|---|---|---|---|
| A | 精确版本 | `SUPPORTED_NATIVE` | 是 | `WorkBuddy.exe` 5.9.3.0；`last-launch.json` 5.9.3 | 更新日志 5.9.3 | 本机实测 | — | 否 |
| A | 5.11.0 灰度功能 | `UNSUPPORTED` | **否** | 本机 5.9.3 < 5.11.0 | 更新日志 5.11.0 [灰度中]（2026-11-03） | 文档 + 版本比对 | 分批放量，资格 UNVERIFIED | 否 |
| A | 随包 CLI | `SUPPORTED_CONFIG` | 是 | `@genie/agent-cli` 2.165.0，`bin/codebuddy` | CLI 参考、无头模式 | `--version` / `--help` 实测 | 是终端 Agent 引擎，不是 Desktop 任务系统 | 否 |
| A | 账号 / 产品档位 | `UNVERIFIED` | 未确认 | 仅见本地用户目录与状态键名 | 专家页「账户信息」 | 只读键名 | 未读账号标识 / 订阅字段 | 否 |
| B | 自定义 Expert | `SUPPORTED_NATIVE` | 是 | `experts/custom/.../experts.json` 2 条 | 专家中心「我的专家」 | 存在性实测 | 名称创建后不可改 | 否 |
| B | 自定义 Expert Team | `SUPPORTED_CONFIG` | 有条件 | 本机无专家团包目录 | 专家团包规范（plugin.json / agents / .mcp.json / settings.json） | 文档 | 需打包安装；本机能否装上 UNVERIFIED | 配置类 |
| B | 专家独立配职责/知识/Skills/MCP | `SUPPORTED_CONFIG` | 有条件 | 专家包可声明 skills / MCP 依赖 | 专家团文档第六节、专家中心 | 文档 | **tools 由系统统一分配，开发者不可自行添加** | 部分 |
| B | 拆解 / 并行 / 整合 | `SUPPORTED_NATIVE` | 是 | 主理人 MD 的 SOP 与「禁止成员直连」 | 专家中心、专家团文档 | 文档 | 仅会话内；积分为单专家 3–5 倍 | 否 |
| B | 独立长期身份 / 上下文隔离 | `UNSUPPORTED` | 否 | 专家是「角色切换」；分享的是副本；团内换专家要新开对话 | 专家中心 | 文档 | CLI `--agents.memory` 属另一体系 | 是 |
| B | 成员独立状态 / 交付物 | `SUPPORTED_ADAPTER` | 有条件 | UI 可见，无对外接口 | 任务管理、结果区 | 文档 | 5.9.1 曾修复「子成员状态错乱」 | 是 |
| D | 已配模型 | `SUPPORTED_CONFIG` | 是 | 自定义 3 个：DeepSeek-V4 Pro / DeepSeek-V4.1-Flash / gpt-6.1-sol；内置含 Hy、GLM-5.x、MiniMax、Kimi 等 | 模型配置「内置模型」 | 本机实测（非敏感字段） | 未输出密钥 / 接口地址 | 否 |
| D | 自定义模型 + 工具/视觉/推理标记 | `SUPPORTED_NATIVE` | 是 | `supportsToolCall` / `supportsImages` / `supportsReasoning` 为显式字段 | 模型配置「自定义模型 / 自定义协议」 | 本机 + 文档 | 费用由第三方收取 | 否 |
| D | 按复杂度路由 | `SUPPORTED_NATIVE` | 是 | 快速 / 均衡 / 极致三档 + 思考强度 + 上下文档位 + 经济模式 | 模型配置 | 文档 | 由人在输入框选，非外部动态路由 | 部分 |
| D | 按 Expert 指定模型 | `UNVERIFIED` | 未确认 | 专家创建项与 Agent MD 均无 `model` 字段 | 专家中心、专家团文档 | 文档 | 定时任务「按任务配模型」≠ 按专家 | — |
| D | 按专家团子任务指定模型 | `UNSUPPORTED`（Desktop）/ `SUPPORTED_CONFIG`（CLI） | 桌面否 | CLI `--agents` JSON 每子 Agent 可设 `model` / `effort` | CLI 参考「Agents Parameter Format」 | 文档 + `--help` | 未实测生效；Desktop 无字段 | 否（CLI） |
| D | 外部动态指定模型 | `SUPPORTED_ADAPTER` | 有条件 | `--model` / SDK `options.model` | CLI 参考、SDK | 文档 + `--help` | 需一跨映射「复杂度 → 模型」 | 是 |
| D | 成本与使用记录 | `SUPPORTED_ADAPTER` | 有条件 | 定时任务运行记录（耗时/失败原因）；CLI `usage_update`（token + credits） | 定时任务、流式 JSON 用量事件 | 文档 | 按一跨 Task ID 对齐的可导出成本账本 UNVERIFIED | 是 |
| E | 权限层级 | `SUPPORTED_NATIVE` | 是 | 客户端级（完全访问全局）+ 任务级（定时任务）+ 工作空间边界 | 权限与安全沙箱、定时任务 | 文档 | 完全访问不跨设备 | 否 |
| E | 不同 Expert 不同工具权限 | `UNSUPPORTED`（Desktop）/ `SUPPORTED_CONFIG`（CLI） | 桌面否 | 「工具管控…对当前客户端内所有 Agent 共用」；专家包 tools 由系统分配 | 权限文档「工具管控」、专家团文档 | 文档 + 本机 settings | CLI 子 Agent 可用 `tools` / `disallowedTools` | **是** |
| E | MCP 按 Agent 隔离 | `UNSUPPORTED` | 否 | MCP 仅用户级 / 项目级；工具管控全局；专家包 MCP 依赖是引导连接 | MCP 指南、权限文档、专家团文档 | 文档 + 本机 | CLI `--strict-mcp-config` 是进程级 | **是** |
| E | 高风险单独审批 | `SUPPORTED_NATIVE` | 是 | 默认权限逐次确认 + 文件/命令/网络三态规则 + 批量删除审批 + AI 智能审批 + 审计中心 | 权限与安全沙箱 | 文档 + 本机 `mcp-approvals.json` | 面向人的交互确认，非机器可编排审批门 | 是（编排侧） |
| E | 禁止专业 Agent 执行某业务操作 | `SUPPORTED_CONFIG`（客户端级）/ `UNSUPPORTED`（Agent 级） | 部分 | 工具管控可全局禁用 | 权限文档 | 文档 | 无法「只禁采购 Agent、放行上品 Agent」 | **是** |
| F | 实时状态 / 成员进度 / 消息事件 / 中间产物 / 失败原因 | `SUPPORTED_ADAPTER` | 有条件 | CLI `stream-json` 全事件族；Desktop 结果与运行记录页 | 任务管理、无头模式、定时任务 | 文档 | 无对外推送；长连接才收得到跨轮事件 | **是** |
| F | 取消 / 恢复 | `SUPPORTED_ADAPTER` | 部分 | `--resume` / `--continue`；定时任务暂停只影响后续 | 定时任务、无头模式 | 文档 | 无通用「取消运行中会话」公开 API | 是 |
| F | 向一跨 OS 推送结构化事件 | `UNSUPPORTED`（原生） | **否** | 官方推送仅系统通知 / 手机 App / 企业微信 bot / 定时任务结果 | 定时任务「结果通知 / 推送到企业微信」 | 文档 | 「推送仅作为结果通知，不会写入助理的对话上下文」 | **是** |
| G | 客户端关闭后继续 | `UNSUPPORTED`（本地） | 否 | 官方「执行期间请勿关闭电脑或退出客户端」 | 定时任务「执行权限」 | 文档 | 云端任务可离线但访问不到本机文件 | 是 |
| G | 睡眠 / 重启恢复 | `UNVERIFIED` | 未确认 | 运行记录把「电脑离线导致错过执行时间」列为失败原因 | 定时任务「运行记录」 | 文档 | 不推测会自动补跑 | 是 |
| G | 长期无人值守 | `SUPPORTED_CONFIG` | 有条件 | 完全访问权限 + 云端定时任务 | 定时任务 | 文档 | **本机文件访问 与 离线运行 二选一** | 是 |
| G | 并发限制 | `UNVERIFIED` | 存在但数值未知 | 「受任务频率、最大执行时长与系统并发控制限制」 | 定时任务「概述」 | 文档 | 上限与排队策略未公开 | 是 |
| G | 健康状态 | `UNVERIFIED` | 未确认 | 本机无对外健康端点；CLI 参考把 `doctor` 标为 unsupported | CLI 参考、本机端口实测 | 文档 + 实测 | `--serve` 未启动 | 是 |
| G | 超时 / 重复执行风险 | `SUPPORTED_NATIVE`（缓解）/ `SUPPORTED_ADAPTER`（治理） | 部分 | 模型排队自动重试；模型下线避免同提示词重复执行；CEO 适配器历史有 285s 超时与请求哈希幂等 | 定时任务、模型配置、无头模式、G2-B4.1 报告 | 文档 + 历史报告 | 跨进程/重启幂等仍须自建 | 是 |
| H | CEO Runtime / 三个 WorkBuddy 适配器 | `SUPPORTED_NATIVE`（隔离只读） | 是（只读） | `formalTaskWrites=workflowExecutions=productionDataWrites=productionLogWrites=0` | — | 历史实测 173/173、216/216 | 方向 `WorkBuddy → CEO` | 是（反向） |
| H | commerce-os MCP | `UNSUPPORTED`（当前） | 否 | 仅 `mcp-approvals.json` 历史审批时间戳；当前配置无该服务 | MCP 指南 | 本机实测 | 曾指向另一开发库，未证明与本项目相通 | — |
| H | 任务与事件记录 | `SUPPORTED_NATIVE`（文件） | 是（但停更） | `.agent/` 最后 10-27；`events/` 5 个 jsonl 最后 11-10 21:48 | — | 本机实测 | 无结构化回传 | 是 |
| H | 治理 / 身份验证 | `SUPPORTED_CONFIG`（生产未装） | 部分 | `ceo-governance.js` / `ceo-binding-approval.js` 存在；现役 server.js:455 仅影子夹具装网关；宿主认证 `formalIdentityAuthority=NONE` | — | 上一轮本机实测 + 历史报告 | 本地签名进程认证 ≠ 云账号 / Human 批准 | **是** |

---

## 3. 最终判断（八问）

| # | 问题 | 回答 | 依据 | 能力状态 |
|---|---|---|---|---|
| 1 | WorkBuddy 能否承担专业 Agent 执行宿主？ | **有条件可以**：以随包 `codebuddy` CLI / Agent SDK 为执行引擎，一跨 OS 自建编排适配层；普通 WorkBuddy Desktop **本身**不能被外部系统驱动，只能由人操作。 | CLI 2.165.0 实测 `--serve/--agents/--model/stream-json`；Desktop 全为 UI 文档 | `SUPPORTED_ADAPTER` |
| 2 | 一跨网页能否直接分派任务？ | **不能**。无官方公开派单接口；本机无对外派单服务；现有适配器方向相反。 | Create-Task / Task-Management / MCP 指南；G2-B4.1 报告；端口实测 | `UNSUPPORTED` |
| 3 | 能否实现真正的工作群协作？ | WorkBuddy **内部**能（专家团团长拆解、并行、整合）；一跨 OS **无法**驱动、观测、审计这个群，也无对外成员状态/进度接口。 | 专家中心、专家团包规范、任务管理 | `SUPPORTED_NATIVE`（内部）/ `UNSUPPORTED`（对外） |
| 4 | 能否控制每个 Agent 使用的大模型？ | **Desktop 专家/专家团成员：不能**（无 model 字段）；**CLI 自定义子 Agent：可以**（`--agents` 的 `model` / `effort`，`--model`），但生效未实测。 | 模型配置、专家团文档、CLI 参考「Agents Parameter Format」 | `UNSUPPORTED`（Desktop）/ `SUPPORTED_CONFIG`（CLI） |
| 5 | 能否做到 Agent 级权限隔离？ | **Desktop：不能**（权限是客户端级 + 任务级 + 工作空间边界，工具管控对全部 Agent 共用，MCP 只有用户级/项目级）；CLI 子 Agent 可粗粒度隔离工具与权限模式。 | 权限与安全沙箱「工具管控」、MCP 指南、专家团文档 | `UNSUPPORTED`（Desktop）/ `SUPPORTED_CONFIG`（CLI） |
| 6 | 哪些能力可以完全复用？ | 见 §4「可完全复用」清单 | — | — |
| 7 | 哪些能力必须由一跨 OS 补齐？ | 见 §4「必须补齐」清单 | — | — |
| 8 | 是否存在不需要自研第二套 Agent Runtime 的完整路线？ | **模型调用、工具循环、多 Agent 协作引擎不必自研**（复用 CLI / SDK 即可）；但**「完全不用自研」的路线不存在**——派单、身份、权限、账本、回传、验收都必须一跨自建。若坚持「Desktop 作为唯一宿主 + 网页直接派单」，则无官方路径，必须改选型。 | CLI 参考、无头模式、SDK、专家中心、MCP 指南 | `SUPPORTED_ADAPTER` / `UNSUPPORTED`（Desktop 直派） |

---

## 4. 复用与补齐清单

### 4.1 可完全复用（无需自研）

| 能力 | 状态 | 证据 / 文档 |
|---|---|---|
| 多模型接入与自定义模型（含工具调用 / 视觉 / 推理标记） | `SUPPORTED_NATIVE` | `models.json` 3 条 + `product.json` 内置模型表；模型配置文档 |
| 按任务选择模型、三档复杂度、思考强度、上下文档位 | `SUPPORTED_NATIVE` | 模型配置、定时任务 |
| 无头执行、结构化输出（`--json-schema`）、会话恢复、用量事件 | `SUPPORTED_CONFIG` / `SUPPORTED_ADAPTER` | 无头模式、CLI 参考、本机 `--help` |
| CLI 自定义子 Agent 及其 `tools` / `model` / `memory` / `maxTurns` | `SUPPORTED_CONFIG` | CLI 参考「Agents Parameter Format」 |
| 专家团会话内拆解、并行、整合（人工发起场景） | `SUPPORTED_NATIVE` | 专家中心、专家团包规范 |
| 定时任务框架（配置模型/专家/技能/连接器/工作空间/权限、运行记录、失败原因） | `SUPPORTED_NATIVE` | 定时任务文档 |
| 本地权限模式、沙箱、文件/命令/网络三态规则、批量删除审批、敏感保护、审计日志 | `SUPPORTED_NATIVE` | 权限与安全沙箱 |
| MCP 作为**客户端**接入外部工具（用户级 / 项目级） | `SUPPORTED_CONFIG` | MCP 指南 |
| 一跨现有 CEO 只读影子链路、本地签名进程认证、证据哈希与 fail-closed 写法 | `SUPPORTED_NATIVE`（只读） | `ceo-workbuddy-host.js`、G2-B4.1 报告 |

### 4.2 必须由一跨 OS 补齐（需自研）

| 缺口 | 状态 | 说明 |
|---|---|---|
| 外部派单入口（网页 → WorkBuddy 执行引擎） | `SUPPORTED_ADAPTER` | 无公开 API；只能基于 CLI `--serve` / `-p` / SDK 自建 |
| 一跨 Task ID ↔ 会话 ID 绑定、幂等、去重 | `SUPPORTED_ADAPTER` | 无官方 Task ID 字段 |
| 任务账本、状态机、取消 / 恢复 / 重试 / 超时补偿 | `SUPPORTED_ADAPTER` | 官方无通用取消与重试契约 |
| 结构化事件回传、成员进度、中间产物、失败原因归集 | `SUPPORTED_ADAPTER` | 官方推送只到通知渠道，不写入上下文 |
| 交付物独立验收、证据回读与哈希链 | `SUPPORTED_ADAPTER` | 无官方证据契约 |
| Agent 级权限隔离与业务操作白名单 | `SUPPORTED_ADAPTER` | Desktop 工具管控是客户端级 |
| 统一身份、凭据边界、逐次人工审批门（机器可编排） | `SUPPORTED_ADAPTER` | 宿主认证 `formalIdentityAuthority=NONE`；官方审批是交互确认 |
| 常驻守护、健康探活、并发控制、睡眠/重启恢复 | `SUPPORTED_ADAPTER` | 本地任务依赖客户端在线 |
| 专业 Agent 注册、能力映射、按子任务指定模型 | `SUPPORTED_ADAPTER` | 借助 CLI `--agents` 实现，需一跨维护映射 |
| 唯一经营入口网页的派单 UI 与结果展示 | `SUPPORTED_ADAPTER` | 现役 `:3173` 无服务监听（上一轮审计） |

---

## 5. 证据索引

- 本机：`E:\软件\WorkBuddy\WorkBuddy.exe`、`resources/app.asar.unpacked/cli/{package.json,product.json,bin/codebuddy}`、`version`
- 本机配置：`C:\Users\User\.workbuddy\{last-launch.json,models.json,settings.json,mcp.json,mcp-approvals.json,experts/custom/,connectors/,plans/,plugin-account-state/}`
- 官方文档：Overview / Create-Task / Task-Management / Model / Expert-Center / Automation-Guide / Permission-Modes / MCP-Guide / Changelog；open.workbuddy.cn/docs/expert-team；docs/cli/headless、docs/cli/cli-reference、docs/cli/sdk、docs/cli/sdk-sessions、docs/cli/stream-json-turn-usage
- 一跨资产：`dist/src/ceo-isolated-runtime.js`、`ceo-conversation-cli.js`、`ceo-workbuddy-{local,mcp,host}.js`、`ceo-governance.js`、`ceo-binding-approval.js`、`public/ceo-command-center.js`、`CEO agent/CEO_G2B4_1_WorkBuddy_Integration_Report.md`、`CEO agent/CEO_G2B4_Integration_And_Approval_Readiness_Report.md`、`docs/coordination/CODEX_STATUS.md`
