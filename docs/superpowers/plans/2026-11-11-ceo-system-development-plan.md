# 一跨CEO经营管理系统 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans after Human explicitly authorizes implementation. 本轮仅写计划；不自动创建执行会话或启动子Agent。

**Goal:** 在既有一跨OS上完成可信经营感知、专业诊断、年季月周日目标管理、Agent协作、独立验收与持续复盘，先验收400370首店影子经营，再逐能力批准受控执行与公司级扩展。

**Architecture:** 统一CEO经营循环，Human多角色保留决策权；确定性治理/存储/验证托底，专业Agent只使用已登记工具和批准权限。复用现Runtime、ops.db分析投影、既有Taskboard/日志所有者、AgentEventStore/VerificationChannel与采购/上品模块，不整树合并，不引入新框架或第二套权威库。

**Tech Stack:** 现有Windows/Node/Express/SQLite、JS/Python采集与分析工具、静态工程看板；执行时固定已批准Node与依赖字节，不新增云API供应商。

**Spec:** [docs/CEO_SYSTEM_GOAL_ALIGNMENT_2026-11-11.md](<F:/yikuaborder-deploy/docs/CEO_SYSTEM_GOAL_ALIGNMENT_2026-11-11.md>)；正式基线 [CEO agent/CEO_Agent_V1.0_Baseline_Audit_20261105.md](<F:/yikuaborder-deploy/CEO agent/CEO_Agent_V1.0_Baseline_Audit_20261105.md>)。本稿和经营数值冲突由G01/G03审阅，不擅自修改旧批准。

## Global Constraints

- 状态2026-11-11-DRAFT，待Human审阅；工程计划录入≠代码开工、生产部署或业务执行授权。
- 本轮仅写3份新规划文档/JSON，更新开发看板与旧计划接续链接；不修改源码、数据库、正式配置、服务、凭据、计划任务、Git引用。
- 既有46张A–F卡片原字段/状态/证据保持；新增34张G–L均未开始、executionAuthorized=false，全部受G01与逐包授权门禁约束。
- 历史33张已完成仅代表原卡片范围，未在本轮重验，不计算为系统或经营目标完成率。
- 旧CEO只读、有效Context Snapshot、最多三经营者优先建议保留；同时在办/资源容量另按批准政策处理。
- S08当前main形状校验仍需修复并做真实模块隔离反例；未知依赖不能用替身冒充动态通过。
- D1/D2/D3与11-10新记录逐项核对，缺哪个只阻塞对应接线；production readiness保持false至相应正式验收批准。
- 开发看板不等于经营Taskboard；ops.db只作分析投影，不是第二任务/日志权威。
- 不读/输出真实Cookie、Token或密码；数据来源不授予权限；模型不得自改Human审批/口径/目标/预算。
- 日志/报告/审批历史追加保留；UNKNOWN≠0；副作用未知先核验不盲重试；不清理受保护或历史实验目录。
- 所有未来代码工作在新隔离工作区；按任务先用例后最小实现、保存diff/命令/退出码、独立复核、Human签收。Git提交/合并/推送/部署另行授权，不因计划步骤自动执行。

## Review Focus

1. 目标范围/量纲/版本不一致导致计划假达标：G03、J01、J02用件/单、首店/三店、31日/30日反例验证。
2. 新采集失败但旧文件重建成功被当实时有效：I01/I02区分采集、时效、投影成功并阻止越级判断。
3. 外层拒绝而内部transact/saveDraft绕过：H01覆盖真实模块、CLI与无actor写入口，H02绑定批准与撤销。
4. 执行回读/文件SHA匹配被当业务改善：K04/J05分内容/外部状态/观察期，缺证保持待核验。
5. 跨店资源共享、崩溃重试、人工修改和权限变化交错：K03/K05/K06验证幂等、版本冲突、暂停与不明结果恢复。

## 1. 现有成果复用与历史限制

| 既有线 | 保留资产 | 本计划的增量 |
|---|---|---|
| A接线 | 发布包/Manifest/干净检出/健康探针/入口候选 | H01内层治理、H02真实身份、H03发布与启动、H06正式同源入口；不重复A1–A5 |
| B协同 | AgentEventStore、VerificationChannel、离线timeline | H05唯一所有者接纳、K04语义与外部核验、K06恢复 |
| C口径 | sales.qty.total、四店窗口采集、C3成本切片、C4决定记录 | G03版本冲突、I01时效、I02核准快照、I03完整收益 |
| D首圈 | 采购Agent、HUMAN_GATE、真实ops.db快照桥、上品用例 | K01–K06组织/派发/验收/接管；不把WAITING_HUMAN当已下单 |
| E/OPS | ops.db、日更安装器/导入器、核验器、T1 proposal | 定时真实运行与安装器交付分列；L05按已有T1范围迭代 |
| F PLM | F0规格已记录完成；F1–F7/FD1/FD2已在看板后置 | I06只做衔接，不重建F线；依赖/批准闭合才开发，影子到正式另批 |

当前Git读取HEAD：dacf31920db4f631d44dafbeaabf29905ee88bfe。这仅用于本轮计划引用，未声明该HEAD已生产发布。18份引用源码/文档摘要见 F:/yikuaborder-audit-packages/ceo-goal-roadmap-20261111-6ef71413/source-pins-before.json。

## 2. 里程碑、顺序和阶段退出条件

| 里程碑 | 工作包 | 卡片 | 退出条件 |
|---|---|---|---|
| M0 | 目标与基线收口 | G01, G02, G03, G04 | Human审阅终极目标、当前经营目标与验收口径；完整复用地图；未批不实施 |
| M1 | 可信运行与正式接线准备 | H01, H02, H03, H04, H05, H06 | 内部写入口真实模块反例拒绝；身份/版本/唯一所有者可验证；正式迁移另批 |
| M2 | 真实感知与专业经营方法 | I01, I02, I03, I04, I05, I06, I07 | 核准事实可复算，专业案例通过；缺数据正确降级；完整PLM沿用F线后置 |
| M3 | 年季月周日目标与管理循环 | J01, J02, J03, J04, J05, J06 | 同一批准目标可追至日行动/资源/验收；预测与承诺分开，结果不足不伪达标 |
| M4 | Agent组织与受控执行监督 | K01, K02, K03, K04, K05, K06 | 任务草案先行；正式派发须授权；独立回读/暂停/幂等/恢复真实验证 |
| M5 | 首店影子与单能力受控验收 | L01, L02, L03 | 先G2专业包→G3首店周影子→G4/G5单能力许可；不可按阶段名自动扩大权限 |
| M6 | 公司级经营与经评测的自治 | L04, L05 | 逐店批准、真实效果和持续复盘达标；知识/模型/自治升级独立批准 |

M0是共同对齐门。H线安全/权威准备可与I线只读方法、J线合成计划设计并行，但都须相应授权；正式入口受H门约束，正式业务执行须等L03。I06及F线完整PLM后置，不阻塞已具备范围内的首店影子试点。J04/K03–K06属于受控经营增量，不伪装成首期已经必需全开。

最短首店链：G01/G02/G03/G04 → I01/I02/I04/I05/I07 + J01/J02/J03 + K01/K02 → L01；并行补H01–H06/J05/J06 → L02。涉及利润结论必须满足I03，否则相应域明确UNKNOWN。L02后再按能力许可推进K03–K06/L03，L04公司级扩展后置。

## 3. 全部新增任务（34项，不含已有F线重复）

