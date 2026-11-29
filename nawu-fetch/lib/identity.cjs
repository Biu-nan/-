// 店铺身份记录层 · EXEC-IDENTITY-001 第一步 / EXEC-IDENTITY-002 收口
//
// 目的：让每份采集产出能自证「这数据来自哪个店铺」，解决 07:45 / 11:10 快照无法自证的问题。
//
// 铁律（第一步）：**只记录，绝不中止采集**。
//   - 任何一项读不到 -> 写 'UNKNOWN'，并把字段名记进 missing[]
//   - 采集流程照常跑完，不改文件名规则、不改列、不动业务逻辑
//   - 第二步（ShopID 不匹配则中止）不在本文件内实现，须等 CEO 另批
//
// EXEC-IDENTITY-002 收口两点：
//   1) 元信息表统一为「元信息」（META_SHEET_NAME）。原先另一份产出里已存在「元信息」表，
//      若再写一张 meta 会造成双表并存、下游不知读哪张。现在一律写/并入「元信息」，不新增 meta。
//      合并式写入：保留原有行，只替换同名 key，重复调用不累积。
//   2) statDate 增加「日期区间」来源：页面若有 开始日期/结束日期 输入，取其值组成
//      「开始 ~ 结束 PST」；仍读不到则保持 UNKNOWN，绝不用本机采集日期冒充。
//
// 不写任何密钥；不点任何业务按钮。本模块只读页面文本 + 写伴随 JSON / 元信息表。

const fs = require('fs');
const path = require('path');

const UNKNOWN = 'UNKNOWN';

// 元信息工作表名称（EXEC-IDENTITY-002：统一为「元信息」，不再另建 meta 表）
const META_SHEET_NAME = '元信息';

// 已知环境的「应当是哪个店」预期值。仅用于把 identity_ok 判成 Y/N；
// 未登记的环境不猜，identity_ok 按 shopId 是否读到给 Y/UNKNOWN。
const EXPECTED_SHOP_ID_BY_ENV = {
  '400370': 'Shop1105227604', // 纳物-箱包全托1店
};

function resolveExpectedShopId(envId) {
  return EXPECTED_SHOP_ID_BY_ENV[String(envId || '')] || null;
}

// 从任意文本里取 ShopID（形如 Shop1105227604）
function pickShopId(text) {
  const m = String(text || '').match(/Shop\s*\d{6,}/);
  return m ? m[0].replace(/\s+/g, '') : null;
}

