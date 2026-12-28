import type { PluginAgentSnapshot, PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import type { Group, WorkspaceRef } from "@getpaseo/plugin/client";
import { describe, expect, it, vi } from "vitest";
import { lasted, lossText, messages, type T } from "../client/core/strings";
import { actionOf, doingAfter, followDoing, type Doing, type ToolCall } from "../client/core/world/activity";
import { archiveWorkspace } from "../client/core/world/archive";
import { alongRoads, giveUp, holdLeaving, settle, type Estate } from "../client/core/world/estates";
import { followFacts, staminaOf, workspaceFacts, type HostFacts } from "../client/core/world/facts";
import { readLastReply } from "../client/core/world/last-reply";
import { crewOf, kindOf, placeState, waitStep, type Place } from "../client/core/world/place";
import { asksReader, atHome, byPlace, comparePlaces, errandsByPlace, handKey, longestWaitFirst, onMap, placeKey, placeOf, projectGroup, readHand, readyToReview, workspaceOfPath } from "../client/core/world/workspaces";
import { aPlace, aWorker, speak } from "./helpers";

const NOW = Date.parse("2026-12-28T12:00:00Z");
const HOUR = 3_600_000;
const ago = (hours: number) => new Date(NOW - hours * HOUR).toISOString();

function workspace(fields: Record<string, unknown> = {}): PluginWorkspaceSnapshot {
  return { id: "w1", hostId: "h1", projectId: "p1", projectDisplayName: "Farm", indicator: "done", kind: "local", background: false,
    archivingAt: null, pinnedAt: null, statusEnteredAt: ago(1), ...fields } as unknown as PluginWorkspaceSnapshot;
}
function agent(fields: Record<string, unknown> = {}): PluginAgentSnapshot {
  return { id: "a1", hostId: "h1", workspaceId: "w1", title: "Sow", provider: "claude", status: "running", background: false, createdAt: ago(2), backgroundWork: { count: 0 }, parentAgentId: null, ...fields } as unknown as PluginAgentSnapshot;
}

const [en, zh] = [speak<T>(messages, "en"), speak<T>(messages, "zh-CN")];

describe("a workspace as a place", () => {
  it("reads an unknown state as finished work", () => {
    expect(placeState("needs_input")).toBe("needs_input");
    expect(placeState("something-new")).toBe("done");
  });

  it("counts the wait in five steps", () => {
    expect([0, 3.9, 4, 23, 24, 71, 72, 167, 168, 9000].map((hours) => waitStep(ago(hours), NOW))).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    expect(waitStep(null, NOW)).toBe(0);
    expect(waitStep(ago(-5), NOW)).toBe(0);
  });

  it("leaves hidden and disappearing workspaces off the map", () => {
    expect(onMap(workspace())).toBe(true);
    expect(onMap(workspace({ background: true }))).toBe(false);
    expect(onMap(workspace({ archivingAt: ago(0) }))).toBe(false);
    expect(readyToReview(workspace({ indicator: "attention" }))).toBe(true);
    expect(readyToReview(workspace({ indicator: "attention", background: true }))).toBe(false);
    expect(asksReader(workspace({ indicator: "needs_input" }))).toBe(true);
    expect(asksReader(workspace({ indicator: "running" }))).toBe(false);
  });

  it("lists pinned places first, then what waits for the reader, then the latest change", () => {
    const farms = [
      workspace({ id: "done" }),
      workspace({ id: "old", indicator: "running", statusEnteredAt: ago(9) }),
      workspace({ id: "new", indicator: "running", statusEnteredAt: ago(1) }),
      workspace({ id: "asks", indicator: "needs_input" }),
      workspace({ id: "pinned", pinnedAt: ago(50) }),
    ];
    expect(farms.sort(comparePlaces).map((farm) => farm.id)).toEqual(["pinned", "asks", "new", "old", "done"]);
    expect([workspace({ id: "late" }), workspace({ id: "early", statusEnteredAt: ago(80) })].sort(longestWaitFirst).map((farm) => farm.id)).toEqual(["early", "late"]);
  });

  it("keeps one project's places together, per host, and one without a project alone", () => {
    const village = (fields: Record<string, unknown>) => projectGroup(workspace(fields)) as { key: string; title: string };
    const key = (fields: Record<string, unknown>) => village(fields).key;
    expect(key({ id: "a" })).toBe(key({ id: "b" }));
    expect(key({ hostId: "h2" })).not.toBe(key({}));
    expect(key({ id: "a", projectId: null })).not.toBe(key({ id: "b", projectId: null }));
    expect(village({ projectDisplayName: null }).title).toBe("");
  });

  it("gives a project's places one family and each a seed of its own", () => {
    const [a, b, other] = [workspace({ id: "a", kind: "worktree", pinnedAt: ago(1) }), workspace({ id: "b" }), workspace({ id: "a", projectId: "p2" })].map((each) => placeOf(each, [], NOW)) as [Place, Place, Place];
    expect(a.family).toBe(b.family);
    expect(a.seed).not.toBe(b.seed);
    expect(other.family).not.toBe(a.family);
    expect([a.worktree, a.pinned, b.worktree, b.pinned]).toEqual([true, true, false, false]);
  });

  it("reads a workspace's address, and nothing else", () => {
    expect(workspaceOfPath("/h/srv_1/workspace/wks_1")).toEqual({ hostId: "srv_1", workspaceId: "wks_1" });
    expect(workspaceOfPath("/h/a%20b/workspace/c%2Fd")).toEqual({ hostId: "a b", workspaceId: "c/d" });
    for (const path of ["/", "/settings/appearance", "/h/srv_1/plugin/x/surface/harvest", "/h/%E0%A4%A/workspace/w"]) expect(workspaceOfPath(path)).toBeNull();
  });
});

describe("where places stand", () => {
  const ref = (key: string) => ({ key, id: key, hostId: "h1" }) as unknown as WorkspaceRef;
  const refs = (keys: string) => [...keys].map(ref);
  const roads = (keys: string, sources: Record<string, string>) => alongRoads(refs(keys), new Map(Object.entries(sources))).map(({ place, joined }) => (joined ? `-${place.key}` : place.key)).join("");
  const estate = (key: string, keys: string): Estate => ({ key, title: "", hostId: "h1", spots: alongRoads(refs(keys), new Map()) });
  const drawn = (estates: readonly Estate[]) => estates.map(({ key, spots }) => `${key}:${spots.map(({ place, leaving }) => (leaving ? `(${place.key})` : place.key)).join("")}`);
  const always = () => true;

  it("puts a place behind the one it was started from, and moves nothing else", () => {
    expect(roads("abc", {})).toBe("abc");
    expect(roads("abcd", { a: "c" })).toBe("c-abd");
    expect(roads("abcd", { b: "a", d: "a", c: "b" })).toBe("a-b-c-d");
  });

  it("draws no road from a place that is not there, and survives a circle", () => {
    expect(roads("ab", { a: "gone" })).toBe("ab");
    expect(roads("abc", { a: "b", b: "a" })).toBe("b-ac");
  });

  it("reads who started whom from the groups", () => {
    const group = (key: string, keys: string) => ({ key, title: null, color: null, items: refs(keys) }) as Group<WorkspaceRef>;
    expect(settle([group("p", "ab")], [group("b", "a")])).toEqual([{ key: "p", title: "", hostId: "h1", spots: [{ place: ref("b"), joined: false, leaving: false }, { place: ref("a"), joined: true, leaving: false }] }]);
  });

  it("keeps an archived place in its spot until it is packed", () => {
    const held = holdLeaving([estate("p", "abc"), estate("q", "d")], [estate("p", "ac")], always);
    expect(drawn(held)).toEqual(["p:a(b)c", "q:(d)"]);
    expect(drawn(holdLeaving(held, [estate("p", "ca")], always))).toEqual(["p:c(b)a", "q:(d)"]);
    expect(drawn(giveUp(giveUp(held, "b"), "d"))).toEqual(["p:ac"]);
  });

  it("drops at once what was not archived, or has come back", () => {
    expect(drawn(holdLeaving([estate("p", "ab")], [estate("p", "a")], () => false))).toEqual(["p:a"]);
    const held = holdLeaving([estate("p", "ab")], [estate("p", "a")], always);
    expect(drawn(holdLeaving(held, [estate("p", "ab")], always))).toEqual(["p:ab"]);
  });
});

describe("agents as hands", () => {
  it("carries a hand through its group key", () => {
    expect(readHand(handKey(agent()))).toEqual({ id: "a1", hostId: "h1", workspaceId: "w1", title: "Sow", kind: "claude", working: true, action: null, stamina: null, asleep: false, machines: 0, parentId: null });
    expect(readHand(handKey(agent({ title: null, status: "idle", provider: "kimi" })))).toMatchObject({ title: "", working: false, kind: "kimi" });
  });

  it("sends closed and hidden agents home", () => {
    expect([agent(), agent({ status: "closed" }), agent({ background: true })].map(atHome)).toEqual([true, false, false]);
  });

  it("sorts hands by workspace and host", () => {
    const hands = [agent(), agent({ id: "a2" }), agent({ id: "a3", hostId: "h2" })].map((each) => readHand(handKey(each)));
    const places = byPlace(hands);
    expect(places.get(placeKey("h1", "w1"))?.map((hand) => hand.id)).toEqual(["a1", "a2"]);
    expect(places.get(placeKey("h2", "w1"))?.map((hand) => hand.id)).toEqual(["a3"]);
  });

  it("knows a worker by the provider", () => {
    expect(["claude", "agy", "Kimi", "deepseek", "codex"].map(kindOf)).toEqual(["claude", "gemini", "kimi", "deepseek", "other"]);
  });

  it("draws four at work, and lets a lone asking agent rest", () => {
    const five = ["a", "b", "c", "d", "e"].map((id) => aWorker(id));
    expect(crewOf(aPlace({ workers: [...five, aWorker("f", { working: false })] }))).toEqual({ busy: five.slice(0, 4), resting: [aWorker("f", { working: false })] });
    expect(crewOf(aPlace({ state: "needs_input", workers: [aWorker("a")] }))).toEqual({ busy: [], resting: [aWorker("a")] });
    expect(crewOf(aPlace({ state: "needs_input", workers: [aWorker("a"), aWorker("b")] })).busy).toHaveLength(2);
  });

  it("tells what an agent is doing from its tool call", () => {
    const does = (detail: Partial<ToolCall["detail"]>, mcp?: ToolCall["mcp"]) => actionOf({ detail, mcp } as ToolCall);
    const run = (command: string) => does({ type: "shell", command });
    expect(["npm test", "npm run build", "git checkout main", "cd app && git commit -m 'test'", "ls -la"].map(run)).toEqual(["test", "build", "git", "git", "command"]);
    expect([does({ type: "read" }), does({ type: "write" }), does({ type: "sub_agent" }), does({ type: "unknown" })]).toEqual(["read", "edit", "agent", "other"]);
    expect([does({ type: "search" }), does({ type: "search", toolName: "web_search" })]).toEqual(["search", "fetch"]);
    expect(does({ type: "unknown" }, { server: "paseo", tool: "create_agent" })).toBe("agent");
  });
});

describe("what a snapshot leaves out", () => {
  const git = (fields: object) => workspaceFacts({ setupStatus: null, heartbeatCount: 0, gitRuntime: { isDirty: false, aheadOfOrigin: null, aheadBehind: { ahead: 0, behind: 0 }, ...fields } } as unknown as Parameters<typeof workspaceFacts>[0]).water;

  it("follows changes from the field to the river", () => {
    expect([git({ isDirty: true, aheadOfOrigin: 2 }), git({ aheadOfOrigin: 2 }), git({ aheadOfOrigin: 0 })]).toEqual(["field", "gate", "river"]);
    expect([git({ aheadBehind: { ahead: 1, behind: 0 } }), git({})]).toEqual(["gate", null]);
    expect(workspaceFacts({ setupStatus: "completed" } as never)).toEqual({ setup: null, water: null, heartbeats: 0 });
  });

  it("tells how much context is left, and nothing where the provider does not say", () => {
    expect(staminaOf({ lastUsage: { contextWindowMaxTokens: 200, contextWindowUsedTokens: 150 } })).toBe(0.25);
    expect(staminaOf({ lastUsage: { contextWindowMaxTokens: 200, contextWindowUsedTokens: 260 } })).toBe(0);
    expect([staminaOf({}), staminaOf({ lastUsage: { inputTokens: 5 } })]).toEqual([null, null]);
  });

  it("reads every page once, then speaks up only for a change a picture shows", async () => {
    const heard: HostFacts[] = [];
    let update = (_update: unknown) => {};
    const ref = (id: string, heartbeatCount: number) => ({ id, heartbeatCount, setupStatus: null });
    const list = vi.fn(async ({ page }: { page: { cursor?: string } }) => (page.cursor ? { entries: [ref("w2", 1)], pageInfo: { nextCursor: null } } : { entries: [ref("w1", 0)], pageInfo: { nextCursor: "next" } }));
    const api = {
      workspaces: { list, subscribe: (listener: typeof update) => { update = listener; return () => { update = () => {}; }; } },
      agents: { list: async () => ({ entries: [], pageInfo: { nextCursor: null } }), subscribe: () => () => {} },
    } as unknown as Parameters<typeof followFacts>[0];
    const stop = followFacts(api, (facts) => heard.push(facts));
    await vi.waitFor(() => expect(heard.at(-1)?.workspaces.size).toBe(2));
    const before = heard.length;
    update({ kind: "upsert", workspace: ref("w2", 1) });
    expect(heard).toHaveLength(before);
    update({ kind: "upsert", workspace: ref("w2", 3) });
    expect(heard.at(-1)?.workspaces.get("w2")?.heartbeats).toBe(3);
    stop();
  });

  it("counts whom an agent sent out at the sender's own workspace", () => {
    const hands = [agent(), agent({ id: "a2", workspaceId: "w2", parentAgentId: "a1" }), agent({ id: "a3", status: "idle", parentAgentId: "a1" }), agent({ id: "a4", parentAgentId: "gone" })].map((each) => readHand(handKey(each)));
    expect([...errandsByPlace(hands)]).toEqual([[placeKey("h1", "w1"), { out: 1, home: 1 }]]);
  });

  it("puts an agent to sleep while its context is compacted", () => {
    const awake = { action: "read", asleep: false } as const;
    const asleep = doingAfter(awake, { type: "compaction", status: "loading" });
    expect(asleep).toEqual({ action: "read", asleep: true });
    expect(doingAfter(asleep, { type: "compaction", status: "completed" })).toEqual(awake);
    expect(doingAfter(awake, { type: "user_message", text: "hi" })).toBe(awake);
  });

  it("knows what an agent was at before the reader came, unless something newer is heard first", async () => {
    const loading = { type: "compaction", status: "loading" } as const;
    const follow = () => {
      const heard: Doing[] = [];
      let tell = (_event: unknown) => {};
      let answer = (_entries: unknown[]) => {};
      const timeline = {
        subscribe: (listener: (update: unknown) => void) => { tell = (event) => listener({ event }); return Object.assign(() => {}, { ready: Promise.resolve() }); },
        refetch: vi.fn(() => new Promise((done) => { answer = (items) => done({ entries: items.map((item) => ({ item })) }); })),
      };
      const stop = followDoing({ agents: { ref: () => ({ timeline }) } } as unknown as Parameters<typeof followDoing>[0], "a1", (doing) => heard.push(doing));
      return { heard, stop, timeline, tell: (event: unknown) => tell(event), answer: (items: unknown[]) => answer(items) };
    };
    const late = follow();
    await vi.waitFor(() => expect(late.timeline.refetch).toHaveBeenCalledTimes(1));
    late.answer([{ type: "tool_call", name: "Read", detail: { type: "read", filePath: "a" } }, loading]);
    await vi.waitFor(() => expect(late.heard).toEqual([{ action: "read", asleep: true }]));
    // What was missed while the host was away is read again.
    late.tell({ type: "subscription_restored" });
    late.answer([{ type: "tool_call", name: "Read", detail: { type: "read", filePath: "a" } }, { ...loading, status: "completed" }]);
    await vi.waitFor(() => expect(late.heard.at(-1)).toEqual({ action: "read", asleep: false }));

    const passed = follow();
    await vi.waitFor(() => expect(passed.timeline.refetch).toHaveBeenCalledTimes(1));
    passed.tell({ type: "timeline", item: { ...loading, status: "completed" } });
    passed.answer([loading]);
    await new Promise((done) => setTimeout(done));
    expect(passed.heard).toEqual([]);
  });
});

describe("the words", () => {
  it("says how long something lasted in its largest unit", () => {
    expect([0, 0.5, 3, 30].map((hours) => lasted(ago(hours), NOW, zh))).toEqual(["刚刚", "30 分钟", "3 小时", "1 天"]);
    expect(lasted(ago(50), NOW, en)).toBe("2d");
    expect(lasted(null, NOW, zh)).toBe("");
    expect(lasted("nonsense", NOW, zh)).toBe("");
  });

  it("words the known losses and leaves the rest as Paseo gives them", () => {
    const files = { message: "3 files", code: "worktree.uncommitted_changes", params: { files: 3, additions: 5, deletions: 2 } };
    expect(lossText(files, zh)).toContain("3 个未提交的文件");
    expect(lossText(files, en)).toContain("deleted: 3 (+5 −2 lines)");
    expect(lossText({ message: "1 agent", code: "agents.running", params: { count: 1 } }, zh)).toContain("1 个正在运行的 Agent");
    expect(lossText({ message: "raw", code: "agents.running" }, zh)).toBe("raw");
    expect(lossText({ message: "raw", code: "check_failed" }, zh)).toBe("raw");
    expect(lossText({ message: "locked", plugin: { id: "guard", name: "Guard" } }, zh)).toBe("Guard: locked");
  });
});

describe("archiving a workspace", () => {
  const apiThat = (answer: unknown) => {
    const archive = vi.fn(async (_options?: unknown) => answer);
    return { archive, api: { workspaces: { ref: () => ({ archive }) } } as unknown as Parameters<typeof archiveWorkspace>[0] };
  };

  it("never forces unless it is told to", async () => {
    const { archive, api } = apiThat({ archivedAt: ago(0) });
    await expect(archiveWorkspace(api, "w1", false)).resolves.toEqual([]);
    expect(archive).toHaveBeenLastCalledWith(undefined);
    await archiveWorkspace(api, "w1", true);
    expect(archive).toHaveBeenLastCalledWith({ force: true });
  });

  it("returns the losses of a stopped archive, which also carries an error", async () => {
    const warnings = [{ message: "3 files", code: "worktree.uncommitted_changes" }];
    await expect(archiveWorkspace(apiThat({ archivedAt: null, error: "blocked", warnings }).api, "w1", false)).resolves.toEqual(warnings);
  });

  it("reports an archive that failed", async () => {
    await expect(archiveWorkspace(apiThat({ archivedAt: null, error: "gone" }).api, "w1", false)).rejects.toThrow("gone");
    await expect(archiveWorkspace(apiThat({ archivedAt: null, error: null }).api, "w1", false)).rejects.toThrow("did not archive");
  });
});

describe("the last reply", () => {
  const apiWith = (items: unknown[]) => ({ agents: { ref: () => ({ timeline: { refetch: async () => ({ entries: items.map((item) => ({ item })) }) } }) } }) as unknown as Parameters<typeof readLastReply>[0];

  it("is the last thing an agent said, whatever tools followed", async () => {
    const said = (text: string) => ({ type: "assistant_message", text });
    await expect(readLastReply(apiWith([said("one"), said("two"), said("  "), { type: "tool_call" }]), "a1")).resolves.toBe("two");
    await expect(readLastReply(apiWith([{ type: "user_message", text: "hi" }]), "a1")).resolves.toBeNull();
  });
});
