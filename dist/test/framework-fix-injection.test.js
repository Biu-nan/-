import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { validateImageFramework } from "../src/image-framework.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const src = readFileSync(path.join(ROOT, "dist", "src", "automation-service.js"), "utf8");

/* 2026-11-17：框架校验失败后的重跑必须带违规点，否则模型必然再犯
   （实测：第 3 槽被写成「使用场景参考」，原实现只重建对话原样重发，重跑 1 次仍失败）。 */

describe("框架校验失败后的纠错回灌", () => {
  it("重跑会注入上一版 violations 与第 3 槽硬约束", () => {
    assert.match(src, /prevViolations/, "缺少 prevViolations 提取");
    assert.match(src, /imageFrameworkReport\?\.violations/, "未读取上一版违规点");
    assert.match(src, /本次为框架修正重跑/, "缺少纠错段落标题");
    assert.match(src, /第 3 槽必须是「尺寸\/比例图」/, "缺少第 3 槽硬约束");
    assert.match(src, /使用场景类槽位全篇最多 2 个/, "缺少场景槽上限约束");
    assert.match(src, /逐字对应/, "缺少槽位名称对齐约束");
  });

  it("纠错块只在存在 violations 时非空", () => {
    assert.match(src, /prevViolations\.length\s*\n?\s*\?/, "缺少条件判断");
    assert.match(src, /: "";/, "缺少空串兜底");
  });
});

describe("框架校验能识别本次的真实违规", () => {
  const badPlanning = `
## B. 10 张高转化主图视觉动线规划表
| 1 | Hero 主图 |
| 2 | 核心特征证明 |
| 3 | 使用场景参考 |
| 4 | 材质/做工 |
| 5 | 使用方式 |
| 6 | 场景 A |
| 7 | 场景 B |
| 8 | 包装/礼赠/清单 |
| 9 | 卖点信息图/对比 |
| 10 | 信任收尾 |
`;
  it("第 3 槽写成使用场景 → 判不通过", () => {
    const r = validateImageFramework(badPlanning);
    assert.equal(r.ok, false);
    assert.ok(r.violations.some((v) => /第 3 槽/.test(v)), `实际 violations: ${JSON.stringify(r.violations)}`);
  });

  it("第 3 槽写成尺寸/比例 → 该条通过", () => {
    const good = badPlanning.replace("| 3 | 使用场景参考 |", "| 3 | 尺寸/比例图 |");
    const r = validateImageFramework(good);
    assert.ok(!r.violations.some((v) => /第 3 槽不是尺寸/.test(v)), `实际 violations: ${JSON.stringify(r.violations)}`);
  });
});
