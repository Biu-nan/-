import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, rename, unlink } from 'node:fs/promises';
import path from 'node:path';

const model = 'qwen3:4b-instruct';
const policy = 'ceo-operating-rhythm/v1';
const store = '400370';
const period = { from: '2026-12-01', to: '2026-12-31' };
const slots = ['opening', 'daytime', 'close'];
const weekFocus = { sales: '复盘支付件数与销量缺口', supply: '复盘缺货风险与采购证据' };
const localDay = date => new Date(date.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const safeInt = value => Number.isSafeInteger(value) && value >= 0;
const timestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
const datedSource = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));

async function readBounded(filename, limit) {
  const file = await open(filename, 'r');
  try {
    const buffer = Buffer.alloc(limit + 1);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
    if (bytesRead > limit) throw new Error('SOURCE_TOO_LARGE');
    return buffer.toString('utf8', 0, bytesRead);
  } finally {
    await file.close();
  }
}

function objective(decision, config) {
  // The latest signed-off decision overrides the older store config's 200-unit target.
  if (!decision.includes('首店 400370') || !decision.includes('2026 年 12 月经营目标：日均 500 销售量')
    || !decision.includes('sales.qty.total') || !decision.includes('含货通平台代发订单')
    || !decision.includes('利润目标降级为约束条件')) throw new Error('GOAL_UNVERIFIED');
  const capacity = config.resourceConfirmation;
  if (config.goal?.storeRef?.environmentId !== store || capacity?.status !== 'USER_CONFIRMED'
    || !safeInt(capacity.availableMinutes) || capacity.availableMinutes <= 0) throw new Error('CAPACITY_UNVERIFIED');
  return { store, period, dailyUnits: 500, metric: 'sales.qty.total', availableMinutes: capacity.availableMinutes };
}

export function readPaidItems(text, date, now) {
  const rows = text.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const facts = ['7d', '30d'].flatMap(window => {
    const matches = rows.filter(row => row?.source === 'aliexpress' && row.storeId === `env:${store}`
      && row.caliber === 'sales.qty.total' && row.subject === 'STORE' && row.window === window && row.statDate === date);
    if (matches.length !== 1) return [];
    const row = matches[0];
    const capturedAt = timestamp(row.capturedAt);
    if (!safeInt(row.value) || !capturedAt || Date.parse(capturedAt) > now.getTime()) return [];
    return [{ window, units: row.value, capturedAt }];
  });
  if (facts.length !== 2) return null;
  return { date, facts, stale: now.getTime() - Math.min(...facts.map(fact => Date.parse(fact.capturedAt))) > 48 * 3600_000 };
}

const workflowTimestamp = (value, now) => {
  const instant = timestamp(value);
  return instant && Date.parse(instant) <= now.getTime() ? instant : null;
};

function summarizeWorkflows(daily, purchase, listing, now) {
  const firstShop = daily?.shopResults?.find(shop => shop.store === store);
  const procurementShop = purchase?.shops?.find(shop => shop.store === store);
  const send = purchase?.attempts?.at(-1);
  const scoped = listing?.storeId === store;
  return {
    daily: daily ? {
      finishedAt: workflowTimestamp(daily.finishedAt, now),
      firstShopSteps: firstShop ? Object.values(firstShop.steps).filter(step => step === 'ok').length : 0,
    } : null,
    purchase: purchase ? {
      day: datedSource(purchase.day) ? purchase.day : null,
      firstShopRows: procurementShop?.state === 'ok' && safeInt(procurementShop.rows) ? procurementShop.rows : null,
      sendStatus: ['sent','failed','unverified'].includes(send?.status) ? send.status : 'unverified',
      duplicateSignal: Number.isSafeInteger(send?.observedMessages) && send.observedMessages > 1,
      c7Verified: false,
    } : null,
    listing: listing ? {
      batchId: /^\d{8}_\d{6}_[a-f0-9]{6}$/.test(listing.batchId) ? listing.batchId : null,
      scope: scoped ? 'first-store' : 'other-or-unmapped',
      reviews: Array.isArray(listing.items) ? listing.items.filter(item => item.status === 'DRAFT_REVIEW').length : null,
    } : null,
  };
}

