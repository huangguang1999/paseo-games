import type { GroupKey } from "@getpaseo/plugin/client";
import type { PluginAgentSnapshot, PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { seedOf } from "../picture/dice";
import { NO_FACTS, type WorkspaceFacts } from "./facts";
import { kindOf, placeState, stateRank, waitStep, works, type Errands, type Place, type PlaceState, type Stage, type Worker } from "./place";

/** From the workspaces and agents Paseo already holds to the places a game draws. */

type Workspace = PluginWorkspaceSnapshot;
type Agent = PluginAgentSnapshot;

/** One workspace on one host, as a map key. */
export function placeKey(hostId: string, workspaceId: string): string {
  return JSON.stringify([hostId, workspaceId]);
}

const timeOf = (value: string | null): number => (value === null ? 0 : Date.parse(value) || 0);

export function onMap(workspace: Workspace): boolean {
  return !workspace.background && workspace.archivingAt === null;
}

export function readyToReview(workspace: Workspace): boolean {
  return onMap(workspace) && placeState(workspace.indicator) === "attention";
}

/** An agent there waits for the reader to allow, choose or answer something. */
export function asksReader(workspace: Workspace): boolean {
  return onMap(workspace) && placeState(workspace.indicator) === "needs_input";
}

/** Pinned places first, then what waits for the reader, then what changed last. */
export function comparePlaces(a: Workspace, b: Workspace): number {
  return Number(b.pinnedAt !== null) - Number(a.pinnedAt !== null)
    || stateRank(placeState(a.indicator)) - stateRank(placeState(b.indicator))
    || timeOf(b.statusEnteredAt) - timeOf(a.statusEnteredAt);
}

export function longestWaitFirst(a: Workspace, b: Workspace): number {
  return timeOf(a.statusEnteredAt) - timeOf(b.statusEnteredAt);
}

/** Places of one project stand together. A workspace without a project stands alone. */
export function projectGroup(workspace: Workspace): GroupKey {
  const project = workspace.projectId;
  return { key: JSON.stringify([workspace.hostId, project, project === null ? workspace.id : ""]), title: projectName(workspace) };
}

export function projectName(workspace: Workspace): string {
  return workspace.projectDisplayName ?? "";
}

export function workspaceName(workspace: Workspace): string {
  return workspace.title ?? workspace.name;
}

/** An agent as a pair of hands at its workspace. */
export interface Hand extends Worker {
  hostId: string;
  workspaceId: string;
  title: string;
  /** The agent that started it. */
  parentId: string | null;
  bornAt: number;
}

export function inSight(agent: Agent): boolean {
  return !agent.background;
}

function stageOf({ status, requiresAttention, attentionReason }: Agent): Stage {
  if (status === "initializing") return "starting";
  if (status === "running") return "working";
  if (status === "error" || (requiresAttention && attentionReason === "error")) return "failed";
  return requiresAttention ? "ready" : "seen";
}

export function oldestAgentFirst(a: Agent, b: Agent): number {
  return timeOf(a.createdAt) - timeOf(b.createdAt);
}

/** Paseo's queries answer with references only, so the group key carries every field a hand is drawn from. */
export function handKey(agent: Agent): string {
  const hand: Hand = {
    id: agent.id,
    hostId: agent.hostId,
    workspaceId: agent.workspaceId,
    title: agent.title ?? "",
    kind: kindOf(agent.provider),
    stage: stageOf(agent),
    open: agent.status !== "closed",
    action: null,
    stamina: null,
    asleep: false,
    machines: agent.backgroundWork.count,
    tasks: null,
    queued: 0,
    failures: 0,
    parentId: agent.parentAgentId,
    bornAt: timeOf(agent.createdAt),
  };
  return JSON.stringify(hand);
}

/** The hands behind these keys. What an agent did for another beside it is that one's to look at, and Paseo does not ask the reader to. */
export function readHands(keys: readonly string[]): readonly Hand[] {
  const hands = keys.map((key) => JSON.parse(key) as Hand);
  const homes = homesOf(hands);
  return hands.map((hand) => (hand.stage === "ready" && hand.parentId !== null
    && homes.get(placeKey(hand.hostId, hand.parentId)) === placeKey(hand.hostId, hand.workspaceId) ? { ...hand, stage: "seen" } : hand));
}

/** Where each agent works. */
function homesOf(hands: readonly Hand[]): ReadonlyMap<string, string> {
  return new Map(hands.map((hand) => [placeKey(hand.hostId, hand.id), placeKey(hand.hostId, hand.workspaceId)]));
}

export function byPlace(hands: readonly Hand[]): ReadonlyMap<string, readonly Hand[]> {
  const places = new Map<string, Hand[]>();
  for (const hand of hands) {
    const key = placeKey(hand.hostId, hand.workspaceId);
    const list = places.get(key);
    if (list) list.push(hand);
    else places.set(key, [hand]);
  }
  return places;
}

const NO_ERRANDS: Errands = { out: 0, home: 0 };

/** Whose agents have sent others out: counted at the sender's workspace, on the same host. */
export function errandsByPlace(hands: readonly Hand[]): ReadonlyMap<string, Errands> {
  const homes = homesOf(hands);
  const errands = new Map<string, Errands>();
  for (const hand of hands) {
    const home = hand.parentId === null || !hand.open ? undefined : homes.get(placeKey(hand.hostId, hand.parentId));
    if (home === undefined) continue;
    const { out, home: back } = errands.get(home) ?? NO_ERRANDS;
    errands.set(home, works(hand) ? { out: out + 1, home: back } : { out, home: back + 1 });
  }
  return errands;
}

export interface PlaceDetails { facts?: WorkspaceFacts; errands?: Errands }

/** An agent counts as new this long. */
const YOUNG = 10 * 60_000;

/** Paseo tells that a workspace asks, not who in it does: that is sure only of a lone agent at work. */
function crewOf(state: PlaceState, crew: ReadonlyArray<Worker & { bornAt?: number }>, now: number): readonly Worker[] {
  const lone = state === "needs_input" && crew.filter(works).length === 1;
  return crew.map((worker) => {
    if (lone && works(worker)) return { ...worker, stage: "asking" };
    return worker.stage === "working" && now - (worker.bornAt ?? 0) < YOUNG ? { ...worker, stage: "new" } : worker;
  });
}

export function placeOf(workspace: Workspace, crew: ReadonlyArray<Worker & { bornAt?: number }>, now: number, { facts = NO_FACTS, errands = NO_ERRANDS }: PlaceDetails = {}): Place {
  const state = placeState(workspace.indicator);
  return {
    ...facts,
    errands,
    seed: seedOf(workspace.id),
    state,
    wait: waitStep(workspace.statusEnteredAt, now),
    worktree: workspace.kind === "worktree",
    pinned: workspace.pinnedAt !== null,
    workers: crewOf(state, crew, now),
  };
}

/** A workspace as the reader waits for it: whether it asks, and who works there for them and not for another agent beside it. */
export interface Awaited { asks: boolean; working: readonly string[] }

export function awaitedAt({ state, workers }: Place, hands: readonly Hand[]): Awaited {
  const here = new Set(hands.map(({ id }) => id));
  const sent = new Set(hands.filter(({ parentId }) => parentId !== null && here.has(parentId)).map(({ id }) => id));
  return { asks: state === "needs_input", working: workers.filter((worker) => works(worker) && worker.stage !== "asking" && !sent.has(worker.id)).map(({ id }) => id) };
}

/** Whether the reader has something to do there now: a request came, or someone they waited for has stopped, however it ended. */
export function callsReader(before: Awaited, now: Awaited): boolean {
  return (now.asks && !before.asks) || before.working.some((id) => !now.working.includes(id));
}

/** The workspace an address names, or null on any other page. */
export function workspaceOfPath(path: string): { hostId: string; workspaceId: string } | null {
  const match = /^\/h\/([^/]+)\/workspace\/([^/]+)/.exec(path);
  if (!match) return null;
  try {
    return { hostId: decodeURIComponent(match[1]!), workspaceId: decodeURIComponent(match[2]!) };
  } catch {
    return null;
  }
}
