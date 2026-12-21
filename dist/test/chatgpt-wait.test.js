import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ChatGptAdapter } from "../src/chatgpt-adapter.js";

describe("ChatGPT response waiting", () => {
    it("uses the native editor insertion path for a long prompt", async () => {
        const adapter = new ChatGptAdapter();
        let received;
        const prompt = "a".repeat(13_000);
        await adapter.insertComposerText({
            evaluate: async (_fn, value) => {
                received = value;
                return { written: true };
            }
        }, prompt);
        assert.equal(received, prompt);
    });
    it("does not upload the same image twice when ChatGPT resets its file input", async () => {
        const adapter = new ChatGptAdapter();
        const uploads = [];
        const imageInput = {
            count: async () => 1,
            isDisabled: async () => false,
            setInputFiles: async (paths) => uploads.push(paths)
        };
        const page = {
            locator: () => ({ first: () => imageInput })
        };
        adapter.requirePage = async () => page;
        adapter.composerAttachmentCount = async () => 0;
        adapter.checkImageUploadReady = async () => ({ ready: true });
        adapter.waitForAttachmentCount = async () => 1;
        adapter.clickAttachmentButton = async () => {
            throw new Error("不应对同一文件再次打开上传入口");
        };
        await adapter.uploadImages(["C:/tmp/bag.png"]);
        assert.deepEqual(uploads, [["C:/tmp/bag.png"]]);
    });
    it("reuses an image already attached to the composer", async () => {
        const adapter = new ChatGptAdapter();
        const page = {};
        adapter.requirePage = async () => page;
        adapter.composerAttachmentCount = async () => 1;
        await adapter.uploadImages(["C:/tmp/bag.png"]);
    });
    it("continues when the current ChatGPT UI has no standalone web-search menu", async () => {
        const adapter = new ChatGptAdapter();
        adapter.selectComposerTool = async () => {
            throw new Error("menu absent");
        };
        await assert.doesNotReject(() => adapter.enableWebSearch());
    });
    it("recognizes stopped thinking with no assistant output instead of waiting for the global timeout", async () => {
        const adapter = new ChatGptAdapter();
        const page = {
            locator: () => ({}),
            waitForTimeout: async () => undefined
        };
        adapter.requirePage = async () => page;
        adapter.stopButton = () => ({ isVisible: async () => false });
        adapter.messageSequence = async () => [];
        await assert.rejects(
            () => adapter.waitForResponseAfterPrompt("Research Prompt", {
                stoppedWithoutOutputGraceMs: 0
            }),
            { code: "CHATGPT_STOPPED_WITHOUT_OUTPUT" }
        );
        assert.equal(adapter.getWaitingState(), null);
    });
    it("honors a pause request before starting another polling cycle", async () => {
        const adapter = new ChatGptAdapter();
        const page = {
            locator: () => ({}),
            waitForTimeout: async () => undefined
        };
        adapter.requirePage = async () => page;
        adapter.messageSequence = async () => [];
        await assert.rejects(
            () => adapter.waitForResponseAfterPrompt("Research Prompt", {
                shouldPause: () => true
            }),
            { code: "WORKFLOW_PAUSED" }
        );
        assert.equal(adapter.getWaitingState(), null);
    });
});

