# WorkBuddy 接续交接：首店400370 CEO 1.0

交接原因：用户明确要求“交接工作我让workbuddy继续工作”。Codex停止功能开发，本次仅整理交接。本文描述工程状态，不增加授权；授权以用户原文及当前决定为准。

## 1. 目标、授权与验收

已批准范围：**首店400370完整经营管理闭环＋采购草稿受控执行**。落地后的日常入口应呈现可信经营事实、最多三项重点、目标差距、月周日计划、同源任务/审批/时间线、执行证据和复盘；首条执行链是库存核对→建议→用户批准完整草稿内容→店小秘创建采购草稿→独立回读核验。

- 用户授权相关开发、测试、独立审查、本地Git、必要合并，以及满足验收条件后的部署、服务管理和回滚。范围内自主推进，不重复索取这些授权。
- 用户为业务验收人。真实业务写仍逐次在产品内批准；开发授权不等于某笔采购批准。正式下单、付款、未列明平台写不开放。
- 模型及第三方调用预算：**人民币50元/北京时间自然日**；沿用已允许数据渠道，不新增订阅/充值。不把开发预算当采购经营预算。
- 新正式任务、审批、事件权威已由用户明确批准：`F:/yikuaborder-deploy/data/ceo/ceo-management.sqlite`。旧库找不到，历史保持 `MISSING_NOT_MIGRATED`，不导入测试库，不以 `ops.db` 替代。
- 多店、PLM、全面无人值守不属于1.0。L05仅知识候选/回归的适用部分。
- 真实完整经营周、真实采购草稿闭环、用户业务验收尚未完成。**1.0未交付，未部署。**

授权与冻结定义（主目录和候选均有）：

1. `docs/CEO_V1_AUTHORIZATION_2026-11-11.json`
2. `docs/CEO_V1_ACCEPTANCE_SPEC_2026-11-11.md`
3. `docs/CEO_V1_RESOURCE_DESIGNATION_2026-11-11.json`
4. `docs/superpowers/plans/2026-11-11-ceo-v1-delivery.md`

```mermaid
flowchart LR
 A[已批准目标与资源] --> B[核对真实事实和口径]
 B --> C[诊断重点与月周日计划]
 C --> D[同源任务和逐次业务审批]
 D --> E[受控创建采购草稿]
 E --> F[独立回读核验]
 F --> G[真实周复盘及用户验收]
 G --> B
```

## 2. 接手目录与Git状态

| 用途 | 路径/状态 |
|---|---|
| 主目录/开发看板 | `F:/yikuaborder-deploy`，`docs/dev-board.html`；交接检查HEAD `5cb0db8` |
| **本次候选代码** | **`F:/yikuaborder-audit-packages/ceo-h01-dev-20261111`** |
| 候选分支 | `feature/ceo-v1-400370` |
| 已提交候选基线 | `061af08`，父提交 `5cb0db8` |
| 后续工作 | **仍为未提交修改＋未跟踪文件＋被ignore的恢复脚本**，不是只取061af08就够了 |
| 旧运行目录 | `F:/yikuaborder-run`；此前检查HEAD `40a46a3`，缺少候选CEO工作区；交接未重新核实其当前状态 |
| Node/npm | `F:/软件/node.exe`、`F:/软件/npm.cmd` |
| 测试临时数据根 | `F:/yikuaborder-audit-packages/ceo-v1-test-data-20261111`，位于代码根之外 |

本交接附候选增量包、逐文件SHA-256、tracked diff及两目录Git状态，见 `v1-evidence/handoff-workbuddy-20261111/`。不包含登录凭据、node_modules、测试SQLite库或整个业务数据目录。

主目录在交接检查时还有 `dist/src/config.js`、`dist/src/server.js`、`public/app.js`、`public/index.html`、`public/styles.css`、routine相关新文件，以及原有 `nawu-fetch`/看板/开发计划修改。**这些不是本轮候选代码变更，来源与当前意图未审查，必须保留并在合并时逐项对照。不要覆盖主目录、reset、clean或整体复制工作树。** 看板的1.0授权信息已更新，但细卡进度文字尚未跟上以下最新测试，不应据卡片旧文字重做工作。

## 3. 已有实现，接着用

### 3.1 存储、真实身份与HTTP迁移

