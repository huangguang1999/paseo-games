import * as fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ScheduleRun, ScheduleSummary } from "@getpaseo/protocol/schedule/types";
import type { PluginHookAgent, PluginHookContext, PluginServerContext } from "@getpaseo/plugin/server";
import { growthOf, whenText } from "../client/core/daily/schedule";
import { dailyWords, type DailyText } from "../client/core/daily/words";
import { ledgerRpc } from "../shared/daily";
import type { HostDaemon } from "../server/daemon";
import { serveDaily } from "../server/daily";
import { addDay, createLedger } from "../server/daily/ledger";
import { localDay } from "../shared/daily";
import { readRuns, readSchedules } from "../server/daily/schedules";
import { summarizeTurn } from "../server/daily/turn";
import { always } from "./arbitrary";
import { speak } from "./helpers";

function aSchedule(id: string, fields: Partial<ScheduleSummary> = {}): ScheduleSummary {
  return {
    id, name: id, status: "active", target: { type: "new-agent", config: { provider: "claude", cwd: "/tmp" } },
    createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z", expiresAt: null,
    cadence: { type: "every", everyMs: 86_400_000 }, prompt: `Prompt for ${id}`, nextRunAt: null,
    lastRunAt: "2026-12-28T03:00:00.000Z", pausedAt: null, maxRuns: null, ...fields,
  };
}

function aRun(fields: Partial<ScheduleRun> = {}): ScheduleRun {
  return {
    id: "run", scheduledFor: "2026-12-28T01:00:00.000Z", startedAt: "2026-12-28T01:00:00.000Z",
    endedAt: "2026-12-28T02:00:00.000Z", status: "succeeded", agentId: null, workspaceId: null,
    output: null, error: null, ...fields,
  };
}

type Connect = NonNullable<Parameters<typeof readSchedules>[0]>;
const connect = (daemon: Partial<HostDaemon>): Connect => async (work) => work(daemon as HostDaemon);
const heartbeat = { type: "agent", agentId: "00000000-0000-4000-8000-000000000001" } as const;

describe("scheduled tasks", () => {
  it("keeps only new-agent schedules and exposes no prompt", async () => {
    const first = aSchedule("task", { name: null, prompt: `${"a".repeat(61)}\nprivate second line` });
    const daemon: Partial<HostDaemon> = {
      clearAgentAttention: async () => {},
      scheduleList: async () => ({ schedules: [first, aSchedule("heartbeat", { target: heartbeat })] }),
      scheduleLogs: async () => ({ runs: [] }),
    };
    expect(await readSchedules(connect(daemon))).toEqual([{
      id: "task", name: "a".repeat(60), status: "active", nextRunAt: null,
      lastRunAt: first.lastRunAt, createdAt: first.createdAt,
    }]);
  });

  it("lists what runs next first, then the paused and the ended", async () => {
    const at = (hour: number) => new Date(Date.UTC(2026, 11, 29, hour)).toISOString();
    const schedules = [aSchedule("ended", { status: "completed" }), aSchedule("late", { nextRunAt: at(9) }), aSchedule("paused", { status: "paused", nextRunAt: at(1) }), aSchedule("soon", { nextRunAt: at(3) })];
    const daemon = { scheduleList: async () => ({ schedules }) } as unknown as HostDaemon;
    expect((await readSchedules(connect(daemon))).map(({ id }) => id)).toEqual(["soon", "late", "paused", "ended"]);
  });

  it("asks for no reminder's log, and tells each finished run by the first line it said, the latest first", async () => {
    const scheduleLogs = vi.fn(async (_id: string) => ({ runs: [
      aRun({ id: "success", output: `\n## **Done** \`all\`\n\nprivate second line` }),
      aRun({ id: "failure", status: "failed", endedAt: "2026-12-28T03:00:00.000Z", output: "half", error: "e".repeat(301) }),
      aRun({ id: "old", endedAt: "2026-12-27T23:59:59.000Z" }),
      aRun({ id: "running", status: "running", endedAt: null }),
    ] }));
    const daemon: Partial<HostDaemon> = {
      clearAgentAttention: async () => {},
      scheduleList: async () => ({ schedules: [aSchedule("task", { name: null, prompt: "Nightly" }), aSchedule("heartbeat", { target: heartbeat })] }),
      scheduleLogs: async ({ id }) => scheduleLogs(id),
    };
    const runs = await readRuns("2026-12-28T00:00:00.000Z", connect(daemon));
    expect(scheduleLogs.mock.calls).toEqual([["task"]]);
    expect(runs.map(({ name, status, said }) => [name, status, said])).toEqual([["Nightly", "failed", "e".repeat(200)], ["Nightly", "succeeded", "Done all"]]);
  });

  it("keeps at most fifty of the newest runs", async () => {
    const runs = Array.from({ length: 55 }, (_, index) => aRun({
      id: `run-${index}`, endedAt: new Date(Date.parse("2026-12-28T00:00:00.000Z") + (index + 1) * 60_000).toISOString(),
    }));
    const daemon: Partial<HostDaemon> = {
      clearAgentAttention: async () => {}, scheduleList: async () => ({ schedules: [aSchedule("task")] }), scheduleLogs: async () => ({ runs }),
    };
    const result = await readRuns("2026-12-28T00:00:00.000Z", connect(daemon));
    expect(result).toHaveLength(50);
    expect(result[0]?.endedAt).toBe(runs[54]?.endedAt);
    expect(result.some((run) => run.endedAt === runs[4]?.endedAt)).toBe(false);
  });

  it("returns nothing when the daemon cannot be reached", async () => {
    const unavailable: Connect = async () => { throw new Error("offline"); };
    expect(await readSchedules(unavailable)).toEqual([]);
    expect(await readRuns("2026-12-28T00:00:00.000Z", unavailable)).toEqual([]);
  });
});

