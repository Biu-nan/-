import assert from "node:assert/strict";
import { describe, it, beforeEach, after } from "node:test";
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';
const originalCwd=process.cwd(),originalUserDir=process.env.USER_DATA_DIR;
const sandbox=await mkdtemp(path.join(os.tmpdir(),'ykb-listing-test-'));
process.chdir(sandbox);process.env.USER_DATA_DIR=sandbox;
const {AutomationService}=await import('../src/automation-service.js');
const {OUTPUT_DIR,PRODUCT_ROOT}=await import('../src/config.js');
const withinSandbox=directory=>path.resolve(directory).startsWith(path.resolve(sandbox)+path.sep);
beforeEach(async()=>{assert(withinSandbox(PRODUCT_ROOT));await rm(PRODUCT_ROOT,{recursive:true,force:true});await mkdir(PRODUCT_ROOT,{recursive:true});});
after(async()=>{process.chdir(originalCwd);if(originalUserDir===undefined)delete process.env.USER_DATA_DIR;else process.env.USER_DATA_DIR=originalUserDir;assert(path.resolve(sandbox).startsWith(path.resolve(os.tmpdir())+path.sep)&&path.basename(sandbox).startsWith('ykb-listing-test-'));await rm(sandbox,{recursive:true,force:true});});
// Synthetic text checks the handoff and file-readback contract, not commercial quality.
const seoReport='Synthetic keyword report: verified fixture terms and their intended slots.\n'.repeat(6);
const listingReport='Synthetic Listing handoff: a source-bound product description for this fixture, with title, attributes and review notes.\n'.repeat(8);
test('isolates artifact writes from the source and business data directories',()=>{
    assert(OUTPUT_DIR.startsWith(path.resolve(os.tmpdir())+path.sep),'listing test output must be in a task-owned temporary directory');
});
function promptPack() {
    return Array.from({ length: 10 }, (_, index) => {
        const number = String(index + 1).padStart(2, "0");
        const finalPrompt = index === 0
            ? "Create a collage grid that references Image 02."
            : `Create Image ${number} only with a distinct product composition.`;
        return [
            `<<<IMAGE_${number}_PROMPT_START>>>`,
            `## Image ${number} Ready-to-Generate Prompt`,
            `- Funnel Stage: proof`,
            `- Buyer Question: Buyer question ${number}`,
            `- Core Selling Point: Core selling point ${number}`,
            `- Visual Proof: Visual proof ${number}`,
            `- English Copy on Image: Headline ${number}`,
            `- Final Image Generation Prompt: ${finalPrompt}`,
            `<<<IMAGE_${number}_PROMPT_END>>>`
        ].join("\n");
    }).join("\n\n");
}
function state(patch = {}) {
    return {
        stage: "IDLE",
        message: "test",
        running: false,
        workflowMode: "standard_listing",
        standardWorkflowGoal: "full_listing",
        researchCompleted: true,
        browserStarted: false,
        provider: "chatgpt",
        imageCount: 1,
        imageNames: ["product.jpg"],
        updatedAt: new Date(0).toISOString(),
        ...patch
    };
}
class FakeStore {
    current;
    constructor(initial) {
        this.current = initial;
    }
    get() {
        return structuredClone(this.current);
    }
    async update(patch) {
        this.current = {
            ...this.current,
            ...patch,
            updatedAt: new Date().toISOString()
        };
        return this.get();
    }
}
class FakeAiAdapter {
    prompts = [];
    uploadedPaths = [];
    events = [];
    completedResponses = new Map();
    userPrompts = new Set();
    waitResponses = new Map();
    async launch() {
        throw new Error("not used");
    }
    async checkReady() {
        return { ready: true, status: "ready", url: "about:blank" };
    }
    async createBlankChat() {
        return "chat://new";
    }
    async openChat(chatUrl) {
        return chatUrl;
    }
    async uploadImages(paths) {
        this.uploadedPaths.push(paths);
        this.events.push("upload-images");
        return {attached:true};
    }
    async enableWebSearch() { }
    async enableImageCreation() { }
    async generatedImageLastSrc() { return 'fixture:previous-image'; }
    async waitForGeneratedImageAndDownload(_previousGeneratedImageSrc, outputPath) {
        assert(withinSandbox(outputPath));
        await mkdir(path.dirname(outputPath),{recursive:true});
        await writeFile(outputPath,'synthetic-image-download');
    }
    async recoverCompletedGeneratedImages() {
        return [];
    }
    async generatedImageCount() {
        return 0;
    }
    async saveLatestCompletedGeneratedImage() {
        return false;
    }
    async sendPromptOnce(prompt, fingerprint) {
        this.prompts.push(prompt);
        this.userPrompts.add(fingerprint);
        this.events.push("send-prompt");
        return this.prompts.length;
    }
    async recoverCompletedResponse(fingerprint) {
        return this.completedResponses.get(fingerprint);
    }
    async hasUserPrompt(fingerprint) {
        return this.userPrompts.has(fingerprint);
    }
    async hasUserPromptStrict(fingerprint) {
        return this.userPrompts.has(fingerprint);
    }
    async waitForResponseAfterPrompt(fingerprint) {
        return this.waitResponses.get(fingerprint) ?? "";
    }
    currentUrl() {
        return "chat://current";
    }
}
describe("standard listing image generation", () => {
    it("does not hard-stop image generation on storyboard or prompt-pack QC failures", async () => {
        const store = new FakeStore(state({
            completedPhase: "MVP3",
            promptPackValid: true,
            planningText: promptPack(),
            chatUrl: "chat://existing",
            generatedImageNumbers: [2, 3, 4, 5, 6, 7, 8, 9, 10],
            outputFiles: Array.from({ length: 9 }, (_, index) => `Image_${String(index + 2).padStart(2, "0")}.jpg`)
        }));
        const ai = new FakeAiAdapter();
        const visualAssets = {
            currentProductId: async () => "product-1",
            validateGenerationInput: async () => ({
                product_id: "product-1",
                image_number: "01",
                prompt_version: "single-image-v1",
                reference_image_asset_ids: [],
                reference_image_hashes: [],
                active_reference_set_id: "reference-1",
                identity_lock_version: "identity-1",
                warnings: [],
                reference_image_paths: [
                    "/tmp/current-product-front.jpg",
                    "/tmp/current-product-side.png"
                ]
            }),
            logGeneration: async () => undefined
        };
        const service = new AutomationService(store, { chatgpt: ai, gemini: ai }, visualAssets);
        await service.generateImages();
        assert.equal(ai.prompts.length, 1);
        assert.deepEqual(ai.uploadedPaths, [[
                "/tmp/current-product-front.jpg",
                "/tmp/current-product-side.png"
            ]]);
        assert.deepEqual(ai.events, ["upload-images", "send-prompt"]);
        assert.deepEqual(store.current.generatedImageNumbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        assert.equal(store.current.completedPhase, "MVP4");
        assert.ok(store.current.outputFiles?.includes("Image_01.jpg"));
        assert.equal(await readFile(path.join(OUTPUT_DIR,'Image_01.jpg'),'utf8'),'synthetic-image-download');
    });
});
describe("standard listing SEO and content handoff", () => {
    it("sends listing content with a stable backend fingerprint", async () => {
        const store = new FakeStore(state({
            completedPhase: "MVP4",
            chatUrl: "chat://existing",
            seoKeywordText: seoReport,
            skipProductFacts: true,
            generatedImageNumbers: Array.from({ length: 10 }, (_, index) => index + 1)
        }));
        const ai = new FakeAiAdapter();
        ai.waitResponses.set("AliExpress Listing Commercial Delivery Prompt", listingReport);
        const service = new AutomationService(store, {
            chatgpt: ai,
            gemini: ai
        });
        await service.generateSeoListingContent();
        assert.ok(ai.prompts.some((prompt) => prompt.includes("AliExpress Listing Commercial Delivery Prompt")));
        assert.equal(store.current.completedPhase, "MVP5");
        assert.equal(store.current.listingContentText, listingReport);
        assert.equal((await readFile(path.join(OUTPUT_DIR,'04_LISTING_CONTENT.md'),'utf8')).trim(),listingReport.trim());
    });
    it("recovers listing content only when the previously sent Chinese prompt is confirmed", async () => {
        const store = new FakeStore(state({
            completedPhase: "MVP4",
            chatUrl: "chat://existing",
            seoKeywordText: seoReport,
            skipProductFacts: true,
            generatedImageNumbers: Array.from({ length: 10 }, (_, index) => index + 1)
        }));
        const ai = new FakeAiAdapter();
        ai.userPrompts.add("AliExpress 通用 Listing 标题 属性词 轻详情页生成 Prompt");
        ai.waitResponses.set("AliExpress 通用 Listing 标题 属性词 轻详情页生成 Prompt", listingReport);
        ai.completedResponses.set("AliExpress 通用 Listing 标题 属性词 轻详情页生成 Prompt", listingReport);
        const service = new AutomationService(store, {
            chatgpt: ai,
            gemini: ai
        });
        await service.generateSeoListingContent();
        assert.equal(ai.prompts.length, 0);
        assert.equal(store.current.completedPhase, "MVP5");
        assert.equal(store.current.listingContentText, listingReport);
    });
    it('does not reuse an unbound assistant fallback as a completed Listing',async()=>{
        const store=new FakeStore(state({completedPhase:'MVP4',chatUrl:'chat://existing',seoKeywordText:seoReport,skipProductFacts:true,generatedImageNumbers:[1,2,3,4,5,6,7,8,9,10]}));
        const ai=new FakeAiAdapter();ai.completedResponses.set('AliExpress 通用 Listing 标题 属性词 轻详情页生成 Prompt','unbound assistant fallback');ai.waitResponses.set('AliExpress Listing Commercial Delivery Prompt',listingReport);
        await new AutomationService(store,{chatgpt:ai,gemini:ai}).generateSeoListingContent();
        assert.equal(ai.prompts.length,1);assert.equal(store.current.listingContentText,listingReport);assert.equal(store.current.completedPhase,'MVP5');
    });
    for(const short of ['seo','listing'])it('does not mark completion when '+short+' artifact is below the existing readback threshold',async()=>{
        const store=new FakeStore(state({completedPhase:'MVP4',chatUrl:'chat://existing',seoKeywordText:short==='seo'?'short':seoReport,skipProductFacts:true,generatedImageNumbers:[1,2,3,4,5,6,7,8,9,10]}));
        const ai=new FakeAiAdapter();ai.waitResponses.set('AliExpress Listing Commercial Delivery Prompt',short==='listing'?'short':listingReport);
        await new AutomationService(store,{chatgpt:ai,gemini:ai}).generateSeoListingContent();
        assert.equal(store.current.stage,'FAILED');assert.equal(store.current.completedPhase,'MVP4');assert.match(store.current.error,/产物校验未通过/);
    });
});
describe("standard listing interruption recovery", () => {
    it("uses one short recovery prompt when ChatGPT stops without output", async () => {
        const store = new FakeStore(state({ stage: "WAITING_FOR_RESEARCH", running: true }));
        const ai = new FakeAiAdapter();
        ai.userPrompts.add("Research Prompt");
        ai.waitForResponseAfterPrompt = async (fingerprint) => {
            if (fingerprint === "Research Prompt") {
                const error = new Error("ChatGPT 已停止思考但未返回回复：Research Prompt");
                error.code = "CHATGPT_STOPPED_WITHOUT_OUTPUT";
                throw error;
            }
            return "recovered research";
        };
        const service = new AutomationService(store, { chatgpt: ai, gemini: ai });
        const result = await service.waitForStageResponse("Research Prompt", {
            label: "市场调研",
            recoveryStage: "RECOVERING_RESEARCH"
        });
        assert.equal(result, "recovered research");
        assert.equal(ai.prompts.length, 1);
        assert.match(ai.prompts[0], /上一条「市场调研」任务已发送/);
        assert.match(ai.prompts[0], /Research Prompt · Workflow Recovery/);
        assert.equal(store.current.stage, "RECOVERING_RESEARCH");
    });
    it("keeps an active workflow stage when checking browser health", async () => {
        const store = new FakeStore(state({
            stage: "WAITING_FOR_RESEARCH",
            message: "正在等待市场调研回复…",
            running: true,
            autoRun: true,
            chatUrl: "https://chatgpt.com/c/test"
        }));
        const ai = new FakeAiAdapter();
        ai.checkReady = async () => ({
            ready: true,
            status: "ready",
            url: "https://chatgpt.com/c/test",
            imageUpload: { ready: true }
        });
        const service = new AutomationService(store, { chatgpt: ai, gemini: ai });
        await service.recheck();
        assert.equal(store.current.stage, "WAITING_FOR_RESEARCH");
        assert.equal(store.current.message, "正在等待市场调研回复…");
        assert.equal(store.current.browserHealth.status, "ready");
    });
    it("keeps an active workflow stage when browser health checking fails", async () => {
        const store = new FakeStore(state({
            stage: "WAITING_FOR_RESEARCH",
            message: "正在等待市场调研回复…",
            running: true,
            autoRun: true
        }));
        const ai = new FakeAiAdapter();
        ai.checkReady = async () => { throw new Error("Chrome CDP 断连"); };
        const service = new AutomationService(store, { chatgpt: ai, gemini: ai });
        await service.recheck();
        assert.equal(store.current.stage, "WAITING_FOR_RESEARCH");
        assert.equal(store.current.message, "正在等待市场调研回复…");
        assert.equal(store.current.browserHealth.status, "unavailable");
    });
    it("maps a pause received during a response wait to PAUSED", async () => {
        const store = new FakeStore(state({ stage: "WAITING_FOR_RESPONSE", running: true, pauseRequested: true }));
        const ai = new FakeAiAdapter();
        ai.waitForResponseAfterPrompt = async (_fingerprint, options) => {
            assert.equal(options.shouldPause(), true);
            const error = new Error("任务已暂停");
            error.code = "WORKFLOW_PAUSED";
            throw error;
        };
        const service = new AutomationService(store, { chatgpt: ai, gemini: ai });
        await assert.rejects(() => service.waitForStageResponse("Prompt"), { code: "WORKFLOW_PAUSED" });
        await service.fail(Object.assign(new Error("任务已暂停"), { code: "WORKFLOW_PAUSED" }));
        assert.equal(store.current.stage, "PAUSED");
        assert.equal(store.current.error, undefined);
    });
});
//# sourceMappingURL=automation-service-listing.test.js.map