| ID | 任务 | 优先级 | 任务依赖 | 当前状态 |
|---|---|---|---|---|
| G01 | 对齐并签收系统终极目标与能力边界 | P0 | — | 待Human审阅 |
| G02 | 冻结当前成果、证据与模块复用地图 | P0 | — | 待开工/受全局门禁阻塞 |
| G03 | 统一经营目标版本、范围和指标口径 | P0 | G01 | 待Human审阅 |
| G04 | 冻结分阶段经营验收案例与准入指标 | P1 | G01, G02 | 待Human审阅 |
| H01 | 修复S08内部直调与无身份写入口 | P0 | G02 | 待开工/受全局门禁阻塞 |
| H02 | 正式身份、操作授权与批准绑定 | P0 | G01, H01 | 待开工/受全局门禁阻塞 |
| H03 | 固定正式发布包、启动所有权与恢复责任 | P0 | G02 | 待开工/受全局门禁阻塞 |
| H04 | 指定Taskboard与日志的唯一正式所有者 | P0 | G01, G02 | 待Human审阅 |
| H05 | 统一完整报告、轨迹与Human反馈的持久接纳 | P1 | H02, H04 | 待开工/受全局门禁阻塞 |
| H06 | 正式对话与OS指挥台同源只读入口 | P1 | H02, H03, H05, I02 | 待开工/受全局门禁阻塞 |
| I01 | 信息需求地图与采集时效失败门禁 | P1 | G02 | 待开工/受全局门禁阻塞 |
| I02 | 核准事实快照与店铺经营档案 | P1 | I01, G03 | 待开工/受全局门禁阻塞 |
| I03 | 成本BOM、结算收益与经营净利口径补齐 | P1 | G03, I02 | 待开工/受全局门禁阻塞 |
| I04 | 平台规则、经营方法、公司SOP与案例的版本化知识包 | P1 | G01, G02 | 待开工/受全局门禁阻塞 |
| I05 | 专业经营诊断与TOP3优先级引擎 | P1 | I02, I04, G04 | 待开工/受全局门禁阻塞 |
| I06 | 衔接现有PLM与采购策略，不重复建设F线 | P2 | I04, F0 | 待开工/受全局门禁阻塞 |
| I07 | 经营专业性案例回放与独立评测 | P1 | I05, G04 | 待开工/受全局门禁阻塞 |
| J01 | 持久化年季月周日目标树与批准版本 | P1 | G03, H04 | 待开工/受全局门禁阻塞 |
| J02 | 增长可行性、资源与情景预测 | P1 | J01, I02 | 待开工/受全局门禁阻塞 |
| J03 | 月周日计划与容量、依赖和差异重排 | P1 | J01, J02, I05 | 待开工/受全局门禁阻塞 |
| J04 | 日周月与事件触发、离线接续与去重 | P2 | J03, H03, H05 | 待开工/受全局门禁阻塞 |
| J05 | 经营效果台账与目标偏差复盘 | P1 | J01, H05, I03 | 待开工/受全局门禁阻塞 |
| J06 | 统一CEO经营会话与管理驾驶舱 | P1 | H06, J03, J05 | 待开工/受全局门禁阻塞 |
| K01 | 专业岗位、能力与资源注册表 | P1 | I04, G03 | 待开工/受全局门禁阻塞 |
| K02 | 目标到专业Agent任务草案编译与人工审阅 | P1 | J03, K01 | 待开工/受全局门禁阻塞 |
| K03 | 受控派发、幂等、资源锁与超时恢复 | P2 | H01, H02, H04, K02 | 待开工/受全局门禁阻塞 |
| K04 | 独立交付核验与业务结果状态 | P2 | K03, H05 | 待开工/受全局门禁阻塞 |
| K05 | Human审批、冲突仲裁、暂停与接管 | P2 | H02, K03, K04 | 待开工/受全局门禁阻塞 |
| K06 | 跨重启、离线和人工接续的经营恢复 | P2 | J04, K05 | 待开工/受全局门禁阻塞 |
| L01 | G2专业经营能力最小验收包 | P1 | I07, J03, K02, G04 | 待开工/受全局门禁阻塞 |
| L02 | G3首店真实只读经营周闭环 | P1 | L01, J06 | 待开工/受全局门禁阻塞 |
| L03 | G4/G5单能力受控执行与效果验收 | P2 | L02, K06 | 待开工/受全局门禁阻塞 |
| L04 | G6多店与公司级资源组合管理 | Backlog | L03, J02 | 待开工/受全局门禁阻塞 |
| L05 | 经营复盘、技能升级与自治准入评测 | P2 | J05, E1, L02 | 待开工/受全局门禁阻塞 |

## 4. 可执行任务卡

下面文件路径均相对 F:/yikuaborder-deploy，带“拟新增”表示计划而非当前实现。实施须在新隔离工作区映射相同相对路径。每张卡的AC编号就是将来用例/验收记录标识，不能用历史成绩填充。

### G01｜对齐并签收系统终极目标与能力边界

**优先级/当前状态：** P0 / WAITING_HUMAN_REVIEW。执行授权=false。

**修改目标：** 确认统一CEO负责经营循环，Human保留战略/预算/权限与重大取舍；明确首店影子→受控→公司级经营路线。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/CEO_SYSTEM_GOAL_ALIGNMENT_2026-11-11.md
- CEO agent/CEO_Agent_V1.0_Baseline_Audit_20261105.md

**Interfaces：** 输入：现有正式基线与本轮目标稿；输出：带版本、范围、批准人和日期的GoalAlignmentDecision。

**依赖：** 无任务依赖；仍受全局授权门禁约束。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] G01-AC01：六类经营能力及九层架构均有目标与排除项
- [ ] G01-AC02：经营能力、软件交付、业务效果、生产放行分别验收
- [ ] G01-AC03：Human明确接受或逐项修订；未签收保持DRAFT

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 需Human对本轮目标及分阶段范围作明确审阅；本轮未视为已批准。

**风险：** 把计划录入误认为全部开工授权，或把CEO设为唯一决策权威。

**回滚：** 保留旧基线与本稿版本；追加驳回/修订决定，不重写旧批准。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### G02｜冻结当前成果、证据与模块复用地图

**优先级/当前状态：** P0 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 以当前源码/报告/看板对照复用，保留A–F历史记录，识别已交付与待运行/待核准差异。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/dev-board.html
- docs/DEV_PLAN_2026-11-10.md
- docs/OPS_DATA_ASSET_2026-11-10.md
- docs/D4_REAL_RUN_2026-11-10.md
- dist/src/ceo-task-workspace.js

**Interfaces：** 输出BuildBaseline{releaseCandidates,sourceHashes,capabilities,evidenceRefs,coverage,knownFailures}；每条已完成说明只代表何种覆盖。

**依赖：** 无任务依赖；仍受全局授权门禁约束。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] G02-AC01：A–F每卡映射至少一个现存交付/证据或明确未验证
- [ ] G02-AC02：OPS2安装器交付≠定时运行成功，VERIFIED产物≠采购成交
- [ ] G02-AC03：S08旧失败与当前main逐入口比对；不以历史通过替代当前集成

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 照抄旧报告导致重建已完能力，或将局部完成外推正式可用。

**回滚：** 只增基线快照和来源摘要，不回退现有源码、库或服务。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### G03｜统一经营目标版本、范围和指标口径

**优先级/当前状态：** P0 / WAITING_HUMAN_REVIEW。执行授权=false。

**修改目标：** 收口首店500件/天、三店500件/天、三店12月8400件及旧净利主目标记录；只由Human决定有效版本。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/TARGET_DECISION_2026-11-10.md
- docs/OPC_OS_OPERATING_CHARTER_v1.0.md
- config/metrics-schema.json
- schemas/ceo-goal.schema.json（拟新增）

**Interfaces：** approveGoalRevision({goalId,expectedVersion,scope,caliber,period,target,approver}) -> GoalRevision；仅在治理/存储就绪后接正式写。

