import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AutomationService } from "../src/automation-service.js";
import { RoutineScheduler } from "../src/routine-scheduler.js";
import { RUN_STATUS } from "../src/routine-task-service.js";

/* 2026-11-17 回归：任务被反复中断的两条根因。
   ① waitForStageResponse 丢弃 stallDetectMs ⇒ 所有阶段锁死 3 分钟 ⇒ 联网调研被误判停滞
   ② routine 把主流程残留 error 当自己的失败 ⇒ rt-insert-selection 连挂 10 次 */

function makeScheduler(state) {
  const s = Object.create(RoutineScheduler.prototype);
  s.store = { get: () => state };
  return s;
}

describe("阶段停滞预算透传", () => {
  function makeService(ai) {
    const svc = Object.create(AutomationService.prototype);
    svc.store = { get: () => ({ pauseRequested: false }) };
    // ai 在原型上是只读 getter，实例上需用 defineProperty 遮蔽
    Object.defineProperty(svc, "ai", { value: ai, configurable: true, writable: true });
    return svc;
  }

  it("把 stallDetectMs 真正传给适配器（否则按阶段配置形同虚设）", async () => {
    let captured;
    const svc = makeService({
      waitForResponseAfterPrompt: async (_fp, opts) => { captured = opts; return "ok"; }
    });
    await svc.waitForStageResponse("FP", { label: "市场调研", stallDetectMs: 600_000 });
    assert.equal(captured.stallDetectMs, 600_000);
  });

  it("modelProfile 等其它选项同样透传，不被精简掉", async () => {
    let captured;
    const svc = makeService({
      waitForResponseAfterPrompt: async (_fp, opts) => { captured = opts; return "ok"; }
    });
    const profile = { model: "GPT-5.6 Sol", reasoning: "高" };
    await svc.waitForStageResponse("FP", { label: "视觉规划", modelProfile: profile, stallDetectMs: 360_000 });
    assert.deepEqual(captured.modelProfile, profile);
    assert.equal(captured.stallDetectMs, 360_000);
  });

  it("shouldPause 始终由 store 实时计算，不被调用点覆盖", async () => {
    let captured;
    const svc = makeService({
      waitForResponseAfterPrompt: async (_fp, opts) => { captured = opts; return "ok"; }
    });
    // 调用点传一个假 shouldPause，也应被 store 的实现覆盖
    await svc.waitForStageResponse("FP", { shouldPause: () => true });
    assert.equal(typeof captured.shouldPause, "function");
    assert.equal(captured.shouldPause(), false);
  });
});

describe("例行任务不得被主流程残留错误连坐", () => {
  it("执行前后错误相同（残留）→ 不算失败", () => {
    const s = makeScheduler({
      stage: "FAILED",
      error: "ChatGPT 回复生成停滞",
      luxuryInsert: { marketRadarCandidates: [{ id: 1 }, { id: 2 }] }
    });
    const outcome = s.readOutcome({ stage: "FAILED", error: "ChatGPT 回复生成停滞" });
    assert.equal(outcome.status, RUN_STATUS.AWAITING_CONFIRM);
    assert.equal(outcome.artifact, "2 个候选");
  });

  it("执行后新出现 error → 判失败", () => {
    const s = makeScheduler({
      stage: "FAILED",
      error: "本次新错误",
      luxuryInsert: { marketRadarCandidates: [] }
    });
    const outcome = s.readOutcome({ stage: "RUNNING", error: null });
    assert.equal(outcome.status, RUN_STATUS.FAILED);
    assert.match(outcome.error, /本次新错误/);
  });

  it("stage 新变为 FAILED（原不是）→ 判失败，即使 error 文本相同", () => {
    const s = makeScheduler({
      stage: "FAILED",
      error: "同一个错误文本",
      luxuryInsert: { marketRadarCandidates: [] }
    });
    const outcome = s.readOutcome({ stage: "RUNNING", error: "同一个错误文本" });
    assert.equal(outcome.status, RUN_STATUS.FAILED);
  });

  it("无候选时仍失败，不因基线豁免而漏报", () => {
    const s = makeScheduler({
      stage: "COMPLETED",
      error: null,
      luxuryInsert: { marketRadarCandidates: [] }
    });
    const outcome = s.readOutcome({ stage: "COMPLETED", error: null });
    assert.equal(outcome.status, RUN_STATUS.FAILED);
    assert.equal(outcome.error, "NO_CANDIDATES");
  });
});
