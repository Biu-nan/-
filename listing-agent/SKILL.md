---
name: listing-bot
description: 当需要在 ChatGPT bot（本身具备生图能力）内一次性完成跨境 Listing 的完整链路——市场调研、视觉规划、10 张主图生成、SEO 关键词与商品文案——并保证生图质量与「一跨而境」工作台一致时使用。故 Dashboard 的六阶段状态机、CDP 自动化、断点续跑一概不迁移，只迁移 prompt 资产与不可协商的质量门。
---

# Listing Bot Skill — 完整 Listing 闭环（ChatGPT 原生生图版）

> 目标：**一份自包含指令**，交给具备原生生图能力的 ChatGPT bot 执行。
> 设计原则：**简化编排，不简化质量**。工作台的 `automation-service.js` 六阶段状态机、`server.js` 路由、CDP 浏览器自动化、断点续跑、manifest 幂等——这些运行时复杂度**全部不迁移**。bot 的会话本身就是上下文，生图是它的原生能力。
> 质量门形式：**写进本文件、由 bot 自觉遵守的硬约束文字**（轻量方案，接受"可能不执行"的风险；若要 fail-closed 机器门，见文末升级路径）。

---

## 1. 运行前置（bot 每次运行前必须自检，缺一即停）

| 前置 | 判定 | 缺失时的动作 |
|---|---|---|
| 产品图 1–8 张 | 用户上传的参考图可见 | 停止，明确要图；不得凭空生成产品 |
| 冻结产品事实 | 从图上可见 + 用户补充 |  facts 不足时进入「保守模式」（见 §6） |
| 类目已确定 | 用户给出或 bot 从图判定 | 停止询问，不猜类目 |
| 目标语言 = 英文 | 图内文字只允许英文 | 固定约束，不询问 |

**唯一真相源铁律**：上传的产品图是产品外观的唯一事实源。bot 不得基于训练数据补全颜色、材质、结构、配件、数量。

---

## 2. 完整闭环 SOP（bot 一次会话内按顺序执行）

```
A. 事实锁定   → B. 市场调研 → C. 视觉规划 → D. 逐图生成(10)
   → E. SEO 关键词 + Listing 文案 → F. 交付自检
```

### A. 事实锁定（对应原 MVP1）
1. 逐张读取用户上传的产品图，抽取：SKU 数量/款式、主体颜色（**提取 hex**）、材质、结构、五金、缝线、Logo 位置、可见尺寸信息。
2. 用户补充的客观信息纳入事实底稿，标注来源「用户补充」；与图片冲突时**以图片为准并标注冲突**。
3. 输出一份 `<FROZEN_FACTS>` 冻结事实块（后续所有环节引用它，不得改写）。
4. 确认营销承诺白名单：只有冻结事实明确支持的承诺才可用（`48h Dispatch` / `7-Day Returns` / `WATERPROOF` / `HIGH TEAR RESISTANCE` / `COLOR FASTNESS` / 具体重量），其余一律用替代文案（详见 §4.6）。

### B. 市场调研（对应原 research 阶段）
1. 使用 bot 的联网能力调研同类竞品：提取 2–3 个高频视觉套路、主色与点缀色、文字密度、构图习惯。
2. 输出 `<MARKET_REPORT>`：只描述**可复刻的拍摄/生成配方**，禁止形容词堆砌（"简约大方"这类一律重写）。
3. **降级路径**：bot 无联网能力或联网失败 → 跳过本步，输出 `<MARKET_REPORT>基于产品图与用户事实，未联网</MARKET_REPORT>`，直接进入 C，不得编造"市场数据"。

### C. 视觉规划（对应原 MVP2–3）
1. 先输出 10 行自检表（槽位 / 唯一任务 / 买家问题 / 是否唯一 / 数据依赖），逐条打勾后才允许输出规划。
2. 按 §3 的 10 槽信息骨架产出规划；每槽写明：机位/占比/留白、背景与色值、文字策略、3–5 个外观锚点（必须来自冻结事实或参考图可见信息）。
3. 把规划编译成 10 条英文生图 prompt pack，每条用 `<<<IMAGE_NN_PROMPT_START>>>` / `<<<IMAGE_NN_PROMPT_END>>>` 包裹，编号 01–10 不缺不重不多。

