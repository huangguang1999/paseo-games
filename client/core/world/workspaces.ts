import type { GroupKey } from "@getpaseo/plugin/client";
import type { PluginAgentSnapshot, PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { seedOf } from "../picture/dice";
import { NO_FACTS, type WorkspaceFacts } from "./facts";
import { kindOf, placeState, stateRank, waitStep, type Errands, type Place, type Worker } from "./place";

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
}

export function atHome(agent: Agent): boolean {
  return !agent.background && agent.status !== "closed";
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
    working: agent.status === "running" || agent.status === "initializing",
    action: null,
    stamina: null,
    asleep: false,
    machines: agent.backgroundWork.count,
    parentId: agent.parentAgentId,
  };
  return JSON.stringify(hand);
}

export function readHand(key: string): Hand {
  return JSON.parse(key) as Hand;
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
  const homes = new Map(hands.map((hand) => [placeKey(hand.hostId, hand.id), placeKey(hand.hostId, hand.workspaceId)]));
  const errands = new Map<string, Errands>();
  for (const hand of hands) {
    const home = hand.parentId === null ? undefined : homes.get(placeKey(hand.hostId, hand.parentId));
    if (home === undefined) continue;
    const { out, home: back } = errands.get(home) ?? NO_ERRANDS;
    errands.set(home, hand.working ? { out: out + 1, home: back } : { out, home: back + 1 });
  }
  return errands;
}

export interface PlaceDetails { facts?: WorkspaceFacts; errands?: Errands }

export function placeOf(workspace: Workspace, workers: readonly Worker[], now: number, { facts = NO_FACTS, errands = NO_ERRANDS }: PlaceDetails = {}): Place {
  return {
    ...facts,
    errands,
    seed: seedOf(workspace.id),
    family: seedOf(workspace.projectId ?? workspace.id),
    state: placeState(workspace.indicator),
    wait: waitStep(workspace.statusEnteredAt, now),
    worktree: workspace.kind === "worktree",
    pinned: workspace.pinnedAt !== null,
    workers,
  };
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
