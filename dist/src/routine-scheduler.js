/**
 * 例行任务调度器（Routine Scheduler）
 *
 * 设计要点：
 *   1. **无状态 tick**：每 30s 读一次磁盘上的排期表，比对 next_run_at，抢到才跑。
 *      不在内存里维护「下一次几点」——看门狗随时重启，内存里的定时器会静默消失。
 *   2. **全局执行锁**：一跨的 run-state.json 是全局单例、workflowMode 也是全局字段，
 *      所以同一时刻只允许一个工作流运行。锁被人工占用 → 记 SKIPPED_BUSY 跳过，
 *      **不排队、不抢占、不重试**。宁可少跑一次，也不能打断人手上的活。
 *   3. **迟到的机会不再补**：排期时刻过去超过 MAX_LATENESS_MS 就记 MISSED。
 *      每日选品雷达迟到 5 小时跑出来的东西没有决策价值，补跑等于制造噪声。
 */
import { RUN_STATUS, dateKey, shanghaiParts } from "./routine-task-service.js";

const DEFAULT_INTERVAL_MS = 30_000;
/* 早于排期时刻这么久才被触发 → 视为错过，不补跑。 */
const MAX_LATENESS_MS = 3 * 60 * 60 * 1000;

export class RoutineScheduler {
    service;
    store;
    insertService;
    isQueueLocked;
    logger;
    intervalMs;
    now;
    timer = null;
    inFlight = null;

    constructor(options = {}) {
        if (!options.service)
            throw new Error("RoutineScheduler 需要 service");
        if (!options.store)
            throw new Error("RoutineScheduler 需要 store");
        this.service = options.service;
        this.store = options.store;
        this.insertService = options.insertService;
        this.isQueueLocked = options.isQueueLocked ?? (() => false);
        this.logger = options.logger ?? console;
        this.intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS;
        this.now = options.now ?? (() => Date.now());
    }

    async boot() {
        await this.service.initialize();
        const summary = await this.service.reconcile({ now: this.now() });
        if (summary.interrupted || summary.stale) {
            this.logger.log(`[routine] 对账：中断 ${summary.interrupted} 条，过期 ${summary.stale} 条`);
        }
        await this.tick("BOOT");
    }

    start() {
        if (this.timer)
            return;
        this.timer = setInterval(() => {
            void this.tick("TICK");
        }, this.intervalMs);
        /* 不要因为这个定时器把进程钉住，启停语义交给 server 生命周期。 */
        this.timer.unref?.();
    }

    stop() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    async tick(reason = "TICK") {
        if (this.inFlight)
            return { skipped: "in_flight" };
        const now = this.now();
        let due;
        try {
            due = await this.service.dueTasks({ now });
        }
        catch (error) {
            this.logger.error("[routine] 读取到期任务失败:", error);
            return { error: "read_failed" };
        }
        const handled = [];
        for (const task of due) {
            const result = await this.handleTask(task, { reason, now });
            if (result)
                handled.push(result);
        }
        return { handled };
    }

    async handleTask(task, options) {
        const now = options.now;
        const trigger = options.reason === "BOOT" ? "CATCH_UP" : "SCHEDULED";

        /* 迟到的机会不补：排期时刻过去太久，跑出来也是过时结论。 */
        const scheduledAt = Date.parse(task.next_run_at);
        if (Number.isFinite(scheduledAt) && now - scheduledAt > MAX_LATENESS_MS) {
            await this.service.skip(task.task_id, {
                status: RUN_STATUS.MISSED,
                trigger,
                now,
                reason: `排期 ${this.formatStamp(scheduledAt)} 已过去 ${Math.round((now - scheduledAt) / 60000)} 分钟，错过窗口不补跑`
            });
            this.logger.log(`[routine] ${task.task_id} MISSED`);
            return { taskId: task.task_id, status: RUN_STATUS.MISSED };
        }

        const state = this.store.get();
        if (state.running) {
            await this.service.skip(task.task_id, {
                trigger,
                now,
                reason: "人工正在跑另一个流程（run-state.running=true），本次跳过，不抢占"
            });
            this.logger.log(`[routine] ${task.task_id} SKIPPED_BUSY(running)`);
            return { taskId: task.task_id, status: RUN_STATUS.SKIPPED_BUSY };
        }
        if (this.isQueueLocked()) {
            await this.service.skip(task.task_id, {
                trigger,
                now,
                reason: "批量队列占用中，本次跳过"
            });
            this.logger.log(`[routine] ${task.task_id} SKIPPED_BUSY(queue)`);
            return { taskId: task.task_id, status: RUN_STATUS.SKIPPED_BUSY };
        }

        const claimed = await this.execute(task, trigger, now);
        return claimed ? { taskId: task.task_id, status: claimed.status } : null;
    }

