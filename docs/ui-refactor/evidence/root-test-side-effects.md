# 原目录基线复测本地产物写入更正

原因：上轮以原目录复现3项 Listing 失败时，FakeAi替身没有阻止真实服务向本地OUTPUT_DIR写文件；未先隔离cwd和USER_DATA_DIR。此疏漏由本轮执行者造成，先前“现役数据未变”的整体表述不准确。

已核对影响：2026-11-13 09:27:33（Asia/Shanghai）写入原目录 `当前产品/output/03_SEO_KEYWORDS.md`（13字节）、`04_LISTING_CONTENT.md`（1字节）和 `当前产品/progress-manifest.json`（542字节）。两份文本与11月10日留存测试产物逐字节一致，未发现文本内容丢失。manifest的测试产物时间/条目元数据有变化，未捕获本次复测前精确副本，因此不能宣称已精确恢复，也未用其他商品/旧样本猜测覆盖。

三文件、摘要和原测试均已在本计划隔离目录的 `root-test-side-effects/` 保全，公开审计记录见 `root-test-side-effect-audit.json`。这不是部署或真实平台业务提交；未修改现役app/index或重启现役服务。

处置：在确认原测试文件与HEAD一致、没有其他未提交改动后，只修复原目录及隔离目录的 `dist/test/automation-service-listing.test.js`。测试在导入配置前使用唯一临时cwd和USER_DATA_DIR，输出/清理均校验绝对路径；同步更新过时替身契约，增加短文本和无绑定回复反例。总11项通过。回归运行器也使用独立临时USER_DATA_DIR。测试前后核对上述3文件哈希，均未再变化。

剩余待确认：manifest执行前精确元数据的恢复依据；当前保留原件及审计副本，不做推测性还原。发布门禁材料明确列出此项，不能用测试通过掩盖该记录。