function optionsFor({ sales, workflows }) {
  const { daily, purchase, listing } = workflows;
  return [
    { id: 'sales', slots: ['opening'], role: '渠道运营', minutes: 30, source: 'daily',
      title: sales && !sales.stale ? '核对首店销量基线' : '补齐首店同口径销量基线',
      why: sales && !sales.stale ? '用平台近 7 日和近 30 日支付件数判断 12 月目标的起点。' : '销量证据缺失或已超过 48 小时，先取得可比截点。',
      acceptance: '记录首店最新有来源的近 7 日、近 30 日支付件数及截点。' },
    { id: 'supply', slots: ['daytime'], role: '供应链履约', minutes: 45, source: 'purchase',
      title: '核对 C7 同批算量与冻结凭证',
      why: purchase?.firstShopRows != null ? '已收到首店库存采集记录，仍需核对 C7 输入、结果与冻结。' : '缺首店采集回执，先核对源数据与 C7 证据。',
      acceptance: '对上采集批次、C7 结果和冻结时间，缺项注明原因与补证人。' },
    { id: 'sales-drivers', slots: ['daytime'], role: '渠道运营', minutes: 45, source: 'daily',
      title: '核对首店销量变动的主要商品',
      why: daily?.firstShopSteps === 4 && sales && !sales.stale ? '店铺采集记录齐备，可核对销量变化来自哪些商品。' : '先确认销售排行与商品数据覆盖，再做归因。',
      acceptance: '列出销量变动的主要商品和各自证据，标明数据缺口。' },
    { id: 'send-review', slots: ['close'], role: '供应链履约', minutes: 25, source: 'purchase',
      title: purchase?.duplicateSignal ? '对账采购补发及重复风险' : '日终核对采购交接',
      why: purchase?.duplicateSignal ? '补发回读到多条新增匹配消息，需对账原交接。' : '将库存、发送与后续 C7 状态逐项对账。',
      acceptance: '记录当日发送尝试、唯一有效交接和仍缺的凭证。' },
    { id: 'listing-gate', slots: ['close'], role: '商品经营', minutes: 30, source: 'listing',
      title: '核对首店 Listing 复核与刊登凭证',
      why: listing?.scope === 'first-store' ? '同店存在原批次，逐项核对草稿及刊登凭证。' : '已有 Listing 批次仅用于参考流程，先找首店对应批次。',
      acceptance: '定位首店批次和商品回读，记录草稿、复核、刊登的独立状态。' },
  ];
}

const keysAre = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).sort().join(',') === keys.sort().join(',');

export function validateRhythm(choice, input) {
  if (!keysAre(choice, ['actions','weeklyFocus']) || !Object.hasOwn(weekFocus, choice.weeklyFocus)
    || !Array.isArray(choice.actions) || choice.actions.length !== slots.length) throw new Error('INVALID_PLAN');
  const actions = choice.actions.map((pick, index) => {
    if (!keysAre(pick, ['id','slot']) || pick.slot !== slots[index]) throw new Error('INVALID_PLAN');
    const task = input.options.find(option => option.id === pick.id && option.slots.includes(pick.slot));
    if (!task) throw new Error('INVALID_PLAN');
    const { slots: _allowed, ...action } = task;
    return { ...action, slot: pick.slot };
  });
  const minutes = actions.reduce((total, action) => total + action.minutes, 0);
  if (minutes > input.goal.availableMinutes) throw new Error('INVALID_PLAN');
  return { actions, minutes, weeklyFocus: weekFocus[choice.weeklyFocus] };
}

async function askLocalModel({ format, messages, tokenLimit }) {
  const response = await fetch('http://127.0.0.1:11434/api/chat', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(85_000),
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({
      model, stream:false, think:false, keep_alive:'1m', options:{temperature:0, num_ctx:2048, num_predict:tokenLimit},
      format, messages,
    }),
  });
  if (!response.ok) throw new Error('MODEL_UNAVAILABLE');
  const result = await response.json();
  if (result.model !== model || result.done !== true || typeof result.message?.content !== 'string') throw new Error('MODEL_UNAVAILABLE');
  return JSON.parse(result.message.content);
}