type SummaryInput = Parameters<typeof summarizeTurn>[0];

describe("daily client facts", () => {
  it("has the same English and Chinese keys", () => {
    const keys = (words: object): string[] => Object.entries(words).flatMap(([key, value]) => typeof value === "string" ? [key] : keys(value as object).map((rest) => `${key}.${rest}`));
    expect(keys(dailyWords.resources.zh!)).toEqual(keys(dailyWords.resources.en!));
  });

  it("clamps a pot's growth between its last and next runs", () => {
    const schedule = { createdAt: "2026-12-28T00:00:00.000Z", lastRunAt: "2026-12-28T00:00:00.000Z", nextRunAt: "2026-12-28T10:00:00.000Z" };
    expect(growthOf(schedule, Date.parse("2026-12-28T05:00:00.000Z"))).toBe(0.5);
    expect(growthOf(schedule, Date.parse("2026-12-27T00:00:00.000Z"))).toBe(0);
    expect(growthOf(schedule, Date.parse("2026-12-29T00:00:00.000Z"))).toBe(1);
    expect(growthOf({ ...schedule, nextRunAt: null }, Date.parse("2026-12-28T05:00:00.000Z"))).toBe(0);
  });

  it("says when a task runs next, the nearer the shorter", () => {
    const zh = speak<DailyText>(dailyWords, "zh-CN");
    const now = new Date(2026, 11, 28, 12).getTime();
    const next = (...at: [number, number, number, number, number]) => whenText({ status: "active", nextRunAt: new Date(...at).toISOString() }, now, zh);
    expect([next(2026, 11, 28, 18, 5), next(2026, 11, 29, 9, 30), next(2027, 0, 1, 22, 0)]).toEqual(["下次 18:05", "明天 09:30", "下次 2027-01-01"]);
    expect([whenText({ status: "paused", nextRunAt: null }, now, zh), whenText({ status: "completed", nextRunAt: null }, now, zh)]).toEqual(["已暂停", "已结束"]);
  });
});

const tool = (turnId: string, callId: string, status: string, detail: object) => ({
  turnId, item: { type: "tool_call", callId, name: "edit", status, error: null, detail },
});
const timeline = (entries: object[], outputTokens = 42) => ({ entries, agent: { lastUsage: { outputTokens } } }) as SummaryInput;

