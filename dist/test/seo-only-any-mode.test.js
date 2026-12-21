import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { AutomationService } from "../src/automation-service.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const charmSrc = readFileSync(path.join(ROOT, "dist", "src", "bag-charm-service.js"), "utf8");
const insertSrc = readFileSync(path.join(ROOT, "dist", "src", "luxury-insert-service.js"), "utf8");

/* 2026-11-18：「仅 SEO 与商品文案」原本只允许标准 Listing 模式设置，
   挂件/内胆模式点一下就 409「仅标准 Listing 模式可以选择此任务目标」。
   文案 Prompt 并不依赖图片内容，所以三个模式都应可跳过作图。 */

function makeService(state) {
  const svc = Object.create(AutomationService.prototype);
  svc.store = {
    get: () => state,
    update: async (patch) => ({ ...state, ...patch })
  };
  return svc;
}

describe("仅 SEO 目标在任意流程模式都可设置", () => {
  it("挂件模式（bag_charm）可以设置 seo_content_only", async () => {
    const svc = makeService({ workflowMode: "bag_charm", running: false, autoRun: false });
    const next = await svc.selectStandardWorkflowGoal("seo_content_only");
    assert.equal(next.standardWorkflowGoal, "seo_content_only");
  });

  it("内胆模式（luxury_insert）也可以设置", async () => {
    const svc = makeService({ workflowMode: "luxury_insert", running: false, autoRun: false });
    const next = await svc.selectStandardWorkflowGoal("seo_content_only");
    assert.equal(next.standardWorkflowGoal, "seo_content_only");
  });

  it("运行中仍然禁止切换（保护不能丢）", async () => {
    const svc = makeService({ workflowMode: "bag_charm", running: true, autoRun: false });
    await assert.rejects(() => svc.selectStandardWorkflowGoal("seo_content_only"), /运行中/);
  });

  it("商品已开始（有会话或已完成阶段）仍然禁止切换", async () => {
    const svc = makeService({ workflowMode: "bag_charm", running: false, autoRun: false, completedPhase: "MVP1" });
    await assert.rejects(() => svc.selectStandardWorkflowGoal("seo_content_only"), /已开始/);
  });
});

describe("挂件/内胆的文案阶段放开作图前置检查", () => {
  it("挂件：seoOnly 时不再强制 6 张图", () => {
    assert.match(charmSrc, /const seoOnly = this\.store\.get\(\)\.standardWorkflowGoal === "seo_content_only"/);
    assert.match(charmSrc, /if \(!seoOnly && \(charm\.generatedImageNumbers\?\.length \?\? 0\) < TOTAL_CHARM_IMAGES\)/);
  });

  it("内胆：seoOnly 时不再强制 7 张图", () => {
    assert.match(insertSrc, /const seoOnlyInInsert = state\.standardWorkflowGoal === "seo_content_only"/);
    assert.match(insertSrc, /if \(!seoOnlyInInsert && \(insert\.generatedImageNumbers\?\.length \?\? 0\) < 7\)/);
  });
});