async function chooseWithLocalModel(input) {
  const brief = {
    day: input.day, goal: input.goal.dailyUnits,
    recentSales: input.sales?.stale === false ? input.sales.facts.map(({ window, units }) => ({ window, units })) : null,
    workflows: input.workflows,
    options: input.options.map(({ id, slots, title }) => [id, slots[0], title]),
  };
  return askLocalModel({
      tokenLimit:180,
      format:{type:'object',required:['actions','weeklyFocus'],additionalProperties:false,properties:{
        actions:{type:'array',minItems:3,maxItems:3,items:{type:'object',required:['id','slot'],additionalProperties:false,
          properties:{id:{type:'string',enum:input.options.map(task=>task.id)},slot:{type:'string',enum:slots}}}},
        weeklyFocus:{type:'string',enum:Object.keys(weekFocus)},
      }},
      messages:[
        {role:'system',content:'你是纳物一店 CEO Agent。为同一经营日选择三个核对动作，顺序必须是 opening、daytime、close，各一个。id 只能从 options 选择且须对应允许时段。决定本周复盘先看 sales 还是 supply。以 12 月销量目标为主。把资料缺口、异常和跨店风险纳入取舍。只输出 JSON。没有执行权限。'},
        {role:'user',content:JSON.stringify(brief)},
      ],
  });
}

export function createOperatingRhythm({ root, readDaily, readPurchase, readListing }) {
  const dir = path.join(root, 'data', 'ceo-workflow-preview');
  let pending;
  const inputFor = async () => {
    const now = new Date();
    const workflowInputs = await Promise.allSettled([readDaily(), readPurchase(), readListing()]);
    const [daily, purchase, listing] = workflowInputs.map(result => result.status === 'fulfilled' ? result.value : null);
    const decision = await readBounded(path.join(root, 'docs', 'TARGET_DECISION_2026-11-10.md'), 64 * 1024);
    const config = JSON.parse(await readBounded(path.join(root, 'config', 'ceo-store-400370.json'), 16 * 1024));
    const goal = objective(decision, config);
    const workflows = summarizeWorkflows(daily, purchase, listing, now);
    const factsDay = workflows.daily?.finishedAt ? localDay(new Date(workflows.daily.finishedAt)) : null;
    const sales = factsDay ? await readBounded(path.join(root, 'data', 'metrics', 'facts', 'aliexpress', factsDay + '.jsonl'), 128 * 1024)
      .then(text => readPaidItems(text, factsDay, now)).catch(() => null) : null;
    const base = { policy, model, day: localDay(now), goal, sales, workflows };
    const input = { ...base, options: optionsFor(base) };
    return { input, inputHash: digest(input) };
  };
  const stored = async ({ input, inputHash }) => {
    const file = path.join(dir, input.day + '.json');
    try {
      const entry = JSON.parse(await readBounded(file, 16 * 1024));
      if (entry.inputHash !== inputHash || !timestamp(entry.generatedAt)) return null;
      return project(input, entry);
    } catch {
      return null;
    }
  };
  const project = (input, entry) => ({
    id: 'rhythm-' + entry.inputHash.slice(0, 12), status: 'DRAFT', model, day: input.day, generatedAt: entry.generatedAt,
    goal: input.goal, sales: input.sales, workflows: input.workflows, ...validateRhythm(entry.choice, input),
  });
  const generate = async () => {
    const context = await inputFor();
    const previous = await stored(context);
    if (previous) return previous;
    const { input, inputHash } = context;
    const choice = await chooseWithLocalModel(input);
    if ((await inputFor()).inputHash !== inputHash) throw new Error('SOURCE_CHANGED');
    const entry = { inputHash, generatedAt: new Date().toISOString(), choice };
    const plan = project(input, entry);
    await mkdir(dir, { recursive:true });
    const temp = path.join(dir, randomUUID() + '.tmp');
    try {
      const file = await open(temp, 'wx');
      try { await file.writeFile(JSON.stringify(entry) + '\n'); } finally { await file.close(); }
      await rename(temp, path.join(dir, input.day + '.json'));
    } finally {
      await unlink(temp).catch(() => {});
    }
    return plan;
  };
  return {
    read: async () => stored(await inputFor()),
    generate() {
      if (!pending) pending = generate().finally(() => { pending = undefined; });
      return pending;
    },
  };
}
