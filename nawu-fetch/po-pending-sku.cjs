#!/usr/bin/env node
// 采购单·SKU 级未到货明细（只读）
//
// 目的：补上「每天采购表不知道已经下单了什么」这个结构性缺口。
// 数据来源：店小秘「采购订单 → 待到货」页，行内展开「货品详情」后读取 SKU 级明细。
//          展开方式是行内展开（不是弹窗、不是跳转），由既有 JS 片段完成。
//
// 只读铁律：仅导航 + 展开行内明细 + 读取文本。不点导出/保存/付款/入库/提交，不改任何 ERP 数据。
//
// 用法：
//   node po-pending-sku.cjs               产出 nawu-po-pending-sku-latest.xlsx
//   node po-pending-sku.cjs --probe       只跑探测并把原始结构 JSON 落到 logs，不写 xlsx
//
// 依赖：本机已登录的店小秘 Chrome（CDP 9223）+ CEO 工具目录里的 cdp_probe.ps1 / probe_po_sku_full.js
// 可用环境变量 CEO_TOOLS_DIR 覆盖 CEO 工具目录。

delete process.env.http_proxy; delete process.env.HTTP_PROXY;
delete process.env.https_proxy; delete process.env.HTTPS_PROXY;
process.env.NO_PROXY = '*';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const out = require('./lib/output.cjs');

const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'chatgpt-config.json'), 'utf8'));
const OUT_DIR = CFG.outputDir;
const LOG_DIR = path.join(OUT_DIR, 'logs');
const CEO_TOOLS = process.env.CEO_TOOLS_DIR || 'F:/CEO-Operations/00-Nawu-Store/tools';
const PROBE_PS1 = path.join(CEO_TOOLS, 'cdp_probe.ps1');
const EXPR_JS = path.join(CEO_TOOLS, 'probe_po_sku_full.js');
const WAIT_ARRIVAL_URL = 'https://www.dianxiaomi.com/web/purchasing/order/waitArrival';
const XLSX_NAME = 'nawu-po-pending-sku-latest.xlsx';

const probeOnly = process.argv.includes('--probe');

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

function localNow() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}

function spaceInsensitive(code) {
  return code == null ? null : String(code).replace(/\s+/g, '');
}

function main() {
  const st = stamp();
  out.ensureDir(LOG_DIR);
  const rawJson = path.join(LOG_DIR, 'po-pending-sku-' + st + '-raw.json');

  for (const f of [PROBE_PS1, EXPR_JS]) {
    if (!fs.existsSync(f)) {
      console.error('[ERR ] 缺少依赖文件: ' + f);
      return 1;
    }
  }

  console.log('[STEP] 读取店小秘待到货页 SKU 明细 ...');
  try {
    execFileSync('pwsh', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', PROBE_PS1,
      '-Url', WAIT_ARRIVAL_URL,
      '-ExpressionFile', EXPR_JS,
      '-OutFile', rawJson,
      '-WaitSeconds', '10',
    ], {
      cwd: __dirname,
      stdio: 'inherit',
      env: { ...process.env, NO_PROXY: '*', http_proxy: '', HTTP_PROXY: '', https_proxy: '', HTTPS_PROXY: '' },
    });
  } catch (e) {
    console.error('[ERR ] 探测进程失败: ' + (e.message || String(e)).split('\n')[0]);
    return 1;
  }

  if (!fs.existsSync(rawJson)) {
    console.error('[ERR ] 未生成原始结果文件: ' + rawJson);
    return 1;
  }

  const raw = JSON.parse(fs.readFileSync(rawJson, 'utf8'));
  if (!raw.ok || !raw.page) {
    console.error('[ERR ] 探测未成功: ' + (raw.error || 'UNKNOWN'));
    return 1;
  }

  const page = raw.page;
  const orders = Array.isArray(page.orders) ? page.orders : [];
  const capturedAt = page.capturedAt || raw.probedAt || null;
  const exportTime = localNow();

  const rows = [];
  let ambiguous = 0;
  for (const o of orders) {
    for (const s of (o.skus || [])) {
      const rawCode = s.codeRaw != null ? s.codeRaw : s.code;
      const norm = spaceInsensitive(s.code);
      if (rawCode != null && norm != null && spaceInsensitive(rawCode) !== norm) ambiguous++;
      rows.push({
        '采购单号': o.po || '',
        'SKU编码_原始': rawCode == null ? '' : rawCode,
        'SKU编码_去空格': norm == null ? '' : norm,
        '规格': s.variant || '',
        '内部ID': s.innerId || '',
        '订购数量': s.ordered == null ? '' : s.ordered,
        '已收数量': s.received == null ? '' : s.received,
        '未到货数量': (s.ordered == null || s.received == null) ? '' : Math.max(0, s.ordered - s.received),
        '状态': o.status || '',
        '采购单创建时间': o.createdAt || '',
        '单价': s.price || '',
        '导出时间': exportTime,
        '数据时点': capturedAt || '',
      });
    }
  }

  const checks = page.checks || {};
  const summary = {
    generatedAt: exportTime,
    capturedAt,
    sourceUrl: WAIT_ARRIVAL_URL,
    channel: raw.channel || null,
    browser: raw.browser || null,
    ordersParsed: orders.length,
    skuLineCount: rows.length,
    distinctSkuCount: new Set(rows.map((r) => r['SKU编码_去空格']).filter(Boolean)).size,
    ambiguousCodeCount: ambiguous,
    qtyMismatch: checks.qtyMismatch || [],
    ordersWithoutSkuDetail: checks.ordersWithoutSkuDetail || [],
    rawFile: rawJson,
  };

  const summaryFile = path.join(LOG_DIR, 'po-pending-sku-' + st + '-summary.json');
  out.writeJson(summaryFile, summary);

  console.log('[INFO] 采购单 ' + orders.length + ' 张，SKU 行 ' + rows.length + ' 行，编码 '
    + summary.distinctSkuCount + ' 个，数量不一致 ' + summary.qtyMismatch.length + ' 张，无明细 '
    + summary.ordersWithoutSkuDetail.length + ' 张');
  if (summary.qtyMismatch.length) console.warn('[WARN] 数量不一致: ' + summary.qtyMismatch.join(','));
  if (summary.ordersWithoutSkuDetail.length) console.warn('[WARN] 未取到明细: ' + summary.ordersWithoutSkuDetail.join(','));

  if (probeOnly) {
    console.log('[probe] 只探测，不写 xlsx。原始: ' + rawJson);
    return 0;
  }

  const xlsxPath = path.join(OUT_DIR, XLSX_NAME);
  out.writeXlsx(xlsxPath, rows, 'PO待采购SKU');
  console.log('[OK  ] 已写出 ' + xlsxPath + '（' + rows.length + ' 行）');
  return 0;
}

process.exit(main());