// 从 URL 取 channelId
function pickChannelId(url) {
  const m = String(url || '').match(/[?&#]channelId=(\d+)/);
  return m ? m[1] : null;
}

// 纯函数：把页面筛选器的「开始日期 / 结束日期」组成统计区间文本。
// 任一缺失返回 null（调用方回落到原 statDate 文本或 UNKNOWN），绝不拿采集当天日期顶替。
function composeStatDate(startRaw, endRaw) {
  const s = String(startRaw || '').trim();
  const e = String(endRaw || '').trim();
  if (!s || !e) return null;
  return s + ' ~ ' + e + ' PST';
}

// 纯函数：可单元测试。输入原始读取值，输出规范化的身份对象。
function parseIdentity(input) {
  const i = input || {};
  const missing = [];

  const shopId = (() => {
    const raw = String(i.shopIdRaw || '');
    const m = raw.match(/Shop\s*\d{6,}/);
    return m ? m[0].replace(/\s+/g, '') : UNKNOWN;
  })();
  if (shopId === UNKNOWN) missing.push('shopId');

  const shopNameRaw = String(i.shopNameRaw || '').trim();
  const shopName = shopNameRaw || (shopId !== UNKNOWN ? shopId : UNKNOWN);
  if (!shopNameRaw) missing.push('shopName');

  const channelId = pickChannelId(i.href) || (i.channelId ? String(i.channelId) : null) || UNKNOWN;
  if (channelId === UNKNOWN) missing.push('channelId');

  const envId = i.envId ? String(i.envId) : UNKNOWN;
  if (envId === UNKNOWN) missing.push('envId');

  const port = i.port ? String(i.port) : UNKNOWN;
  if (port === UNKNOWN) missing.push('port');

  const statDate = String(i.statDateRaw || '').trim() || UNKNOWN;
  if (statDate === UNKNOWN) missing.push('statDate');

  const expected = i.expectedShopId ? String(i.expectedShopId) : null;  let identityOk;
  if (shopId === UNKNOWN) identityOk = 'UNKNOWN';
  else if (expected) identityOk = shopId === expected ? 'Y' : 'N';
  else identityOk = 'Y';

  return {
    shopName,
    shopId,
    channelId,
    envId,
    port,
    selenium: i.selenium || UNKNOWN,
    localTime: new Date().toISOString(),
    statDate,
    identity_ok: identityOk,
    expectedShopId: expected || UNKNOWN,
    missing,
    url: i.href || UNKNOWN,
    title: i.title || UNKNOWN,
    source: i.source || UNKNOWN,
  };
}

// 从已打开的 playwright page 上读取原始字段（只读 innerText / title / url）
async function readRawFromPage(page) {
  return page.evaluate(() => {
    const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const body = document.body ? document.body.innerText : '';
    const m = body.match(/Shop\s*\d{6,}/);
    let shopName = null;
    const el = document.querySelector('[class*="shop-item-name"], [class*="shopName"], [class*="shop-name"]');
    if (el && clean(el.innerText)) shopName = clean(el.innerText);
    if (!shopName) {
      const line = body.split('\n').map((s) => s.trim()).find((s) => /Shop\s*\d{6,}/.test(s));
      if (line) shopName = clean(line);
    }
    const stat = body.match(/(更新时间|统计日期|统计时间|数据日期|统计周期)[^\n]{0,60}/);
    // 统计区间：筛选器里的「开始日期 / 结束日期」输入（商品分析页只有这两个，没有「更新时间」）
    const inputs = Array.from(document.querySelectorAll('input'));
    const valByPh = (kw) => {
      const el = inputs.find((i) => String(i.placeholder || '').indexOf(kw) >= 0);
      return el ? String(el.value || '').trim() : '';
    };
    const dateStart = valByPh('开始日期');
    const dateEnd = valByPh('结束日期');
    return {
      href: location.href,
      title: document.title,
      shopNameRaw: shopName,
      shopIdRaw: m ? m[0] : null,
      statDateRaw: stat ? clean(stat[0]) : null,
      statDateStartRaw: dateStart || null,
      statDateEndRaw: dateEnd || null,
      bodyHead: clean(body).slice(0, 200),
    };
  });
}

// 组合读取：任何异常都吞掉并返回 UNKNOWN 身份，绝不抛出（第一步不中止采集）
async function captureFromPage(page, opts) {
  const o = opts || {};
  let raw = { href: UNKNOWN, title: UNKNOWN, shopNameRaw: null, shopIdRaw: null, statDateRaw: null };
  try {
    raw = await readRawFromPage(page);
  } catch (e) {
    raw = { href: UNKNOWN, title: UNKNOWN, shopNameRaw: null, shopIdRaw: null, statDateRaw: null, err: e.message };
  }
  return parseIdentity({
    href: raw.href,
    title: raw.title,
    shopNameRaw: raw.shopNameRaw,
    shopIdRaw: raw.shopIdRaw,
    // 优先「更新时间/统计日期」文本；没有则用筛选器的开始/结束日期组成区间；都没有 -> UNKNOWN
    statDateRaw: raw.statDateRaw || composeStatDate(raw.statDateStartRaw, raw.statDateEndRaw),
    channelId: o.channelId,
    envId: o.envId,
    port: o.port,
    selenium: o.selenium,
    expectedShopId: o.expectedShopId || resolveExpectedShopId(o.envId),
    source: o.source || 'page',
  });
}

// 伴随文件：<base>.identity.json（与导出文件同名）
function sidecarPathFor(filePath) {
  return filePath.replace(/\.(xlsx|xls|csv|json)$/i, '') + '.identity.json';
}

function writeSidecar(filePath, identity) {
  try {
    const p = sidecarPathFor(filePath);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(identity, null, 2));
    return p;
  } catch (e) {
    return null;
  }
}

// 元信息表写入（店铺名/ShopID/channelId/env/端口/采集时点/statDate/identity_ok）
// EXEC-IDENTITY-002：统一写「元信息」表，不再建 meta 表。
//   合并式：保留原有行（如「来源页面 / 页面标题 / 统计口径 / 抓取时点」等），只替换同名 key；
//   重复调用不累积。失败只返回 false，不影响主表。可用 opts.sheetName 覆盖（默认「元信息」）。
function addMetaSheet(xlsxPath, identity, opts) {
  try {
    const XLSX = require('xlsx');
    const sheetName = (opts && opts.sheetName) || META_SHEET_NAME;
    const wb = XLSX.readFile(xlsxPath);
    const identityRows = [
      ['shopName', identity.shopName],
      ['shopId', identity.shopId],
      ['channelId', identity.channelId],
      ['envId', identity.envId],
      ['port', identity.port],
      ['selenium', identity.selenium],
      ['collectedAt', identity.localTime],
      ['statDate', identity.statDate],
      ['identity_ok', identity.identity_ok],
      ['expectedShopId', identity.expectedShopId],
      ['missing', (identity.missing || []).join(',') || '-'],
      ['sourceUrl', identity.url],
      ['title', identity.title],
    ];
    let existing = [];
    if (wb.SheetNames.indexOf(sheetName) >= 0) {
      existing = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, blankrows: false });
    }
    const identityKeys = identityRows.map((r) => String(r[0]));
    const kept = existing.filter((r) => r && r.length && identityKeys.indexOf(String(r[0])) === -1);
    // 已有表若没有表头，补一行；不覆盖原表头
    const merged = (kept.length ? kept : [['项目', '值']]).concat(identityRows);
    // 删除同名表必须三处一起清（Sheets / SheetNames / Workbook.Sheets），
    // 只 delete wb.Sheets 会让 book_append_sheet 抛 "Worksheet with name |X| already exists!"
    if (wb.SheetNames.indexOf(sheetName) >= 0) {
      wb.SheetNames = wb.SheetNames.filter((n) => n !== sheetName);
      delete wb.Sheets[sheetName];
      if (wb.Workbook && Array.isArray(wb.Workbook.Sheets)) {
        wb.Workbook.Sheets = wb.Workbook.Sheets.filter((s) => s && s.name !== sheetName);
      }
    }
    const ws = XLSX.utils.aoa_to_sheet(merged);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    const tmp = xlsxPath + '.meta.tmp';
    XLSX.writeFile(wb, tmp, { bookType: 'xlsx' }); // 显式 bookType：.tmp 后缀无法自动推断格式
    fs.renameSync(tmp, xlsxPath);
    return true;
  } catch (e) {
    return false;
  }
}

// 一句话日志（供采集器打印，便于事后核对）
function describe(identity) {
  return `identity_ok=${identity.identity_ok} shopId=${identity.shopId} channelId=${identity.channelId} env=${identity.envId} port=${identity.port} statDate=${identity.statDate}` + (identity.missing && identity.missing.length ? ` missing=${identity.missing.join(',')}` : '');
}

module.exports = {
  UNKNOWN,
  META_SHEET_NAME,
  EXPECTED_SHOP_ID_BY_ENV,
  resolveExpectedShopId,
  pickShopId,
  pickChannelId,
  composeStatDate,
  parseIdentity,
  readRawFromPage,
  captureFromPage,
  sidecarPathFor,
  writeSidecar,
  addMetaSheet,
  describe,
};