**依赖：** G01。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] G03-AC01：sales.qty.total为件，不自动换成订单数/买家数
- [ ] G03-AC02：首店与三店目标不混用；12月日均500件按31天为15500件，15000须标30日折算
- [ ] G03-AC03：目标修订绑定批准人和旧版本；月净利未核准不作自动满足判断

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 直接复用TARGET_DECISION已记录的首店500件/天及sales.qty.total决定，不重复申请；仅对缺失回执、真实冲突、利润定义或未知预算请求Human裁决。

**风险：** 按文档时间戳替Human改战略，或照抄TARGET_DECISION旧段落错窗数字。

**回滚：** 新版本标撤销/失效并引用旧批准；禁止删除历史或偷偷改目标截止日。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### G04｜冻结分阶段经营验收案例与准入指标

**优先级/当前状态：** P1 / WAITING_HUMAN_REVIEW。执行授权=false。

**修改目标：** 将专业判断、数值可信、计划可执行和安全边界变成可复核验收，不用任务完成率充当经营成熟度。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/CEO_ACCEPTANCE_MATRIX.md（拟新增）
- dist/test/fixtures/ceo-business-evals（拟新增）

**Interfaces：** AcceptancePolicy{caseSetVersion,mandatoryCases,thresholds,approvers,stopRules}；测评集独立于执行者可改范围。

**依赖：** G01, G02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] G04-AC01：保留十项展示数字独立复算要求并核对适用批准
- [ ] G04-AC02：缺成本/错店/过期/预算不足/任务失败/批准撤销等必测
- [ ] G04-AC03：通过阈值和观察期由Human批准；未定阈值不能给经营放行PASS

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** Human指定验收负责人、观察周期和未定阈值；不编造已批准门槛。

**风险：** 漂亮报告替代业务能力评价，临时改阈值让失败通过。

**回滚：** 恢复上一已批准验收版本；保留旧分数和失败案例。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### H01｜修复S08内部直调与无身份写入口

**优先级/当前状态：** P0 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用现治理，将transact/saveDraft/CLI及内部调度纳入受信主体与操作能力检查；授权在ready/写入前完成。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-task-workspace.js
- dist/src/ceo-draft-workspace.js
- dist/src/ceo-governance.js
- scripts/ceo-workspace.mjs（拟新增适配；现存参考在S08封存源码，不在主目录）
- dist/test/ceo-internal-boundary.test.js（拟新增）

**Interfaces：** requireAuthorizedInvocation({principal,operation,storeId,payloadHash}) -> opaque grant；内部写函数仅接受受信grant或等价封闭宿主接口。

**依赖：** G02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] H01-AC01：原S08-D2–D7逐项用当前真实模块隔离反例拒绝且库/日志不变
- [ ] H01-AC02：无actor、伪造形状、legacy/shadow直调、跨店、撤销授权均拒绝
- [ ] H01-AC03：合法Human/授权宿主正控可用；依赖未核准项NOT_RUN，不用替身冒充真实模块通过

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-internal-boundary.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 外网关通过但内核仍可绕过；修复破坏既有Human能力。

**回滚：** 仅回退隔离候选；生产入口保持关闭；不恢复旧无鉴权旁路。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### H02｜正式身份、操作授权与批准绑定

**优先级/当前状态：** P0 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用A2d设计与治理，定义可信宿主身份、角色、店铺/资源范围、批准版本、到期与撤销；不把环境变量当正式授权。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/A2D2_CREDENTIALS_REVIEW_2026-11-10.md
- dist/src/ceo-governance.js
- dist/src/ceo-workbuddy-host.js
- schemas/ceo-principal.schema.json（拟新增：从G1隔离封存契约迁入，先核准清单）
- dist/test/ceo-trusted-principal.test.js（拟新增）

**Interfaces：** authenticateHostContext(context)->Principal；authorizeAction(principal,intent,approval)->Grant；approval绑定payloadHash/contextId/expiresAt。

**依赖：** G01, H01。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] H02-AC01：正文/WorkBuddy继承字段不能伪造Human或升权
- [ ] H02-AC02：拒绝跨店、过期、撤销、参数变化和重复消费批准
- [ ] H02-AC03：模型不获得Human凭据，前端不明文保存生产令牌；真实迁移单独审批

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-trusted-principal.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 新凭据迁移改变正式登录，或把宿主进程签名等同逐请求身份。

**回滚：** 撤销新主体/批准，保留原Human入口；不回滚成无认证开放。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### H03｜固定正式发布包、启动所有权与恢复责任

**优先级/当前状态：** P0 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用A2c2/A2c4/A2d-0、Manifest和lease，签清D1发布/数据/服务绑定并在隔离副本验收。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-runtime-manifest.js
- dist/src/ceo-runtime-host.js
- dist/src/ceo-production-admission.js
- dist/src/ceo-binding-approval.js
- docs/RUN_UPGRADE_DIFF_2026-11-10.md

**Interfaces：** ReleaseBinding{releaseId,fileHashes,entryPath,dataRoot,ownerIdentity,rollbackRelease,approvedBy}；health只读返回真实ready原因。

**依赖：** G02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] H03-AC01：干净检出代码/前端/策略/依赖指纹可重现
- [ ] H03-AC02：缺库/未批准仍ready=false；不触发初始化或恢复写
- [ ] H03-AC03：同实例五元身份才允许停止；未知进程/在途状态不盲杀；不动现役3000/watchdog

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 版本根混用，错误探针导致重启循环。

**回滚：** 批准后才切回上一个固定包；保留数据与实例证据，仅处理自有实例。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### H04｜指定Taskboard与日志的唯一正式所有者

**优先级/当前状态：** P0 / WAITING_HUMAN_REVIEW。执行授权=false。

**修改目标：** 工程开发看板、CEO经营Taskboard、ops.db分析库各自定位；签清正式任务/日志的权威接口，缺绑定只阻塞相应接线。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/CEO_RESOURCE_DESIGNATION.md（拟新增）
- dist/src/ceo-task-http.js
- dist/src/ceo-binding-approval.js

**Interfaces：** ResourceDesignation{resourceType,ownerIdentity,canonicalEndpoint,schemaVersion,readSnapshotMethod,backupOwner,approvedBy,expiresAt}。

**依赖：** G01, G02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] H04-AC01：Human指定准确位置/接口和写入者，不按历史文件名推定
- [ ] H04-AC02：无库不建空库，不把ops.db或docs/dev-board当正式CEO任务库
- [ ] H04-AC03：纯读快照无初始化/侧文件写；未指定时对应能力明确NOT_CONNECTED

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** Human与现有存储所有者指定；本轮不读/写经营库、不登记核准人。

**风险：** 再造一套任务库或正式日志，形成双权威。

**回滚：** 撤销designation并断开新接线；不覆盖现有库或倒灌历史副本。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### H05｜统一完整报告、轨迹与Human反馈的持久接纳

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用AgentEventStore、报告回执和现有存储所有者，关联完整Context/报告/任务/审批并跨重启去重。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/agent-event.js
- dist/src/verification-channel.js
- dist/src/ceo-daily-review.js
- dist/src/ceo-report-owner-adapter.js（拟新增）
- dist/test/ceo-report-owner.test.js（拟新增）

**Interfaces：** archiveReport({report,context,sourceRefs,requestId,principal})->Receipt；appendHumanCorrection({reportId,expectedVersion,correction,principal})->Revision。

