# UI34 隔离发布与回退准备

已生成 `release-manifest.json`：41个本轮静态文件/主文件增量，复用2个现有依赖；明确排除dist/src源叠加、业务数据、凭据、合成pilot和预览服务器。

`node scripts/verify-ui-release.mjs` 实际仅读隔离HTTP服务：43资源HTTP200、sha256匹配；现役app.js/index.html仍匹配原base pin，sourceConflicts=[]。

脚本在独立临时目录对app.js/index.html实际执行备份→安装候选→校验target hash→恢复备份→校验base hash；同时核对与target hash不符的并行改动拒绝覆盖。临时目录经绝对路径/前缀校验后清理，现役写文件数0。详细结果见 release-dry-run.json。

默认旧导航保留，`/company-ui.html`、`/?ui=v1`为渐进入口；原72个panel和32个旧菜单仍在，baseline audit只检查、不覆盖冻结基线。

这是准备与隔离演练，不是生产发布。UI33未闭合，正式来源与业务验收缺失，releaseReady=false；UI34保持待验收，UI35为NOT_DEPLOYED/NOT_RUN。未整体合并或覆盖根目录并行改动。

续执行更正：新增UI189/189、受影响旧功能53/53、可靠性45/45已通过；原三失败为测试夹具/隔离契约问题，未改运行时校验。发布/回退演练本身现役写0；此前原目录基线复测另有本地产物写入，不能将演练零写泛化到整个开发过程，详见root-test-side-effects.md。原manifest精确前态未恢复；UI33其余门禁和NOT_DEPLOYED/NOT_RUN保留。

最新续执行：新增来源读取模块后41个静态候选+2个复用依赖，43资源重新校验通过；UI201/201、旧功能53/53。合成压力页与ui-perf/entry.js不进入发布清单。
