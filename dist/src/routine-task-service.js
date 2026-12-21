/**
 * 例行任务板 · 任务定义与执行状态机（Routine TaskBoard）
 *
 * 边界（照抄 docs/ROUTINE_TASKBOARD_DESIGN_2026-11-11.md）：
 *   1. 只服务「一跨而境」，不接外部系统；
 *   2. 只存「什么时候该跑、跑了没、结果是什么」，不存业务产物本身；
 *   3. 跑到候选/草案就停（AWAITING_CONFIRM），确认才继续，**不自动上架**；
 *   4. 一天一个任务只有一次机会：抢占即推进 next_run_at，不做当日自动重试。
 *
 * 时间口径：所有排期按 **Asia/Shanghai（UTC+8，无夏令时）** 计算，
 * 不依赖进程 TZ —— 换机器/换时区不会让 09:00 变成别的点。
 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { ROUTINE_TASKS_FILE } from "./config.js";
import { enqueueFileWrite } from "./json-write-queue.js";

const SCHEMA_VERSION = "1.0";
const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/* 候选/草案放着不确认，24h 后标 STALE —— 只标记，不删除。 */
const STALE_AFTER_MS = 24 * 60 * 60 * 1000;
/* RUNNING 卡超过这个时长，视为进程重启/超时导致的执行中断。 */
const ORPHAN_RUNNING_MS = 2 * 60 * 60 * 1000;
/* 北京时间 15:00–17:00 平台日切数据归零，这个窗口内抓数会写入假零，排期禁止落入。 */
const BLACKOUT_START_MINUTE = 15 * 60;
const BLACKOUT_END_MINUTE = 17 * 60;

export const RUN_STATUS = {
    RUNNING: "RUNNING",
    AWAITING_CONFIRM: "AWAITING_CONFIRM",
    CONFIRMED: "CONFIRMED",
    FAILED: "FAILED",
    SKIPPED_BUSY: "SKIPPED_BUSY",
    MISSED: "MISSED",
    STALE: "STALE"
};

/* 会阻止当天再次排期的终态/开态：已确认的、正在跑的、等确认的。 */
const BLOCKING_STATUSES = new Set([
    RUN_STATUS.RUNNING,
    RUN_STATUS.AWAITING_CONFIRM,
    RUN_STATUS.CONFIRMED
]);

/* 当前只支持这一条工作流。新增必须同时补 executor，不允许只写进白名单。 */
export const SUPPORTED_WORKFLOWS = {
    insert_market_radar: {
        label: "内胆选品 · 每日市场选款雷达",
        mode: "luxury_insert",
        stopAt: "CANDIDATES_READY",
        entryView: "selection-radar"
    }
};

function emptyFile() {
    return { schemaVersion: SCHEMA_VERSION, tasks: [], runs: [] };
}

function pad(value) {
    return String(value).padStart(2, "0");
}

/* 把 UTC 毫秒换算成上海本地年月日时分 —— 只做加法，不碰系统时区。 */
export function shanghaiParts(ms) {
    const shifted = new Date(ms + SHANGHAI_OFFSET_MS);
    return {
        year: shifted.getUTCFullYear(),
        month: shifted.getUTCMonth() + 1,
        day: shifted.getUTCDate(),
        hour: shifted.getUTCHours(),
        minute: shifted.getUTCMinutes()
    };
}

/* 上海本地年月日时分 → UTC 毫秒。 */
export function shanghaiMs(year, month, day, hour, minute) {
    return Date.UTC(year, month - 1, day, hour, minute, 0, 0) - SHANGHAI_OFFSET_MS;
}