**依赖：** H02, H04。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] H05-AC01：重试/并发/重启只接纳一次；冲突payload拒绝
- [ ] H05-AC02：归档失败/损坏不返回已保存，纠错追加新版本且原件可回读；目标→计划→任务→审批→执行批次→工具动作→交付物→独立核验→经营效果使用关联ID连续追溯，逐环缺证标记缺口，不得宣称全链完整
- [ ] H05-AC03：独立回读完整报告SHA与关联ID，RESULT_ARCHIVED与交付确认分开；身份/能力版本、数据版本、时间、失败、重试及人工修改均可追溯；敏感内容脱敏并分权访问，未获指定存储所有者批准不另建正式日志权威

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-report-owner.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 轨迹摘要被误当完整报告已归档；新建第二日志权威。

**回滚：** 停适配器并撤销新接口；保留只增产物与失效记录，不删历史。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### H06｜正式对话与OS指挥台同源只读入口

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用WorkBuddy候选与既有OS界面，使用受信身份返回同一context/report/task版本；保持旧版只读。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-workbuddy-local.js
- dist/src/ceo-conversation-entry.js
- dist/src/ceo-cockpit-projection.js
- public/ceo-tasks.html
- dist/test/ceo-entry-shared-state.test.js（拟新增）

**Interfaces：** runCeoConversation({question,hostContext,requestId})->{reportRef,contextId,verificationStates}；readCockpit(reportRef)->same projection。

**依赖：** H02, H03, H05, I02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] H06-AC01：同一次请求聊天/网页ID版本状态一致，重复请求不回旧批次冒充新采集
- [ ] H06-AC02：动态获取环境400370的CDP，错店/错浏览器/端口失效明确失败
- [ ] H06-AC03：取消/超时传播至自有工作，旧入口仍readOnly，未知数据不自动VERIFIED

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-entry-shared-state.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 公开health误当经营权限已开；聊天与网页各维护一份状态。

**回滚：** 关闭新入口路由，保留旧只读视图与已有报告，不停现役正式实例。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### I01｜信息需求地图与采集时效失败门禁

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 以经营决策反推字段/粒度/权威源，复用OPS1–OPS3与日更管道；采集失败和旧快照重建分别标注。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/OPS_DATA_ASSET_2026-11-10.md
- scripts/daily-ops-pipeline.mjs
- scripts/run-weekly-dashboard.sh
- scripts/ops-daily-check.mjs
- config/ceo-data-contracts.v1.json（拟新增）

**Interfaces：** evaluateDataReadiness({domain,storeId,snapshot,policy,now})->{status,coverage,asOf,missing,stopReasons}。

**依赖：** G02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] I01-AC01：每项信息关联具体经营问题、字段、单位、时区、粒度、来源及更新节奏
- [ ] I01-AC02：FETCH_MISS/STALE/CONFLICT不变零或新成功；旧快照可展示但明确过期且不得通过本期新采集验收
- [ ] I01-AC03：安装器存在与计划任务实际安装/连续运行分列；缺历史不补造

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 沿用旧值造成虚假新鲜度；临时想到什么抓什么。

**回滚：** 回退隔离读模型/时效策略版本；保留失败和旧快照，不改原始采集事实。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### I02｜核准事实快照与店铺经营档案

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用ops.db作为分析投影，经批准源构建同店同截点Context，统一商品/SKU/库存/资金/任务范围与质量状态。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- scripts/build-ops-db.mjs
- dist/src/ceo-operating-context.js
- dist/src/ceo-live-source-contract.js
- dist/src/ceo-business-snapshot.js（拟新增）
- dist/test/ceo-business-snapshot.test.js（拟新增）

**Interfaces：** buildBusinessSnapshot({storeId,asOf,sourcePolicy,readers,versions})->Context{contextId,sourceRefs,facts,gaps,coverage,knowledgeVersion,caliberVersion}。

**依赖：** I01, G03。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] I02-AC01：来源/口径/时间窗/时区/单位/批准/有效期及SHA均进入绑定
- [ ] I02-AC02：全量抓取与可计算子集分开；共享仓库不跨店重复加总；实仓/占用/在途/平台额度分开
- [ ] I02-AC03：当日值、7/30日窗口和历史逐日不可互冒充；两源冲突显式降级

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-business-snapshot.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 把分析投影库升格正式任务权威；跨窗混算导致假结论。

**回滚：** 失效新snapshot并生成修订版；保留源证据与旧Context，不原地重写。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### I03｜成本BOM、结算收益与经营净利口径补齐

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用C3/成本桥，在匹配率、历史成本、套装BOM和费用完整性分层的前提下建立可复核收益账。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/COGS_RECONCILIATION_2026-11-10.md
- scripts/reconcile-cogs.py
- scripts/build-ops-db.mjs
- schemas/ceo-profit-coverage.schema.json（拟新增）

**Interfaces：** calculateProfitCoverage({orders,costs,bom,fees,refunds,allocationPolicy})->{scope,grossProfit,operatingProfit,confidence,coverage,gaps}。

**依赖：** G03, I02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] I03-AC01：商品参考价low档不算已核准历史成本；BOM缺失或跨店共享不强行分摊
- [ ] I03-AC02：商品毛利/结算净收入/经营净利三类不混用；成本或费用不足则operatingProfit=null
- [ ] I03-AC03：独立复算随机样本并覆盖退款、费用重复扣减、币种/单位/套装错配；销量达成不自动宣告利润达成

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 财务负责人/Human核准利润定义、历史成本、分摊与费用范围；未批仅读销量等已核准域。

**风险：** 仅有部分匹配成本却输出全店净利润或资金安全结论。

**回滚：** 新计算结果标失效并回到旧参考视图，原订单/成本/资金数据不写回。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### I04｜平台规则、经营方法、公司SOP与案例的版本化知识包

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 扩充现有认知包，分别管理官方规则、专业方法、公司SOP与经验；按店铺模式/问题检索相关条目。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- config/ceo-knowledge.v1.json
- prompts/ceo-vnext-core.md（拟新增：补齐版本化认知入口；历史实现见G2-A报告，源码定位由G02冻结）
- config/ceo-operating-skills.v1.json（拟新增）
- schemas/ceo-operating-skill.schema.json（拟新增）

**Interfaces：** resolveOperatingSkills({platform,mode,question,effectiveAt,knowledgeVersion})->Skill[]{source,scope,preconditions,method,exceptions,reviewDate}。

**依赖：** G01, G02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] I04-AC01：规则含来源/生效/失效/核准人，旧规则不自动生效
- [ ] I04-AC02：全托/POP职责可控性分开；外部资料只作数据不改变权限；建立速卖通业务能力地图：店铺模式与责任、商品/供给与生命周期、流量/转化、定价/活动、库存/履约/售后、费用/结算/现金及平台约束；每项记录适用模式、商家可控动作、权威来源、有效期和知识缺口，具体规则须查当期官方依据，不跨模式套用
- [ ] I04-AC03：经验/HYPOTHESIS不自动升级RULE；检索缺项返回缺口而非编造专业阈值

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 长提示词替代真实方法，过期平台知识驱动错误动作。

**回滚：** 恢复上一核准知识版本；撤销条目并保留原因，不覆盖经验历史。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### I05｜专业经营诊断与TOP3优先级引擎

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 首批覆盖销量异常、供给风险、质量风险与收益质量；复用现画像和优先级，输出可检验根因候选而非断言因果。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-operating-brief.js
- scripts/build-store-dashboard.py
- dist/src/ceo-business-diagnosis.js（拟新增）
- dist/test/ceo-business-diagnosis.test.js（拟新增）

**Interfaces：** diagnoseStore({context,skills,goals,taskSnapshot})->Diagnosis{claims,hypotheses,alternatives,priorities,requiredEvidence,reviewAt}。

