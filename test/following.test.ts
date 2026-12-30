import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { TurnState } from "../client/core/chat/turn";
import { followTurn } from "../client/core/chat/use-turn";
import { followDoing, IDLE, type Doing } from "../client/core/world/activity";
import { followFacts, type HostFacts } from "../client/core/world/facts";
import { acrossHosts, followOffers, followProfiles, type Offer, type Profile } from "../client/core/world/providers";
import { always10, always50 } from "./arbitrary";

/**
 * Whoever follows something from Paseo ends up where a late comer begins, however the news and the answers
 * to what they asked cross on the way. News comes in the order it happened. An answer is written down at one
 * moment and arrives at a later one, behind news that is newer than it.
 */

const settled = () => new Promise((next) => { setImmediate(next); });

/** Holds back what is asked: `write` takes down the answer to the oldest question, `send` lets the oldest answer go. */
function desk() {
  const asked: Array<() => () => void> = [];
  const written: Array<() => void> = [];
  return {
    ask: <Answer>(answer: () => Answer) => new Promise<Answer>((resolve) => { asked.push(() => { const now = answer(); return () => resolve(now); }); }),
    write: () => { const next = asked.shift(); if (next) written.push(next()); },
    send: () => written.shift()?.(),
    async clear() { for (await settled(); asked.length + written.length > 0; await settled()) { this.write(); this.send(); } },
  };
}
type Desk = ReturnType<typeof desk>;

/** Some of it happens before anyone looks, some while an early follower does; a late one comes when all is over. */
async function compare<News extends object, Seen>([before, steps]: Story<News>, happen: (news: News) => void, at: Desk, follow: (changed: (seen: Seen) => void) => () => void, read: (seen: Seen | undefined) => unknown): Promise<void> {
  let early: Seen | undefined;
  let late: Seen | undefined;
  before.forEach(happen);
  const stop = follow((seen) => { early = seen; });
  for (const step of steps) {
    await settled();
    if (typeof step === "object") happen(step);
    else at[step]();
  }
  await at.clear();
  stop();
  const stopLate = follow((seen) => { late = seen; });
  await at.clear();
  stopLate();
  expect(read(early)).toEqual(read(late));
}

type Story<News> = readonly [before: readonly News[], meanwhile: ReadonlyArray<"write" | "send" | News>];
const story = <News>(news: fc.Arbitrary<News>): fc.Arbitrary<Story<News>> =>
  fc.tuple(fc.array(news, { maxLength: 6 }), fc.array(fc.oneof(fc.constantFrom("write" as const, "send" as const), news), { maxLength: 20 }));

