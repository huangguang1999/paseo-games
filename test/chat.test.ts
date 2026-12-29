import type { AgentStreamEvent, AgentTimelineItem, ToolCallDetail, ToolCallTimelineItem } from "@getpaseo/protocol/agent-types";
import { describe, expect, it, vi } from "vitest";
import { base64Of } from "../client/core/picture/base64";
import { hearAttention, NEW_HEARING, SAMPLE_RATE, SOUND_GAP, wavOf, type Caller, type SoundKind } from "../client/core/chat/sound";
import { ACTION_ICONS, actionCounts, afterTurnEvent, amountText, durationText, fileTail, NO_TURN, readTurn, summarizeTurn, type TurnState } from "../client/core/chat/turn";
import { followTurn } from "../client/core/chat/use-turn";
import { words, type Say } from "../client/core/chat/words";
import { ICON_NAMES } from "../client/core/skin/icon-css";
import { speak } from "./helpers";

const at = (seconds: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, seconds)).toISOString();
const call = (callId: string, detail: Partial<ToolCallDetail> = { type: "read" }, status = "completed") => ({ type: "tool_call", callId, name: "tool", detail, status, error: null }) as unknown as ToolCallTimelineItem;
const edit = (callId: string, filePath: string, status?: string) => call(callId, { type: "edit", filePath, oldString: "a\nb", newString: "a\nc\nd" }, status);
const entry = (item: AgentTimelineItem, seconds: number, turnId = "t1") => ({ item, turnId, timestamp: at(seconds) });
const event = (type: string, fields: object = {}) => ({ type, provider: "claude", turnId: "t1", ...fields }) as unknown as AgentStreamEvent;
const doing = (item: ToolCallTimelineItem, turnId = "t1") => event("timeline", { item, turnId });
const ids = (turn: TurnState | undefined) => turn?.calls.map((each) => each.callId).join("");

describe("what a turn did", () => {
  it("joins calls of one kind in a row", () => {
    const { steps } = summarizeTurn([call("a"), call("b"), call("c", { type: "search" }), call("d")]);
    expect(steps).toEqual([{ action: "read", count: 2 }, { action: "search", count: 1 }, { action: "read", count: 1 }]);
    expect([...actionCounts(steps)]).toEqual([["read", 3], ["search", 1]]);
  });

  it("counts the lines of finished edits only, and each file once", () => {
    const summary = summarizeTurn([edit("a", "/repo/src/a.ts"), edit("b", "/repo/src/a.ts"), edit("c", "/repo/src/c.ts", "failed"), edit("d", "/repo/src/d.ts", "running")]);
    expect(summary).toMatchObject({ added: 4, removed: 2, files: ["/repo/src/a.ts"] });
    expect(fileTail("/repo/src/a.ts")).toBe("src/a.ts");
  });

  it("reads a whole turn, a repeated call once", () => {
    const turn = readTurn([entry({ type: "user_message", text: "go" }, 1), entry(call("a", {}, "running"), 2), entry(call("a"), 3), entry({ type: "assistant_message", text: "done" }, 9)], false, 321);
    expect(turn).toMatchObject({ id: "t1", running: false, outputTokens: 321, startedAt: at(1), endedAt: at(9) });
    expect(turn.calls).toEqual([call("a")]);
    expect(readTurn([], false)).toEqual(NO_TURN);
  });

  it("leaves out what others told the agent", () => {
    const told = (name: string) => ({ ...call(name, { type: "plain_text" } as Partial<ToolCallDetail>), name });
    const turn = readTurn([told("agent_message"), told("agent_finished"), told("task_notification"), told("Skill")].map((item, index) => entry(item, index)), false);
    expect(ids(turn)).toBe("Skill");
  });

  it("follows a turn event by event", () => {
    const begun = afterTurnEvent(readTurn([entry(call("a"), 1)], false), event("turn_started", { turnId: "t2" }));
    expect(begun).toEqual({ ...NO_TURN, id: "t2", running: true });
    const busy = afterTurnEvent(afterTurnEvent(begun, doing(call("b", {}, "running"), "t2")), doing(call("b"), "t2"));
    expect(ids(busy)).toBe("b");
    expect(afterTurnEvent(busy, doing(call("late")))).toBe(busy);
    expect(afterTurnEvent(busy, event("timeline", { turnId: "t2", item: { type: "assistant_message", text: "so" } }))).toBe(busy);
    expect(afterTurnEvent(busy, event("turn_completed", { turnId: "t2", usage: { outputTokens: 42 } }))).toMatchObject({ running: false, outputTokens: 42 });
    expect(afterTurnEvent(busy, event("turn_failed", { turnId: "t2" })).running).toBe(false);
  });
});

