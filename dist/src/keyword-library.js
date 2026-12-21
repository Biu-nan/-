// 关键词库读端（生产模块）：把"词"变成"选词"，而不是换一种猜法
//
// 两个数据源，严格分开、绝不混算：
//   A) keyword_rank（官方词库）：有搜索量/转化率/竞争度 → 可作依据
//   B) product_rank.titles（竞品标题）：只有"多少竞品在用 + 这些竞品周期销量" → 只作候选
//
// 红线：
//   1. 匹配不上就 matched=false，绝不退化成"挑个高分词"。
//   2. 品牌词（黑名单）永不进候选。
//   3. 红海词（C 层）只进 avoid。
//   4. 标题词的指标与官方词库不同源，输出必带 source 标记，禁止合并排序。
//   5. 只读本地文件，不联网、不花积分。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const LIBRARY_PATH = process.env.KEYWORD_LIBRARY_PATH || path.join(PROJECT_ROOT, 'data', 'keywords', 'library.json');
const TITLE_PATH = process.env.KEYWORD_TITLE_PATH || path.join(PROJECT_ROOT, 'data', 'keywords', 'title-keywords.json');
const BRAND_PATH = path.join(PROJECT_ROOT, 'data', 'keywords', 'brand-blocklist.json');
const TYPO_PATH = path.join(PROJECT_ROOT, 'data', 'keywords', 'typo-blocklist.json');
const SS_PATH = path.join(PROJECT_ROOT, 'data', 'keywords', 'sellersprite-ae.json');
const RULES_PATH = path.join(PROJECT_ROOT, 'data', 'keywords', 'category-rules.json');

const STOP = new Set([
  'for', 'with', 'and', 'the', 'a', 'an', 'of', 'to', 'in', 'on', 'by', 'from',
  'pcs', 'pc', 'set', 'new', 'hot', 'high', 'quality', 'large', 'small', 'mini',
  'travel', 'portable', 'waterproof', 'durable', 'multi', 'function', 'fashion',
  'women', 'men', 'unisex', 'gift', 'gifts', 'accessories', 'accessory', 'item', 'items',
]);

// 泛化词：只有这些词重合不算命中（否则任何含 bag 的产品都会匹配到 women's bag）
const GENERIC = new Set([
  'bag', 'bags', 'women', 'woman', 'men', 'man', 'ladies', 'girl', 'girls',
  'item', 'items', 'accessorie', 'gift', 'gifts', 'set', 'sets', 'piece', 'pieces',
]);

const _cache = {};
function cached(key, file, loader) {
  if (_cache[key]) return _cache[key];
  try { _cache[key] = loader(file); } catch { _cache[key] = null; }
  return _cache[key];
}

export function loadLibrary(p = LIBRARY_PATH) {
  return cached(`lib:${p}`, p, (f) => JSON.parse(fs.readFileSync(f, 'utf8')));
}
export function loadTitleKeywords(p = TITLE_PATH) {
  return cached(`title:${p}`, p, (f) => JSON.parse(fs.readFileSync(f, 'utf8')));
}
export function loadBrandBlocklist(p = BRAND_PATH) {
  return cached(`brand:${p}`, p, (f) => JSON.parse(fs.readFileSync(f, 'utf8'))) || { brands: [], patterns: [] };
}

export function loadTypoBlocklist(p = TYPO_PATH) {
  return cached(`typo:${p}`, p, (f) => JSON.parse(fs.readFileSync(f, 'utf8'))) || { words: [] };
}

export function loadSellersprite(p = SS_PATH) {
  return cached(`ss:${p}`, p, (f) => JSON.parse(fs.readFileSync(f, 'utf8'))) || { categories: {} };
}

/** 按产品文本挑最匹配的种子桶：先比命中词数，再比命中率，最后比种子长度。
 *  为什么不取全类目并集：`15008` 里既有毛绒挂件也有手机挂绳，并集会把
 *  `anti theft phone strap` 塞给一个毛绒玩偶。分桶后各看各的。 */
function pickSeedBucket(cat, productText) {
  const bySeed = (cat && cat.bySeed) || {};
  const seeds = Object.keys(bySeed);
  if (!seeds.length) return null;
  const ptoks = new Set(tokenize(productText).filter((t) => !GENERIC.has(t)));
  const ranked = seeds
    .map((seed) => {
      const stoks = tokenize(seed).filter((t) => !GENERIC.has(t));
      const hit = stoks.filter((t) => ptoks.has(t)).length;
      return { seed, hit, ratio: stoks.length ? hit / stoks.length : 0, len: seed.length };
    })
    .filter((r) => r.hit > 0)
    .sort((a, b) => b.hit - a.hit || b.ratio - a.ratio || b.len - a.len);
  if (ranked.length) return { seed: ranked[0].seed, matched: true };
  /* 一个都没命中：不猜，退回「全桶并集」并标记 matched=false，
     让调用方知道这批补充词与本品没有直接语义关联。 */
  return { seed: null, matched: false };
}

