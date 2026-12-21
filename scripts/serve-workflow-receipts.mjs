import express from 'express';
import { open, readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOperatingRhythm } from './ceo-operating-rhythm.mjs';
import { installWorkBuddyProbe } from './workbuddy-probe.mjs';
import { installDsBotCeoBridge } from './dsbot-ceo-bridge.mjs';
import { readCeoTaskEvidence } from './ceo-task-evidence.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const metrics = path.join(root, 'data', 'metrics');
const gallery = path.join(root, 'docs', 'ui-ux-design');
const port = 8770;
const logTailBytes = 256 * 1024;
const receiptSource = 'data/metrics/pipeline-cron.log';
const procurementSource = '纳物采购最新数据/logs';
const listingWorkspace = 'D:/ecom-translator';
const listingArchive = path.join(root, '已完成产品', 'A已填充到店小秘产品文件夹中');
const listingStages = [
  ['PRODUCT_FACTS', '01_PRODUCT_FACTS.md'],
  ['MARKET_RESEARCH_VOC', '02_MARKET_RESEARCH.md'],
  ['SEO_KEYWORDS', '03_SEO_KEYWORDS.md'],
  ['LISTING_CONTENT', '04_LISTING_CONTENT.md'],
];
const stores = ['400370', '416488', '461693'];
const steps = ['store-overview', 'sales-rank', 'ae-items', 'ae-metrics'];
const beijingDay = timestamp => new Date(Date.parse(timestamp) + 8 * 3600_000).toISOString().slice(0, 10);

function parseProcurementAttempt(entries, day) {
  const start = entries[0];
  const messages = entries.map(entry => entry.message);
  const files = messages.find(message => /^待上传 \d+ 个文件：/.test(message))
    ?.split('：')[1].split(' | ').sort() ?? [];
  const check = entries.filter(entry => entry.message.startsWith('发送校验：')).at(-1);
  const delta = check?.message.match(/^发送校验：\{"sentMessages":(\d+),"draftLen":-?\d+\}（基线 (\d+)，/);
  const observedMessages = delta ? Math.max(0, Number(delta[1]) - Number(delta[2])) : null;
  const completion = entries.find(entry => /^=== 发送完成（/.test(entry.message));
  const delivery = completion?.message.match(/^=== 发送完成（(\d+) 个附件，日期 (\d{4}-\d{2}-\d{2})，目标对话 (新开|沿用)）===$/);
  const freshness = messages.some(message => message === `新鲜度门禁通过：${files.length} 个文件均为今天(${day})数据`);
  const recordedFailure = entries.find(entry => /^(发送校验未通过|❌ 新鲜度门禁|没有任何可上传文件|FATAL)/.test(entry.message));
  let status = 'unverified';
  if (recordedFailure) status = 'failed';
  else if (delivery?.[2] === day && files.length > 0 && Number(delivery[1]) === files.length && observedMessages > 0) status = 'sent';
  return {
    startedAt: start.at, finishedAt: completion?.at ?? recordedFailure?.at ?? check?.at ?? null,
    mode: messages.some(message => message.startsWith('--no-fetch：')) ? 'reuse' : 'collect',
    status, observedMessages, attachments: delivery && files.length === Number(delivery[1]) ? files.length : null,
    freshness, files,
  };
}

