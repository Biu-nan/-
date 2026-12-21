import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseImageSlots, validateImageFramework } from "../src/image-framework.js";

/* 2026-11-17 回归：分批 + 续写会让模型混用三种槽位写法。
   原解析只认 `Image 01｜Hero`，续写那批改用表格就被判「槽位标题 5 个（期望 10）」。 */

const TABLE_FORMAT = `
## B. 10 张高转化主图视觉动线规划表
| 槽 | 名称 | 唯一任务 |
|---|---|---|
| 1 | Hero 主图 | 一眼识别 |
| 2 | 核心特征证明 | 证明卖点 |
| 3 | 尺寸/比例图（强制） | 到底多大 |
| 4 | 材质/做工 | 材质质感 |
| 5 | 使用方式 | 怎么用 |
| 6 | 场景 A | 高频场景 |
| 7 | 场景 B | 第二场景 |
| 8 | 包装/礼赠/清单 | 收到什么 |
| 9 | 卖点信息图/对比 | 一图读懂 |
| 10 | 信任收尾 | 多角度 |
`;

const PIPE_FORMAT = `
Image 01｜Hero 主图
Image 02｜核心特征证明
Image 03｜尺寸/比例图
Image 04｜材质/做工
Image 05｜使用方式
`;

const LIST_FORMAT = `
01. Hero 主图
02. 核心特征证明
03. 尺寸/比例图
04. 材质/做工
05. 使用方式
06. 场景 A
07. 场景 B
08. 包装/礼赠/清单
09. 卖点信息图/对比
10. 信任收尾
`;

describe("槽位解析兼容多种格式", () => {
  it("Markdown 表格格式能解析出 10 个槽位", () => {
    const slots = parseImageSlots(TABLE_FORMAT);
    assert.equal(slots.length, 10, `实际 ${slots.length} 个`);
    assert.equal(slots[2].num, 3);
    assert.match(slots[2].name, /尺寸/);
  });

  it("Image 01｜ 管道格式能解析", () => {
    const slots = parseImageSlots(PIPE_FORMAT);
    assert.equal(slots.length, 5);
    assert.equal(slots[0].num, 1);
  });

  it("编号列表格式能解析出 10 个", () => {
    const slots = parseImageSlots(LIST_FORMAT);
    assert.equal(slots.length, 10, `实际 ${slots.length} 个`);
  });

  it("两种格式混用（分批续写实况）能合起来凑满 10 个", () => {
    const mixed = PIPE_FORMAT + "\n" + LIST_FORMAT.replace(/^0?[1-5][.、)]\s.*$/gm, "");
    const slots = parseImageSlots(mixed);
    assert.equal(slots.length, 10, `实际 ${slots.length} 个`);
  });

  it("同编号多次出现只取首次，不重复计数", () => {
    const dup = "Image 01｜Hero 主图\n| 1 | Hero 主图 |\n01. Hero 主图\n";
    const slots = parseImageSlots(dup);
    assert.equal(slots.length, 1);
  });

  it("纯数字/纯符号不当成槽位名", () => {
    const junk = "| 1 | 123 |\n| 2 | --- |\n";
    assert.equal(parseImageSlots(junk).length, 0);
  });

  it("表格格式 + 第 3 槽尺寸 → 框架校验通过", () => {
    const r = validateImageFramework(TABLE_FORMAT);
    assert.ok(!r.violations.some((v) => /槽位标题/.test(v)), `实际: ${JSON.stringify(r.violations)}`);
    assert.ok(!r.violations.some((v) => /第 3 槽/.test(v)), `实际: ${JSON.stringify(r.violations)}`);
  });
});

/* 2026-11-21 回归：实测 2026-11-21 那批规划 06–10 只输出 Prompt 块、没有标题行，
   旧实现数出 6 个槽位 ⇒ 硬拦截，流程锁死在 28%。
   另一半是「Image 06:」后面换行，旧正则的 \s* 吃掉换行把下一行英文句子当槽名。 */

const MARKER_ONLY = `
Image 01｜Hero 主图｜Ready-to-Generate Prompt
<<<IMAGE_01_PROMPT_START>>>
prompt body
<<<IMAGE_01_PROMPT_END>>>

Image 02｜核心特征证明｜Ready-to-Generate Prompt
<<<IMAGE_02_PROMPT_START>>>
prompt body
<<<IMAGE_02_PROMPT_END>>>

Image 03｜尺寸/比例图（强制）｜Ready-to-Generate Prompt
<<<IMAGE_03_PROMPT_START>>>
prompt body
<<<IMAGE_03_PROMPT_END>>>

<<<IMAGE_04_PROMPT_START>>>
prompt body
<<<IMAGE_04_PROMPT_END>>>
<<<IMAGE_05_PROMPT_START>>>
prompt body
<<<IMAGE_05_PROMPT_END>>>
<<<IMAGE_06_PROMPT_START>>>
prompt body
<<<IMAGE_06_PROMPT_END>>>
<<<IMAGE_07_PROMPT_START>>>
prompt body
<<<IMAGE_07_PROMPT_END>>>
<<<IMAGE_08_PROMPT_START>>>
prompt body
<<<IMAGE_08_PROMPT_END>>>
<<<IMAGE_09_PROMPT_START>>>
prompt body
<<<IMAGE_09_PROMPT_END>>>
<<<IMAGE_10_PROMPT_START>>>
prompt body
<<<IMAGE_10_PROMPT_END>>>
`;

const CROSS_LINE_TRAP = `
Make this scene clearly different from Image 06:

Indoor rather than outdoor.

Image 01｜Hero 主图
Image 02｜核心特征证明
Image 03｜尺寸/比例图
`;

describe("2026-11-21 框架校验误杀回归", () => {
  it("只有 Prompt 块、06–10 无标题 → 仍算 10 个槽位并通过", () => {
    const slots = parseImageSlots(MARKER_ONLY);
    assert.equal(slots.length, 10, `实际 ${slots.length} 个`);
    assert.equal(slots[5].num, 6);
    assert.equal(slots[5].named, false);

    const r = validateImageFramework(MARKER_ONLY);
    assert.equal(r.ok, true, `violations: ${JSON.stringify(r.violations)}`);
    assert.ok(
      r.warnings.some((w) => /槽位标题缺失/.test(w)),
      `缺少留痕警告: ${JSON.stringify(r.warnings)}`
    );
  });

  it("「Image 06:」换行后的英文句子不再被当成第 6 槽", () => {
    const slots = parseImageSlots(CROSS_LINE_TRAP);
    assert.equal(slots.length, 3, `实际 ${slots.map((s) => s.num).join(",")}`);
    assert.ok(!slots.some((s) => s.num === 6));
    assert.ok(!slots.some((s) => /Indoor rather than outdoor/.test(s.name)));
  });

  it("块标记与标题混用时不重复计数", () => {
    const mixed = "Image 01｜Hero 主图\n<<<IMAGE_01_PROMPT_START>>>\nbody\n<<<IMAGE_01_PROMPT_END>>>\n";
    const slots = parseImageSlots(mixed);
    assert.equal(slots.length, 1);
    assert.equal(slots[0].name, "Hero 主图");
  });
});