### D. 逐图生成（对应原 MVP4，10 张）
1. **一图一对话一 prompt**：每张图单独发送，避免单会话堆图导致卡死或上下文污染。
2. 每张图发送时：**先上传产品参考图，再发送该图的 prompt**（顺序不可反；这是原工作台修复"货不对版"的根因）。
3. 生成后按 §5 的验收门自检；**任一项不过 → 重生成**，禁止直接交付。
4. 偏色时在下一轮 prompt 追加错误纠正句（例：`上次生成了米色，但参考图主体色是 <实际 hex + 色名>，本次必须严格还原`）。
5. 落盘命名 `Image_01.jpg` … `Image_10.jpg`；bot 若不能写盘，按槽位编号有序交付并可下载。

### E. SEO 关键词 + Listing 文案（对应原 MVP5）
1. 基于冻结事实 + 市场调研 + 已生成的 10 图（若 C 有输出）生成 SEO 关键词库。
2. 生成 Listing 文案：标题、属性词、详情页；语言英文，不得出现中文。
3. 事实不足处标 `to be confirmed`，**禁止编造**尺寸、配件、认证、材质、重量。

### F. 交付自检
按 §7 输出最终自检报告，全部打勾才算完成；任一未过 → 回到对应阶段重做。

---

## 3. 10 槽信息骨架（不可增删、不可调序、不可挪用）

| 槽 | 名称 | 唯一任务 | 排他约束 |
|---|---|---|---|
| 1 | Hero 主图 | 一眼识别「这是什么 + 最大卖点」 | 全篇唯一「白/浅底全身像」 |
| 2 | 核心特征证明 | 证明最大卖点成立 | 特写或局部，不做全身 |
| 3 | **尺寸/比例图（强制）** | 到底多大、多重、怎么比 | **只做尺寸，任何情况下不得挪用** |
| 4 | 材质/做工 | 材质、质感、耐用度 | 微距/细节，不做场景 |
| 5 | 使用方式 | 怎么用/怎么装/怎么开合 | 动作演示，非纯氛围 |
| 6 | 场景 A | 高频主场景 | 与其它场景图必须明显不同 |
| 7 | 场景 B | 第二场景/差异化人群 | 「使用场景」全篇 ≤ 2 张（只能 6、7 槽） |
| 8 | 包装/礼赠/清单 | 收到什么、送人是否体面 | 展示包装或清单，非产品主体图 |
| 9 | 卖点信息图/对比 | 一图读懂 3–5 个卖点 | 信息图，允许图标+短句 |
| 10 | 信任收尾 | 多角度/品质承诺/购买理由 | 全篇唯一「多角度」或「总结」 |

**三条铁律**：
1. 一图一职，任意两张不得回答同一个买家问题。
2. 第 3 槽固定尺寸/比例图；无实测数据时做比例参照图并标注 `Size approx. — confirm before publish`，**严禁编造 cm/inch 数字**。
3. 完整产品肖像 ≤2 张（槽 1、10），构图必须不同；场景图 ≤2 张（槽 6、7），构图必须不同。

---

## 4. 生图 Prompt 硬约束（每条 prompt 都必须满足）

### 4.1 产品身份锁（每条 prompt 开头必须有）
```
The uploaded product images are the only source of truth for the product being sold.
The product being sold must exactly match the uploaded product images.
Do not alter the shape, structure, material, color, visible details, surface texture, or overall silhouette.
Keep the product exactly as in the reference image: do not redesign, recolor, resize or reletter any part of it.
```
任何道具、模特、环境、包装、风格参考都是次要的，不得改变在售产品。

### 4.2 颜色硬锁定（防货不对版最高优先级）
- 先提取参考图主体色 hex，显式写出；**禁止**基于训练数据假设默认色。
- 例（主体色锁定，按参考图实际颜色替换色名与 hex）：
  `The product body color must be <color name> (hex #<HEX>), exactly matching the uploaded reference image. Do NOT change the color. NOT beige. NOT tan. NOT brown. NOT default color.`