export function parseProcurementReceipt(logs, day) {
  const lines = [...new Set(logs.flatMap(log => log.split(/\r?\n/)))];
  const entries = lines.flatMap(line => {
    const record = line.match(/^\[(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)\] \[[A-Z ]+\] (.*)$/);
    return record && Number.isFinite(Date.parse(record[1])) && beijingDay(record[1]) === day
      ? [{ at: record[1], message: record[2] }] : [];
  }).sort((left, right) => left.at.localeCompare(right.at));
  const collectionStart = entries.filter(entry => entry.message.startsWith('=== 纳物侧采集开始 ')).at(-1);
  const starts = entries.flatMap((entry, index) => entry.message.startsWith('=== 纳物采购·发送到 ChatGPT 开始 ') ? [index] : []);
  if (!collectionStart && !starts.length) return null;
  const attempts = starts.map((index, position) => parseProcurementAttempt(entries.slice(index, starts[position + 1]), day));
  const collectionAttempt = collectionStart && attempts.findLast(attempt =>
    attempt.mode === 'collect' && attempt.startedAt <= collectionStart.at &&
    (!attempt.finishedAt || attempt.finishedAt >= collectionStart.at));
  const currentAttempts = collectionStart
    ? attempts.filter(attempt => attempt === collectionAttempt || attempt.startedAt >= collectionStart.at)
    : attempts;

  const shopResults = new Map();
  const exports = new Map();
  let inventory = null;
  if (collectionStart) {
    for (const { at, message } of entries.filter(entry => entry.at >= collectionStart.at)) {
      const inventoryRow = message.match(/^\[(\d{6})\] .+ 采集成功：(\d+) 行/);
      if (inventoryRow) shopResults.set(inventoryRow[1], { store: inventoryRow[1], rows: Number(inventoryRow[2]), state: 'ok' });
      const failedShop = message.match(/^\[(\d{6})\] .+ 失败：(.*)/);
      if (failedShop) shopResults.set(failedShop[1], { store: failedShop[1], rows: null, state: /Sign in/.test(failedShop[2]) ? 'login' : 'failed' });
      const summary = message.match(/^合并汇总：.+；共 (\d+) 店，标准化 (\d+) 行/);
      if (summary) inventory = { stores: Number(summary[1]), rows: Number(summary[2]), at };
      const exportRow = message.match(/^落盘完成：dxm-(warehouseProduct|product|entryexit)-latest\.json .+；共 (\d+) 行$/);
      if (exportRow) exports.set(exportRow[1], { type: exportRow[1], rows: Number(exportRow[2]), at });
    }
  }

  return {
    day, collectionStartedAt: collectionStart?.at ?? null, inventory,
    shops: [...shopResults.values()].sort((left, right) => left.store.localeCompare(right.store)),
    exports: [...exports.values()],
    attempts: currentAttempts.map(({ files, ...attempt }) => ({
      ...attempt,
      sameFileNames: attempt.mode === 'reuse' && attempt.freshness && !!collectionAttempt?.files.length
        && files.length === collectionAttempt.files.length && files.every((name, index) => name === collectionAttempt.files[index]),
    })),
  };
}

async function readProcurementReceipt() {
  const dir = path.join(root, procurementSource);
  const dated = (await readdir(dir)).flatMap(name => {
    const match = name.match(/^(?:fetch|auto-run|run|resend(?:-newchat)?)-(\d{8})(?:-\d{4,6})?\.log$/);
    return match ? [{ name, date: match[1] }] : [];
  });
  const latest = dated.map(file => file.date).sort().at(-1);
  if (!latest) return null;
  const files = dated.filter(file => file.date === latest);
  const logs = await Promise.all(files.map(file => readTail(path.join(dir, file.name))));
  const day = `${latest.slice(0, 4)}-${latest.slice(4, 6)}-${latest.slice(6)}`;
  const receipt = parseProcurementReceipt(logs, day);
  return receipt && { workflowId: 'nawu-daily-procurement', source: procurementSource, ...receipt };
}

