(async () => {
  const t = (e) => ((e && e.innerText) || '').replace(/\s+/g, ' ').trim();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fire = (el, type) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window, button: 0 }));
  const skuLineCount = () => {
    const tab = document.querySelector('.vxe-table');
    const txt = tab ? tab.innerText : '';
    return (txt.match(/x\s*\d+\s*\/\s*\d+/g) || []).length;
  };

  const out = {
    url: location.href,
    capturedAt: new Date().toISOString(),
    strategy: 'dedupe PO list from rows, click span(货品详情) once per PO with verify-by-sku-line-count, then parse .vxe-table innerText with a line state machine',
    headers: [],
    pagination: null,
    poList: [],
    expandResults: [],
    orders: [],
    checks: {},
    error: null
  };

  const headRow = document.querySelector('.vxe-table .vxe-header--row');
  if (headRow) out.headers = Array.from(headRow.children).map(t).filter(Boolean);

  const body = document.body.innerText || '';
  const mTotal = body.match(/共\s*([\d,]+)\s*条/);
  out.pagination = {
    totalText: mTotal ? mTotal[1] : null,
    domRows: document.querySelectorAll('.vxe-body--row').length,
    pageText: (body.match(/待到货\s*(\d+)/) || [])[1] || null
  };

  const poSet = [];
  for (const r of Array.from(document.querySelectorAll('.vxe-body--row'))) {
    const m = t(r).match(/PO[0-9A-Z]{6,}/);
    if (m && poSet.indexOf(m[0]) < 0) poSet.push(m[0]);
  }
  out.poList = poSet;

  // 定位：含「货品详情」的可见行（与含 PO 号的行是 DOM 中分开的两段，不能按行内 PO 匹配）
  const detailRows = Array.from(document.querySelectorAll('.vxe-body--row')).filter((r) => /货品详情/.test(t(r)));
  out.detailRowCount = detailRows.length;

  let idx = 0;
  for (const r of detailRows) {
    idx++;
    const before = skuLineCount();
    const span = Array.from(r.querySelectorAll('span')).find((s) => /^货品详情$/.test(t(s)))
      || Array.from(r.querySelectorAll('span')).find((s) => /货品详情/.test(t(s)));
    if (!span) { out.expandResults.push({ i: idx, clicked: false, reason: 'span not found' }); continue; }
    ['mousedown', 'mouseup', 'click'].forEach((ev) => fire(span, ev));
    await sleep(1100);
    const after = skuLineCount();
    out.expandResults.push({ i: idx, clicked: true, expanded: after > before, skuLinesBefore: before, skuLinesAfter: after });
  }

  await sleep(800);

  const table = document.querySelector('.vxe-table');
  const lines = (table ? table.innerText : '').split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);

  const orders = [];
  let cur = null;
  for (const ln of lines) {
    if (/^PO[0-9A-Z]{6,}$/.test(ln)) {
      cur = { po: ln, kinds: null, orderedQty: null, createdAt: null, status: null, received: null, ordered: null, skus: [], _lines: [] };
      orders.push(cur);
      continue;
    }
    if (cur) cur._lines.push(ln);
  }

  for (const o of orders) {
    const L = o._lines || [];
    delete o._lines;
    o.kinds = (L.map((x) => (x.match(/^商品种类：\s*(\d+)$/) || [])[1]).find(Boolean)) || null;
    o.orderedQty = (L.map((x) => (x.match(/^采购数量：\s*(\d+)$/) || [])[1]).find(Boolean)) || null;
    o.createdAt = (L.map((x) => (x.match(/^创建：(.+)$/) || [])[1]).find(Boolean)) || null;
    const st = L.findIndex((x) => /^未到货$/.test(x));
    if (st >= 0 && L[st + 1]) {
      const m = L[st + 1].match(/^\[\s*(\d+)\s*\/\s*(\d+)\s*\]$/);
      if (m) { o.received = Number(m[1]); o.ordered = Number(m[2]); o.status = '未到货'; }
    }
    const plausible = (s) => !!s && /[A-Za-z]/.test(s) && !/[\u4e00-\u9fa5]/.test(s)
      && !/^(来源|1688|速卖通|其它|添加|货品详情|商品种类|采购数量)$/.test(s);
    for (let j = 0; j < L.length; j++) {
      const q = L[j].match(/^x\s*(\d+)\s*\/\s*(\d+)$/);
      if (!q) continue;
      const cands = [L[j - 3], L[j - 4], L[j - 2], L[j - 5]];
      const code = cands.find(plausible) || L[j - 3] || null;
      o.skus.push({
        code: code,
        codeRaw: L[j - 3] || null,
        codeShifted: code !== (L[j - 3] || null),
        variant: L[j - 2] || null,
        innerId: L[j - 1] || null,
        received: Number(q[1]),
        ordered: Number(q[2]),
        price: L[j + 1] || null,
        context: L.slice(Math.max(0, j - 6), Math.min(L.length, j + 3))
      });
    }
    o.skuCount = o.skus.length;
    o.skuOrderedSum = o.skus.reduce((a, s) => a + (s.ordered || 0), 0);
    o.skuReceivedSum = o.skus.reduce((a, s) => a + (s.received || 0), 0);
    o.qtyConsistent = o.orderedQty != null && String(o.skuOrderedSum) === String(o.orderedQty);
    if (!o.qtyConsistent) o.rawFirstLines = L.slice(0, 30);
  }

  out.orders = orders;
  const withSku = orders.filter((o) => o.skuCount > 0);
  out.checks = {
    ordersParsed: orders.length,
    distinctPoInPage: poSet.length,
    ordersWithSkuDetail: withSku.length,
    ordersWithoutSkuDetail: orders.filter((o) => o.skuCount === 0).map((o) => o.po),
    qtyMismatch: orders.filter((o) => !o.qtyConsistent).map((o) => o.po),
    allHavePo: orders.every((o) => !!o.po),
    allHaveSkuCode: withSku.every((o) => o.skus.every((s) => !!s.code)),
    allHaveOrderedQty: withSku.every((o) => o.skus.every((s) => Number.isFinite(s.ordered))),
    allHaveReceived: withSku.every((o) => o.skus.every((s) => Number.isFinite(s.received))),
    skuLineTotal: skuLineCount()
  };
  return JSON.stringify(out);
})()