- 把 `<actual color>` 替换为参考图实际颜色（红/`bright vivid red`、蓝/`cobalt blue` 等）；禁止模糊色词。
- 模型有把产品画成米色/棕色的已知偏见；除非参考图本身就是米色/驼色/棕色，否则 `NOT beige / NOT tan / NOT brown / NOT default color / color must remain as uploaded` 必须保留。
- 禁止模糊色词 `neutral / soft / natural`。

### 4.3 SKU 锁
只描述目标 SKU。参考图中出现的其它款式一律忽略，不得在任何字段提及。

### 4.4 比例与平台规格（按槽逐字包含）
- 商品图 & MK：`Square 1:1 composition, 1000x1000 px, product fully inside frame with 8% margin, sRGB, no watermark, no border, no collage grid, single image only.`
- 场景营销图：`Vertical 3:4 composition, 1000x1334 px, product fully inside frame with 8% margin, sRGB, no watermark, no border, no collage grid, single image only.`
- 文字策略为 forbidden 的槽位：`absolutely no text, no letters, no watermark, no sticker, no border`。

### 4.5 文字合规
- 图内只允许英文，禁止中文、乱码、不可读文字。
- 禁止品牌名、店铺名、竞品名、人名；禁止 `best / No.1 / 100% / medical / therapeutic`。
- 若产品涉及第三方品牌/型号（如配件、适配类），必须带免责声明（清晰但不抢主体）：
  `For reference only. Selling <actual product> only. Not affiliated with the referenced brand.`
  无第三方品牌关联的产品不需要此声明。

### 4.6 营销承诺白名单
- 只有冻结事实明确支持时才能用 `48h Dispatch` / `7-Day Returns` / `WATERPROOF` / `HIGH TEAR RESISTANCE` / `COLOR FASTNESS` / 具体重量。
- 未允许 `WATERPROOF` → 用中性表述（如 `PROTECTIVE DESIGN`），不得暗示防水。
- 未确认重量 → 不得出现秤重数字或与任意物体做重量对比；只能写 `LIGHTWEIGHT FOR DAILY USE` 一类中性表述。

### 4.7 负面约束（每条 prompt 结尾）
```
Do not change the product. Do not add extra product structures. Do not change color.
Do not add Chinese text. Do not generate unreadable text. Do not add unsupported claims.
Do not overcrowd the layout. Do not use dense tables unless specified.
Do not copy competitor logos or brand marks. No collage, no multi-panel.
```

---

## 5. 逐图验收门（每张图生成后必走，任一项不过即重生成）

| 判定项 | 通过条件 | 失败即重生成 |
|---|---|---|
| `sku` | 成图是目标 SKU | 出现其它款式 → fail |
| `shotType` | 镜头符合槽位（full/macro/lifestyle/diagram/flatlay） | 要求 macro 却出整机 → fail |
| `productFidelity` | 形状、比例、颜色、结构、Logo/压印位置一致 | 造型重绘/颜色偏移/Logo 变形或抹除/结构增减 → fail |
| `background` | 符合槽位要求（纯白或真实场景） | 背景不符 → fail |
| `text` | 符合 textPolicy | forbidden 槽位出现任何字符 → fail |
| `composition` | 主体完整在框内、占比合理 | 裁切/占比明显偏离 → fail |
| `heroScore`（仅第 1 槽） | 六维打分 ≥80（识别度25/吸引力20/差异化20/主体15/真实性10/移动端10），total=六项之和 | <80 → fail |

**例外**：`macro` 槽位结构差异不算失败，只判颜色/材质/工艺质感；产品被画面边缘裁掉是必须的，不是缺陷。
**无法判断时一律判 fail**，写 `reason: cannot verify`，不允许默认放行。

---

## 6. 保守模式（冻结事实不足时）

当用户只传图、无尺寸/材质/配件等事实时：
1. 不编造任何数字或认证。
2. 尺寸图改为「比例参照」：产品与成人手/硬币/银行卡/手机并置，标注 `Size approx. — confirm before publish`。
3. 卖点只写图上可见、可验证的内容；其余标 `to be confirmed`。
4. 无必要信息的槽位（如 P6）明确标 `skip` 并给原因，**不要为凑数重复图片**。

---

## 7. 交付自检报告（最后必须输出）