describe("an agent followed from the start", () => {
  const news = fc.oneof(
    fc.tuple(fc.constant("call" as const), fc.constantFrom("completed", "failed"), fc.constantFrom("read", "edit")),
    fc.tuple(fc.constant("todo" as const), fc.array(fc.boolean(), { maxLength: 3 })),
    fc.tuple(fc.constant("compaction" as const), fc.constantFrom("loading", "completed")),
    fc.tuple(fc.constantFrom("said" as const, "turn" as const, "end" as const, "rewind" as const, "away" as const, "back" as const)),
  );
  type News = typeof news extends fc.Arbitrary<infer Value> ? Value : never;

  /** One agent's timeline, of one turn after another. */
  function agent() {
    const at = desk();
    const entries: Array<{ item: unknown; turnId: string; timestamp: string }> = [];
    const listeners = new Set<(update: { event: unknown }) => void>();
    let [turn, calls, running, away] = [0, 0, false, false];
    /** The first answer after hearing that a turn is over may still count the agent as running. */
    let late = false;
    const tell = (event: object) => { if (!away) for (const listener of listeners) listener({ event: { turnId: `t${turn}`, ...event } }); };
    const write = (item: object) => {
      const { callId } = item as { callId?: string };
      const old = callId ? entries.findIndex((entry) => (entry.item as { callId?: string }).callId === callId) : -1;
      entries.splice(old === -1 ? entries.length : old, 1, { item, turnId: `t${turn}`, timestamp: "" });
      tell({ type: "timeline", item });
    };
    const begin = () => {
      turn += 1;
      running = true;
      tell({ type: "turn_started" });
      write({ type: "user_message", text: "go on" });
    };
    const end = () => {
      [running, late] = [false, listeners.size > 0 && !away];
      tell({ type: "turn_completed", usage: { outputTokens: turn } });
    };
    const happen = ([kind, ...rest]: News) => {
      // Nobody hears what happens while the host is away, only that it is back.
      if (kind === "away") return void (away = true);
      if (kind === "back") late = false;
      if (kind === "back" && away) {
        away = false;
        return tell({ type: "subscription_restored" });
      }
      if (kind === "back") return;
      if (kind === "rewind") {
        if (running) end();
        entries.splice(entries.findLastIndex(({ item }) => (item as { type: string }).type === "user_message"));
        return tell({ type: "rewind" });
      }
      if (kind === "end") return running ? end() : undefined;
      if (running && kind === "turn") end();
      if (!running) begin();
      if (kind === "call") {
        const call = { type: "tool_call", callId: `c${calls += 1}`, name: "Do", detail: { type: rest[1], filePath: "a" } };
        write({ ...call, status: "running", error: null });
        write({ ...call, status: rest[0], error: rest[0] === "failed" ? "no" : null });
      }
      if (kind === "todo") write({ type: "todo", items: (rest[0] as boolean[]).map((completed) => ({ text: "", completed })) });
      if (kind === "compaction") write({ type: "compaction", status: rest[0] });
      if (kind === "said") write({ type: "assistant_message", text: "well" });
    };
    const timeline = {
      refetch: ({ wholeTurns }: { wholeTurns?: boolean }) => at.ask(() => {
        const status = running || late ? "running" : "idle";
        late = false;
        const last = entries.at(-1)?.turnId;
        return { agent: { status, lastUsage: { outputTokens: turn } }, entries: wholeTurns ? entries.filter(({ turnId }) => turnId === last) : [...entries] };
      }),
      subscribe: (listener: (update: { event: unknown }) => void) => {
        listeners.add(listener);
        return Object.assign(() => { listeners.delete(listener); }, { ready: Promise.resolve() });
      },
    };
    return { at, happen, timeline };
  }

  /** In the end the host is always back. */
  const told = story(news).map(([before, steps]): Story<News> => [before, [...steps, ["back"]]]);

  it("is seen doing the same", () => always10(told, (all) => {
    const { at, happen, timeline } = agent();
    return compare(all, happen, at, (changed: (doing: Doing) => void) => followDoing({ agents: { ref: () => ({ timeline }) } } as never, "a", changed), (doing) => doing ?? IDLE);
  }));

  it("is in the same turn", () => always50(told, (all) => {
    const { at, happen, timeline } = agent();
    return compare(all, happen, at, (changed: (turn: TurnState) => void) => followTurn(timeline as never, changed), (turn) => turn && [turn.id, turn.running, turn.calls, turn.outputTokens]);
  }));
});