export function parseDailyOpsReceipt(log) {
  const starts = [...log.matchAll(/^===== run-daily-ops @ (\S+) · node=.* =====\r?$/gm)];
  const start = starts.at(-1);
  if (!start) return null;

  const block = log.slice(start.index + start[0].length);
  const end = block.match(/^===== exit=(\d+|null) @ (\S+) =====\r?$/m);
  const startedAt = start[1];
  if (!Number.isFinite(Date.parse(startedAt))) return null;
  const finishedAt = end?.[2] ?? null;
  if (finishedAt && !(Date.parse(finishedAt) >= Date.parse(startedAt))) return null;
  const exitCode = end && end[1] !== 'null' ? Number(end[1]) : null;
  const evidence = end ? block.slice(0, end.index) : block;
  const launchFailed = /^\[spawn error\]/m.test(evidence);
  const fetches = new Map();
  for (const [, step, store, outcome] of evidence.matchAll(/^\[fetch\] ([\w-]+) (\d+): ([^\r\n]+)$/gm)) {
    const confirmed = step === 'store-overview' || step === 'sales-rank';
    fetches.set(`${store}/${step}`, outcome === (confirmed ? '完成 (ok)' : '完成') ? 'ok' : 'unconfirmed');
  }
  const shopResults = stores.map(store => ({
    store,
    steps: Object.fromEntries(steps.map(step => [step, fetches.get(`${store}/${step}`) ?? 'unrecorded'])),
  }));
  const buildOk = /^\[build\] ops\.db: 重建完成\r?$/m.test(evidence);
  const collected = shopResults.reduce((sum, shop) => sum + Object.values(shop.steps).filter(value => value === 'ok').length, 0);
  const expected = stores.length * steps.length;
  const summaryDate = evidence.match(/^摘要已写: data[\\/]metrics[\\/]daily-summary-(\d{8})\.md\r?$/m)?.[1];
  let status = 'incomplete';
  if (launchFailed || (end && exitCode !== 0)) status = 'failed';
  if (exitCode === 0) status = buildOk && collected === expected ? 'complete' : 'partial';
  return { startedAt, finishedAt, exitCode, status, buildOk, collected, expected, shopResults, summaryDate };
}

async function readTail(filename, maxBytes = logTailBytes) {
  const file = await open(filename, 'r');
  try {
    const size = (await file.stat()).size;
    const buffer = Buffer.alloc(Math.min(size, maxBytes));
    const { bytesRead } = await file.read(buffer, 0, buffer.length, size - buffer.length);
    return buffer.toString('utf8', 0, bytesRead);
  } finally {
    await file.close();
  }
}

async function readSummary(receipt) {
  if (!receipt.summaryDate || !receipt.finishedAt) return null;
  const filename = `daily-summary-${receipt.summaryDate}.md`;
  const file = await open(path.join(metrics, filename), 'r');
  try {
    const { mtimeMs, size } = await file.stat();
    if (mtimeMs < Date.parse(receipt.startedAt) || mtimeMs > Date.parse(receipt.finishedAt) || size > logTailBytes) return null;
    const { mtimeMs: currentMtime } = await stat(path.join(metrics, filename));
    if (currentMtime !== mtimeMs) return null;
    const text = await file.readFile('utf8');
    if ((await file.stat()).mtimeMs !== mtimeMs) return null;
    return { filename, text };
  } finally {
    await file.close();
  }
}

async function listingFile(root, ...parts) {
  try {
    const base = await realpath(root);
    const filename = await realpath(path.join(base, ...parts));
    const relative = path.relative(base, filename);
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) return null;
    const info = await stat(filename);
    return info.isFile() && info.size > 0 ? { filename, info } : null;
  } catch {
    return null;
  }
}

async function listingJson(root, ...parts) {
  const file = await listingFile(root, ...parts);
  if (!file || file.info.size > logTailBytes * 4) return null;
  try {
    return JSON.parse(await readTail(file.filename, logTailBytes * 4));
  } catch {
    return null;
  }
}

const listingLocalTime = value => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value) ? value + '+08:00' : null;
const isoTime = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;

