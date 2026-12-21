// 词库状态（只读）：把「库在哪、多新、覆盖哪些类目、这次到底命中没有」摊开给人看
//
// 为什么需要它：注入是 fail-open 的——出错就返回空块，主链路照常跑完。
// 结果是词库没生效时，界面和产出都看不出任何异常。这个模块只解决可见性：
// 不写库、不重建、不联网、不花积分，只读本地文件并如实汇报。
//
// 红线：
//   1. 只读。不提供任何写接口、不触发重建、不改 library.json。
//   2. 不猜。文件缺失/解析失败一律报 null + 明确的 warning，不填默认值。
//   3. 不美化。库比数据旧、类目没数据、规则指向空类目，全部如实列为 warning。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildKeywordPromptBlockFromProductFacts, loadLibrary, loadCategoryRules, loadSellersprite } from './keyword-library.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const LIBRARY_PATH = process.env.KEYWORD_LIBRARY_PATH || path.join(PROJECT_ROOT, 'data', 'keywords', 'library.json');
const RULES_PATH = path.join(PROJECT_ROOT, 'data', 'keywords', 'category-rules.json');
const FACTS_PATH = path.join(PROJECT_ROOT, 'product-facts.json');

/** 库构建时间超过这么多天就该警惕数据陈旧（周榜口径） */
const STALE_DAYS = 21;

function readJsonSafe(p) {
  try {
    return { ok: true, data: JSON.parse(fs.readFileSync(p, 'utf8')), mtime: fs.statSync(p).mtime };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : String(e), mtime: null };
  }
}

function ageDays(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return Math.round((Date.now() - t) / 86400000);
}

/** 把某一类目的行汇总成「多少词、几层、数据日期、区域构成」 */
function summarizeCategory(cat) {
  const rows = Array.isArray(cat.keywords) ? cat.keywords : [];
  const dates = rows.map((r) => String(r.statDate || '')).filter(Boolean).sort();
  const regions = {};
  for (const r of rows) regions[r.region || 'ALL'] = (regions[r.region || 'ALL'] || 0) + 1;
  const singleRegion = Object.entries(regions)
    .filter(([k]) => k !== 'ALL')
    .reduce((n, [, v]) => n + v, 0);
  return {
    categoryId: String(cat.categoryId),
    name: cat.name || String(cat.categoryId),
    total: rows.length,
    tiers: cat.tiers || null,
    claimRows: Number.isFinite(cat.claimRows) ? cat.claimRows : rows.filter((r) => r.claim).length,
    statDate: dates.length ? dates[dates.length - 1] : null,
    regions,
    singleRegionRows: singleRegion,
    regionMixed: singleRegion > 0,
  };
}

