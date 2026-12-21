// 10 图作图框架校验器（v1.0 标准的代码级兜底）
// 目的：解析视觉规划文本，断言「10 槽互异 + 第 3 槽 = 尺寸/比例 + 使用场景 ≤ 2」，
// 防止模型偶尔跑偏（例如又生成 5 张挂包图、缺尺寸图）。不过则调用方判 FAILED。
//
// 说明：模型输出格式有波动，这里按「图片标题」解析（Image 01｜Hero 主图 / | Image 01 | Hero Hook |），
// 分类采用关键词启发式；宁可漏判也不误杀时，可把 scene>2 降级为 warning（当前按用户要求为 critical）。

const SIZE_RE = /尺寸|比例|\bsize\b|dimension|\bscale\b/i;
const HERO_RE = /hero|主图|全身|portrait|front view/i;
const SCENE_RE = /场景|\bscene\b|lifestyle|搭配|styling|通勤|日常|斜挎/i;
const MATERIAL_RE = /材质|做工|\btexture\b|\bmaterial\b|光泽|质感/i;
const USAGE_RE = /使用方式|怎么用|如何用|how it (works|hangs|clips)|usage|\bdemo\b|开合|挂扣|挂上/i;
const PACKAGE_RE = /包装|礼赠|清单|配件|收到什么|what'?s in|package|gift|included|accessor/i;
const INFO_RE = /信息图|infographic|at a glance|对比|compare/i;
const TRUST_RE = /信任|多角度|trust|summary|角度|final/i;

/** Prompt Pack 块标记：<<<IMAGE_01_PROMPT_START>>>（容忍 IMAGE_1 / IMAGE-01 写法）。
 * 2026-11-21：实测 ChatGPT 一批输出里 06–10 只给了 Prompt 块、没给「Image 0N｜名称」标题行，
 * 旧实现按标题行计数得 6 个 ⇒ 误判「槽位标题 6 个（期望 10）」，把整条流程锁死在规划阶段。 */
const PROMPT_MARKER_RE = /<<<\s*IMAGE[_\s-]*0?(\d{1,2})[_\s-]*PROMPT[_\s-]*START\s*>>>/gi;
/** 名称像「一句英文话」而不是槽位标题时丢弃（句号/叹号/问号收尾）。 */
const SENTENCE_TAIL_RE = /[.。!?！？]$/;

/** 从规划文本中提取槽位（同一编号取首次出现）。
 * 2026-11-17：原实现只认 `Image 01｜Hero` 一种写法。分批输出 + 续写时，
 * 第 2 批常改用 Markdown 表格（`| 3 | 尺寸/比例图 |`）或编号列表（`03. 尺寸图`），
 * 导致「槽位标题 5 个（期望 10）」误判——内容其实齐全（实测 48974 字符含全部 10 段 Prompt）。
 * 这里改成三种格式都能解析，仍然「同编号取首次」，不会重复计数。
 * 2026-11-21：再加两处兜底——
 *   ① `<<<IMAGE_0N_PROMPT_START>>>` 块标记也计入槽位（块存在即槽位存在，不依赖标题写法）；
 *   ② 标题正则的 `\s*` 改为 `[ \t]*`：原写法会吃掉换行，「…different from Image 06:」把下一行
 *      英文句子抓成槽名，凭空多一个假槽位。
 * 返回值新增 `named`：false 表示该槽位只有 Prompt 块、没有可解析的标题（分类按 other 处理）。 */
