// EXEC-IDENTITY-001 真实验证辅助：在真实店铺页面读取身份，并写进**临时副本**（不动 latest 产出）
// 用法：node tests/identity.live-check.cjs <cdpPort> [envId] [url]
// 只做：连 CDP → 开页 → 读 innerText 身份 → 写临时 xlsx 副本的 sidecar + meta 表 → 打印结果。
// 不点任何业务按钮、不改任何 latest 文件。
const path = require('path');
const fs = require('fs');
const os = require('os');
const idlib = require('../lib/identity.cjs');

const port = process.argv[2];
const envId = process.argv[3] || '400370';
const url = process.argv[4] || 'https://csp.aliexpress.com/m_apps/aechoice-Sales-statistics/sub-sales-aeChoice?channelId=2358891';

(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.connectOverCDP('http://127.0.0.1:' + port);
  const ctx = browser.contexts()[0];
  const page = await ctx.newPage();
  let identity;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(12000);
    identity = await idlib.captureFromPage(page, { envId, port, selenium: 'http://127.0.0.1:' + port, source: 'live-check' });
  } finally {
    try { await page.close(); } catch (e) {}
  }

  console.log('IDENTITY ' + JSON.stringify(identity, null, 2));

  // 用临时副本验证 sidecar + meta 表（绝不碰 latest）
  const src = 'F:\\yikuaborder-deploy\\纳物采购最新数据\\sales-latest.xlsx';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'exec-id-live-'));
  const copy = path.join(tmp, 'sales-latest.xlsx');
  let metaOk = null;
  let side = null;
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, copy);
    side = idlib.writeSidecar(copy, identity);
    metaOk = idlib.addMetaSheet(copy, identity);
    console.log('SIDECAR ' + side);
    console.log('META_SHEET ' + metaOk);
    const XLSX = require('xlsx');
    const wb = XLSX.readFile(copy);
    const rows = XLSX.utils.sheet_to_json(wb.Sheets['meta'], { header: 1 });
    console.log('META_ROWS ' + JSON.stringify(rows));
  } else {
    console.log('SKIP_COPY source missing: ' + src);
  }
  console.log('SUMMARY ' + idlib.describe(identity) + ' metaSheet=' + metaOk);
})().catch((e) => {
  console.error('LIVE_CHECK_FAIL ' + ((e && e.message) || e));
  process.exit(1);
});
