# UI 1.0 增量发布准备

当前仅隔离工程候选，**未切换现役服务，不具备上线通过记录**。自动回归已通过（新增201/201、受影响旧功能53/53）；200%缩放、可比交互性能及完整人工验收、正式来源接线和真实业务仍为发布门禁。此前原目录测试有本地产物写入，须阅读 evidence/root-test-side-effects.md 的更正与未决元数据记录。

## 可检查的入口

- 隔离公司工作区：`http://127.0.0.1:3181/company-ui.html`。
- 合成采购验收：`http://127.0.0.1:3181/ui-pilot-preview.html`，页面重载重置，仅内存、零真实平台写。
- 实际来源三视角：`http://127.0.0.1:3181/ui-workspace-preview.html`，GET-only。
- 现役开发看板：`http://localhost:3000/ui-development-board.html`，任务源为 `docs/UI_REFACTOR_BACKLOG_V1.json`。

## 发布包边界

`node scripts/build-ui-release-manifest.mjs` 产生静态文件hash、现役主文件修改前hash与依赖。正式候选只包含本轮 UI 新文件、`public/app.js` 和 `public/index.html` 的窄增量；dist/src、运行数据、凭据、源目录旧dirty变更、合成pilot与预览服务器均不进入发布包。禁止整体合并/覆盖当前工作树。

`node scripts/verify-ui-release.mjs` 仅读隔离HTTP资源及现役文件hash。它核对资源可加载与源目录是否仍匹配修改前pin，不复制、不重启、不发布。此检查通过仍不解除 manifest 中业务与回归门禁。

## 有效授权和门禁全部满足后的步骤

1. 确认原服务/静态资源所有者、有效后端契约和当前目标环境；保留具体工程与业务授权，不把看板状态当批准。
2. 再读当前 app.js/index.html，逐文件核对baseSha256。若不符，先对新变化做增量重放与回归，不覆盖他人成果。
3. 备份这两份现役文件，记录hash、环境、时间与操作者。只增量添加manifest中的静态资源。
4. 先以 `/company-ui.html` 或 `/?ui=v1` 启用；默认旧入口不变。核对同事项身份、原业务入口、三视角、版本/来源缺失降级；未知结果只读原操作，不补发。
5. 用户按真实采购草稿及另一业务人工路径签收，独立证据和经营观察分别登记。没有真实记录时保持待验收。
6. 完成实际回执后才填写 `release-receipt.json` 的环境、版本、文件hash和操作人；当前文件明确 NOT_DEPLOYED。

## 回退与隔离演练

关闭新入口回到原工作台；默认未加 `ui=v1` 时继续原布局。若已发布，只有当前app.js/index.html hash仍等于本次target，才可用本次验证过的备份恢复。若不符，保留现场并增量处理，不回滚他人更新。

不递归删除目录，不重置数据/配置/调度。新增静态资源可以保留为未引用文件；只有确认无其他调用者后再单独清理。UI回退不撤销外部采购、刊登或财务效果，后者沿原业务回执和补偿流程处理。

隔离演练：运行 manifest 构建/资源检查/新UI与旧回归；确认默认legacy分支和所有原panel存在；合成样板验证未知结果不重复创建。旧Listing三失败已由测试隔离和夹具契约修复解除，未修改运行时校验。其他发布门禁仍然保留。

## 检查命令

```powershell
node scripts/build-ui-source-catalogue.mjs --check
node scripts/verify-ui-regression.mjs
npm run test:reliability
node scripts/build-ui-release-manifest.mjs
node scripts/verify-ui-release.mjs
node scripts/build-ui-refactor-board.mjs --check
```

当前项目无build脚本；不声称运行不存在的构建命令。自动化检查不能替代真实业务、200%缩放或尚无基线的交互性能验收。