describe("following a turn", () => {
  type Page = { agent: { status: string; lastUsage?: { outputTokens: number } }; entries: ReturnType<typeof entry>[] };
  /** A timeline whose answers come when the test says so. */
  function aTimeline() {
    const asked: Array<(page: Page) => void> = [];
    let tell = (_event: unknown) => {};
    const seen: TurnState[] = [];
    const timeline = {
      refetch: () => new Promise<Page>((resolve) => { asked.push(resolve); }),
      subscribe: (listener: (update: { event: unknown }) => void) => { tell = (event) => listener({ event }); return Object.assign(() => {}, { ready: Promise.resolve() }); },
    } as unknown as Parameters<typeof followTurn>[0];
    const stop = followTurn(timeline, (turn) => seen.push(turn));
    const answer = async (page: Page) => { asked.at(-1)!(page); await vi.waitFor(() => {}); await new Promise((next) => { setTimeout(next); }); };
    return { asked, seen, stop, answer, tell: (event: unknown) => tell(event) };
  }

  it("puts what happened meanwhile on top of the answer", async () => {
    const { seen, answer, tell } = aTimeline();
    tell(doing(call("b", {}, "running")));
    tell(doing(call("c", {}, "running")));
    await answer({ agent: { status: "running" }, entries: [entry(call("a"), 1), entry(call("b", {}, "running"), 2)] });
    expect(ids(seen.at(-1))).toBe("abc");
  });

  it("keeps a new turn when the answer is still the one before", async () => {
    const { seen, asked, answer, tell } = aTimeline();
    await answer({ agent: { status: "idle" }, entries: [entry(call("a"), 1)] });
    tell(event("turn_started", { turnId: "t2" }));
    expect(asked).toHaveLength(2);
    await answer({ agent: { status: "idle" }, entries: [entry(call("a"), 1)] });
    expect(seen.at(-1)).toMatchObject({ id: "t2", running: true, calls: [] });
  });

  it("does not start a finished turn again when the agent still counts as running", async () => {
    const { seen, answer, tell } = aTimeline();
    await answer({ agent: { status: "running" }, entries: [entry(call("a"), 1)] });
    tell(event("turn_completed", { usage: { outputTokens: 7 } }));
    await answer({ agent: { status: "running" }, entries: [entry(call("a"), 1), entry({ type: "assistant_message", text: "done" }, 30)] });
    expect(seen.at(-1)).toMatchObject({ running: false, outputTokens: 7, endedAt: at(30) });
  });

  it("goes back with a conversation that was rewound", async () => {
    const { seen, answer, tell } = aTimeline();
    await answer({ agent: { status: "idle" }, entries: [entry(call("b"), 5, "t2")] });
    tell({ type: "rewind" });
    await answer({ agent: { status: "idle" }, entries: [entry(call("a"), 1)] });
    expect(seen.at(-1)).toMatchObject({ id: "t1" });
  });

  it("says nothing more once it is left", async () => {
    const { seen, answer, stop } = aTimeline();
    stop();
    await answer({ agent: { status: "idle" }, entries: [entry(call("a"), 1)] });
    expect(seen).toEqual([]);
  });
});