describe("ChatGPT 图片上传入口预检（导航竞态误判回归）", () => {
    // 造一个「第 N 次调用返回不同结果」的 input mock，模拟 createBlankChat 导航后
    // React 尚未替换完页面的过渡态。
    function makeInput(sequence) {
        let i = 0;
        return {
            calls: () => i,
            count: async () => {
                const step = sequence[Math.min(i, sequence.length - 1)];
                const value = typeof step.count === "function" ? step.count() : step.count;
                // count=0 分支不会走到 isDisabled，必须在这里推进，否则下一次仍读同一格
                if (value === 0) i += 1;
                return value;
            },
            isDisabled: async () => {
                const step = sequence[Math.min(i, sequence.length - 1)];
                i += 1;
                if (step.disabled instanceof Error) throw step.disabled;
                return step.disabled;
            }
        };
    }
    function makePage(input) {
        return { locator: () => ({ first: () => input }) };
    }
    const fast = { retries: 3, intervalMs: 0 };

    it("导航后瞬时读到 disabled 时，重试到控件可用而不是直接判禁用", async () => {
        const adapter = new ChatGptAdapter();
        const input = makeInput([{ count: 2, disabled: true }, { count: 2, disabled: false }]);
        const result = await adapter.checkImageUploadReady(makePage(input), fast);
        assert.equal(result.ready, true);
    });

    it("导航期 isDisabled 抛错时，重试后仍能判为可用", async () => {
        const adapter = new ChatGptAdapter();
        const input = makeInput([
            { count: 2, disabled: new Error("Execution context was destroyed") },
            { count: 2, disabled: false }
        ]);
        const result = await adapter.checkImageUploadReady(makePage(input), fast);
        assert.equal(result.ready, true);
    });

    it("控件尚未渲染（count=0）时，重试到渲染出来", async () => {
        const adapter = new ChatGptAdapter();
        const input = makeInput([{ count: 0, disabled: false }, { count: 2, disabled: false }]);
        const result = await adapter.checkImageUploadReady(makePage(input), fast);
        assert.equal(result.ready, true);
    });

    it("持续 disabled 才是真的入口禁用，且保留原始错误文案", async () => {
        const adapter = new ChatGptAdapter();
        const input = makeInput([{ count: 2, disabled: true }]);
        const result = await adapter.checkImageUploadReady(makePage(input), fast);
        assert.equal(result.ready, false);
        assert.match(result.reason, /被禁用/);
    });

    it("持续读取失败时不谎报『被禁用』，而是说明读取失败", async () => {
        const adapter = new ChatGptAdapter();
        const input = makeInput([{ count: 2, disabled: new Error("CDP down") }]);
        const result = await adapter.checkImageUploadReady(makePage(input), fast);
        assert.equal(result.ready, false);
        assert.match(result.reason, /读取/);
        assert.doesNotMatch(result.reason, /被禁用/);
    });

    it("健康页面第一次就返回，不产生额外重试", async () => {
        const adapter = new ChatGptAdapter();
        const input = makeInput([{ count: 2, disabled: false }]);
        const result = await adapter.checkImageUploadReady(makePage(input), fast);
        assert.equal(result.ready, true);
        assert.equal(input.calls(), 1);
    });
});

describe("ChatGPT 模型弹层可见性判定（多 role=menu 回归）", () => {
    // 在 Node 里执行 page.evaluate 的回调：注入最小 document/getComputedStyle 假实现。
    function runEvaluate(menus, fn, arg) {
        const g = globalThis;
        const prev = { document: g.document, getComputedStyle: g.getComputedStyle, elementFromPoint: g.elementFromPoint };
        g.document = { querySelectorAll: (sel) => (sel === '[role="menu"]' ? menus : []) };
        g.getComputedStyle = () => ({ display: "flex", visibility: "visible" });
        g.elementFromPoint = () => null;
        try { return fn(arg); }
        finally {
            g.document = prev.document;
            g.getComputedStyle = prev.getComputedStyle;
            g.elementFromPoint = prev.elementFromPoint;
        }
    }
    function menu(w, h, text = "") {
        return {
            getBoundingClientRect: () => ({ width: w, height: h }),
            querySelector: () => null,
            textContent: text
        };
    }
    const pageWith = (menus) => ({ evaluate: async (fn, arg) => runEvaluate(menus, fn, arg) });

    it("隐藏占位菜单排在前、真实菜单排在后时，仍判定为已打开", async () => {
        const adapter = new ChatGptAdapter();
        // 复刻实测：22 个 0×0 隐藏节点 + 最后一个 254×84 可见
        const menus = [...Array(22).fill(0).map(() => menu(0, 0)), menu(254, 84, "第 3 项，共 3 项")];
        assert.equal(await adapter._isModelMenuOpen(pageWith(menus)), true);
    });

    it("全部为 0×0 隐藏节点时才判定未打开", async () => {
        const adapter = new ChatGptAdapter();
        const menus = [...Array(22).fill(0).map(() => menu(0, 0))];
        assert.equal(await adapter._isModelMenuOpen(pageWith(menus)), false);
    });

    it("强度档位从可见菜单读取，而不是第一个隐藏菜单", async () => {
        const adapter = new ChatGptAdapter();
        const menus = [menu(0, 0, ""), menu(254, 84, "第 3 项，共 3 项")];
        assert.equal(await adapter._readReasoningFromMenu(pageWith(menus)), "高");
    });

    it("没有可见菜单时强度返回空，不误取隐藏菜单文本", async () => {
        const adapter = new ChatGptAdapter();
        const menus = [menu(0, 0, "第 1 项，共 3 项")];
        assert.equal(await adapter._readReasoningFromMenu(pageWith(menus)), "");
    });
});