- `dist/src/ceo-draft-workspace.js`：任务/草稿共享模块私有WeakMap状态；无公开数据库连接或SQL执行器。读缺库不建库；显式ready先鉴权。私有事务、事件、finalizer关闭公开方法覆盖旁路；晚期输入变更、撤销、到期在提交前复查并回滚。
- `dist/src/ceo-task-workspace.js`：兼容re-export，不恢复成第二套实现。
- `dist/src/ceo-governance.js`：可信宿主显式授予逐操作、逐店、逐资源、到期授权；真实issuer发行身份；伪造对象拒绝。默认legacy/shadow权限没有被扩成业务执行。Cookie每次重验撤销与身份到期。
- `dist/src/ceo-task-http.js`：必须与工作区共用governance；草稿传真实actor；未绑定默认只读/未配置，GET不补库。生产管理绑定可用，尚无采购执行API。
- 恢复CLI：`scripts/ceo-task-loop.mjs`、`ceo-workspace.mjs`、`ceo-draft-plan.mjs`、`ceo-read-brief.mjs`；前两者迁移issuer，旧入口写仍限定synthetic回归。**它们和新脚本 `scripts/ceo-management.mjs` 被当前gitignore忽略，提交时必须明确检查并单独 `git add -f`，不能漏交付。**
- Schema恢复：decision schema已在061af08；新恢复 `schemas/ceo-cockpit-projection.schema.json` 来自61fd2ad，来源哈希见 `v1-evidence/additional-source-recovery.json`。

### 3.2 正式管理宿主候选

- `ceo-management-binding.js`：opaque私有发行绑定；核对真实release manifest、PRODUCTION_READINESS记录、指定库/店/数据根；每次请求及写前/提交前复查，拒绝synthetic marker及指定记录变化。绑定只读，不初始化库。
- `ceo-management-host.js`：内部角色有限授权、独占实例租约、显式初始化、随机端口测试、健康、暂停/恢复/停止。启动失败不释放他人租约；停止只关闭自身服务/连接/租约，不按端口杀进程。
- `scripts/ceo-management.mjs`：正式入口要求新plain Node进程，拒绝execArgv/NODE_OPTIONS和非真实脚本入口；先校验manifest，再动态加载host。运行代码根/清单/依赖闭包/Schema/策略绑定；验证器和治理分别保留加载时Schema/策略哈希，覆盖缓存旧版本的问题。
- 代码根与数据根必须分离，source projectRoot/data须为指定dataRoot；目标配置/指标字典必须与release一致。不要放松分根验证去修测试。
- `GET /healthz` 的ready只表示当前管理服务条件；保留 `externalExecution:false`、`productionReadiness:false`。**不是1.0验收通过。**
- 说明：`docs/CEO_V1_MANAGEMENT_HOST.md`。目前没有正式凭据bootstrap/ACL验收、部署切换、备份恢复/回滚演练，也未初始化批准的正式SQLite库（交接检查仍不存在）。

### 3.3 目标已同步，别再问500的口径

- 候选 `config/ceo-store-400370.json` 为goal version3：2026年12月，Asia/Shanghai，`sales.qty.total`、含货通、**日均500件**，PRIMARY；利润12000CNY为CONSTRAINT，成本口径仍PENDING。人力300分钟/日，60分钟应急，正常240分钟。
- `docs/ceo-goal-history/store-400370-goal-v2.json` 保留200件旧版本；旧计划不改写。
- `docs/TARGET_DECISION_2026-11-10.md` 追加§10纠正原§7/8残留的500单/750件/待裁决；12月31天目标为15,500件。利润不能由销量达成推定。
- `ceo-decision-contract.js` 已消费DAILY_AVERAGE：支持性的目标评估要求整个目标期间，不能拿一天达500冒充日均目标完成；月内可保持PENDING_OBSERVATION。
- `.gitattributes` 增加目标决定原文字节及ceo脚本固定，避免CRLF改变指纹。配置内decisionSource SHA必须随合法文档变更重算。
- **主目录配置尚未同步**，不能因此错误重问用户目标；应在安全集成中同步候选变化。

### 3.4 费用门禁候选（尚未接正式host）

