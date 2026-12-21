#!/usr/bin/env node
// 采购单 SKU 明细（待到货）：只读取「已下单未到货清单」，供采购助手做重复下单检查。
//
// 背景：既有每日发送链路只采集 库存 / 仓库清单 / 商品管理 / 出入记录，从不采集采购订单，
// 采购表因此看不到「这个 SKU 已经买过了」。本步骤补上这一块。
//
// 用法：
//   node awu-po-sku-pending.cjs              正常执行：取数 → 生成 xlsx
//   node awu-po-sku-pending.cjs --dry       只跑取数并打印统计，不写 xlsx
//
// 只读铁律：仅打开待到货页并展开「货品详情」读取，不点导出/保存/付款/入库/提交。
//
// 失败安全：本脚本由 awu-send-to-chatgpt.cjs 以「软失败」方式调用——失败只记警告，
// 不影响原有采集与上传。退出码：0=成功生成，1=取数/写表失败，3=待到货 0 单无法确认。
// 任何非 0 退出都会移除旧清单（除非 --dry），避免过期文件被上传或触发上游新鲜度门禁。
//
// 回滚：删除本文件，并把 awu-send-to-chatgpt.cjs.bak-20261127 恢复为 awu-send-to-chatgpt.cjs、
//       chatgpt-config.json.bak-20261127 恢复为 chatgpt-config.json 即可回到原链路。

delete process.env.http_proxy; delete process.env.HTTP_PROXY;
delete process.env.https_proxy; delete process.env.HTTPS_PROXY;
process.env.NO_PROXY = '*';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const out = require('./lib/output.cjs');

const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'chatgpt-config.json'), 'utf8'));
const TARGET_URL = 'https://www.dianxiaomi.com/web/purchasing/order/waitArrival';
const PROBE_PS1 = path.join(__dirname, 'lib', 'po-sku-cdp-probe.ps1');
const EXPR_FILE = path.join(__dirname, 'lib', 'po-sku-page-expression.js');
const OUT_PREFIX = 'dxm-purchaseOrders-pending-latest';
const dry = process.argv.slice(2).includes('--dry');

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const workDir = path.join(CFG.outputDir, 'logs');
fs.mkdirSync(workDir, { recursive: true });
const rawJson = path.join(workDir, `po-sku-raw-${stamp}.json`);
const XLSX_PATH = path.join(CFG.outputDir, OUT_PREFIX + '.xlsx');

// 本次没成功时，必须移除旧清单：
// 否则 (a) 旧清单会被当成今天的数据上传，(b) 旧 mtime 还会触发上游新鲜度门禁，拖停整条流水线。
function clearStale(reason) {
  try {
    if (fs.existsSync(XLSX_PATH)) {
      fs.unlinkSync(XLSX_PATH);
      console.warn('[采购单SKU明细] 已移除旧清单（' + reason + '），避免把过期文件当成今天数据：' + XLSX_PATH);
    }
  } catch (e) {
    console.warn('[采购单SKU明细] 移除旧清单失败：' + (e && e.message ? e.message : String(e)));
  }
}

function run() {
  const ps = process.env.SystemRoot
    ? path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    : 'powershell.exe';
  execFileSync(ps, [
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', PROBE_PS1,
    '-Url', TARGET_URL,
    '-ExpressionFile', EXPR_FILE,
    '-OutFile', rawJson,
    '-WaitSeconds', '12',
  ], { stdio: 'inherit', timeout: 240000 });
}

function buildRows(payload) {
  const orders = (payload && payload.orders) || [];
  const rows = [];
  for (const o of orders) {
    for (const s of (o.skus || [])) {
      rows.push({
        '采购单号': o.po || '',
        '创建时间': o.createdAt || '',
        '整单状态': o.status || '',
        '整单采购数量': o.orderedQty == null ? '' : o.orderedQty,
        'SKU编码': String(s.code || '').replace(/\s+/g, ''),   // 去空格便于与库存/ERP 连接
        'SKU编码原样': s.codeRaw || s.code || '',
        '规格': s.variant || '',
        '内部ID': s.innerId || '',
        '已收数量': s.received == null ? '' : s.received,
        '订购数量': s.ordered == null ? '' : s.ordered,
        '未到货数量': (s.ordered == null || s.received == null) ? '' : (s.ordered - s.received),
        '单价': s.price || '',
      });
    }
  }
  return { rows, orders };
}

try {
  run();
  if (!fs.existsSync(rawJson)) throw new Error('探测脚本未产生输出文件: ' + rawJson);
  const rawText = fs.readFileSync(rawJson, 'utf8').replace(/^\uFEFF/, ''); // Windows PowerShell 写出的 UTF-8 带 BOM，必须先剥掉
  const raw = JSON.parse(rawText);
  // cdp 探测脚本把页面返回值包在 page 下；这里兼容「包装」与「裸返回」两种形状。
  const page = (raw && raw.page) ? raw.page : raw;
  const topError = (raw && raw.error) || (page && page.error) || null;
  if (topError) throw new Error('页面取数报错: ' + topError);

  const { rows, orders } = buildRows(page);
  const checks = (page && page.checks) || {};
  const mismatch = (checks.qtyMismatch || []);
  const codes = new Set(rows.map((r) => r['SKU编码']).filter(Boolean));

  console.log(`[采购单SKU明细] 订单 ${orders.length} 单，SKU 行 ${rows.length}，不同编码 ${codes.size}`);
  if (mismatch.length) console.warn('[采购单SKU明细] 警告：以下单的 SKU 订购量合计与整单不一致：' + mismatch.join(', '));

  if (orders.length === 0) {
    // 0 单可能是「确实没有待到货」，也可能是页面没加载出来 —— 两者不可区分时不得当成「没有在途」。
    console.warn('[采购单SKU明细] 警告：待到货页 0 单，无法区分「确实无待到货」与「页面未加载」，本次不产出清单');
    clearStale('0 单无法确认');
    process.exit(3);
  }

  if (dry) {
    console.log('[采购单SKU明细] --dry：未写 xlsx');
    process.exit(0);
  }

  out.writeXlsx(XLSX_PATH, rows, '已下单未到货');
  console.log('[采购单SKU明细] 已生成：' + XLSX_PATH + '（' + rows.length + ' 行）');
  process.exit(0);
} catch (e) {
  console.error('[采购单SKU明细] 失败：' + (e && e.message ? e.message : String(e)));
  clearStale('本次失败');
  process.exit(1);
}