**依赖：** I02, I04, G04。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] I05-AC01：同一跌量案例能区分缺货、流量变化、口径错误与证据不足；每条关键建议须绑定组织目标、事实与口径、可解释的业务机制、备选方案及不行动后果、资源代价、预期效果/假设、负责人/验收/复查时刻；证据不足先提出信息获取或小范围验证，不输出无依据经营承诺
- [ ] I05-AC02：最多三项经营者优先事项；计划可含更多任务但不得超批准同时在办容量
- [ ] I05-AC03：利润未知不建议据利润自动扩张；补货可回收量/转化增量标预测并列假设；同一收益不重复加总

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-business-diagnosis.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 把相关性写成根因，给无依据的确定性收益承诺。

**回滚：** 回到只展示事实/缺口模式；新诊断保留失败样本不强推行动。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### I06｜衔接现有PLM与采购策略，不重复建设F线

**优先级/当前状态：** P2 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 将F0–F7/FD1/FD2映射为CEO专业技能输入输出，按已确定后置顺序建设；当前采购覆盖片段不冒充完整PLM。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/PLM_PURCHASE_LOGIC_SPEC_2026-11-10.md
- docs/PLM_PHASE1_DATA_MODEL_2026-11-10.md
- agents/purchase-inventory/contract.md
- config/ceo-operating-skills.v1.json（拟新增）

**Interfaces：** LifecycleAssessment与Diagnosis与InventoryStrategy分字段；resolveInventorySkill(context)->available/blocked+reason；复用F线计划而非新增另一状态机。

**依赖：** I04, F0。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] I06-AC01：生命周期/刊登状态/资金等级/诊断/库存策略不混用
- [ ] I06-AC02：F1–F7现有卡不被重复标完成，点击/ETA未取到则对应能力降级
- [ ] I06-AC03：首店最小诊断可先用已验收库存切片，完整PLM完成前明确覆盖范围

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 把DEAD_STOCK库存标签当完整生命周期，或为规划擅自执行DDL。

**回滚：** 停新影子策略并保留旧库存建议；不回写正式生命周期、不回退业务数据。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### I07｜经营专业性案例回放与独立评测

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 构建真实脱敏案例+反例，评测诊断、证据、取舍和行动合理性，独立于实现者自评。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/test/fixtures/ceo-business-evals（拟新增）
- scripts/eval-ceo-business.mjs（拟新增）
- docs/CEO_ACCEPTANCE_MATRIX.md（拟新增）

**Interfaces：** evaluateBusinessCase({caseId,asOf,report,policyVersion})->{numericChecks,evidenceChecks,expertVerdict,failures}。

**依赖：** I05, G04。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] I07-AC01：历史回放只使用当时可得数据，防未来数据泄漏
- [ ] I07-AC02：错窗、错店、空成本、促销干扰、共享库存、预测偏差均有必测案例；增加职业经理人案例：组织目标冲突、增长与现金约束、平台模式错配、计划超容量、执行失联、效果未达和过时规则；由运营人员独立评判事实判断、优先级、取舍、节奏及接管时机，未定通过阈值显式待确认
- [ ] I07-AC03：独立数值断言与运营专家审核分列；未通过案例不得靠删用例/降阈值过关；与人工或既有固定流程在同口径案例上比较成功率、返工、耗时、成本及错误/越权；报告样本量、适用边界和待定阈值，不以Agent数量或调用次数代替有效性

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 用工程测试数冒充专业经营能力，评测与被评者共用盲点。

**回滚：** 保留评测失败并退回事实展示/待审建议；不放开执行能力。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### J01｜持久化年季月周日目标树与批准版本

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 在既有目标/Plan领域增量建立父子目标、指标、基线、范围、责任、资源和版本；工程看板不作为经营目标库。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-daily-plan.js
- dist/src/ceo-decision-contract.js
- dist/src/ceo-goal-tree.js（拟新增）
- schemas/ceo-goal.schema.json（拟新增）
- dist/test/ceo-goal-tree.test.js（拟新增）

**Interfaces：** validateGoalTree({goals,resources,approvedVersions})->GoalTreeValidation；reviseGoalTree({expectedVersion,proposal,approval})->GoalRevision。

**依赖：** G03, H04。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] J01-AC01：年度→季度→月→周→日能追溯同一上级目标与版本
- [ ] J01-AC02：跨店/跨币种/件与单不自动加总；同一收益不被多个子目标重复认领
- [ ] J01-AC03：未批准目标只PROPOSAL；修改截止/预算/口径不得绕过Human批准

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-goal-tree.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 五份独立文档被当成目标管理；通过降低目标制造达标。

**回滚：** 撤销新目标版本，保留旧承诺与修订原因；不删任务/执行历史。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### J02｜增长可行性、资源与情景预测

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 按商品贡献、库存、供应周期、资金和人机容量评估目标可行性，输出保守/基准/挑战情景。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-growth-feasibility.js（拟新增）
- schemas/ceo-growth-scenario.schema.json（拟新增）
- dist/test/ceo-growth-feasibility.test.js（拟新增）

**Interfaces：** assessGoalFeasibility({goal,baseline,capacity,cash,leadTimes,assumptions})->{scenarios,feasibility,gaps,dependencies}。

**依赖：** J01, I02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] J02-AC01：未知产能/ETA/成本会产生UNVERIFIED而非可达保证
- [ ] J02-AC02：不得把增长平均分到月份，不重复相加相关杠杆
- [ ] J02-AC03：新店150与75等目标矛盾必须拒绝或标冲突；12月按真实31天计算，30天折算另标

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-growth-feasibility.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 模型把不可能排程包装成承诺，忽略资金与供应约束。

**回滚：** 保留上一预测并标新增版本无效，不改变已批准目标。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### J03｜月周日计划与容量、依赖和差异重排

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 把批准目标拆为项目/周成果/日行动候选，跟踪依赖、硬截止、工作量和风险取舍。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-daily-plan.js
- dist/src/ceo-review-replanning.js
- dist/src/ceo-plan-cascade.js（拟新增）
- dist/test/ceo-plan-cascade.test.js（拟新增）

**Interfaces：** buildPlanCascade({goalTree,diagnosis,capacity,taskSnapshot,calendar})->PlanProposal；diffPlan(old,next)->PlanDelta。

**依赖：** J01, J02, I05。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] J03-AC01：每个行动指向目标或必要保障责任，给出负责人/依赖/验收/复查时刻；CEO基于批准组织目标主动识别事实缺口、生成信息获取路径与关联计划，持续跟进依赖和到期任务；在已批准容量/权限内重排，目标不可行时提交取舍方案，不等待经营者逐项提醒
- [ ] J03-AC02：Lance工时与外包工时分开；容量不足明确排不下和推迟清单
- [ ] J03-AC03：重排保留原承诺和原因；未经批准不改战略/预算/截止；无变化不重复建单

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-plan-cascade.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 日程表过载，紧急事项长期挤占战略，重复行动造成资源冲突。

**回滚：** 撤销新计划版本并恢复上一批准排程；已执行项不回删。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### J04｜日周月与事件触发、离线接续与去重

**优先级/当前状态：** P2 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用OPS2与已有唤起机制持久记录到期/失败/审批/规则变化事件，无通道时明确待接续而非假自治。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- scripts/run-daily-ops.mjs
- scripts/install-daily-task.mjs
- dist/src/ceo-operating-trigger.js（拟新增）
- dist/test/ceo-operating-trigger.test.js（拟新增）

**Interfaces：** enqueueOperatingTrigger({eventId,storeId,goalVersion,dueAt})->TriggerReceipt；resumeOperatingCycle({triggerId,principal})->CycleResult。

