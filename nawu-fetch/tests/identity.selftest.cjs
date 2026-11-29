// EXEC-IDENTITY-001 静态自测（不依赖浏览器）
// 用法：node tests/identity.selftest.cjs
// 覆盖：ShopID/channelId 解析、UNKNOWN 降级、期望值不符判 N、伴随 JSON、xlsx meta 表写入。
const path = require('path');
const fs = require('fs');
const os = require('os');
const idlib = require('../lib/identity.cjs');

let pass = 0;
let fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' :: ' + JSON.stringify(extra) : '')); }
}

// 1) 正常：纳物一店
const a = idlib.parseIdentity({
  href: 'https://csp.aliexpress.com/m_apps/aechoice-Sales-statistics/sub-sales-aeChoice?channelId=2358891',
  title: '销量统计',
  shopNameRaw: 'Shop1105227604 Store',
  shopIdRaw: 'Shop1105227604',
  statDateRaw: '更新时间 2026-11-28 07:46:11 PST',
  envId: '400370',
  port: '61430',
  selenium: 'http://127.0.0.1:61430',
  expectedShopId: idlib.resolveExpectedShopId('400370'),
  source: 'test',
});
ok('A1 shopId', a.shopId === 'Shop1105227604', a);
ok('A2 channelId', a.channelId === '2358891');
ok('A3 identity_ok=Y', a.identity_ok === 'Y');
ok('A4 missing empty', a.missing.length === 0, a.missing);
ok('A5 statDate captured', /更新时间/.test(a.statDate), a.statDate);

// 2) 读不到：全部 UNKNOWN，但仍返回对象（不抛错）
const b = idlib.parseIdentity({ href: 'about:blank', title: '' });
ok('B1 shopId UNKNOWN', b.shopId === 'UNKNOWN');
ok('B2 channelId UNKNOWN', b.channelId === 'UNKNOWN');
ok('B3 identity_ok UNKNOWN', b.identity_ok === 'UNKNOWN');
ok('B4 missing 列出缺项', b.missing.indexOf('shopId') >= 0 && b.missing.indexOf('channelId') >= 0, b.missing);

// 3) 店铺不符：期望 400370 应为 Shop1105227604，实际读到别的店 -> N（第一步只记录，不中止）
const c = idlib.parseIdentity({
  href: 'https://csp.aliexpress.com/m_apps/sycm/HomeNew?channelId=204819',
  shopNameRaw: 'Shop9999999999 Store',
  shopIdRaw: 'Shop9999999999',
  envId: '400370',
  port: '1',
  expectedShopId: idlib.resolveExpectedShopId('400370'),
});
ok('C1 identity_ok=N', c.identity_ok === 'N', c);
ok('C2 channelId 取自 URL', c.channelId === '204819');

// 4) 伴随 JSON + xlsx「元信息」表（EXEC-IDENTITY-002：统一表名，不再用 meta）
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'exec-id-'));
const XLSX = require('xlsx');
const xlsxPath = path.join(tmp, 'sales-latest.xlsx');
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ 商品ID: '100', 供货价: 1.5 }]), 'data');
XLSX.writeFile(wb, xlsxPath);

const side = idlib.writeSidecar(xlsxPath, a);
ok('D1 sidecar 写出', !!side && fs.existsSync(side), side);
const sideObj = JSON.parse(fs.readFileSync(side, 'utf8'));
ok('D2 sidecar 含 shopId', sideObj.shopId === 'Shop1105227604');

const metaOk = idlib.addMetaSheet(xlsxPath, a);
ok('D3 元信息写表', metaOk === true);
const wb2 = XLSX.readFile(xlsxPath);
ok('D4 元信息表存在', wb2.SheetNames.indexOf(idlib.META_SHEET_NAME) >= 0, wb2.SheetNames);
const metaRows = XLSX.utils.sheet_to_json(wb2.Sheets[idlib.META_SHEET_NAME], { header: 1 });
const flat = JSON.stringify(metaRows);
ok('D5 元信息含 ShopID', flat.indexOf('Shop1105227604') >= 0);
ok('D6 元信息含 statDate', flat.indexOf('statDate') >= 0);
ok('D7 主表未丢', wb2.SheetNames.indexOf('data') >= 0);

// 4b) EXEC-IDENTITY-002 收口：合并式写入保留原表已有行，且不产生第二张 meta 表
(function () {
  const p2 = path.join(tmp, 'merge.xlsx');
  const wb0 = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb0, XLSX.utils.aoa_to_sheet([['项目', '值'], ['来源页面', 'https://example']]), idlib.META_SHEET_NAME);
  XLSX.utils.book_append_sheet(wb0, XLSX.utils.json_to_sheet([{ 商品ID: '1' }]), 'data');
  XLSX.writeFile(wb0, p2);
  ok('D8 合并写入成功', idlib.addMetaSheet(p2, a) === true);
  const wbM = XLSX.readFile(p2);
  const flatM = JSON.stringify(XLSX.utils.sheet_to_json(wbM.Sheets[idlib.META_SHEET_NAME], { header: 1 }));
  ok('D9 合并保留原有行', flatM.indexOf('来源页面') >= 0);
  ok('D10 合并写入身份行', flatM.indexOf('Shop1105227604') >= 0);
  ok('D11 不产生 meta 表', wbM.SheetNames.indexOf('meta') === -1, wbM.SheetNames);
})();

// 4c) statDate 区间合成（商品分析页只有开始/结束日期）
ok('G1 composeStatDate 合成', idlib.composeStatDate('2026-11-21', '2026-11-27') === '2026-11-21 ~ 2026-11-27 PST');
ok('G2 缺一端返回 null', idlib.composeStatDate('2026-11-21', '') === null);

// 5) 重复写元信息不累积（且不产生第二张同名表）
idlib.addMetaSheet(xlsxPath, a);
const wb3 = XLSX.readFile(xlsxPath);
ok('E1 元信息只有一张', wb3.SheetNames.filter((s) => s === idlib.META_SHEET_NAME).length === 1);

// 6) 无期望值时：读到即 Y，不猜
const d = idlib.parseIdentity({ href: 'https://x/?channelId=2690629', shopIdRaw: 'Shop1234567890', shopNameRaw: 'S', envId: '461693', port: '2' });
ok('F1 无期望值 identity_ok=Y', d.identity_ok === 'Y', d);
ok('F2 expectedShopId=UNKNOWN', d.expectedShopId === 'UNKNOWN');

console.log('\nRESULT pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
