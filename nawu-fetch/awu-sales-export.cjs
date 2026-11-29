#!/usr/bin/env node
// 销量统计导出（每日流水线薄封装）
//
// 作用：开店铺环境 → 调用 CEO 工作区已有的确定性脚本 tools/sales_export_once.cjs（连 CDP、点「导出/导出列表信息」、
//       轮询平台导出任务、下载 xlsx）→ 把结果复制为固定名 sales-latest.xlsx，供下游按名取最新。
//
// 为什么需要它：销量统计（生意参谋·销售管理）是动销判断的唯一来源，此前靠人工导出，流水线里没有。
// 本脚本只做编排，不内联页面上复杂逻辑。
//
// 只读铁律：只点「导出 / 导出列表信息 / 下载」这类报表动作；不点报名、投放、改价、下架、提交。
//
// 失败安全：由 awu-send-to-chatgpt.cjs 以「软失败」方式调用——失败只记警告，不影响原有上传与发送。
//           失败时删除旧 sales-latest.xlsx，避免旧文件被当成今天的数据。
//
// 用法：node awu-sales-export.cjs [storeId]
// 退出码：0 成功；1 失败；2 依赖脚本缺失
//
// 回滚：删除本文件；并从 awu-send-to-chatgpt.cjs 移除对它的 runSoftStep 调用（或用 .bak 备份恢复）。

delete process.env.http_proxy; delete process.env.HTTP_PROXY;
delete process.env.https_proxy; delete process.env.HTTPS_PROXY;
process.env.NO_PROXY = '*';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { WenmaiApi } = require('./lib/wenmai-api.cjs');

const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const WS = 'F:\\CEO-Operations\\00-Nawu-Store';
const EXPORT_SCRIPT = path.join(WS, 'tools', 'sales_export_once.cjs');
const RUNS_DIR = path.join(WS, 'runs');
const OUT_XLSX = path.join(CFG.outputDir || 'F:\\yikuaborder-deploy\\纳物采购最新数据', 'sales-latest.xlsx');
const STORE_ID = process.argv[2] || '400370';
const TIMEOUT_MS = 300000;

function rmStale() {
  try { if (fs.existsSync(OUT_XLSX)) { fs.rmSync(OUT_XLSX); console.log('[销量导出] 已移除旧 sales-latest.xlsx'); } } catch (e) {}
}

function newestReport(afterMs) {
  let best = null;
  for (const f of fs.readdirSync(RUNS_DIR)) {
    if (!/^sales-export-once-.*\.json$/.test(f)) continue;
    const p = path.join(RUNS_DIR, f);
    const st = fs.statSync(p);
    if (st.mtimeMs < afterMs - 5000) continue;
    if (!best || st.mtimeMs > best.mtimeMs) best = { path: p, mtimeMs: st.mtimeMs };
  }
  return best;
}

(async () => {
  rmStale();

  if (!fs.existsSync(EXPORT_SCRIPT)) {
    console.error('[销量导出] 缺少导出脚本：' + EXPORT_SCRIPT);
    process.exit(2);
  }

  const api = new WenmaiApi(CFG.wenmaiApi, CFG.apiMinIntervalMs);
  const all = await api.listAllStores();
  const store = (all.envs || []).find((s) => String(s.id) === String(STORE_ID));
  if (!store) throw new Error('店铺未找到: ' + STORE_ID);

  let port = null;
  let opened = false;
  try {
    const env = await api.openEnv(store.id, 'default');
    port = env.cdpPort;
    opened = true;
    if (!port) throw new Error('openEnv 未返回 cdpPort');
    console.log('[销量导出] 店铺 ' + store.id + ':' + store.name + ' CDP 端口 ' + port);

    const startedAt = Date.now();
    // sales_export_once.cjs 依赖 playwright-core，而它装在 F:\yikuaborder-deploy\node_modules；
    // 该脚本位于 CEO 工作区，Node 按脚本目录向上查找找不到，必须用 NODE_PATH 指过去（昨晚手工导出即如此）。
    const childEnv = Object.assign({}, process.env, {
      NODE_PATH: path.join('F:\\yikuaborder-deploy', 'node_modules'),
    });
    execFileSync(process.execPath, [EXPORT_SCRIPT, String(STORE_ID), String(port)], {
      cwd: WS,
      env: childEnv,
      stdio: 'inherit',
      timeout: TIMEOUT_MS,
    });

    const rep = newestReport(startedAt);
    if (!rep) throw new Error('未找到本次导出的报告文件（runs/sales-export-once-*.json）');
    const report = JSON.parse(fs.readFileSync(rep.path, 'utf8'));
    if (report.error) throw new Error('导出脚本报错: ' + report.error);
    const src = report.file && report.file.path;
    if (!src || !fs.existsSync(src)) throw new Error('报告未给出可用的下载文件');

    fs.copyFileSync(src, OUT_XLSX);
    const bytes = fs.statSync(OUT_XLSX).size;
    if (!bytes) throw new Error('复制后文件为 0 字节');
    console.log('[销量导出] 已生成 ' + OUT_XLSX + '（' + bytes + ' 字节，来源 ' + src + '）');

    // EXEC-IDENTITY-001 第一步：记录店铺身份（只记录，失败绝不中止采集）
    try {
      const idlib = require('./lib/identity.cjs');
      const channelId = (CFG.channelIdMap || {})[String(store.id)] || null;
      const idUrl = 'https://csp.aliexpress.com/m_apps/aechoice-Sales-statistics/sub-sales-aeChoice' + (channelId ? '?channelId=' + channelId : '');
      const { chromium } = require('playwright-core');
      const br = await chromium.connectOverCDP('http://127.0.0.1:' + port);
      const ictx = br.contexts()[0];
      const ipage = await ictx.newPage();
      let identity;
      try {
        await ipage.goto(idUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await ipage.waitForTimeout(6000);
        identity = await idlib.captureFromPage(ipage, {
          channelId,
          envId: store.id,
          port,
          selenium: env.selenium,
          source: 'sales-latest.xlsx',
        });
      } finally {
        try { await ipage.close(); } catch (e) {}
      }
      const side = idlib.writeSidecar(OUT_XLSX, identity);
      const metaOk = idlib.addMetaSheet(OUT_XLSX, identity);
      console.log('[销量导出] ' + idlib.describe(identity) + ' sidecar=' + (side ? 'ok' : 'FAILED') + ' metaSheet=' + metaOk);
    } catch (e) {
      console.log('[销量导出] 身份记录失败（不影响采集）：' + String((e && e.message) || e).split('\n')[0]);
    }
    process.exitCode = 0;
  } catch (e) {
    rmStale();
    console.error('[销量导出] 失败：' + ((e && e.message) || String(e)).split('\n')[0]);
    process.exitCode = 1;
  } finally {
    if (opened) { try { await api.closeEnv(store.id); console.log('[销量导出] 已关闭店铺实例'); } catch (e) {} }
  }
})().catch((e) => {
  rmStale();
  console.error('[销量导出] 启动失败：' + ((e && e.message) || String(e)).split('\n')[0]);
  process.exitCode = 1;
});