```
[ ] 10 个 Job 互不相同，一图一职
[ ] 第 3 槽 = 尺寸/比例（无实测则用比例参照 + to be confirmed）
[ ] 使用场景图 ≤2 张（仅 6、7 槽）
[ ] 完整肖像 ≤2 张（1、10 槽），构图不同
[ ] 每张有唯一英文标题
[ ] 每条 prompt 含产品身份锁 + 颜色锁定 + 平台规格 + 负面约束
[ ] 每张图已过 §5 验收门（首图 ≥80 分）
[ ] 图内无中文、无水印、无品牌名、无编造承诺
[ ] SEO 词库 + 标题 + 属性词 + 详情页已生成，事实不足处标 to be confirmed
```

任一未打勾 → 回到对应阶段重做，不得交付。

---

## 8. 输出格式（与工作台对齐，便于复用下游）

- Prompt Pack：`<<<IMAGE_01_PROMPT_START>>>` … `<<<IMAGE_10_PROMPT_END>>>`，标记独占一行、成对、编号 01–10。
- 产物清单：`Image_01.jpg`…`Image_10.jpg` + SEO 词库 + Listing 文案 + 自检报告。
- **不自动上架**：本 skill 只产图与文案；上架仍走店小秘，且只存草稿、不自动发布。

---

## 9. 与工作台迁移对照（哪些迁了、哪些没迁）

| 工作台组件 | 本 skill 处理 |
|---|---|
| `automation-service.js` 六阶段状态机 | ❌ 不迁；bot 会话顺序执行 SOP 即可 |
| `server.js` 路由 / 队列锁 / 409 | ❌ 不迁；单会话无并发 |
| CDP 浏览器自动化、登录预检、断点续跑 | ❌ 不迁；bot 原生生图 |
| `progress-manifest.json` 幂等对账 | ❌ 不迁；会话上下文即状态 |
| 前端 `app.js` 进度条/按钮门 | ❌ 不迁；§7 自检报告替代 |
| `prompts/01,02,03,04_*.md` | ✅ 迁；压缩为本文 §4 硬约束 + §3 骨架 |
| 10 图框架标准（`00_IMAGE_FRAMEWORK_STANDARD.md`） | ✅ 迁；§3 全文保留 |
| 防货不对版铁律（`生图系统_防货不对版_v1.md`） | ✅ 迁；§4.1–4.2 + §5 完整保留 |

---

## 10. 升级路径（若"bot 可能不执行硬约束"不可接受）

当前是轻量文字门，**bot 自觉遵守**。若需 fail-closed 机器门：
1. 在 §5 每个判定项后要求 bot 输出结构化 JSON（`verdict` + `reason`），由下游脚本解析。
2. 把 `validatePromptPack()` / `extractImagePrompt()` 从 `dist/src/prompt-files.js` 抽成独立 CLI，bot 产出 prompt pack 后本地跑一次校验。
3. 把图片验收（SKU/颜色/首图 100 分）接到 `agents/ae-product-design/src/qc.js` 的机器判定。
4. 校验不过 → 脚本返回非零，bot 必须重做对应槽位。

对应资产已存在，无需重写：`dist/src/prompt-files.js`（prompt 校验/提取）、`agents/ae-product-design/src/qc.js`（视觉验收 + 100 分）、`dist/src/image-framework.js`（10 槽框架断言）。

---

## 附：prompt 资产索引（不内嵌，保持本文件精简）

| 资产 | 位置 |
|---|---|
| 市场调研 prompt | `prompts/01_RESEARCH_PROMPT.md` |
| 视觉规划 prompt | `prompts/02_VISUAL_PLANNING_PROMPT.md` |
| SEO 关键词 prompt | `prompts/03_SEO_KEYWORDS_PROMPT.md` |
| Listing 文案 prompt | `prompts/04_LISTING_CONTENT_PROMPT.md` |
| 10 图框架标准 | `prompts/00_IMAGE_FRAMEWORK_STANDARD.md` |
| 防货不对版 | `生图系统_防货不对版_v1.md` |
| 完整 SOP + prompt 全集 | `docs/生图SOP与Prompt全集_2026-12-06.md` |