- 同一工作区私有SQLite中的 `ceo_paid_calls`：BEGIN IMMEDIATE检查预算并预留；上限50,000,000微元CNY/北京时间日；未决预留跨日保留、跨连接/重启共享，不因重复请求增加可调用额度。
- 日期仅来自governance的宿主可信时钟；操作输入不能选择记账日期。同operation参数变化拒绝；核销绑定actor＋reservationId，不允许重写金额/usageHash。
- `ceo-budgeted-model.js`：只允许现有DeepSeek HTTPS目标，拒绝redirect；单次正文不能改model/tools/费率/日期。先持久预留再dispatch，无自动重试；超时/缺usage保留额度；provider模型/token契约变化先持久封禁并保留预留；预留后紧邻fetch再次检查报价期限。
- 供应商usage按**峰值缓存未命中费率计算的费用上界**记账，不等于供应商实际账单。ledger只覆盖本产品调用，不声称计量其他应用/人工/整个账号费用。
- 现有私有配置仍写旧deepseek-chat；官方已记录旧名停用安排。候选新适配使用同供应商deepseek-flash，**没有修改主目录秘书模型配置或其私有文件**。
- 报价 `config/ceo-model-budget.v1.json` 于2026-11-11T03:57:32Z核对，**2026-11-12T03:57:32Z到期即拒绝新dispatch**；继任者使用前按官方价重新核实，不改日期假装核过。当前2/8 CNY每百万输入/输出tokens；预留输入上界2^21＋最大输出4096，thinking disabled，无付费search/fetch/tools。
- `runtimeActivation:NOT_CONNECTED`，正式host角色尚无cost授权接线，也未提供收费分析入口。**本任务未发起真实收费模型调用，不代表整个账号费用为0。** 必须完成接线、真实预算覆盖及验收后才称运行硬上限完成。

## 4. 实际测试与独立审查

日志均在候选 `v1-evidence/`；每个label有 `.log` 和 `-command.json`。不同批次有重叠，**不能把计数相加**。

| label | 实际结果 | 覆盖/时点 |
|---|---|---|
| `ceo-management-phase-final` | 547/547 | 当时全部ceo-*.test.js；在费用账本/模型适配新增之前，不能称最后代码的全CEO重跑 |
| `paid-call-boundaries-reviewed` | 42/42 | 最新费用/模型、management-host、trusted-task-host四文件；含旧库只读不迁移、显式迁移保留任务、模型无usage漂移封禁、预留期间报价到期 |
| `goal-aggregation-green` | 77/77 | 日均目标契约、日计划、批准目标 |
| `management-launcher-green` | 11/11 | 真实隔离子进程launcher、健康、拒绝预加载及模块缓存顺序反例 |
| `full-npm-management-host` | 720总/696通过/24失败 | 当时全量，早于最后费用/目标追加；没有宣称最新HEAD全量通过 |
| `full-npm-post-integration` | 707总/683通过/24失败 | 前一集成全量 |
| `non-ceo-baseline-tests` | 49总/25通过/24失败 | 061af08只读归档基线，六个未修改的非CEO测试文件 |

`baseline-failure-comparison.json` 机器比较上述两次全量的24个leaf失败名与基线完全一致。全项目测试依然失败，不删除测试、不把既有失败改成通过。原始707/666/41失败、修复前RED、超时等日志仍保留，不隐藏失败。

独立审查由非实现agent只读完成，未动态复跑：存储边界、真实issuer/绑定、marker在await期间漂移、宿主缓存旧Schema/策略、费用日期移动、provider漂移先核销、最终报价过期等发现均已按定点反例修复并复核关闭。独立复核不等于业务/生产验收。接续如再改这些边界，应重新做相应独立审查。

建议继任者先运行（候选cwd，Python已可用）：

```powershell
python v1-evidence/run-tests.py wb-paid-recheck dist/test/ceo-budgeted-model.test.js dist/test/ceo-cost-ledger.test.js dist/test/ceo-management-host.test.js dist/test/ceo-trusted-task-host.test.js
python v1-evidence/run-tests.py wb-goal-recheck dist/test/ceo-approved-goal.test.js dist/test/ceo-decision-contract.test.js dist/test/ceo-daily-plan.test.js
python v1-evidence/run-full-suite.py wb-full-recheck
git diff --check
```

全量harness使用白名单环境、PORT=0/HOST=127.0.0.1、concurrency=2、日志流式落盘及仅本次拥有的进程树超时终止。不要直接用继承生产环境的命令/旧watchdog测试。普通 `run-tests.py` 超时清理没有全量harness同等进程树保障，长跑或怀疑挂起时应先完善它，而非盲跑。

## 5. 真实只读采集与采购状态

本轮复用现有已批准首店只读collector，dry-run/keep-open，生产文件写被Node permission model限制。日志：`v1-evidence/readonly-source-20261111.log`、对应command.json；完整报告：

`output/ceo-g2b3/ceo-op-de1c04d6-148a-49f4-acf4-e3ab320bd8fa/report.json`

批次 `aeb-20261111T040332-47acbd`，完成2026-11-11T04:03:44.995Z，technical validation PASS、errors空；但整体仍 **UNAPPROVED / formalContextStatus NOT_ELIGIBLE**，没有升级成正式事实或经营任务。