async function listingProductEvidence(item, createdAt, sourceRoots) {
  const folder = item.product_id;
  const productId = (typeof folder === 'string' ? folder.match(/(?:^|_)(\d{9,18})_images$/)?.[1] : null) ?? null;
  const updatedAt = listingLocalTime(item.updated_at);
  const states = ['DRAFT_VERIFIED','DRAFT_REVIEW','REVIEW','ERROR','BLOCKED','PENDING','RETRY','FILLING'];
  const status = states.includes(item.status) ? item.status : 'UNKNOWN';
  const result = { productId, updatedAt, status, content: null, draft: null };
  if (!productId || folder !== path.basename(folder) || /[:/\\]/.test(folder)) return result;

  const sources = await Promise.all(sourceRoots.map(async base => ({
    base,
    draft: await listingJson(base, folder, 'erp', 'live_draft_run', 'draft_execution_audit.json'),
  })));
  const matches = sources.filter(({ draft }) => draft?.schema_version === 2 && draft.draft_only === true
    && draft.mode === 'SAVE_DRAFT'
    && typeof item.input_fingerprint === 'string' && item.input_fingerprint.length > 0
    && draft.plan_input_fingerprint === item.input_fingerprint && draft.status === status
    && Date.parse(draft.started_at) >= Date.parse(createdAt)
    && Date.parse(draft.completed_at) >= Date.parse(draft.started_at)
    && Date.parse(draft.completed_at) <= Date.parse(updatedAt) + 999);
  const matched = matches.length === 1 ? matches[0] : null;
  if (matched) {
    const { draft } = matched;
    result.draft = {
      found: draft.verify?.found === true && draft.draft?.found === true,
      completedAt: isoTime(draft.completed_at),
      attentionCount: Array.isArray(draft.attention) ? draft.attention.length : null,
    };
  }

  const candidates = matched ? [matched.base] : sourceRoots;
  const contentSources = await Promise.all(candidates.map(async base => ({
    base, audit: await listingJson(base, folder, 'listing_chat_audit.json'),
  })));
  const audits = contentSources.filter(({ audit }) => audit?.schema_version === 1 && Array.isArray(audit.stages));
  if (audits.length !== 1) return result;
  const { base, audit } = audits[0];
  result.content = {
    status: ['SUCCESS','ERROR','RUNNING'].includes(audit.status) ? audit.status : 'UNKNOWN',
    completedAt: isoTime(audit.completed_at),
    stages: await Promise.all(listingStages.map(async ([stage, artifact]) => {
      const record = audit.stages.find(entry => entry?.name === stage);
      const file = record?.status === 'SUCCESS' ? await listingFile(base, folder, artifact) : null;
      // Stage timestamps and file modification timestamps can round differently.
      const present = !!file && file.info.mtimeMs >= Date.parse(record.started_at) - 1000
        && file.info.mtimeMs <= Date.parse(record.completed_at) + 1000;
      return { stage, status: ['SUCCESS','ERROR','RUNNING'].includes(record?.status) ? record.status : 'UNKNOWN', artifact, present };
    })),
  };
  return result;
}

export async function readListingReceipt(workspace = listingWorkspace, archive = listingArchive) {
  const batches = path.join(workspace, 'work', 'erp', 'batches');
  const dirs = await readdir(batches, { withFileTypes: true });
  const latest = dirs.filter(entry => entry.isDirectory() && /^\d{8}_\d{6}_[a-f0-9]{6}$/.test(entry.name))
    .map(entry => entry.name).sort().at(-1);
  if (!latest) return null;
  const batch = await listingJson(batches, latest, 'batch_state.json');
  if (batch?.schema_version !== 1 || batch.batch_id !== latest || !Array.isArray(batch.items)) return null;
  const startedAt = listingLocalTime(batch.created_at);
  const finishedAt = listingLocalTime(batch.completed_at);
  const items = await Promise.all(batch.items.filter(item => item && typeof item === 'object')
    .map(item => listingProductEvidence(item, startedAt, [
      path.join(workspace, 'output'), path.join(workspace, 'output', '未成功上架产品'), archive,
    ])));
  const status = ['RUNNING','COMPLETED','COMPLETED_WITH_EXCEPTIONS'].includes(batch.status) ? batch.status : 'UNKNOWN';
  const storeId = typeof batch.operation_selection?.store_id === 'string' ? batch.operation_selection.store_id : null;
  const storeLabel = typeof batch.operation_selection?.store_label === 'string'
    ? batch.operation_selection.store_label.trim() || null : null;
  return { workflowId: 'listing', source: 'ecom-translator/work/erp/batches', batchId: latest, storeId, storeLabel, startedAt, finishedAt, status, items };
}

async function readDailyOpsReceipt() {
  return parseDailyOpsReceipt(await readTail(path.join(root, receiptSource)));
}