describe("one turn", () => {
  it("keeps its own completed calls, counts each call once, and reads output tokens", () => {
    const edit = { type: "edit", filePath: "a.ts", oldString: "a\n", newString: "b\nc\n" };
    const write = { type: "write", filePath: "b.ts", content: "x\ny" };
    const result = timeline([
      tool("turn", "one", "completed", edit), tool("turn", "one", "completed", edit),
      tool("turn", "two", "completed", write), tool("turn", "three", "running", write),
      tool("turn", "four", "failed", write), tool("other", "five", "completed", write),
    ]);
    expect(summarizeTurn(result, "turn")).toEqual({ added: 4, removed: 1, outputTokens: 42 });
  });

  it("counts nothing without a matching turn", () => {
    expect(summarizeTurn(timeline([tool("other", "one", "completed", { type: "write", filePath: "a", content: "x" })]), "turn"))
      .toEqual({ added: 0, removed: 0, outputTokens: 0 });
    expect(summarizeTurn(timeline([]), null)).toEqual({ added: 0, removed: 0, outputTokens: 0 });
  });
});

describe("the daily ledger", () => {
  let home: string;
  beforeEach(async () => { home = await mkdtemp(join(tmpdir(), "paseo-games-daily-")); });
  afterEach(async () => { await rm(home, { recursive: true, force: true }); });
  const now = () => new Date(2026, 11, 28, 12);
  const log = () => {};

  it("uses local dates and limits the RPC to sixty days", () => {
    expect(localDay(new Date(2026, 11, 28, 0, 30))).toBe("2026-12-28");
    expect(ledgerRpc.input.safeParse({ days: 60 }).success).toBe(true);
    expect(ledgerRpc.input.safeParse({ days: 61 }).success).toBe(false);
    expect(ledgerRpc.input.safeParse({ days: 0 }).success).toBe(false);
  });

  it("queues concurrent writes and stores only dated numeric totals", async () => {
    const ledger = createLedger({ home, now, log });
    await Promise.all([
      ledger.record("2026-12-28", { completed: 1, added: 2, provider: "claude" }),
      ledger.record("2026-12-28", { failed: 1, removed: 3, outputTokens: 50, provider: "claude" }),
      ledger.record("2026-12-27", { agents: 1, archived: 1 }),
    ]);
    expect(await ledger.list(14)).toEqual({ since: "2026-12-28", today: "2026-12-28", days: [
      { date: "2026-12-28", completed: 1, failed: 1, added: 2, removed: 3, outputTokens: 50, agents: 0, archived: 0, providers: { claude: 2 } },
      { date: "2026-12-27", completed: 0, failed: 0, added: 0, removed: 0, outputTokens: 0, agents: 1, archived: 1, providers: {} },
    ] });
    expect(await readdir(join(home, "plugin-data", "paseo-games"))).toEqual(["ledger.json"]);
    const saved = await readFile(ledger.path, "utf8");
    expect(saved.includes("\"provider\":")).toBe(false);
    expect(JSON.parse(saved).days["2026-12-28"].providers).toEqual({ claude: 2 });
  });

  it("reads back whatever it wrote, and answers as its RPC promises", () => {
    // A provider by the name of `__proto__` would be left out.
    const provider = fc.oneof(fc.constantFrom("claude", "constructor", "toString"), fc.string()).filter((name) => name !== "__proto__");
    return always(fc.array(fc.record({ provider, completed: fc.nat(3), failed: fc.nat(3), added: fc.nat(), outputTokens: fc.nat() }, { requiredKeys: [] }), { maxLength: 6 }), async (turns) => {
      const fresh = await mkdtemp(join(home, "ledger-"));
      const errors: unknown[] = [];
      const open = () => createLedger({ home: fresh, now, log: (error) => errors.push(error) });
      const ledger = open();
      await Promise.all(turns.map((turn) => ledger.record("2026-12-28", turn)));
      const told = await ledger.list(14);
      expect(await open().list(14)).toEqual(told);
      expect(ledgerRpc.output.parse(told)).toEqual(told);
      expect(errors).toEqual([]);
    });
  });

  it("returns recent calendar days, not merely the latest recorded days", async () => {
    const ledger = createLedger({ home, now, log });
    for (const date of ["2026-12-14", "2026-12-15", "2026-12-28"]) await ledger.record(date, { completed: 1 });
    expect((await ledger.list(14)).days.map(({ date }) => date)).toEqual(["2026-12-28", "2026-12-15"]);
    expect((await ledger.list(60)).days.map(({ date }) => date)).toEqual(["2026-12-28", "2026-12-15", "2026-12-14"]);
    expect((await ledger.list(60)).since).toBe("2026-12-14");
  });

  it("renames a damaged file and starts again", async () => {
    const directory = join(home, "plugin-data", "paseo-games");
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, "ledger.json"), "not json");
    const ledger = createLedger({ home, now, log });
    expect(await ledger.list(14)).toEqual({ since: null, today: "2026-12-28", days: [] });
    expect(await readFile(join(directory, "ledger.broken.json"), "utf8")).toBe("not json");
    await ledger.record("2026-12-28", { completed: 1 });
    expect((await ledger.list(14)).days[0]?.completed).toBe(1);
  });

  it("keeps the latest four hundred days", () => {
    type State = Parameters<typeof addDay>[0];
    let state: State = { since: null, days: {} };
    for (let index = 0; index < 401; index += 1) {
      const date = new Date(2025, 0, 1 + index);
      state = addDay(state, localDay(date), { completed: 1 });
    }
    expect(Object.keys(state.days)).toHaveLength(400);
    expect(state.since).toBe("2025-01-01");
    expect(state.days["2025-01-01"]).toBeUndefined();
    expect(state.days[localDay(new Date(2026, 1, 4))]).toBeDefined();
  });
});