export function getKeywordStatus() {
  const warnings = [];

  const libFile = readJsonSafe(LIBRARY_PATH);
  const lib = libFile.ok ? libFile.data : loadLibrary(); // loader 自带 try/catch，返回 null
  const rules = loadCategoryRules(RULES_PATH);

  const injectEnabled = process.env.KEYWORD_LIBRARY_INJECT !== '0';
  if (!injectEnabled) warnings.push('注入已关闭（KEYWORD_LIBRARY_INJECT=0）：SEO 生成不会使用词库。');

  // ---- 库本身 ----
  let library = null;
  if (!lib || !lib.categories) {
    warnings.push(`词库读取失败或为空：${LIBRARY_PATH}（${libFile.ok ? '无 categories 字段' : libFile.error}）`);
  } else {
    const categories = Object.values(lib.categories).map(summarizeCategory)
      .sort((a, b) => b.total - a.total);
    const builtAge = ageDays(lib.builtAt);
    library = {
      path: LIBRARY_PATH,
      builtAt: lib.builtAt || null,
      builtAgeDays: builtAge,
      rankDate: lib.rankDate || null,
      source: lib.source || null,
      scoring: lib.scoring || null,
      totalKeywords: lib.totalKeywords ?? null,
      totalUnique: lib.totalUnique ?? null,
      version: lib.version || null,
      categories,
    };

    /* 第二条数据路径（卖家精灵·速卖通）。必须单独一块，不能并进上面 library 的统计里——
       两套指标口径差 48 倍，合并计数会让「词库有 N 个词」这句话失去意义。 */
    try {
      const ss = loadSellersprite();
      const ssCats = Object.entries(ss.categories || {}).map(([cid, c]) => {
        /* v1.1.0 起按种子分桶存（bySeed），按桶内的词去重后计数；
           旧结构（words 平铺）仍兼容，避免两版数据文件混用时显示 0。 */
        const buckets = c?.bySeed ? Object.values(c.bySeed) : [];
        const uniq = new Set(buckets.flat().map((w) => String(w?.keyword || '').toLowerCase()));
        const flat = Array.isArray(c?.words) ? c.words.length : 0;
        return {
          categoryId: cid,
          name: c?.name || null,
          seeds: c?.seeds || [],
          words: flat || uniq.size,
        };
      });
      const total = ssCats.reduce((n, c) => n + c.words, 0);
      library.secondSource = {
        source: ss.source || 'sellersprite.keyword_related',
        marketplace: ss.marketplace || null,
        dataMonth: ss.dataMonth || null,
        fetchedAt: ss.fetchedAt || null,
        totalWords: total,
        categories: ssCats,
        caliberWarning: ss.caliberWarning || null,
        usagePolicy: ss.usagePolicy || null,
      };
      if (!ssCats.length) warnings.push('第二数据源（卖家精灵）没有数据：描述层补充候选为空。');
      else if (total) warnings.push(`第二数据源（卖家精灵·${ss.marketplace || '?'}）有 ${total} 个词，口径与 IXSPY 不可比较，只用于描述层补充。`);
    }
    catch {
      warnings.push('第二数据源（卖家精灵）文件读取失败：sellersprite-ae.json。');
    }

    if (builtAge != null && builtAge > STALE_DAYS) {
      warnings.push(`词库已构建 ${builtAge} 天（阈值 ${STALE_DAYS} 天）：数据可能陈旧，需重抓后重建。`);
    }

    const byId = new Map(categories.map((c) => [c.categoryId, c]));
    // 规则指向了库里没有数据的类目 -> 注入必然落空（fail-closed 的静默面）
    const emptyRuleCats = (rules?.rules || [])
      .map((r) => String(r.categoryId))
      .filter((id, i, arr) => arr.indexOf(id) === i)
      .filter((id) => !byId.has(id));
    if (emptyRuleCats.length) {
      warnings.push(`类目规则里有 ${emptyRuleCats.length} 个类目在库中无数据：${emptyRuleCats.join(', ')} —— 命中这些规则的产品会拿不到词。`);
    }

    const mixed = categories.filter((c) => c.regionMixed);
    if (mixed.length) {
      warnings.push(`${mixed.length} 个类目含单区域词（${mixed.map((c) => `${c.categoryId} ${c.singleRegionRows}/${c.total}`).join('；')}）：这些行只代表单一国家需求，跨区域硬套会错配。`);
    }

    const claimed = categories.filter((c) => c.claimRows > 0);
    if (claimed.length) {
      warnings.push(`${claimed.length} 个类目含材质/工艺断言词（${claimed.map((c) => `${c.categoryId} ${c.claimRows} 个`).join('；')}）：只有产品本身具备该属性才会被推荐，未具备时自动降权并在块里标注。`);
    }
  }

  // ---- 类目规则 ----
  let ruleSummary = null;
  if (rules?.rules) {
    ruleSummary = {
      version: rules.version || null,
      updatedAt: rules.updatedAt || null,
      fallback: rules.fallback ?? null,
      rules: rules.rules.map((r, idx) => ({
        order: idx + 1,
        categoryId: String(r.categoryId),
        name: r.name || '',
        matchCount: Array.isArray(r.match) ? r.match.length : 0,
      })),
    };
  } else {
    warnings.push(`类目规则读取失败：${RULES_PATH}`);
  }

  // ---- 当前产品 ----
  const factsFile = readJsonSafe(FACTS_PATH);
  let product = null;
  if (!factsFile.ok) {
    warnings.push(`产品事实文件缺失或不可解析：${FACTS_PATH} —— 本次不会注入任何词。`);
    product = { factsPath: FACTS_PATH, exists: false, error: factsFile.error };
  } else {
    const f = factsFile.data;
    const probe = buildKeywordPromptBlockFromProductFacts(FACTS_PATH);
    const meta = probe.meta || {};
    product = {
      factsPath: FACTS_PATH,
      exists: true,
      productId: f.productId || null,
      titleZh: f.title?.zh || null,
      titleEn: f.title?.en || null,
      category: f.category || null,
      confirmed: !!f.meta?.confirmed,
      factsSource: f.meta?.source || null,
      factsUpdatedAt: f.meta?.updatedAt || null,
      resolvedCategoryId: meta.categoryId ? String(meta.categoryId) : null,
      matched: !!meta.matched,
      reason: meta.reason || null,
      action: meta.action || null,
      primary: meta.primary || null,
      primaryRole: meta.primaryRole || null,
      typeNouns: Array.isArray(meta.typeNouns) ? meta.typeNouns : [],
      avoidCount: Number.isFinite(meta.avoidCount) ? meta.avoidCount : null,
      blockChars: (probe.block || '').length,
      hasBlock: !!probe.block,
    };

    /* C 层分档完全依赖「本商品类型词」：取不到类型词时 C 层一律按 noise 处理，
       类目本名会被当成红海词禁用（实测过一次：包挂产品标题里一个 charm 都没有）。
       这不是致命错，但必须让人看见"这一步没生效"，否则会安静地退化。 */
    if (product.hasBlock && !product.typeNouns.length) {
      warnings.push('本商品取不到类型词（type 属性与标题都识别不出中心名词）：C 层无法分档，类目本名可能仍被当红海词禁用。');
    }

    if (!product.hasBlock) {
      if (meta.reason === 'NO_CATEGORY_RULE') {
        warnings.push('当前产品未命中任何类目规则：注入为空（fail-open，不会报错，但等于没用词库）。');
      } else if (String(meta.reason || '').startsWith('NO_CATEGORY_LIBRARY')) {
        warnings.push(`当前产品命中了类目但其库无数据：${meta.reason}。`);
      } else if (String(meta.reason || '').startsWith('NO_KEYWORD_MATCH')) {
        warnings.push(`库里有该类目但没有任何词能匹配到这个产品形态：${meta.reason}。`);
      } else if (meta.reason) {
        warnings.push(`注入未生效：${meta.reason}`);
      }
    }
    if (!product.confirmed) {
      warnings.push('产品事实标为未确认（meta.confirmed=false）：标题/类目可能为空，注入会因此落空。');
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    injectEnabled,
    injectFlag: { name: 'KEYWORD_LIBRARY_INJECT', value: process.env.KEYWORD_LIBRARY_INJECT ?? '(未设置，默认开启)' },
    library,
    rules: ruleSummary,
    product,
    warnings,
  };
}