describe("a host followed from the start", () => {
  const news = fc.oneof(fc.record({ workspace: fc.nat(2), heartbeats: fc.nat(3) }), fc.record({ agent: fc.nat(2), used: fc.nat(4) }));
  type News = typeof news extends fc.Arbitrary<infer Value> ? Value : never;

  it("has the same facts", () => always10(story(news), (told) => {
    const at = desk();
    const [workspaces, agents] = [0, 1].map(() => new Map([0, 1, 2].map((id) => [id, 0]))) as [Map<number, number>, Map<number, number>];
    const listeners = { workspaces: new Set<(update: unknown) => void>(), agents: new Set<(update: unknown) => void>() };
    const workspace = (id: number) => ({ id: `w${id}`, heartbeatCount: workspaces.get(id), setupStatus: null });
    const agent = (id: number) => ({ id: `a${id}`, lastUsage: { contextWindowMaxTokens: 4, contextWindowUsedTokens: agents.get(id) } });
    const happen = (now: News) => {
      if ("workspace" in now) {
        workspaces.set(now.workspace, now.heartbeats);
        for (const listener of listeners.workspaces) listener({ kind: "upsert", workspace: workspace(now.workspace) });
      } else {
        agents.set(now.agent, now.used);
        for (const listener of listeners.agents) listener({ kind: "upsert", agent: agent(now.agent) });
      }
    };
    const part = <Entry>(name: "workspaces" | "agents", entryOf: (id: number) => Entry) => ({
      // Two pages, each as things stand when it is written.
      list: ({ page }: { page: { cursor?: string } }) => at.ask(() => ({ entries: (page.cursor ? [2] : [0, 1]).map(entryOf), pageInfo: { nextCursor: page.cursor ? null : "2" } })),
      subscribe: (listener: (update: unknown) => void) => { listeners[name].add(listener); return () => { listeners[name].delete(listener); }; },
    });
    const api = { workspaces: part("workspaces", workspace), agents: part("agents", (id) => ({ agent: agent(id) })) };
    return compare(told, happen, at, (changed: (facts: HostFacts) => void) => followFacts(api as never, changed), (facts) => facts && [[...facts.workspaces].sort(), [...facts.stamina].sort()]);
  }));

  it("has the same offers", () => always10(story(fc.record({ provider: fc.nat(2), models: fc.nat(3) })), (told) => {
    const at = desk();
    const offered = new Map([0, 1, 2].map((id) => [id, 0]));
    const listeners = new Set<(update: unknown) => void>();
    const snapshot = () => ({ entries: [...offered].map(([id, models]) => ({ provider: `p${id}`, source: "custom", models: Array.from({ length: models }, (_, each) => ({ label: `m${each}` })) })) });
    const happen = ({ provider, models }: { provider: number; models: number }) => {
      offered.set(provider, models);
      for (const listener of listeners) listener(snapshot());
    };
    const providers = { snapshot: () => at.ask(snapshot), subscribe: (listener: (update: unknown) => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; } };
    return compare(told, happen, at, (changed: (offers: readonly Offer[]) => void) => followOffers({ providers } as never, changed), (offers) => offers);
  }));

  it("has the same agent profiles, and nothing else of the config", () => always10(story(fc.tuple(fc.nat(2), fc.constantFrom("kimi", "seed", null))), (told) => {
    const at = desk();
    const saved = new Map<number, string>();
    const listeners = new Set<(message: unknown) => void>();
    const config = () => ({ providers: { kimi: { env: { KEY: "secret" } } }, ...(saved.size && { agentProfiles: [...saved].map(([id, provider]) => ({ id: `p${id}`, name: "secret", provider, systemPrompt: "secret" })) }) });
    const happen = ([id, provider]: readonly [number, string | null]) => {
      if (provider) saved.set(id, provider);
      else saved.delete(id);
      for (const listener of listeners) {
        listener({ type: "status", payload: { status: "server_info" } });
        listener({ type: "status", payload: { status: "daemon_config_changed", config: config() } });
      }
    };
    const api = {
      config: { get: () => at.ask(() => ({ config: config() })) },
      observeEvents: () => {
        let mine: ((message: unknown) => void) | null = null;
        return { subscribe: ({ update }: { update: (message: unknown) => void }) => { listeners.add(mine = update); }, release: async () => { if (mine) listeners.delete(mine); } };
      },
    };
    return compare(told, happen, at, (changed: (profiles: readonly Profile[]) => void) => followProfiles(api as never, (all) => {
      expect(JSON.stringify(all)).not.toContain("secret");
      changed(all);
    }), (profiles) => profiles).then(() => { expect(listeners.size).toBe(0); });
  }));
});

describe("hosts that come and go", () => {
  const step = fc.oneof(
    fc.record({ host: fc.constantFrom("a", "b"), models: fc.nat(3) }),
    fc.uniqueArray(fc.constantFrom("a", "b")),
    fc.constantFrom("write" as const, "send" as const),
  );

  it("offer what they do now once they are back", () => always50(fc.array(step, { maxLength: 24 }), async (steps) => {
    const at = desk();
    const offered = new Map([["a", 0], ["b", 0]]);
    const listeners = new Map([...offered.keys()].map((host) => [host, new Set<(update: unknown) => void>()]));
    let online: readonly string[] = [];
    const snapshot = (host: string) => ({ entries: [{ provider: host, source: "custom", models: Array.from({ length: offered.get(host)! }, (_, each) => ({ label: `m${each}` })) }] });
    const apiOf = (host: string) => online.includes(host) ? {
      providers: {
        snapshot: () => at.ask(() => snapshot(host)),
        subscribe: (listener: (update: unknown) => void) => { listeners.get(host)!.add(listener); return () => { listeners.get(host)!.delete(listener); }; },
      },
    } as never : null;
    const offers = acrossHosts(apiOf, followOffers);
    const connect = (hosts: readonly string[]) => { online = hosts; offers.follow(hosts); };
    for (const each of steps) {
      await settled();
      if (typeof each === "string") at[each]();
      else if ("host" in each) {
        offered.set(each.host, each.models);
        if (online.includes(each.host)) for (const listener of listeners.get(each.host)!) listener(snapshot(each.host));
      } else connect(each);
    }
    connect(["a", "b"]);
    await at.clear();
    expect(offers.read().map(({ provider, models }) => [provider, models.length]).sort()).toEqual([...offered]);
    expect([...listeners.values()].map((all) => all.size)).toEqual([1, 1]);
    // Those that are gone keep their last word and are listened to no more.
    connect([]);
    expect(offers.read()).toHaveLength(2);
    expect([...listeners.values()].map((all) => all.size)).toEqual([0, 0]);
  }));
});