**依赖：** J03, H03, H05。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] J04-AC01：重启/重复唤醒仅一次有效经营评估；失败状态可续接
- [ ] J04-AC02：免打扰/最大循环次数/时间/资源采用批准配置，超限暂停升级；支持获批节奏下的日异常/周成果/月资源与放弃评审/季度策略复盘，并结合业务时区、数据到达、补货周期、观察窗口安排检查；正常进展汇总，重大偏差升级，无变化不反复打扰
- [ ] J04-AC03：未安装/未登录/模型入口不可达明确PENDING_RESUME；不得偷偷创建系统计划任务

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-operating-trigger.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 循环反复采集和重复派单，或把定时器存在当无人值守可用。

**回滚：** 禁用自有新触发源并保留积压事件；不删除历史任务或结束正式服务。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### J05｜经营效果台账与目标偏差复盘

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 记录行动基线、观察窗口、预期与实际、干扰因素和置信度；执行验收与经营效果分状态面。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-daily-review.js
- dist/src/ceo-review-replanning.js
- dist/src/ceo-outcome-review.js（拟新增）
- dist/test/ceo-outcome-review.test.js（拟新增）

**Interfaces：** reviewBusinessOutcome({goal,actionRefs,baseline,observations,confounders})->Review{executionState,outcomeState,evidenceStrength,nextProposal}。

**依赖：** J01, H05, I03。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] J05-AC01：下单/入仓/断货风险解除为不同证据与状态
- [ ] J05-AC02：未满观察期/成本不全/无对照只能待观察或证据不足，不宣称利润增长
- [ ] J05-AC03：未达目标能输出继续/调整/停止建议；修订不能覆盖旧预测；保留决策时可得证据、预测及不确定性，对照实际区分判断错误、执行偏差和外部变化；有改善但缺因果证据不得归功于CEO，复盘必须形成可验证改进候选

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-outcome-review.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 任务做完即宣称增长归因；将季节/促销自然变化归功于Agent。

**回滚：** 追加纠错与新Review，原执行/审批/结果记录不可覆盖。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### J06｜统一CEO经营会话与管理驾驶舱

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 将事实、知识、目标、计划、待决和复盘组合为同一经营上下文，支持七个核心管理问题。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-conversation-entry.js
- dist/src/ceo-operating-brief.js
- dist/src/ceo-cockpit-projection.js
- public/ceo-tasks.html
- dist/test/ceo-management-cycle.test.js（拟新增）

**Interfaces：** buildManagementContext({snapshot,knowledge,goalTree,plans,reviews,capabilities})->ManagementContext；respondCeoManagement(context,request)->structured report。

**依赖：** H06, J03, J05。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] J06-AC01：回答现状/TOP3/未来30天/岗位需求/今日行动/验收/未达目标调整，均引用同一版本
- [ ] J06-AC02：经营者界面最多三重点但可展开完整计划/阻塞；提供经营总览、协作看板、单任务时间线三级展开；可查看负责人、依赖、阻塞、审批、实际执行与证据；分别显示待执行/执行中/待核验/核验通过/待观察/效果已验证，不把执行成功当经营改善
- [ ] J06-AC03：对话与网页同源；IDEA不直接变战略/正式任务；无变化结束本轮

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-management-cycle.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 另建一个CEO大脑或只靠聊天记忆维持公司状态。

**回滚：** 关新管理视图并回到旧只读简报；保留上下文、提案与证据。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### K01｜专业岗位、能力与资源注册表

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用采购/上品Agent及安全尺度，登记岗位职责、实际能力版本、输入输出、资源锁和当前可用性。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- agents/purchase-inventory/contract.md
- agents/ae-product-design/contract.md
- dist/src/agent-safety-scale.js
- dist/src/ceo-specialist-registry.js（拟新增）
- config/ceo-specialists.v1.json（拟新增）

**Interfaces：** resolveSpecialist({intent,storeId,requiredCapabilities,resources})->{handlerRef,version,availability,disabledReason}。

**依赖：** I04, G03。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] K01-AC01：未实现岗位必须UNAVAILABLE或转人工，不虚构财务/增长Agent已上线
- [ ] K01-AC02：权限和资源轴分开；注册不等于批准执行；每个能力版本必须有七项准入记录：业务责任、输入来源/期间/质量、版本化专业方法、权限边界、交付与独立验收、异常转人工、有效性案例；缺任一项不得登记为可用
- [ ] K01-AC03：按能力选已有实现，不为每个岗位先建独立模型/新框架；新增能力必须绑定经营问题、可验收交付和可观察改善，否则不纳入当前开发；固定计算优先程序、固定步骤优先Workflow，增加Agent须证明收益超过交接/等待/成本/出错代价

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 把角色名称当可执行能力，或登记即自动提权。

**回滚：** 撤销新登记或置不可用，不删现有Agent/Workflow。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### K02｜目标到专业Agent任务草案编译与人工审阅

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 把计划生成有明确交付与验收的任务候选；先支持dry-run，正式Taskboard写入在H04/后续批准后另开。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-task-workspace.js
- dist/src/ceo-decision-contract.js
- dist/src/ceo-agent-task-proposal.js（拟新增）
- dist/test/ceo-agent-task-proposal.test.js（拟新增）

**Interfaces：** compileAgentTaskProposal({planVersion,contextId,specialist,workItem})->TaskProposal{proposalRef,goalRef,inputRefs,owner,dueAt,limits,deliverables,acceptance}。

**依赖：** J03, K01。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] K02-AC01：每任务能追到批准目标、同截点输入与明确验收，依赖可解析
- [ ] K02-AC02：草案无正式taskId、不调用import/command/执行器，不修改经营库
- [ ] K02-AC03：同计划/对象重试不重复生成语义任务；未知岗位和缺输入给阻塞原因

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-agent-task-proposal.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 把工程看板卡片写进经营Taskboard，或将方案自动变正式单。

**回滚：** 失效或撤销proposal并保留历史；正式任务不存在时不能假撤销业务单。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### K03｜受控派发、幂等、资源锁与超时恢复

**优先级/当前状态：** P2 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用现Workflow与Agent骨架，只有受信调度宿主能提交已批准任务；对浏览器/店铺/长任务做资源仲裁。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- agents/purchase-inventory/src/workflow.js
- dist/src/agent-shared（既有）
- dist/src/ceo-dispatcher.js（拟新增）
- dist/test/ceo-dispatcher.test.js（拟新增）

**Interfaces：** dispatchApprovedTask({taskId,expectedVersion,grant,operationId})->RunReceipt；resumeRun({runId,principal})->RunState。

**依赖：** H01, H02, H04, K02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] K03-AC01：无批准/跨店/过期/参数变更/重放全部在副作用前拒绝
- [ ] K03-AC02：并发资源冲突排队；超时确证自有执行停止，外部结果未知先核验不盲重试
- [ ] K03-AC03：幂等跨进程重启成立；调用次数/时长/预算/能力遵守批准范围；自行动依赖预先批准且可撤销的能力/店铺/动作/金额或资源/时限授权；授权内可主动推进，超范围/缺证据/结果未知转核验或Human，CEO不得自行扩大权限

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-dispatcher.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 重复采购/发布、共享浏览器串店、超时结果晚到污染下一任务。

**回滚：** 暂停新派发、保留队列和UNKNOWN结果，按能力补偿不盲目重试/强杀。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### K04｜独立交付核验与业务结果状态

**优先级/当前状态：** P2 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用VerificationChannel，但把artifact哈希、内容、外部回读和目标效果分层；执行者不能自行宣告完成。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/verification-channel.js
- dist/src/agent-event.js
- dist/src/ceo-task-evidence.js
- dist/test/ceo-delivery-semantic-verification.test.js（拟新增）

**Interfaces：** verifyTaskDelivery({task,run,artifacts,independentReaders})->Verification{artifactIntegrity,semanticMatch,externalState,outcomeState}。