export function parseImageSlots(text) {
    const src = String(text || "");
    const names = new Map();
    const markers = new Set();
    let m;
    // ① Prompt Pack 块标记（最可靠）
    while ((m = PROMPT_MARKER_RE.exec(src)) !== null) {
        const num = Number(String(m[1]).replace(/^0+(?=\d)/, ""));
        if (num >= 1 && num <= 10)
            markers.add(num);
    }
    const push = (numRaw, nameRaw) => {
        const num = Number(String(numRaw).replace(/^0+(?=\d)/, ""));
        const name = String(nameRaw || "")
            .replace(/^\*+|\*+$/g, "")
            .replace(/\s+/g, " ")
            .trim();
        if (num < 1 || num > 10 || !name || names.has(num))
            return;
        // 纯数字/纯符号不是槽位名
        if (!/[A-Za-z\u4e00-\u9fa5]/.test(name))
            return;
        // 一句英文话不是槽位名
        if (SENTENCE_TAIL_RE.test(name))
            return;
        names.set(num, name);
    };
    // ② Image 01｜Hero 主图 / Image 01 | Hero / Image 01: Hero / Image 01 — Hero
    const rePipe = /Image[ \t]*0?(\d{1,2})[ \t]*[｜|:：\-–—][ \t]*([^｜|\n:：]{1,60})/gi;
    while ((m = rePipe.exec(src)) !== null)
        push(m[1], m[2]);
    // ③ Markdown 表格行： | 3 | 尺寸/比例图（强制） | 只做尺寸 |
    const reRow = /^\s*\|\s*0?(\d{1,2})\s*\|\s*([^|\n]{1,60})\s*\|/gm;
    while ((m = reRow.exec(src)) !== null)
        push(m[1], m[2]);
    // ④ 编号列表： 03. 尺寸图 / 3、尺寸/比例图
    const reList = /^\s*0?(\d{1,2})\s*[.、)]\s*([^|\n]{2,60})$/gm;
    while ((m = reList.exec(src)) !== null)
        push(m[1], m[2]);
    const nums = [...new Set([...names.keys(), ...markers])]
        .filter((num) => num >= 1 && num <= 10)
        .sort((a, b) => a - b);
    return nums.map((num) => ({
        num,
        name: names.get(num) || `Image ${String(num).padStart(2, "0")}`,
        named: names.has(num)
    }));
}

export function classifySlot(name) {
    const t = String(name || "");
    if (SIZE_RE.test(t)) return "size";
    if (HERO_RE.test(t)) return "hero";
    if (SCENE_RE.test(t)) return "scene";
    if (MATERIAL_RE.test(t)) return "material";
    if (USAGE_RE.test(t)) return "usage";
    if (PACKAGE_RE.test(t)) return "package";
    if (INFO_RE.test(t)) return "infographic";
    if (TRUST_RE.test(t)) return "trust";
    return "other";
}

/**
 * 校验 10 图框架。
 * @returns {{ ok:boolean, critical:boolean, violations:string[], warnings:string[],
 *             slots:Array<{num:number,name:string,job:string}>, slotCount:number,
 *             sceneCount:number, portraitCount:number, slot3Job:string }}
 */
export function validateImageFramework(text) {
    const slots = parseImageSlots(text).map((s) => ({ ...s, job: classifySlot(s.name) }));
    const violations = [];
    const warnings = [];

    if (slots.length !== 10) {
        violations.push(`槽位标题 ${slots.length} 个（期望 10）`);
    }
    /* 有 Prompt 块但没有标题的槽位：按块计数放行，但必须留痕。
       不能静默通过——「10 段互异」这件事本来就靠标题证明，缺标题时证据是弱的。 */
    const unnamed = slots.filter((s) => s.named === false).map((s) => s.num);
    if (unnamed.length) {
        warnings.push(`槽位标题缺失：Image ${unnamed
            .map((num) => String(num).padStart(2, "0"))
            .join("、")}（按 Prompt 块计数放行，建议人工确认分工）`);
    }

    const slot3 = slots.find((s) => s.num === 3);
    const slot3Job = slot3 ? slot3.job : "missing";
    if (!slot3) {
        violations.push("缺少第 3 槽（尺寸/比例）");
    }
    else if (slot3.job !== "size") {
        violations.push(`第 3 槽不是尺寸/比例（实际：${slot3.name}）`);
    }

    const norm = (v) => String(v || "").replace(/\s+/g, "").toLowerCase();
    const nameCount = new Map();
    for (const s of slots) {
        const key = norm(s.name);
        nameCount.set(key, (nameCount.get(key) || 0) + 1);
    }
    const dup = [...nameCount.entries()].filter(([, c]) => c > 1).map(([k]) => k);
    if (dup.length) {
        violations.push(`槽位名称重复：${dup.join("、")}`);
    }

    const sceneCount = slots.filter((s) => s.job === "scene").length;
    const portraitCount = slots.filter((s) => s.job === "hero" || s.job === "trust").length;
    if (sceneCount > 2) {
        violations.push(`使用场景槽 ${sceneCount} 个（要求 ≤ 2）`);
    }
    if (portraitCount > 2) {
        warnings.push(`全身/肖像类槽 ${portraitCount} 个（要求 ≤ 2，建议检查）`);
    }

    return {
        ok: violations.length === 0,
        critical: violations.length > 0,
        violations,
        warnings,
        slots,
        slotCount: slots.length,
        sceneCount,
        portraitCount,
        slot3Job
    };
}