- 观察到平台字段todaySalesNum=129、recent7dSalesNum=850、recent30dSalesNum=2881；这些是各自平台窗口的支付件数，不是北京时间同一自然日期/目标完成证据。
- inventory.actual/occupied/transit均FIELD_MISS，不能当0或据此生成采购量。金额期间、流量/转化窗口、PST UTC offset仍未核准；不把平台净额当经营净利润。
- 原生首店环境已打开且曾确认Choice首页；当前UI未复核。用户按Esc停止了CUA，最后未读取到店小秘窗口；不声称已核实草稿创建表单。
- 现有采购workflow主要是建议/文件/事件哈希＋Human门禁；店小秘完整草稿save、独立draftId＋SKU明细回读适配仍未实现。旧采集整单摘要 `hasSkuLevel:false` 不足防重复核验。
- 采购当前应按**开发/DATA_AUDIT**接续，不假称TODAY_RUN计算已放行。正式采购使用纳物C7 `multi-warehouse-v1 / rules3.0.0 / contract2.0`，规则与实现按已安装技能核对。G0–G8串行、完整母行/同截点/原始来源、G5重复采购核查、逐仓需求和在途时效必须通过；不能用旧generic补货公式、旧建议量、样本库存绕过C7。
- 未保存真实采购草稿，未下单、未付款。用户没有批准任何具体草稿内容。

## 6. 已知事件，必须保留

曾有全量测试使用陈旧watchdog测试，在候选启动了监视默认3000的watchdog。已按当时可验证的PID/父进程/路径停止该测试进程；候选log只有健康/一次探针失败，无kill/server-start记录。原主服务后来code1退出并由原监督器重启，**因果未建立**；当时/api/status恢复200。已有hidden-data-loop rename错误，根因未追完。

证据：`v1-evidence/full-suite-watchdog-incident.json`、`test-watchdog-stopped.json`。首轮全量timeout原始完整stdout未保存，不能补造测试总数。新的watchdog测试复制原字节到唯一临时根＋随机健康端口，拒绝3000/3173，只清理自己持有的child；main watchdog未改。**交接中的PID仅为历史证据，不可拿来直接kill当前进程（可能复用）。**

新host测试首轮曾因测试清理顺序先删数据再关host而失败/残留临时监听；已验证并停止当时拥有的测试进程树，修为统一先stop再删除根；后续11/11通过。正式端口未参与该次测试。

## 7. 下一步，按顺序推进

1. 在现有候选上复核diff、上述定向测试，再完整重跑最新CEO及全量；检查ignored脚本、Schema和干净检出发布闭包。不要重做已关闭的H01攻击路径。
2. 将本阶段review结论/证据与S08逐条映射，安全提交本地候选；在保留主目录独立修改的前提下必要合并。不要只cherry-pick061af08后误以为包含后续开发。
3. 接续G03/I：可信来源/期间/覆盖/新鲜度与专业知识、可复算经营诊断；现 `loadCeoOperatingContext` 仍把历史记录隔离为observations、facts=[]，`loadCeoOperatingBrief`仍要求旧版历史manifest。不要靠删门禁给它们造绿；完成当前事实接入和专业案例。
4. 接续J/H05/K01/K02：月周日可执行计划、240分钟正常容量、同源会话/驾驶舱/Taskboard/时间线、依赖/阻塞/复盘；能力注册只声明真实可用部分。
5. 接续K03–K06/L03：当前C7输入与G5明细补齐、真实店小秘草稿适配/独立回读、产品内完整内容批准/撤销/有效期/同ID重放/未知结果恢复；先做可审查内容，再找用户批准本笔业务。
6. 费用适配和可信host接线、报价更新、凭据ACL、备份恢复与回滚演练、服务所有权/在途核查；条件齐备后按已授权部署，不再重复问一般开发/合并权限。
7. 真实完整经营周与真实草稿闭环，独立验证，用户最终业务验收。软件通过、真实运行通过和经营效果分开记录。

非阻塞Backlog：24项既有非CEO测试失败；原hidden-data-loop rename问题及旧watchdog所有权策略；多店/PLM/全面无人值守保持范围外。发现超范围决定集中交用户，范围内继续自主完成。

## 8. 可直接粘贴给WorkBuddy

> 请接续首店400370 CEO1.0开发。先读 `F:/yikuaborder-deploy/docs/WORKBUDDY_CEO_V1_HANDOFF_2026-11-11.md`，再检查候选 `F:/yikuaborder-audit-packages/ceo-h01-dev-20261111` 的未提交/未跟踪/ignored脚本和v1-evidence；沿用已批准范围与50CNY/日预算，保护主目录其他修改。不是从061af08重新开始，也不是立即部署。继续完成事实→专业诊断→月周日计划→任务审批→真实采购草稿受控执行/回读→真实周验收；真实业务逐次审批，未列明资金/平台写不开放。按交接中的实际测试和独立审查接续，不能将1.0标为已交付。