/**
 * 第二条数据路径：卖家精灵（速卖通站点）。
 *
 * 为什么单独一条路径而不是并进 library.json：口径根本不同，且差 48 倍。
 * 同一个词 `bag charms`——IXSPY 周搜索 66,258 / 竞争 37.85（0-100 比值）；
 * 卖家精灵 月搜索 1,361 / 竞争 54,637（商品数）。并进同一张表就等于伪造指标，
 * 而现有 tierOf/score 全按 IXSPY 口径算，混进来会直接把错误词推上主关键词。
 *
 * 所以这里只做一件事：**给描述层补候选**。主关键词 / 必用词 / 红海词三处永不使用本函数。
 * 它真正补的是 IXSPY 没有的东西——购买率、商品数竞争度、按种子词的相关度扩展。
 */
export function sellerspriteExtras(categoryId, { productText = '', exclude = new Set(), excludeNorm = new Set(), minRelevancy = 20, limit = 4 } = {}) {
  try {
    const ss = loadSellersprite();
    const cat = ss.categories && ss.categories[String(categoryId)];
    if (!cat) return [];
    const bySeed = cat.bySeed || {};
    const picked = pickSeedBucket(cat, productText);
    const rows = picked && picked.seed ? (bySeed[picked.seed] || []) : Object.values(bySeed).flat();

    const blocklist = loadBrandBlocklist();
    const typo = loadTypoBlocklist();
    const pool = rows
      .filter((w) => w && w.searchVolume != null && Number(w.relevancy) >= minRelevancy)
      /* AE 榜单混着大量阿拉伯语词（ميدالية 等），进不了英文标题，也不是我们的目标市场语言 */
      .filter((w) => /^[a-z0-9 '&-]+$/i.test(String(w.keyword || '')))
      .filter((w) => !isBrandKeyword(w.keyword, blocklist))
      .filter((w) => !isTypoKeyword(w.keyword, typo))
      .filter((w) => !exclude.has(String(w.keyword).toLowerCase()))
      /* 归一化去重：`keychain`/`keychains`/`key chain`、`bag charm`/`bag charms`、
         `cute keychain`/`keychain cute` 都只差单复数或词序，原样放进去等于把同一批词
         再说一遍，白占 prompt 长度还把模型绕晕。 */
      .filter((w) => !normForms(w.keyword).some((f) => excludeNorm.has(f)))
      .sort((a, b) => (b.searchVolume || 0) - (a.searchVolume || 0));

    /* 列表内部也要去重：同一批候选里 `keychain` 与 `key chain` 会同时上榜，
       只跟「已展示词」比是查不出它们互为重复的。 */
    const out = [];
    const seen = new Set(excludeNorm);
    for (const w of pool) {
      const forms = normForms(w.keyword);
      if (forms.some((f) => seen.has(f))) continue;
      forms.forEach((f) => seen.add(f));
      out.push(w);
      if (out.length >= limit) break;
    }
    out.seed = picked ? picked.seed : null;
    out.seedMatched = Boolean(picked && picked.matched);
    return out;
  }
  catch {
    return [];
  }
}

/** 关键词归一化，返回两个用于查重的形：
 *  `key` = 分词→去复数→排序（解决 `cute keychain` / `keychain cute` 词序问题）
 *  `glue` = 去掉所有分隔符后去复数尾（解决 `keychain` / `key chain` 分词数不同的问题）
 *  只用一个形会漏：`keychains` 归一成 `keychain`，而 `key chain` 归一成 `chainkey`，两边对不上。 */
export function normKeyword(text) {
  const toks = String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((t) => t.replace(/ies$/, 'y').replace(/(es|s)$/, ''));
  const glue = toks.join('').replace(/(es|s)$/, '');
  return { key: toks.sort().join(''), glue };
}

/** 归一化的两个形摊平成字符串数组，方便塞进 Set 做批量查重 */
export function normForms(text) {
  const { key, glue } = normKeyword(text);
  return [key, glue].filter(Boolean);
}

/** 关键词是否含已知错拼：命中即不进候选/必用/红海三处（错词既不该用也不该禁） */
export function isTypoKeyword(keyword, typo = loadTypoBlocklist()) {
  const toks = String(keyword || '').toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (!toks.length) return false;
  const set = new Set((typo.words || []).map((w) => String(w).toLowerCase()));
  return toks.some((t) => set.has(t));
}

export function loadCategoryRules(p = RULES_PATH) {
  return cached(`rules:${p}`, p, (f) => JSON.parse(fs.readFileSync(f, 'utf8'))) || { rules: [], fallback: null };
}

/** 产品文本 -> IXSPY 类目 ID；未命中返回 null（fail-closed，绝不猜） */
export function resolveCategoryId(text, rules = loadCategoryRules()) {
  const hay = String(text || '').toLowerCase();
  if (!hay) return null;
  for (const r of rules.rules || []) {
    for (const m of r.match || []) {
      if (hay.includes(String(m).toLowerCase())) return String(r.categoryId);
    }
  }
  return rules.fallback ? String(rules.fallback) : null;
}

export function isBrandKeyword(keyword, blocklist = loadBrandBlocklist()) {
  const lower = String(keyword || '').toLowerCase();
  for (const b of blocklist.brands || []) if (lower === b || lower.includes(b)) return true;
  for (const pat of blocklist.patterns || []) {
    try { if (new RegExp(pat).test(lower)) return true; } catch { /* 忽略坏正则 */ }
  }
  return false;
}

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/[\s-]+/)
    .map((t) => t.replace(/'s$/, '').replace(/(es|s)$/, ''))
    .filter((t) => t && t.length > 1 && !STOP.has(t));
}

const flatten = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/* ===== C 层再分档（2026-11-21）=====
   问题：`tierOf()` 用 `comp>=25` 判红海，但**类目本名的竞争度天然就高**。
   实测一个"包挂"产品，`bag charms`(66,258/周) 被当禁用词，于是整条标题和详情页
   一次 `charm` 都没出现——产品是什么，文案就不敢说什么。
   解法：C 层按语义再拆两档，判据是"词的中心名词是不是**本商品自己的类型词**"：
     - C-core：`bag charms` / `purse charm`（头词 = charm）→ 不禁，可作主词但每标题至多 1 个
     - C-noise：`bag strap` / `luggage tags`（头词 = strap/tag）→ 维持禁用
   为什么不按类目写死词表：同一个词对不同商品语义不同（`bag strap` 对卖肩带的就是核心词），
   只有拿"本商品是什么"去比才判得准。没有类型信息时一律按 noise 处理（fail-closed）。
   中心词取"第一个介词之前的最后一个词"——`X for Y` 的中心词是 X 不是 Y，
   否则 `handles for women's bags` 会被当成 bag 类核心词放进来。 */
const PREP_FOR_HEAD = new Set(['for', 'with', 'of', 'in', 'on', 'to', 'by', 'from', 'and', '&', 'the', 'a', 'an']);

function rawTokens(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').split(/[\s-]+/).filter(Boolean);
}

function singular(token) {
    return String(token || '').replace(/'s$/, '').replace(/ies$/, 'y').replace(/(es|s)$/, '');
}

/** 短语的中心名词（复数归一）：`bag charms for handbags` → `charm` */
export function headNoun(phrase) {
    const toks = rawTokens(phrase);
    if (!toks.length) return '';
    const cut = toks.findIndex((t) => PREP_FOR_HEAD.has(t));
    const seg = cut > 0 ? toks.slice(0, cut) : toks;
    return singular(seg[seg.length - 1] || '');
}

/** 从「商品标题 + 声明的 type」推出本商品的类型词集合
    `type` 常写成 `Bag Charm / Keychain Pendant` 这种并列同义词，先按分隔符拆段再各取中心词，
    否则整串只取到最后一个词（pendant），`charm` 会漏掉、C 层分档随之错位。
    只在显式分隔符处拆，不按空格拆——空格拆会把 `handbag` 当类型词，放进整袋类红海大词。 */
const TYPE_LIST_SEPS = /[\/,;、|]|\s+or\s+/i;

/* 通用配件中心词：这些词在母类目（箱包）里是同一个词表达的另一种商品，
   不能当作「本商品类型词」的逃生口。2026-11-21 实测：把 `strap` 认定为类型词后，
   15008 里 42 行 strap 词集体变成 C-core 放行——`bag strap`(17,463)、`shoulder strap`、
   `luggage strap`、`bag strap strap` 全进候选，禁词从 9 掉到 2。
   一个手机挂绳去竞价「包带」是纯粹的钱坑，所以这一层宁严不宽。
   注意：这只影响「C 层能否放宽」，不影响 A 层候选——`strap` 本身仍是 A 层主词。 */
const TYPE_NOUN_DENY = new Set([
    'strap', 'bag', 'chain', 'handle', 'clasp', 'hook', 'ring', 'belt', 'band',
    'cord', 'rope', 'buckle', 'zipper', 'accessory', 'accessories', 'part', 'parts',
]);

export function typeNounsOf(sources = []) {
    const out = new Set();
    for (const src of sources) {
        for (const seg of String(src || '').split(TYPE_LIST_SEPS)) {
            const h = headNoun(seg);
            if (h && h.length > 2 && !TYPE_NOUN_DENY.has(h)) out.add(h);
        }
    }
    return out;
}

/** 三段式严格匹配：整词压平命中 / 有效词重合 / 单词作为子串 */
export function strictMatch(keyword, productTokens, productFlat, minOverlap = 0.5) {
  const kwTokens = tokenize(keyword);
  const kwFlat = flatten(keyword);
  if (!kwTokens.length) return { matched: false, overlap: 0, distinctiveHits: 0 };
  const set = new Set(productTokens);
  const hits = kwTokens.filter((t) => set.has(t));
  const overlap = hits.length / kwTokens.length;
  const distinctiveHits = hits.filter((t) => !GENERIC.has(t)).length;
  const hitA = kwFlat.length >= 4 && productFlat.includes(kwFlat);
  const hitB = overlap >= minOverlap && distinctiveHits >= 1 && kwTokens.length >= 2;
  const hitC = kwTokens.length === 1 && kwTokens[0].length >= 5 && productFlat.includes(kwTokens[0]);
  return { matched: hitA || hitB || hitC, overlap: Math.round(overlap * 100) / 100, distinctiveHits };
}

export function suggestKeywords({ text, categoryId, region = 'ALL', limit = 6, minOverlap = 0.5, allowTitleFallback = true, library, titleLib, typeSources = [] } = {}) {
  const lib = library || loadLibrary();
  const productTokens = tokenize(text);
  if (!productTokens.length) {
    return { matched: false, source: 'keyword_rank', reason: 'EMPTY_PRODUCT_TEXT', primary: null, secondary: [], avoid: [] };
  }
  const productFlat = flatten(text);
  const blocklist = loadBrandBlocklist();
  const cat = lib?.categories?.[String(categoryId)];
  const typeNouns = typeNounsOf(typeSources);

  let avoid = [];
  let typoDropped = [];
  if (cat) {
    const allRows = cat.keywords || [];
    /* 错拼行整行丢弃：既不进候选也不进红海词。2026-11-21 实测，`Webing Strap`
       （webbing 的错拼，2,170 搜索 / 竞争 2.06 → A 层高优先）被模型直接抄成
       「结构属性：Clasp / Webing Strap」，写进了交付物。 */
    typoDropped = allRows.filter((k) => isTypoKeyword(k.keyword)).map((k) => k.keyword);
    const pool = allRows
      .filter((k) => !isTypoKeyword(k.keyword))
      .filter((k) => k.tier !== 'X' && !k.brand && !isBrandKeyword(k.keyword, blocklist));
    /* C 层分档：头词是本品类型词 → core（进候选）；其余 → noise（只进 avoid） */
    const roleOf = (k) => {
      if (k.tier !== 'C') return null;
      return typeNouns.size && typeNouns.has(headNoun(k.keyword)) ? 'core' : 'noise';
    };
    avoid = pool
      .filter((k) => roleOf(k) === 'noise' && strictMatch(k.keyword, productTokens, productFlat, minOverlap).matched)
      .map((k) => ({ keyword: k.keyword, comp: k.comp, searches: k.searches, region: k.region, reason: 'RED_OCEAN' }));

    // 材质/工艺断言惩罚：产品文本里根本没出现该断言词，它就不该抢到主关键词。
    // 「plush keychain」（6,081 搜索 / comp 1.06）在一个硬塑瓶造型的钥匙扣上会
    // 凭分数压过 «keychains»，一旦成为主词，规则又要求「标题必须含主关键词原词」，
    // 于是整条标题在虚报材质 —— 这正是 ecom-translator 侧已经踩过的坑。
    const claimW = (k) => {
      if (!k.claim || !Array.isArray(k.claimWords) || !k.claimWords.length) return 1;
      const present = k.claimWords.some((w) => productFlat.includes(String(w).toLowerCase()));
      return present ? 1 : 0.5;
    };

    const scored = pool
      .filter((k) => roleOf(k) !== 'noise')
      /* C-core 是「放宽」进来的词，门槛必须比 A 层更严：材质/工艺断言词产品根本没有时
         直接剔除，不能只靠 0.5 惩罚——否则「必用词」栏里会出现 `plush bag charm`
         挂在硬塑产品上这种虚报。A 层保留惩罚不剔除（它是主力候选池，惩罚后仍可能有用）。 */
      .filter((k) => {
        if (roleOf(k) !== 'core') return true;
        if (!k.claim || !Array.isArray(k.claimWords) || !k.claimWords.length) return true;
        return k.claimWords.some((w) => productFlat.includes(String(w).toLowerCase()));
      })
      .map((k) => {
        const m = strictMatch(k.keyword, productTokens, productFlat, minOverlap);
        const regionW = k.region === region ? 1 : k.region === 'ALL' ? 0.9 : 0.55;
        return { ...k, ...m, role: roleOf(k), finalScore: Math.round((0.7 * m.overlap + 0.3 * (k.score / 100)) * regionW * claimW(k) * 1000) / 1000 };
      })
      .filter((k) => k.matched)
      .sort((a, b) => b.finalScore - a.finalScore);

    if (scored.length) {
      const [primary, ...rest] = scored;
      const secondary = rest.slice(0, Math.max(0, limit - 1));
      /* 同头词不互禁：`keychains for bag` 放行、`keychain for bag` 却进禁用清单，
         是自相矛盾的（同一个意思两个判决），模型只会困惑。
         判据：红海词的中心名词若与被选中的主/辅词中心名词相同，说明它讲的是同一个品类，
         只是竞争度高 → 不进禁用，留在候选里由模型二选一。 */
      const allowedHeads = new Set(
        [primary, ...secondary].filter(Boolean).map((k) => headNoun(k.keyword)).filter(Boolean),
      );
      const prunedAvoid = avoid.filter((k) => !allowedHeads.has(headNoun(k.keyword)));
      return { matched: true, source: 'keyword_rank', reason: 'OK', categoryId: String(categoryId), productText: text, primary, secondary, avoid: prunedAvoid, typoDropped };
    }
  }

  // 官方词库无匹配 -> 退回竞品标题词（仅候选，不可当依据）
  if (allowTitleFallback) {
    const tl = titleLib || loadTitleKeywords();
    const tcat = tl?.categories?.[String(categoryId)];
    if (tcat) {
      const mined = (tcat.phrases || [])
        .filter((p) => !isBrandKeyword(p.phrase, blocklist))
        .map((p) => ({ ...p, ...strictMatch(p.phrase, productTokens, productFlat, minOverlap) }))
        .filter((p) => p.matched)
        .sort((a, b) => b.weightedSales - a.weightedSales || b.count - a.count);
      if (mined.length) {
        const [primary, ...rest] = mined;
        return {
          matched: true,
          source: 'title-mining',
          reason: 'OFFICIAL_KEYWORDS_UNAVAILABLE_FELL_BACK_TO_COMPETITOR_TITLES',
          caveat: '该词来自竞品标题高频组合，无搜索量/转化率/竞争度，只能当候选，不能当依据。',
          categoryId: String(categoryId),
          productText: text,
          primary,
          secondary: rest.slice(0, Math.max(0, limit - 1)),
          avoid,
        };
      }
    }
  }

  return {
    matched: false,
    source: cat ? 'keyword_rank' : 'none',
    reason: cat
      ? 'NO_KEYWORD_MATCH:该类目库与竞品标题都覆盖不到这个产品形态，需补抓更细子类目，不得硬套高分词'
      : `NO_CATEGORY_LIBRARY:${categoryId}`,
    primary: null,
    secondary: [],
    avoid,
  };
}

/** 红海词渲染。
 *  2026-11-21 实测修正：这份清单是**硬约束**，不是展示。上一版按搜索量只取前 8 个 +
 *  「…等共 55 个」，结果模型很认真地把它记成验收门里的 BLOCKED（"完整 55 词审查"），
 *  等于让一条本可 PASS 的验收项失效。默认改为全量，只留 60 的上限防极端膨胀；
 *  真被截断时把剩余数量交代清楚。 */
function renderAvoid(avoid, maxAvoid = 60) {
  if (!avoid || !avoid.length) return '';
  const sorted = [...avoid].sort((a, b) => (b.searches || 0) - (a.searches || 0));
  const named = sorted.slice(0, maxAvoid).map((k) => k.keyword).join(', ');
  const rest = sorted.length - Math.min(sorted.length, maxAvoid);
  return `禁止使用的红海词：${named}${rest > 0 ? ` …等共 ${sorted.length} 个` : ''}`;
}

/** 渲染第二条数据路径的补充行；没有可用词就返回空串。
 *  两种块都要挂（周榜块 + 竞品标题块）——25906/25900 走竞品标题降级，
 *  若不挂，二源数据在那两个类目里等于白抓。 */
function renderSecondSource(result, presented, limit = 4) {
  try {
    if (!result || !result.categoryId) return '';
    const presentedNorm = new Set([...presented].flatMap((k) => normForms(k)));
    const extras = sellerspriteExtras(result.categoryId, {
      productText: result.productText || '',
      exclude: presented,
      excludeNorm: presentedNorm,
      limit,
    });
    if (!extras.length) return '';
    /* 2026-11-21 零钱包实测：原措辞只说「不可写进标题」，模型仍把本组词当词库词用——
       `phone lanyard` 顶掉了 IXSPY 的 `phone strap` 占住标题位，`phone accessories`
       还进了「后端 LSI 语义标签」。原因是本行被读成「词库·另一个源」，
       与 IXSPY 词同处一个命名空间。所以必须显式点名禁止的**字段**，并封掉「凑数」动机。 */
    return `描述层参考词（**不是关键词库内容**：来源卖家精灵·速卖通，月搜索量 + 商品数竞争度，与上方周榜口径不同、不可比较）`
      + `——这组词**禁止出现在标题、后端 LSI 语义标签、Search Terms、类目关键词等任何关键词字段**，`
      + `只能在描述句或属性值里自然提到；其它关键词字段词数不足时，宁可少写，也不得用本组词补齐。`
      + `本组按产品形态「${extras.seed || '全类目'}」归组（该形态名本身也属参考词，同样禁止进上述字段）：`
      + extras.map((w) => `${w.keyword}（月搜索 ${Number(w.searchVolume).toLocaleString('en-US')}｜商品数 ${Number(w.competition).toLocaleString('en-US')}｜购买率 ${(Number(w.purchaseRate) * 100).toFixed(2)}%）`).join('、');
  }
  catch {
    return '';
  }
}

/** 渲染成 prompt 块；无匹配返回空串（让上层保持原有逻辑，不注入假信息） */
export function renderPromptBlock(result, { maxSecondary = 8 } = {}) {
  if (!result || !result.matched) return '';
  const lines = [];
  const avoidLine = renderAvoid(result.avoid);
  const all = [result.primary, ...(result.secondary || [])].filter(Boolean);
  /* 二源补充行统一在这里算：两种块（周榜 / 竞品标题降级）都要挂，且都要避开已展示词。 */
  const presentedForSecond = new Set(
    [...all, ...(result.avoid || [])]
      .filter(Boolean)
      .map((k) => String(k.keyword || k.phrase || '').toLowerCase()),
  );
  const secondSourceLine = renderSecondSource(result, presentedForSecond);
  // C-core（本商品类型词，高竞争但必须让它进标题）与普通候选分开渲染：
  // 混在一起模型会当成同质列表，不知道该给谁留标题位置。
  // 按搜索量排序取前 3——按名次取会把 `bag charms`(66,258) 挤掉，而它正是最该出现的那一个。
  /* 按中心名词去重：`purse charm` / `purse charms` / `cute bag charms` 三个头都是 charm，
     占满 3 个必用位，但 127 字符的标题只放得下 1 个（2026-11-21 零钱包实测）。
     同一 head 只留搜索量最大的一个，其余回落进辅助词——不丢词，只是不当"必用"。
     这样第二个类型词（如 keychain 系）才有机会占位：毛绒蚂蚱因此拿到
     `bag charms`(charm) + `mini bag keychain`(keychain) 两个不同头。 */
  const coreHeadSeen = new Set();
  const cores = all
    .filter((k) => k.role === 'core' && k !== result.primary)
    .sort((a, b) => (b.searches || 0) - (a.searches || 0))
    .filter((k) => {
      const h = headNoun(k.keyword);
      if (!h) return true;
      if (coreHeadSeen.has(h)) return false;
      coreHeadSeen.add(h);
      return true;
    })
    .slice(0, 3);
  // 未进「必用词」前三的核心词要回落到普通候选里，否则它们两边都不出现 = 静默丢词
  const normal = all.filter((k) => !cores.includes(k));
  /* 主词本身就是 C-core 时，把「必用」的含义挂在主词行上，
     避免同一个词既做「主关键词」又出现在「必用词」栏（实测 tote bags 会重复两次）。 */
  const primaryTag = result.primary?.role === 'core' ? '｜高竞争类目本名，标题必须保留' : '';
  // 命中里若含未确认的材质/工艺断言，必须显式点出来，否则模型会当成已核实属性
  const claimed = all
    .filter((k) => k.claim && Array.isArray(k.claimWords) && k.claimWords.length)
    .map((k) => `${k.keyword}（${k.claimWords.join('/')}）`);
  /* 必用词的措辞必须无歧义。旧版写「可占标题 1 个位置，不可省略」——括号修饰到底管
     1 个词还是管后面整串 3 个词，两种读法都成立。2026-11-21 三款实测：模型 3/3 次
     都读成「标题放 1 个、三个都得进正文」。这个读法是对的，但别让它靠猜。
     改成两句：标题口径写死，正文口径也写死，验收可以自动判。 */
  const coreLine = cores.length
    ? `高竞争必用词（本商品类型词）：${cores.map((k) => `${k.keyword}（周搜索 ${(k.searches || 0).toLocaleString('en-US')}｜竞争 ${k.comp}）`).join('、')}
必用词规则：标题里至少出现其中 1 个（原词，不可改写单复数）；其余必用词必须出现在描述或属性里，一个都不能省略。`
    : '';
  if (result.action === 'supplement' && result.source === 'keyword_rank') {
    const p = result.primary;
    lines.push('【关键词库·同类目实测高频词（辅助埋词，不替换已有关键词）】');
    lines.push(`已有关键词 ${result.historyKeyword} 与产品自洽，保留为型号/类型用词。`);
    lines.push(`同类目实测高频词：${p.keyword}（周搜索 ${p.searches.toLocaleString('en-US')}｜转化 ${(p.cvr * 100).toFixed(2)}%｜竞争 ${p.comp}）`);
    const sec = normal.filter((k) => k !== p);
    if (sec.length) lines.push(`其它可用词：${sec.slice(0, maxSecondary).map((k) => k.keyword).join(', ')}`);
    if (coreLine) lines.push(coreLine);
    lines.push('规则：标题后半段与描述须自然融入上述高频词，但**不得覆盖已有主关键词**，也不得堆砌。');
    if (avoidLine) lines.push(avoidLine);
    lines.push('数据来源：IXSPY 速卖通关键词周榜（真实搜索量/转化/竞争度）。');
    if (secondSourceLine) lines.push(secondSourceLine);
    return lines.join('\n');
  }
  if (result.source === 'keyword_rank') {
    const p = result.primary;
    lines.push('【关键词库·官方实测数据（必须优先采用）】');
    lines.push(`主关键词：${p.keyword}  （周搜索 ${p.searches.toLocaleString('en-US')}｜转化 ${(p.cvr * 100).toFixed(2)}%｜竞争 ${p.comp}｜区域 ${p.region}${primaryTag}）`);
    const sec = normal.filter((k) => k !== p);
    if (sec.length) lines.push(`辅助关键词：${sec.slice(0, maxSecondary).map((k) => k.keyword).join(', ')}`);
    if (coreLine) lines.push(coreLine);
    // 「下列红海词」只在真有清单时才说，否则是句悬空指令
    lines.push(`规则：标题必须包含主关键词原词（不可改写单复数、不可同义替换）；辅助词只用于描述与属性${avoidLine ? '；下列红海词不得使用' : ''}。`);
    if (avoidLine) lines.push(avoidLine);
    if (claimed.length) lines.push(`注意：${claimed.slice(0, 4).join('、')} 含材质/工艺断言，只有产品确实具备该项才能写进标题，否则只能写进描述且不得断言。`);
    lines.push('数据来源：IXSPY 速卖通关键词周榜（真实搜索量/转化/竞争度）。');
    /* 第二条路径：卖家精灵（速卖通）补的描述层候选。必须单独一行、单独交代口径，
       否则模型会把它和上面的周搜索指标并排比较——两者差 48 倍，比了就是错。 */
    if (secondSourceLine) lines.push(secondSourceLine);
  } else {
    const p = result.primary;
    lines.push('【竞品标题用词参考（降级来源，仅供措辞参考）】');
    lines.push(`参考词组：${p.phrase}  （${p.count} 个竞品在用｜这些竞品周期销量合计 ${p.weightedSales}｜${p.stores} 家店）`);
    if (result.secondary.length) lines.push(`其它高频组合：${result.secondary.slice(0, maxSecondary).map((k) => k.phrase).join(' / ')}`);
    lines.push('注意：本组词没有搜索量、转化率、竞争度数据，只能用于竞品措辞参考，不得据此断言搜索需求。');
    /* 25906 / 25900 这类「无周榜 → 降级竞品标题」的类目，二源数据只有挂在这里才有用。 */
    if (secondSourceLine) lines.push(secondSourceLine);
  }
  return lines.join('\n');
}

/**
 * 从 product-facts.json 直接产出可注入 prompt 的关键词块（上品流程调用入口）
 * 任何异常都返回空块，绝不影响主链路。
 */
export function buildKeywordPromptBlockFromProductFacts(factsPath, { region = 'ALL' } = {}) {
  try {
    const facts = JSON.parse(fs.readFileSync(factsPath, 'utf8'));
    const parts = [
      facts.title?.en, facts.title?.zh, facts.category,
      ...(Array.isArray(facts.keyAttributes) ? facts.keyAttributes.map((a) => `${a?.name || ''} ${a?.value || ''}`) : []),
    ].filter(Boolean);
    const text = parts.join(' ');
    const categoryId = resolveCategoryId(`${facts.category || ''} ${facts.title?.en || ''} ${facts.title?.zh || ''}`);
    if (!categoryId) return { block: '', meta: { reason: 'NO_CATEGORY_RULE', matched: false } };

    /* 商品类型词 = 标题中心名词 + 声明的 type 属性值（"bag charm keychain pendant" → pendant）。
       两者都没有时留空 → C 层全部按 noise 处理，行为回退到旧版（fail-closed）。 */
    const typeAttr = (Array.isArray(facts.keyAttributes) ? facts.keyAttributes : [])
      .find((a) => String(a?.name || '').trim().toLowerCase() === 'type');
    const typeSources = [facts.title?.en, typeAttr?.value].filter(Boolean);

    const result = suggestKeywords({ text, categoryId, region, typeSources, limit: 14 });
    if (!result.matched) {
      /* 类目命中了规则、但主库没有这个类目的周榜数据（25906 / 25900 长期如此）。
         以前这里直接返回空块，等于「规则命中也没词可用」。现在退一步：
         如果第二数据源有这个类目，就只给【描述层候选】，并且明确写死「没有可用的主关键词」，
         绝不能因为「有个词能看」就假装它是核实过的搜索需求。 */
      const extras = sellerspriteExtras(categoryId, { productText: text, limit: 6 });
      if (extras.length) {
        const ss = loadSellersprite();
        const catName = ss.categories?.[String(categoryId)]?.name || categoryId;
        const block = [
          `【关键词库·本类目（${catName}）没有官方周榜数据，以下是另一数据源的描述层参考】`,
          '重要：本类目在 IXSPY 周榜中无数据，因此**没有可用的主关键词**。标题请按产品事实自行组织，不得把下列任何一个词当作"搜索量已核实的主关键词"，它们只能进描述与属性。',
          `描述层参考词（卖家精灵·速卖通｜月搜索量 + 商品数竞争度，与周搜索口径不同，不可比较、不可当主词）：`
            + extras.map((w) => `${w.keyword}（月搜索 ${Number(w.searchVolume).toLocaleString('en-US')}｜商品数 ${Number(w.competition).toLocaleString('en-US')}｜购买率 ${(Number(w.purchaseRate) * 100).toFixed(2)}%）`).join('、'),
        ].join('\n');
        return {
          block,
          meta: {
            categoryId,
            matched: true,
            source: 'sellersprite_only',
            action: 'supplement',
            historyKeyword: String(facts.mainKeyword || '').trim() || '(空)',
            primary: null,
            primaryRole: null,
            typeNouns: [...typeNounsOf(typeSources)],
            avoidCount: 0,
            typoDropped: [],
            reason: 'NO_WEEKLY_RANK_DATA',
            secondSourceSeed: extras.seed || null,
          },
        };
      }
      const meta = { categoryId, matched: false, source: result.source, reason: result.reason, primary: null };
      return { block: '', meta };
    }

    // 分档：历史 mainKeyword 是否可信
    //   明显错（Nipple Covers / 空 / 与标题零交集） -> override：用库词当主词
    //   自洽（词元能在标题/类目里找到）          -> supplement：保留历史词，库词只作辅助埋词
    const history = String(facts.mainKeyword || '').trim();
    const hay = text.toLowerCase();
    const histTokens = tokenize(history);
    const selfConsistent = histTokens.length > 0 && histTokens.some((t) => hay.includes(t));
    const obviouslyWrong = !history || /^nipple covers?$/i.test(history) || !selfConsistent;
    result.action = obviouslyWrong ? 'override' : 'supplement';
    result.historyKeyword = history || '(空)';

    return {
      block: renderPromptBlock(result),
      meta: {
        categoryId,
        matched: true,
        source: result.source,
        action: result.action,
        historyKeyword: result.historyKeyword,
        primary: result.primary.keyword || result.primary.phrase || null,
        primaryRole: result.primary.role || null,
        typeNouns: [...typeNounsOf(typeSources)],
        avoidCount: (result.avoid || []).length,
        typoDropped: result.typoDropped || [],
        reason: result.reason,
      },
    };
  } catch (e) {
    return { block: '', meta: { reason: `READ_FAILED:${e && e.message}`, matched: false } };
  }
}