export function dateKey(ms) {
    const parts = shanghaiParts(ms);
    return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

/* 下一个「每天 HH:MM（上海）」的不早于 afterMs 的时刻。 */
export function nextDailyAt(time, afterMs) {
    const [hour, minute] = String(time).split(":").map(Number);
    const parts = shanghaiParts(afterMs);
    let candidate = shanghaiMs(parts.year, parts.month, parts.day, hour, minute);
    if (candidate <= afterMs) {
        const tomorrow = shanghaiParts(afterMs + DAY_MS);
        candidate = shanghaiMs(tomorrow.year, tomorrow.month, tomorrow.day, hour, minute);
    }
    return candidate;
}

export class RoutineTaskService {
    file;
    constructor(options = {}) {
        this.file = options.file ?? ROUTINE_TASKS_FILE;
    }

    async initialize() {
        await mkdir(path.dirname(this.file), { recursive: true });
        try {
            await readFile(this.file, "utf8");
        }
        catch {
            const seeded = emptyFile();
            /* 种子任务默认 enabled=false：装了不等于会跑，必须显式打开。
               这是 fail-closed —— 没人点过「启用」，就不该有东西在半夜自己跑。 */
            seeded.tasks.push(this.buildSeedTask(Date.now()));
            await this.writeDirect(seeded);
        }
    }

    buildSeedTask(now) {
        const at = new Date(now).toISOString();
        return {
            task_id: "rt-insert-selection",
            name: "内胆选品 · 每日市场选款",
            workflow: "insert_market_radar",
            workflow_mode: "luxury_insert",
            stop_at: "CANDIDATES_READY",
            schedule: { kind: "daily", time: "09:00", enabled: false },
            next_run_at: new Date(nextDailyAt("09:00", now)).toISOString(),
            created_at: at,
            updated_at: at,
            last_run_id: ""
        };
    }

    /* ── 读取与装饰 ── */

    async read() {
        try {
            const parsed = JSON.parse(await readFile(this.file, "utf8"));
            if (!parsed || !Array.isArray(parsed.tasks))
                return emptyFile();
            return {
                schemaVersion: SCHEMA_VERSION,
                tasks: parsed.tasks,
                runs: Array.isArray(parsed.runs) ? parsed.runs : []
            };
        }
        catch {
            return emptyFile();
        }
    }

    async list(options = {}) {
        const file = await this.read();
        const now = options.now ?? Date.now();
        const today = dateKey(now);
        const runs = [...file.runs].sort((left, right) => String(right.started_at).localeCompare(String(left.started_at)));
        return {
            today,
            now: new Date(now).toISOString(),
            tasks: file.tasks.map((task) => this.decorate(task, runs, today)),
            runs: runs.slice(0, 60)
        };
    }

    decorate(task, runs, today) {
        const todayRun = runs.find((run) => run.task_id === task.task_id && run.date === today) ?? null;
        const latest = runs.find((run) => run.task_id === task.task_id) ?? null;
        return {
            ...task,
            workflow_label: SUPPORTED_WORKFLOWS[task.workflow]?.label ?? task.workflow,
            today_run: todayRun,
            latest_run: latest
        };
    }

    /* ── 任务定义增改 ── */

    async create(input) {
        const now = Date.now();
        let created;
        await this.mutate((file) => {
            const task = {
                task_id: `rt-${randomUUID().slice(0, 8)}`,
                name: this.required(input.name, "任务名称"),
                workflow: this.workflow(input.workflow),
                workflow_mode: SUPPORTED_WORKFLOWS[this.workflow(input.workflow)].mode,
                stop_at: SUPPORTED_WORKFLOWS[this.workflow(input.workflow)].stopAt,
                schedule: this.schedule(input.schedule, { fallbackTime: "09:00", fallbackEnabled: false }),
                created_at: new Date(now).toISOString(),
                updated_at: new Date(now).toISOString(),
                last_run_id: ""
            };
            task.next_run_at = new Date(nextDailyAt(task.schedule.time, now)).toISOString();
            file.tasks.push(task);
            created = task;
        });
        return created;
    }

    async update(taskId, patch) {
        const id = this.required(taskId, "task_id");
        let updated;
        await this.mutate((file) => {
            const task = file.tasks.find((item) => item.task_id === id);
            if (!task)
                throw new Error("未找到例行任务");
            const now = Date.now();
            if (patch.name !== undefined)
                task.name = this.required(patch.name, "任务名称");
            if (patch.schedule !== undefined) {
                const next = this.schedule(patch.schedule, { fallbackTime: task.schedule.time, fallbackEnabled: task.schedule.enabled });
                const timeChanged = next.time !== task.schedule.time;
                task.schedule = next;
                /* 改时间 / 重新启用都要重置下一次触发，否则会拿着旧时刻不再触发。 */
                if (timeChanged || next.enabled)
                    task.next_run_at = new Date(nextDailyAt(next.time, now)).toISOString();
            }
            task.updated_at = new Date(now).toISOString();
            updated = task;
        });
        return updated;
    }

    async remove(taskId) {
        const id = this.required(taskId, "task_id");
        await this.mutate((file) => {
            const index = file.tasks.findIndex((item) => item.task_id === id);
            if (index === -1)
                throw new Error("未找到例行任务");
            file.tasks.splice(index, 1);
            /* 执行记录保留 —— 删任务不等于抹掉历史。 */
        });
        return { removed: id };
    }

    /* ── 执行状态机 ── */

    /* 到期任务：排期时间已过 + 今天还没有阻塞态记录。 */
    async dueTasks(options = {}) {
        const now = options.now ?? Date.now();
        const file = await this.read();
        const today = dateKey(now);
        return file.tasks.filter((task) => {
            if (!task.schedule?.enabled)
                return false;
            const nextAt = Date.parse(task.next_run_at);
            if (!Number.isFinite(nextAt) || nextAt > now)
                return false;
            return !file.runs.some((run) => run.task_id === task.task_id &&
                run.date === today &&
                BLOCKING_STATUSES.has(run.status));
        });
    }

    /* 抢占：写 RUNNING 记录并推进 next_run_at。返回 null 表示被占用/不可抢。 */
    async claim(taskId, options = {}) {
        const id = this.required(taskId, "task_id");
        const trigger = options.trigger ?? "SCHEDULED";
        const now = options.now ?? Date.now();
        let claimed = null;
        await this.mutate((file) => {
            const task = file.tasks.find((item) => item.task_id === id);
            if (!task)
                throw new Error("未找到例行任务");
            const today = dateKey(now);
            const blocked = file.runs.some((run) => run.task_id === id &&
                run.date === today &&
                BLOCKING_STATUSES.has(run.status));
            if (blocked)
                return;
            const at = new Date(now).toISOString();
            const run = {
                run_id: `rr-${today.replace(/-/g, "")}-${Date.now().toString(36)}`,
                task_id: id,
                date: today,
                trigger,
                status: RUN_STATUS.RUNNING,
                started_at: at,
                ended_at: "",
                artifact: "",
                error: "",
                message: ""
            };
            file.runs.push(run);
            task.last_run_id = run.run_id;
            task.updated_at = at;
            /* 定时/补偿会推进排期；手动重跑不改变明天的排期。 */
            if (trigger !== "MANUAL")
                task.next_run_at = new Date(nextDailyAt(task.schedule.time, now)).toISOString();
            claimed = run;
        });
        return claimed;
    }

    async settle(runId, result) {
        const id = this.required(runId, "run_id");
        const status = String(result.status ?? "");
        if (!Object.values(RUN_STATUS).includes(status))
            throw new Error("非法的执行状态");
        let settled = null;
        await this.mutate((file) => {
            const run = file.runs.find((item) => item.run_id === id);
            if (!run)
                throw new Error("未找到执行记录");
            /* 只有 RUNNING 能被结算。AWAITING_CONFIRM 之后只能走 acknowledge（→CONFIRMED）
               或 reconcile（→STALE），不允许被改写成 FAILED —— 否则"等待确认"会被静默吞掉。 */
            if (run.status !== RUN_STATUS.RUNNING)
                throw new Error("该执行记录已结算");
            run.status = status;
            run.ended_at = new Date(result.now ?? Date.now()).toISOString();
            run.artifact = String(result.artifact ?? "");
            run.error = String(result.error ?? "");
            run.message = String(result.message ?? "");
            settled = run;
        });
        return settled;
    }

    /* 不做任何事的跳过：留记录，不推进业务，排期已由 claim 处理。
       status 只允许 SKIPPED_BUSY / MISSED —— 这两种都代表「这次机会用掉了」。 */
    async skip(taskId, options = {}) {
        const now = options.now ?? Date.now();
        const status = options.status ?? RUN_STATUS.SKIPPED_BUSY;
        if (status !== RUN_STATUS.SKIPPED_BUSY && status !== RUN_STATUS.MISSED)
            throw new Error("跳过只支持 SKIPPED_BUSY / MISSED");
        const claimed = await this.claim(taskId, { trigger: options.trigger ?? "SCHEDULED", now });
        if (!claimed)
            return null;
        return this.settle(claimed.run_id, {
            status,
            message: String(options.reason ?? "被占用，已跳过"),
            now
        });
    }

    /* 确认候选：AWAITING_CONFIRM → CONFIRMED，人接手后续。 */
    async acknowledge(taskId, options = {}) {
        const id = this.required(taskId, "task_id");
        const now = options.now ?? Date.now();
        let confirmed = null;
        await this.mutate((file) => {
            const target = file.runs
                .filter((run) => run.task_id === id && run.status === RUN_STATUS.AWAITING_CONFIRM)
                .sort((left, right) => String(right.started_at).localeCompare(String(left.started_at)))[0];
            if (!target)
                throw new Error("没有待确认的执行结果");
            target.status = RUN_STATUS.CONFIRMED;
            target.ended_at = target.ended_at || new Date(now).toISOString();
            target.message = "已确认，由人接手后续流程";
            confirmed = target;
        });
        return confirmed;
    }

    /* 启动对账 + 过期标记：进程重启后的中断、放置超时的候选都在这里收敛。 */
    async reconcile(options = {}) {
        const now = options.now ?? Date.now();
        const summary = { interrupted: 0, stale: 0 };
        await this.mutate((file) => {
            for (const run of file.runs) {
                if (run.status === RUN_STATUS.RUNNING) {
                    const startedAt = Date.parse(run.started_at);
                    if (!Number.isFinite(startedAt) || now - startedAt > ORPHAN_RUNNING_MS) {
                        run.status = RUN_STATUS.FAILED;
                        run.ended_at = new Date(now).toISOString();
                        run.error = "EXECUTION_INTERRUPTED";
                        run.message = "执行中断（进程重启或超时），未产生结果";
                        summary.interrupted += 1;
                    }
                    continue;
                }
                if (run.status === RUN_STATUS.AWAITING_CONFIRM) {
                    const endedAt = Date.parse(run.ended_at || run.started_at);
                    if (Number.isFinite(endedAt) && now - endedAt > STALE_AFTER_MS) {
                        run.status = RUN_STATUS.STALE;
                        run.message = "候选超过 24 小时未确认，已标记过期（未删除）";
                        summary.stale += 1;
                    }
                }
            }
        });
        return summary;
    }

    /* ── 校验 ── */

    workflow(value) {
        const text = this.required(value, "工作流");
        if (!SUPPORTED_WORKFLOWS[text])
            throw new Error(`不支持的工作流：${text}`);
        return text;
    }

    schedule(value, defaults) {
        const input = value ?? {};
        const time = input.time === undefined ? defaults.fallbackTime : this.timeValue(input.time);
        const enabled = input.enabled === undefined ? defaults.fallbackEnabled : Boolean(input.enabled);
        return { kind: "daily", time, enabled };
    }

    timeValue(value) {
        const text = String(value ?? "").trim();
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text))
            throw new Error("时间必须是 HH:MM");
        const [hour, minute] = text.split(":").map(Number);
        const minuteOfDay = hour * 60 + minute;
        if (minuteOfDay >= BLACKOUT_START_MINUTE && minuteOfDay < BLACKOUT_END_MINUTE) {
            throw new Error("15:00–17:00 是平台日切窗口，数据会归零，不能排期。建议 09:00–14:00");
        }
        return text;
    }

    required(value, label) {
        const text = String(value ?? "").trim();
        if (!text)
            throw new Error(`${label} 不能为空`);
        return text;
    }

    /* ── 落盘 ── */

    async mutate(mutator) {
        await enqueueFileWrite(this.file, async () => {
            const file = await this.read();
            mutator(file);
            /* 执行记录只留最近 300 条，避免无限膨胀；任务定义不受影响。 */
            if (file.runs.length > 300)
                file.runs = file.runs.slice(-300);
            await this.writeDirect(file);
        });
    }

    async writeDirect(value) {
        await mkdir(path.dirname(this.file), { recursive: true });
        const temporary = `${this.file}.${process.pid}.${Date.now()}.tmp`;
        await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
        await rename(temporary, this.file);
    }
}