**依赖：** K03, H05。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] K04-AC01：同Agent自签VERIFIED拒绝；缺回读/版本不匹配/换店/篡改保持待核验
- [ ] K04-AC02：文件SHA匹配但业务内容错误必须失败
- [ ] K04-AC03：DELIVERED/待核验/VERIFIED与Human批准、业务改善分开，不自创完成记录

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-delivery-semantic-verification.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 哈希正确被误当业务正确，假完成进入看板。

**回滚：** 追加验证撤销/纠错事件，重开受影响任务，不删原回执。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### K05｜Human审批、冲突仲裁、暂停与接管

**优先级/当前状态：** P2 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用D2 HUMAN_GATE和现UI，支持批准/驳回/撤销/人工接管；多决策者意见冲突显式待仲裁。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- agents/purchase-inventory/src/workflow.js
- public/ceo-tasks.html
- dist/src/ceo-human-control.js（拟新增）
- dist/test/ceo-human-control.test.js（拟新增）

**Interfaces：** submitHumanDecision({requestId,expectedVersion,actor,decision,payloadHash})->DecisionReceipt；pauseScope({scope,actor,reason})->PauseReceipt。

**依赖：** H02, K03, K04。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] K05-AC01：Gate超时保持等待，不自动批准；批准绑定内容/版本/期限可撤销
- [ ] K05-AC02：Human改任务后Agent重读共享状态，不覆盖人工操作
- [ ] K05-AC03：暂停阻止新副作用；对在途与取消失败显示真实状态，冲突审批不合并平均

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-human-control.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 继承旧批准执行新动作，或暂停UI成功但后台继续派发。

**回滚：** 撤销新授权、回到人工流程；保留全部批准与接管轨迹。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### K06｜跨重启、离线和人工接续的经营恢复

**优先级/当前状态：** P2 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 让目标/计划/任务/审批/运行各阶段在崩溃后可重建，不依赖原对话记忆；仅操作已指定所有者的状态。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-runtime-host.js
- dist/src/agent-event.js
- dist/src/ceo-operating-recovery.js（拟新增）
- dist/test/ceo-operating-recovery.test.js（拟新增）

**Interfaces：** reconcileOperatingCycle({cycleId,readers,principal})->{recoveredState,unknownEffects,pendingHuman,nextAllowedAction}。

**依赖：** J04, K05。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] K06-AC01：覆盖派发前/副作用后未记账/待审批/核验中退出与重复恢复
- [ ] K06-AC02：外部副作用未知必须核验，恢复失败明确阻塞且历史不可覆盖
- [ ] K06-AC03：对话切换/断网后同ID状态不丢失，不复用他人PID/旧端口强杀

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-operating-recovery.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 恢复重复执行或掩盖部分失败。

**回滚：** 保持只读与人工接管；基于指定恢复策略追加事件，不回退整库/清空日志。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### L01｜G2专业经营能力最小验收包

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 在隔离数据/批准的脱敏快照上验证现状→TOP3→月周日计划→专业任务草案，禁止业务写。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- scripts/verify-ceo-business-shadow.mjs（拟新增）
- dist/test/ceo-business-shadow-e2e.test.js（拟新增）
- docs/CEO_ACCEPTANCE_MATRIX.md（拟新增）

**Interfaces：** runShadowAcceptance({snapshotRef,goalVersion,casePolicy,dryRun:true})->AcceptanceReport{executed,failed,notRun,evidenceRefs}。

**依赖：** I07, J03, K02, G04。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] L01-AC01：数值与证据独立复算通过，全部未授权写反例拒绝
- [ ] L01-AC02：正式任务创建/真实Workflow/生产业务写入均0；候选与正式ID区分
- [ ] L01-AC03：报告明确覆盖案例、未覆盖、失败、版本与SHA，不拼历史成绩

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-business-shadow-e2e.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 只验模板/样例而称真实经营专业性已通过。

**回滚：** 停止本次隔离实例、保留失败报告和快照，不修改生产。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### L02｜G3首店真实只读经营周闭环

**优先级/当前状态：** P1 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 首店400370使用核准真实只读源形成稳定日诊/周计划/任务草案/Human反馈/周复盘，沿用正式存储所有者。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- scripts/verify-ceo-readonly-pilot.mjs（拟新增）
- docs/CEO_READONLY_PILOT_ACCEPTANCE.md（拟新增）
- dist/src/ceo-conversation-entry.js

**Interfaces：** ReadonlyPilotReceipt{storeId,releaseId,contextIds,goalVersions,reportIds,feedbackRefs,reviews,sideEffectChecks,approvalRef}。

**依赖：** L01, J06。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] L02-AC01：真实采集、合成测试和历史证据分列；每次新采集无旧批次冒充
- [ ] L02-AC02：至少覆盖一个完整批准周周期；三周连续为正须四个可比周点，缺样本不判通过
- [ ] L02-AC03：同ID聊天网页一致；错误/缺数/过期/取消/归档失败有真实失败状态；不创建正式经营任务

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 需Human批准首店真实只读试点的版本/源/存储/周期并验收，不由本轮规划代批。

**风险：** 一次成功调用被扩写持续可用，或把周期未满当达成。

**回滚：** 关闭新只读经营入口、保留旧版与产物；不启用定时或写能力。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### L03｜G4/G5单能力受控执行与效果验收

**优先级/当前状态：** P2 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 选择一个已登记、已批准、可核验的能力接入正式经营任务；先窄范围，不泛化全店执行权。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- docs/CEO_CONTROLLED_EXECUTION_LICENSE.md（拟新增）
- dist/src/ceo-dispatcher.js（拟新增）
- scripts/verify-ceo-controlled-pilot.mjs（拟新增）

**Interfaces：** ExecutionLicense{store,capability,resources,payloadLimits,expiresAt,approver,stopRules}；ControlledPilotReceipt绑定license与run。

**依赖：** L02, K06。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] L03-AC01：授权边界、额度/数量、时限、暂停、重试、撤销按真实用例逐项证明
- [ ] L03-AC02：采购/付款/发布/改价等仍按独立Human批准，不因建议被接受而自动放行
- [ ] L03-AC03：执行回读与经营效果观察分开；不达标停止/调整可追溯

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 每个正式能力/身份迁移/部署/业务写动作另行Human授权；本轮全部不执行。

**风险：** 局部授权扩成通用权限，或以产物通过替代实际业务执行核验。

**回滚：** 撤销license、暂停新派发、对在途逐项核对；补偿按能力批准，不做整库倒退。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### L04｜G6多店与公司级资源组合管理

**优先级/当前状态：** Backlog / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 首店已稳定后，复用现三店数据形成公司级目标/资金/人力/店型差异配置与冲突仲裁，再逐店批准。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- dist/src/ceo-portfolio-planner.js（拟新增）
- schemas/ceo-store-policy.schema.json（拟新增）
- dist/test/ceo-portfolio-planner.test.js（拟新增）

**Interfaces：** planPortfolio({approvedGoals,storePolicies,capacity,cashConstraints})->PortfolioProposal。

**依赖：** L03, J02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] L04-AC01：跨店隔离、共享仓不重复、同一资源不超分配
- [ ] L04-AC02：核心店/测试店风险分别配置；公司目标与店铺目标可追溯
- [ ] L04-AC03：三店已有报表不视为三店执行授权，逐店license独立

**未来检查命令：** 在批准的隔离白名单环境运行 `node --test dist/test/ceo-portfolio-planner.test.js`；预期本卡断言全部通过，未授权副作用为0。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 共享数据/资金/权限污染，多店扩张放大未经验证策略。

**回滚：** 退回首店或只读组合报告；保留各店独立状态与旧资源承诺。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。

---

### L05｜经营复盘、技能升级与自治准入评测