describe("the receipt's words", () => {
  const [en, zh] = [speak<Say>(words, "en"), speak<Say>(words, "zh-CN")];

  it("has the same keys in both languages", () => {
    const keys = (resource: object): string[] => Object.entries(resource).flatMap(([key, value]) => (typeof value === "string" ? [key] : keys(value as object).map((rest) => `${key}.${rest}`)));
    expect(keys(words.resources.zh!)).toEqual(keys(words.resources.en));
  });

  it("says how long a turn took", () => {
    const took = (seconds: number, t: Say) => durationText(at(0), at(seconds), t);
    expect([45, 200, 3900].map((seconds) => took(seconds, zh))).toEqual(["45 秒", "3 分 20 秒", "1 小时 5 分"]);
    expect([45, 200, 3900].map((seconds) => took(seconds, en))).toEqual(["45s", "3m 20s", "1h 5m"]);
    expect(durationText("", at(3), zh)).toBe("");
  });

  it("shortens large amounts", () => {
    expect([950, 12_345, 999_949, 999_950, 1_234_567].map(amountText)).toEqual(["950", "12.3k", "999.9k", "1.0M", "1.2M"]);
  });

  it("marks each kind of work with an icon the skin knows", () => {
    const known = new Set(Object.values(ICON_NAMES).flat());
    for (const name of Object.values(ACTION_ICONS)) expect(known, name).toContain(name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase());
  });
});

describe("sounds", () => {
  const hear = (reasons: Record<string, SoundKind | null>, held = NEW_HEARING, now = 0) =>
    hearAttention(Object.entries(reasons).map(([id, reason]): Caller => ({ id, reason })), held, now);

  it("says nothing about what was so before", () => {
    const first = hear({ a: "finished", b: null });
    expect(first.cue).toBeNull();
    expect(hear({ a: "finished", b: null, c: "error" }, first.hearing, 9000).cue).toBeNull();
  });

  it("gives changes at one moment one sound, the gravest", () => {
    const { hearing } = hear({ a: null, b: null, c: null });
    expect(hear({ a: "finished", b: "permission", c: "error" }, hearing, 1).cue).toBe("error");
    expect(hear({ a: "finished", b: "permission", c: null }, hearing, 1).cue).toBe("permission");
  });

  it("rings for a new reason, not for a settled one, and never twice in a row", () => {
    const asked = hear({ a: "permission" }, hear({ a: null }).hearing, 0);
    expect(asked.cue).toBe("permission");
    expect(hear({ a: null }, asked.hearing, 5000).cue).toBeNull();
    expect(hear({ a: "error" }, asked.hearing, SOUND_GAP - 1).cue).toBeNull();
    expect(hear({ a: "error" }, asked.hearing, SOUND_GAP).cue).toBe("error");
  });

  it.each(["permission", "finished", "error"] as const)("makes a short, unclipped recording for %s", (kind) => {
    const wav = wavOf(kind);
    const view = new DataView(wav.buffer);
    const samples = wav.slice(44);
    expect(String.fromCharCode(...wav.slice(0, 4), ...wav.slice(8, 12))).toBe("RIFFWAVE");
    expect([view.getUint32(4, true), view.getUint16(22, true), view.getUint32(24, true), view.getUint16(34, true), view.getUint32(40, true)]).toEqual([wav.length - 8, 1, SAMPLE_RATE, 8, samples.length]);
    expect(samples.length / SAMPLE_RATE).toBeLessThanOrEqual(0.6);
    expect([Math.min(...samples) > 0, Math.max(...samples) < 255, samples[0], samples.at(-1)]).toEqual([true, true, 128, 128]);
  });

  it("writes base64 of any length", () => {
    for (const bytes of [[], [1], [1, 2], [1, 2, 3], [255, 128, 4, 9]]) expect(base64Of(Uint8Array.from(bytes))).toBe(Buffer.from(bytes).toString("base64"));
  });
});
