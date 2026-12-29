import { useEffect, useMemo } from "react";
import { createStore, useStore } from "../store";
import type { PaseoAgent, PaseoApi, PaseoWorkspace } from "./paseo";
import { meanwhile } from "./meanwhile";
import { borrowApi } from "./use-world";

/** What Paseo's snapshots leave out, read once from each host's own records and then kept up from the updates the app already receives. */

export type Setup = "running" | "failed" | "blocked";
/** How far a workspace's changes have come: not committed, committed but not pushed, or pushed. */
export type Water = "field" | "gate" | "river";

export interface WorkspaceFacts {
  /** Its worktree setup script, unless that is done or there is none. */
  setup: Setup | null;
  /** Null without Git, or with nothing changed and nowhere to push. */
  water: Water | null;
  /** Timed reminders of the agents there. */
  heartbeats: number;
}

export interface HostFacts {
  workspaces: ReadonlyMap<string, WorkspaceFacts>;
  /** How much of its context each agent has left, from 1 to 0. Agents whose provider does not say are missing. */
  stamina: ReadonlyMap<string, number>;
}

export const NO_FACTS: WorkspaceFacts = { setup: null, water: null, heartbeats: 0 };
const NOTHING: HostFacts = { workspaces: new Map(), stamina: new Map() };

type RawWorkspace = Pick<PaseoWorkspace, "setupStatus" | "heartbeatCount" | "gitRuntime">;

function waterOf(git: RawWorkspace["gitRuntime"]): Water | null {
  if (!git) return null;
  if (git.isDirty) return "field";
  // Without an upstream, commits the base branch lacks have not left the machine either.
  if (typeof git.aheadOfOrigin === "number") return git.aheadOfOrigin > 0 ? "gate" : "river";
  return (git.aheadBehind?.ahead ?? 0) > 0 ? "gate" : null;
}

export function workspaceFacts({ setupStatus, heartbeatCount, gitRuntime }: RawWorkspace): WorkspaceFacts {
  return { setup: !setupStatus || setupStatus === "completed" ? null : setupStatus, water: waterOf(gitRuntime), heartbeats: heartbeatCount ?? 0 };
}

export function staminaOf({ lastUsage }: Pick<PaseoAgent, "lastUsage">): number | null {
  const { contextWindowMaxTokens: whole, contextWindowUsedTokens: used } = lastUsage ?? {};
  if (!whole || used === undefined) return null;
  return Math.min(1, Math.max(0, 1 - used / whole));
}

/** Drawn as a bar, so finer steps than this would only repaint the same picture. */
const STAMINA_STEPS = 20;
const same = (a: WorkspaceFacts | undefined, b: WorkspaceFacts) => a !== undefined && a.setup === b.setup && a.water === b.water && a.heartbeats === b.heartbeats;

/** Follows one host. `changed` runs only when something a picture shows has changed. */
export function followFacts(api: Pick<PaseoApi, "workspaces" | "agents">, changed: (facts: HostFacts) => void): () => void {
  let facts = NOTHING;
  let live = true;
  const set = (next: Partial<HostFacts>) => {
    if (!live) return;
    facts = { ...facts, ...next };
    changed(facts);
  };
  const seeWorkspaces = (all: readonly PaseoWorkspace[]) => {
    const moved = all.map((workspace) => [workspace.id, workspaceFacts(workspace)] as const).filter(([id, now]) => !same(facts.workspaces.get(id), now));
    if (moved.length) set({ workspaces: new Map([...facts.workspaces, ...moved]) });
  };
  const seeAgents = (all: readonly PaseoAgent[]) => {
    const moved = all.flatMap((agent) => {
      const left = staminaOf(agent);
      const step = left === null ? null : Math.ceil(left * STAMINA_STEPS) / STAMINA_STEPS;
      return step === null || facts.stamina.get(agent.id) === step ? [] : [[agent.id, step] as const];
    });
    if (moved.length) set({ stamina: new Map([...facts.stamina, ...moved]) });
  };
  const [workspaces, agents] = [meanwhile<PaseoWorkspace>(), meanwhile<PaseoAgent>()];
  const stops = [
    api.workspaces.subscribe((update) => { if (update.kind === "upsert") { workspaces.note(update.workspace); seeWorkspaces([update.workspace]); } }),
    api.agents.subscribe((update) => { if (update.kind === "upsert") { agents.note(update.agent); seeAgents([update.agent]); } }),
  ];
  /** Page by page. A host that does not answer leaves these details out of the picture. */
  const readAll = async <Entry>(read: (page: { limit: number; cursor?: string }) => Promise<{ entries: Entry[]; pageInfo: { nextCursor: string | null } }>, news: ReturnType<typeof meanwhile<Entry>>, see: (entries: readonly Entry[]) => void) => {
    for (let cursor: string | null | undefined; live && cursor !== null;) {
      const heard = await news.ask(read({ limit: 200, ...(cursor && { cursor }) }));
      if (!heard) return;
      const [{ entries, pageInfo }, missed] = heard;
      see(entries);
      for (const entry of missed) see([entry]);
      cursor = pageInfo.nextCursor || null;
    }
  };
  void readAll((page) => api.workspaces.list({ page }), workspaces, seeWorkspaces);
  void readAll(async (page) => {
    const { entries, pageInfo } = await api.agents.list({ scope: "active", page });
    return { entries: entries.map(({ agent }) => agent), pageInfo };
  }, agents, seeAgents);
  return () => {
    live = false;
    for (const stop of stops) stop();
  };
}

/** One follower per host, however many parts of the page look at it. */
const followers = new Map<string, { users: number; stop(): void }>();
const world = createStore<ReadonlyMap<string, HostFacts>>(new Map());

function publish(hostId: string, facts: HostFacts | null): void {
  const next = new Map(world.read());
  if (facts) next.set(hostId, facts);
  else next.delete(hostId);
  world.write(next);
}

function join(hostId: string): () => void {
  const api = borrowApi(hostId);
  if (!api) return () => {};
  const follower = followers.get(hostId) ?? { users: 0, stop: followFacts(api, (facts) => publish(hostId, facts)) };
  followers.set(hostId, follower);
  follower.users += 1;
  return () => {
    follower.users -= 1;
    if (follower.users > 0) return;
    follower.stop();
    followers.delete(hostId);
    publish(hostId, null);
  };
}

/** The facts of these hosts. List only connected ones: a host that comes back is then read afresh. */
export function useFacts(hostIds: readonly string[]): (hostId: string) => HostFacts {
  const key = JSON.stringify(hostIds);
  useEffect(() => {
    const leaves = (JSON.parse(key) as string[]).map(join);
    return () => { for (const leave of leaves) leave(); };
  }, [key]);
  const now = useStore(world);
  return useMemo(() => (hostId: string) => now.get(hostId) ?? NOTHING, [now]);
}