    /* 手动立即执行：跳过迟到判断与占用判断（人已经看见当前状态，由他自己决定），
       但抢占仍然生效 —— 同一天已有 RUNNING/AWAITING_CONFIRM/CONFIRMED 时不会重复跑。 */
    async executeManually(task, options = {}) {
        if (this.inFlight)
            throw new Error("已有例行任务正在执行");
        if (this.store.get().running)
            throw new Error("当前已有流程正在运行");
        if (this.isQueueLocked())
            throw new Error("批量队列占用中，暂不能执行例行任务");
        return this.execute(task, "MANUAL", options.now ?? this.now());
    }

    /* 单一执行实现：抢占 → 切模式 → 跑工作流 → 结算。定时与手动共用。 */
    async execute(task, trigger, now) {
        const claimed = await this.service.claim(task.task_id, { trigger, now });
        if (!claimed)
            return null;

        this.inFlight = claimed.run_id;
        /* 执行前基线：run-state 是全局单例，会残留人工流程上一次的 error/stage。
           旧实现直接把全局 error 当作本次例行任务的结果，于是人工流程一失败，
           后续每一次例行任务都被记 FAILED（实测 rt-insert-selection 连续 10 次）。
           这里只认「本次执行新产生」的失败。 */
        const baselineState = this.store.get();
        const baseline = {
            stage: baselineState?.stage ?? null,
            error: baselineState?.error ?? null
        };
        try {
            /* 切模式本身可能就是被拒的（当前商品已开始）。此时**一步都没执行**，
               按 SKIPPED_BUSY 记，不按 FAILED —— 没有副作用就不该报警。 */
            try {
                await this.insertService.selectMode(task.workflow_mode);
            }
            catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                await this.service.settle(claimed.run_id, {
                    status: RUN_STATUS.SKIPPED_BUSY,
                    message: `无法切到 ${task.workflow_mode}：${message}`,
                    now: this.now()
                });
                this.logger.log(`[routine] ${task.task_id} SKIPPED_BUSY(mode): ${message}`);
                return { ...claimed, status: RUN_STATUS.SKIPPED_BUSY };
            }

            await this.insertService.runMarketRadar();
            const outcome = this.readOutcome(baseline);
            await this.service.settle(claimed.run_id, { ...outcome, now: this.now() });
            this.logger.log(`[routine] ${task.task_id} ${outcome.status} ${outcome.artifact ?? ""}`);
            return { ...claimed, status: outcome.status };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            await this.service.settle(claimed.run_id, {
                status: RUN_STATUS.FAILED,
                error: message,
                message: "执行抛出异常",
                now: this.now()
            });
            this.logger.error(`[routine] ${task.task_id} FAILED:`, error);
            return { ...claimed, status: RUN_STATUS.FAILED };
        }
        finally {
            this.inFlight = null;
        }
    }

    /* 工作流自己吞异常（LuxuryInsertService.fail），所以结果要从 state 读，不能靠 catch。
       只把「本次执行后新出现」的失败算作失败：与执行前基线相同则视为残留，忽略。 */
    readOutcome(baseline = {}) {
        const state = this.store.get();
        const candidates = state?.luxuryInsert?.marketRadarCandidates ?? [];
        const error = state?.error ?? null;
        const isNewError = Boolean(error) && error !== (baseline.error ?? null);
        const isNewFailed = state?.stage === "FAILED" && baseline.stage !== "FAILED";
        if (isNewFailed || isNewError) {
            return {
                status: RUN_STATUS.FAILED,
                error: String(error ?? "工作流以 FAILED 结束"),
                message: "雷达执行失败"
            };
        }
        if (!candidates.length) {
            return {
                status: RUN_STATUS.FAILED,
                error: "NO_CANDIDATES",
                message: "雷达已返回，但没有解析出任何候选包型"
            };
        }
        return {
            status: RUN_STATUS.AWAITING_CONFIRM,
            artifact: `${candidates.length} 个候选`,
            message: `已产出 ${candidates.length} 个候选包型，等待确认后进入内胆 Listing`
        };
    }

    formatStamp(ms) {
        const parts = shanghaiParts(ms);
        return `${dateKey(ms)} ${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
    }
}
