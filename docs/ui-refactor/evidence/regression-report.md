# UI33 联合验收结果

结论：自动回归已通过；整套发布验收仍未通过。未切换现役服务。此前原目录基线复测发生本地产物写入，详见下方更正，不能概括为“现役数据未变”。

|检查|实际结果|证据|
|---|---|---|
|新增 UI 专项|201/201，exit0|UI33-new-ui.txt / UI33-regression.json|
|受影响旧 UI 及业务服务|53/53，exit0|UI33-legacy.txt|
|Listing 测试修复|11/11；原目录安全复测11/11；未改运行时逻辑|UI33-listing-fixtures-green.txt / UI33-source-repaired-isolated.txt|
|原可靠性检查|45/45，exit0|UI33-reliability.txt|
|静态资源及hash|43/43 HTTP200、hash一致；原 app/index 无源冲突|release-dry-run.json|
|隔离安装/回退|临时目录还原原hash；并行改动拒绝覆盖|release-dry-run.json.rehearsal|
|业务总览响应式|320/736/1024宽，clientWidth=scrollWidth|UI33-responsive.json及截图|
|返回/刷新/焦点|实际 routine 事项返回后保留同一来源身份与标题焦点|UI33-return-same-work.jpg|
|提交后切视角|合成提交仍待核验，批准/拒绝/撤销/提交禁用|UI-review-no-repeat.jpg及专项回归|
|200% 原生缩放|未验证：IAB快捷键未生效；Chrome窗口绑定连续失败|UI33-zoom-attempt.json|
|合成数据压力|100/1000/5000条，7轮；身份/末项选择通过；仅CPU和测试DOM|UI33-projection-performance.json|
|可比交互性能及真实大列表|未完成；测试DOM不含样式/布局/绘制/网络，不能替代浏览器验收|待补|
|屏幕阅读器/对比/完整旧模式人工流程|未完成；不以自动回归替代|待补|
|真实业务、正式来源接线|未签收；CEO :3173不可达，缺正式写/控制来源|business-acceptance.md / UI33-live-source-check.json|

原三项 Listing 失败的根因是测试替身与当前契约不一致：缺 `generatedImageLastSrc()`、附件回执和 JPG 文件落盘；文本夹具低于既有长度阈值；旧恢复夹具缺已确认用户提示绑定。仅修正测试，并补“短文本不得完成”“未绑定回复不得复用”反例，未降低生产校验。旧失败日志作为历史证据保留，不能再当当前阻塞。

**本地写入更正：**上轮原目录复测缺隔离，写了“当前产品”的两份文本与 manifest。两份文本与11月10日已有测试产物哈希相同；manifest测试元数据不同，缺执行前精确副本，未猜测还原。已保全现场，修复测试隔离，并验证安全复测后3文件哈希不再变化。详见 `root-test-side-effects.md`、`root-test-side-effect-audit.json` 和 `UI33-data-isolation-verification.json`。原目录仅另修一份测试文件；现役应用文件、服务和外部平台未切换。

独立评审4个Important已按反例RED→GREEN修复，专项40/40。Minor CONFIRMED投影保留Backlog。真实5,000条浏览器尚未验收，合成驾驶舱约60,635节点，按实际规模决定分页方案。

可复验命令：`node scripts/verify-ui-regression.mjs`、`node scripts/measure-ui-projections.mjs`、`npm run test:reliability`、`node scripts/build-ui-source-catalogue.mjs --check`、`node scripts/build-ui-release-manifest.mjs`、`node scripts/verify-ui-release.mjs`。项目无build脚本，未声称构建通过。

最新续执行：来源超时/同主机身份和驾驶舱分页12例新增回归已通过；5,000条合成浏览器中位1179.9→31.8ms，最慢3842.7→69.2ms；100项硬风险保留，分页后事项身份正确。详细覆盖/限制见 UI33-source-loading-and-performance.md。正式来源根因与下一依赖见 UI-source-authority-audit.json；不是只需恢复旧端口。

公司首页追加实际对比检查：70个文字样本最低5.57；侧栏Tab焦点原2.68，局部样式修复后对侧栏10.90/选中按钮7.05，仍3px宽和3px偏移。见UI33-focus-contrast.md。其余页面/屏幕阅读器完整验收未被替代。