export function createReceiptApp() {
  const app = express();
  const rhythmPath = '/api/ceo/operating-rhythm';
  const rhythm = createOperatingRhythm({ root, readDaily:readDailyOpsReceipt, readPurchase:readProcurementReceipt, readListing:readListingReceipt });
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    if (req.headers.host !== `127.0.0.1:${port}`) return res.sendStatus(403);
    const generating = req.method === 'POST' && req.path === rhythmPath;
    const bridgeWrite = req.method === 'POST' && ['/prepare','/send','/sync'].some(action => req.path === '/api/workbuddy'+action);
    const ceoChatWrite = req.method === 'POST' && req.path === '/api/ceo-musk/messages';
    if (req.method !== 'GET' && req.method !== 'HEAD' && !generating && !bridgeWrite && !ceoChatWrite) return res.sendStatus(405);
    if (generating && (req.get('Origin') && req.get('Origin') !== `http://127.0.0.1:${port}`
      || req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site') !== 'same-origin')) return res.sendStatus(403);
    res.set({ 'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin', 'X-Content-Type-Options': 'nosniff' });
    next();
  });
  installWorkBuddyProbe(app, {directory:path.join(root,'data','workbuddy-connection-test')});
  installDsBotCeoBridge(app);
  app.get('/api/ceo/task-evidence', async (_req, res) => {
    try {
      res.json(await readCeoTaskEvidence('F:/CEO-Operations/00-Nawu-Store'));
    } catch {
      res.status(503).json({ code: 'CEO_TASK_EVIDENCE_UNAVAILABLE' });
    }
  });
  app.get('/api/workflows/daily-ops', async (_req, res) => {
    try {
      const receipt = await readDailyOpsReceipt();
      if (!receipt) return res.status(503).json({ code: 'RECEIPT_UNAVAILABLE' });
      const summary = await readSummary(receipt).catch(() => null);
      const { summaryDate, ...run } = receipt;
      res.json({ workflowId: 'YikuaDailyOps', source: receiptSource, run, summary });
    } catch {
      res.status(503).json({ code: 'RECEIPT_UNAVAILABLE' });
    }
  });
  app.get('/api/workflows/nawu-procurement', async (_req, res) => {
    try {
      const receipt = await readProcurementReceipt();
      if (receipt) return res.json(receipt);
    } catch {
      // A missing source has the same public status as an unreadable one.
    }
    return res.status(503).json({ code: 'RECEIPT_UNAVAILABLE' });
  });
  app.get('/api/workflows/listing', async (_req, res) => {
    try {
      const receipt = await readListingReceipt();
      if (receipt) return res.json(receipt);
    } catch {
      // Source unavailable.
    }
    return res.status(503).json({ code: 'RECEIPT_UNAVAILABLE' });
  });
  app.get(rhythmPath, async (_req, res) => {
    try {
      const plan = await rhythm.read();
      return plan ? res.json(plan) : res.sendStatus(204);
    } catch {
      return res.status(503).json({code:'RHYTHM_SOURCE_UNAVAILABLE'});
    }
  });
  app.post(rhythmPath, express.json({limit:1024}), async (req, res) => {
    if (!req.is('application/json') || !req.body || Array.isArray(req.body) || Object.keys(req.body).length) return res.status(400).json({code:'INVALID_REQUEST'});
    try {
      return res.json(await rhythm.generate());
    } catch (error) {
      return res.status(503).json({code: error.message === 'INVALID_PLAN' ? 'RHYTHM_VALIDATION_FAILED' : 'RHYTHM_UNAVAILABLE'});
    }
  });
  for (const asset of ['index.html', 'agent-config-snapshot.js', 'agent-group-demo.js', 'purchase-walkthrough.js', 'sample-product.jpg', 'operating-model-reference.png']) {
    app.get(`/${asset}`, (_req, res) => res.sendFile(path.join(gallery, asset), { cacheControl: false }));
  }
  app.get('/', (_req, res) => res.redirect('/index.html#today'));
  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createReceiptApp().listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/index.html#today`));
}