type Hook = (payload: unknown, context: PluginHookContext) => Promise<unknown>;
const anAgent = (background = false): PluginHookAgent => ({
  id: "agent", workspaceId: "workspace", parentAgentId: null, provider: "claude", cwd: "/tmp", title: null, background, metadata: {},
});

describe("daily lifecycle hooks", () => {
  let home: string;
  beforeEach(async () => { home = await mkdtemp(join(tmpdir(), "paseo-games-hooks-")); });
  afterEach(async () => { await rm(home, { recursive: true, force: true }); });

  function setup(refetch: () => Promise<unknown>) {
    const hooks = new Map<string, Hook>();
    const log = vi.fn();
    const server = {
      handle: vi.fn(),
      addHook: (name: string, handler: Hook) => { hooks.set(name, handler); return () => {}; },
    } as unknown as PluginServerContext;
    const now = () => new Date(2026, 11, 28, 12);
    const stop = serveDaily(server, { home, now, log });
    const context = {
      paseo: { agents: { ref: () => ({ timeline: { refetch } }) } }, signal: new AbortController().signal,
    } as unknown as PluginHookContext;
    const call = (name: string, payload: unknown) => hooks.get(name)!(payload, context);
    return { call, log, now, stop };
  }

  it("skips hidden agents and accumulates turns, creations and archives", async () => {
    const refetch = vi.fn(async () => timeline([
      tool("turn", "one", "completed", { type: "write", filePath: "a.ts", content: "x\ny" }),
    ]));
    const { call, stop, now } = setup(refetch);
    const pending = call("agent.turn.after", { agent: anAgent(true), turnId: "turn", outcome: { kind: "completed" } });
    expect(pending).toBeInstanceOf(Promise);
    await pending;
    await call("agent.create.after", { agent: anAgent(true) });
    await call("agent.turn.after", { agent: anAgent(), turnId: "turn", outcome: { kind: "canceled", reason: "stopped" } });
    await call("agent.turn.after", { agent: anAgent(), turnId: "turn", outcome: { kind: "completed" } });
    await call("agent.turn.after", { agent: anAgent(), turnId: "failed", outcome: { kind: "failed", error: { message: "failed" } } });
    await call("agent.create.after", { agent: anAgent() });
    await call("workspace.archive.after", { workspace: {} });
    stop();
    expect(refetch).toHaveBeenCalledTimes(2);
    expect(await createLedger({ home, now, log: () => {} }).list(60)).toEqual({ since: "2026-12-28", today: "2026-12-28", days: [{
      date: "2026-12-28", completed: 1, failed: 1, added: 2, removed: 0, outputTokens: 42,
      agents: 1, archived: 1, providers: { claude: 2 },
    }] });
  });

  it("counts a turn it cannot read again, and says so in the log", async () => {
    const { call, log, now, stop } = setup(async () => { throw new Error("timeline unavailable"); });
    await call("agent.turn.after", { agent: anAgent(), turnId: "turn", outcome: { kind: "completed" } });
    expect(log).toHaveBeenCalledOnce();
    expect((await createLedger({ home, now, log }).list(60)).days).toMatchObject([{ completed: 1, added: 0, outputTokens: 0 }]);
    stop();
  });
});