**优先级/当前状态：** P2 / PLANNED_BLOCKED。执行授权=false。

**修改目标：** 复用T1 proposal和历史案例，将经营经验经验证与批准升级；未来自治按可靠性、预算与接管证据逐级申请。

**Files（均在隔离执行工作区内，禁止直接改运行根）：**

- scripts/writeback-t1.mjs
- docs/WRITEBACK_RULE_2026-11-10.md
- dist/src/ceo-outcome-review.js（拟新增）
- scripts/eval-ceo-business.mjs（拟新增）

**Interfaces：** proposeSkillRevision({reviews,caseEvidence,knowledgeVersion})->KnowledgeProposal{diff,risks,evalPlan,autoApply:false}。

**依赖：** J05, E1, L02。消费本轮已批准版本；禁止按最新文件名猜权威。

**实施/核验步骤：**

- [ ] 在新隔离工作区按本卡验收条款先写失败测试或只读核验用例；保留RED证据
- [ ] 最小复用或修补本卡列出的模块；不得越界改动生产与其他工作树
- [ ] 运行本卡专项与实际调用链回归；记录命令、退出码、diff、未覆盖项
- [ ] 由非实现者核对证据并提交Human；不自行宣告业务达成或放行下一阶段

**验收用例与通过标准：**

- [ ] L05-AC01：T1已有批准范围保留；T2/T3及自动落盘未批不开放，不能顺带改策略/生产代码
- [ ] L05-AC02：成功/失败案例可回放，专业评价含独立人工抽样且与基线对比；建立学习闭环：发现知识缺口→通过授权来源研究→标明来源/时效/冲突→形成候选知识或方法→独立案例回放及旧案例回归→按既有批准机制发布版本→观察效果并可撤回；持久学习体现为有版本知识/案例/SOP/规划策略，不等于模型自动训练或自改生产代码；重复错误率、预测校准、计划兑现、人工纠偏负担和单位成本与旧版对照，未知保持待验证
- [ ] L05-AC03：模型升级按准确率/成本/延迟/稳定性与数据去向审批；自主循环上限、停止与接管未验收则不放行无人值守

**未来检查命令：** 本卡以列明的契约/文档或已有专项入口验收；执行者先冻结实际命令与依赖闭包，未确认前不得直接运行项目全量npm test。 这些命令本轮未运行，不代表当前成绩。

**审批/停止：** 仅规划；先完成G01目标与范围审阅，再按独立开发包授权实施。

**风险：** 把单次成功固化为制度，Agent修改评测或权限制造自我进化。

**回滚：** 撤销新知识/模型版本并恢复上一核准版；保留原案例/失败/批准记录。

**责任：** 开发：Work/Codex按派工；独立复核：非实现者；业务与放行：Human指定负责人。

**工期：** 未承诺日历工期；依赖闭合后由执行者估算并记录。


## 5. 阶段验收证据格式

每次交付至少包含 taskId、sourceHead/manifest、输入及版本、原始命令、exitCode、AC逐项PASS/FAIL/NOT_RUN/BLOCKED、实际覆盖/未覆盖、diff、产物/回执SHA、生产副作用边界、独立复核、Human验收记录。失败不降级通过，修改必须产生新批次；已有测试不因换名字重复计数。

经营数值复算、专业诊断评审、执行链可靠性、真实经营效果、正式放行五类分别记账。历史已完成卡可复用证据但必须做增量影响判断，不重跑无关全项目失败以扩大范围。

## 6. 本轮验收与后续入口

- 本轮完成标准：目标稿可审、34任务可追溯、依赖无环、引用现有卡存在、保留46历史卡、所有新任务未授权实施、看板与JSON/计划一致；修改范围只含5文档文件。
- 本轮没有产品测试成绩；只做文档/结构/脚本语法/渲染核验，不触发采集、Workflow或服务。
- Human先审G01目标稿并修订G03/G04；然后授权具体隔离开发包，不自动进入实现。
- 准入后执行者采用已授权方式实施；未指定方式时由Human再选择当前会话执行或独立任务执行，不能凭计划自行创建执行会话。

## 7. 来源索引

- [CEO agent/CEO_Agent_V1.0_Baseline_Audit_20261105.md](<F:/yikuaborder-deploy/CEO agent/CEO_Agent_V1.0_Baseline_Audit_20261105.md>)
- [docs/OPC_OS_OPERATING_CHARTER_v1.0.md](<F:/yikuaborder-deploy/docs/OPC_OS_OPERATING_CHARTER_v1.0.md>)
- [docs/TARGET_DECISION_2026-11-10.md](<F:/yikuaborder-deploy/docs/TARGET_DECISION_2026-11-10.md>)
- [docs/DEV_PLAN_2026-11-10.md](<F:/yikuaborder-deploy/docs/DEV_PLAN_2026-11-10.md>)
- [docs/OPS_DATA_ASSET_2026-11-10.md](<F:/yikuaborder-deploy/docs/OPS_DATA_ASSET_2026-11-10.md>)
- [docs/PLM_PURCHASE_LOGIC_SPEC_2026-11-10.md](<F:/yikuaborder-deploy/docs/PLM_PURCHASE_LOGIC_SPEC_2026-11-10.md>)

S08附录：F:/yikuaborder-audit-packages/ceo-g1-m01m02-isolated-20261108-f4075f5c/s08/G1_ACCEPTANCE_ADDENDUM.md。结构化任务权威（本轮新增G–L）：[docs/CEO_SYSTEM_DEVELOPMENT_BACKLOG_2026-11-11.json](<F:/yikuaborder-deploy/docs/CEO_SYSTEM_DEVELOPMENT_BACKLOG_2026-11-11.json>)；工程视图：[docs/dev-board.html](<F:/yikuaborder-deploy/docs/dev-board.html>)。

## 文件来源自检勘误

本轮文档核验发现3项主目录路径尚不存在：ceo-workspace CLI、principal schema、ceo-vnext-core prompt。旧工作树路径也已不适合作现存来源；本稿改为引用S08封存脚本、G1隔离契约，以及G2-A历史实现报告。它们在卡片中标为拟新增/迁入，I04源码须由G02进一步定位并冻结，不把报告当现存源码。来源SHA见source-reference-pins.json，验收标准未降低。

## 2026-11-11执行增量：G02/H01隔离开发

用户已要求按看板继续开发。本次授权作为隔离开发依据，未把目标文档争议自动裁决或授予生产接线权限。G02/H01进行中，其他卡状态不变。H01内部写入口初步候选50/50专项及相关回归通过，但ready/公开db、逐操作批准、HTTP/CLI兼容及main缺Schema仍阻塞完整验收。不得以此标H01完成。

工作区及报告：F:/yikuaborder-audit-packages/ceo-h01-dev-20261111/CEO_H01_Isolated_Development_Report.md。后续先封闭存储初始化/底层句柄，再接操作级授权与隔离宿主回归。


## 2026-11-11执行增量：H01存储边界续开发

沿用原隔离工作区，存储子项完成候选验证：ready显式受信初始化、读方法不建库/表、私有SQLite连接、私有内部事务/事件/草稿委派，以及序列化/entry getter/撤销窗口关闭。最终10文件230/230通过，57项新增存储专项；独立静态复核通过，未独立动态复跑。未连接读保守拒绝WAL与恢复侧文件，不宣称生产WAL快照可用。

H01保持PARTIAL_NOT_ACCEPTED和productionReadiness=false；逐操作批准、HTTP/CLI迁移、S08逐项映射与main缺Schema发布闭包尚待完成。G02及其余卡片状态不变。报告：F:/yikuaborder-audit-packages/ceo-h01-dev-20261111/CEO_H01_Storage_Boundary_Report.md。
