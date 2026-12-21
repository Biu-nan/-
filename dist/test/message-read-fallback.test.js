import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { ChatGptAdapter } from "../src/chatgpt-adapter.js";
import { PLANNING_COMPLETION_PROMPT } from "../src/config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");

/* 2026-11-17 回归：任务反复中断的两条真相
   ① 单条回复要求输出 10 张图（约 16k）→ ChatGPT 流式中断 → 内容只到 Image 02
   ② 中断后正文渲染在代码块里，sr-only 的 assistant 节点只含「ChatGPT 说：」
      → innerText 读不到 → 服务端一直等到 22 分钟超时 */

describe("规划输出必须分批，不再一次写完 10 图", () => {
  const prompt = readFileSync(path.join(ROOT, "prompts", "02_VISUAL_PLANNING_PROMPT.md"), "utf8");

  it("明确要求分两批，且第 1 批止于 Image 05", () => {
    assert.match(prompt, /必须分两批输出/);
    assert.match(prompt, /IMAGE_05_PROMPT_END/);
  });

  it("不再出现「一次性连续写完 10 图」的旧硬指令", () => {
    assert.doesNotMatch(prompt, /一次性、连续地写完 A \+ B \+ C 全部内容/);
    assert.doesNotMatch(prompt, /必须在本条回复中直接完成 A、B、C 三个部分，并完整输出 Image 01–10/);
  });

  it("说明分批原因（流式中断），避免模型自作主张一次写完", () => {
    assert.match(prompt, /连接已中断/);
  });

  it("续写指令只补未完成部分，且每批上限 5 个", () => {
    assert.match(PLANNING_COMPLETION_PROMPT, /只补全\*\*尚未输出\*\*/);
    assert.match(PLANNING_COMPLETION_PROMPT, /每批最多输出 5 个/);
    assert.match(PLANNING_COMPLETION_PROMPT, /已经输出过的 Image.*不要再写/);
    assert.doesNotMatch(PLANNING_COMPLETION_PROMPT, /必须完整输出从：/);
  });
});

describe("assistant 正文读取兜底（sr-only / 代码块）", () => {
  function makeAdapter({ turnsText, mainText }) {
    const adapter = new ChatGptAdapter();
    // 模拟：节点存在但 assistant 只含「ChatGPT 说：」
    const seq = [
      { role: "user", text: "prompt" },
      { role: "assistant", text: turnsText }
    ];
    adapter.legacySequenceUsable = async () => false;
    adapter.messageSequenceFromTurns = async () => seq;
    adapter.messageSequence = async () => seq;
    adapter.readMainFallbackText = async () => mainText;
    return adapter;
  }

  it("assistant 节点无正文时，改用 main 区文本", async () => {
    const body = "A. 产品视觉情报\n" + "x".repeat(400);
    const adapter = makeAdapter({ turnsText: "ChatGPT 说：", mainText: body });
    const seq = await adapter.readMessageSequence({ locator: () => ({}) });
    const assistant = seq.filter((m) => m.role === "assistant").map((m) => m.text);
    assert.equal(assistant.length, 1);
    assert.equal(assistant[0], body);
  });

  it("main 兜底文本过短（<200）时不采用，避免把上一轮当本轮", async () => {
    const adapter = makeAdapter({ turnsText: "ChatGPT 说：", mainText: "最新一条回复" });
    const seq = await adapter.readMessageSequence({ locator: () => ({}) });
    assert.ok(!seq.some((m) => m.role === "assistant" && m.text === "最新一条回复"));
  });

  it("assistant 节点本身有正文时，不触发兜底", async () => {
    const real = "y".repeat(500);
    const adapter = makeAdapter({ turnsText: real, mainText: "z".repeat(900) });
    const seq = await adapter.readMessageSequence({ locator: () => ({}) });
    const assistant = seq.filter((m) => m.role === "assistant").map((m) => m.text);
    assert.equal(assistant[0], real);
  });

  it("readMainFallbackText 取最后一个「ChatGPT 说：」之后，并裁掉 UI 噪声", async () => {
    const adapter = new ChatGptAdapter();
    const fakePage = { evaluate: async (fn) => fn() };
    const prev = globalThis.document;
    globalThis.document = {
      querySelector: (sel) => (sel === "main"
        ? { innerText: "你说：\n旧提问\nChatGPT 说：\n旧回复\n你说：\n新一轮提问\nChatGPT 说：\n# 正文内容\n<<<IMAGE_01_PROMPT_START>>>\n最新一条回复\n思考强度 High" }
        : null)
    };
    try {
      const text = await adapter.readMainFallbackText(fakePage);
      assert.equal(text, "# 正文内容\n<<<IMAGE_01_PROMPT_START>>>");
    } finally {
      globalThis.document = prev;
    }
  });

  it("只有用户提问、尚无 assistant 回复时，兜底必须返回空（否则会把 Prompt 当结果）", async () => {
    const adapter = new ChatGptAdapter();
    const fakePage = { evaluate: async (fn) => fn() };
    const prev = globalThis.document;
    globalThis.document = {
      querySelector: (sel) => (sel === "main"
        ? { innerText: "你说：\n" + "产品识别 Prompt ".repeat(200) }
        : null)
    };
    try {
      const text = await adapter.readMainFallbackText(fakePage);
      assert.equal(text, "");
    } finally {
      globalThis.document = prev;
    }
  });

  it("「ChatGPT 说：」排在最后一个「你说：」之前（旧回复）时，兜底返回空", async () => {
    const adapter = new ChatGptAdapter();
    const fakePage = { evaluate: async (fn) => fn() };
    const prev = globalThis.document;
    globalThis.document = {
      querySelector: (sel) => (sel === "main"
        ? { innerText: "ChatGPT 说：\n上一轮回复\n你说：\n本轮提问" }
        : null)
    };
    try {
      const text = await adapter.readMainFallbackText(fakePage);
      assert.equal(text, "");
    } finally {
      globalThis.document = prev;
    }
  });
});
