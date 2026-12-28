import type { WorkspaceFacts } from "./facts";

/** What a game draws a workspace from. Everything here is derived from what Paseo already knows; nothing is stored. */

export type PlaceState = "needs_input" | "failed" | "running" | "waiting" | "attention" | "done";

const STATES: readonly PlaceState[] = ["needs_input", "failed", "running", "waiting", "attention", "done"];

/** The Lucide icon for a state; a game draws its own picture in its place. */
export const STATE_ICONS: Readonly<Record<PlaceState, string>> = {
  needs_input: "MessageSquareWarning", failed: "Bug", running: "Droplets", waiting: "Clock", attention: "Sprout", done: "Star",
};

/** A status a later Paseo may add reads as finished work rather than breaking the map. */
export function placeState(status: string): PlaceState {
  return STATES.find((state) => state === status) ?? "done";
}

/** The order places are listed in: what waits for the reader first. */
export function stateRank(state: PlaceState): number {
  return STATES.indexOf(state);
}

const HOUR = 3_600_000;
/** How long work has waited to be looked at: under 4 hours, a day, 3 days, a week, and longer. */
export type WaitStep = 0 | 1 | 2 | 3 | 4;
const STEP_ENDS = [4 * HOUR, 24 * HOUR, 72 * HOUR, 168 * HOUR];

export function waitStep(since: string | null, now: number): WaitStep {
  const waited = since === null ? 0 : now - Date.parse(since);
  const step = STEP_ENDS.findIndex((end) => !(waited >= end));
  return (step === -1 ? 4 : step) as WaitStep;
}

/** Whose agent it is, as far as a game tells them apart. */
export type WorkerKind = "claude" | "gemini" | "kimi" | "deepseek" | "other";

export function kindOf(provider: string): WorkerKind {
  const name = provider.toLowerCase();
  if (name.includes("claude")) return "claude";
  if (name.includes("gemini") || name.includes("agy") || name.includes("antigravity")) return "gemini";
  if (name.includes("kimi") || name.includes("moonshot")) return "kimi";
  if (name.includes("deepseek")) return "deepseek";
  return "other";
}

/** What an agent is doing, from the tool it runs. */
export type Action = "read" | "search" | "edit" | "test" | "build" | "git" | "command" | "fetch" | "agent" | "plan" | "other";

/**
 * How far an agent's work has come, as far as Paseo says; how much is left nobody knows.
 * `new` is at work and was started a moment ago, `ready` waits to be looked at, `seen` has been.
 */
export type Stage = "starting" | "new" | "working" | "asking" | "failed" | "ready" | "seen";
const AT_WORK: ReadonlySet<Stage> = new Set(["starting", "new", "working", "asking"]);

/** Running a turn now, rather than resting. */
export function works({ stage }: { stage: Stage }): boolean {
  return AT_WORK.has(stage);
}

export interface Tasks { done: number; total: number }

export interface Worker {
  /** Also decides what is this agent's own, such as what it grows. */
  id: string;
  kind: WorkerKind;
  stage: Stage;
  /** Its session is open. A closed one has gone and left what it made. */
  open: boolean;
  action: Action | null;
  /** How much of its context it has left, from 1 to 0; null when its provider does not say. */
  stamina: number | null;
  /** Its context is being compacted now. */
  asleep: boolean;
  /** Commands and monitors it left running after its turn. */
  machines: number;
  /** Its own list of tasks, while it works through one. */
  tasks: Tasks | null;
  /** Messages that wait until its turn is over. */
  queued: number;
  /** Tool calls that failed one after another, up to now. */
  failures: number;
}

/** Agents sent out by the agents of a place, wherever they work. */
export interface Errands { out: number; home: number }

export interface Place extends WorkspaceFacts {
  /** Decides what is this place's own, such as its trees and stones. */
  seed: number;
  /** Decides what a project's places share, such as the roof's colour. */
  family: number;
  state: PlaceState;
  wait: WaitStep;
  /** A worktree of its project, rather than the project's own folder. */
  worktree: boolean;
  pinned: boolean;
  workers: readonly Worker[];
  errands: Errands;
}

/** The tasks of everyone who keeps a list, as one. */
export function tasksOf({ workers }: Place): Tasks | null {
  const lists = workers.flatMap(({ tasks }) => tasks ?? []);
  return lists.length === 0 ? null : lists.reduce((sum, { done, total }) => ({ done: sum.done + done, total: sum.total + total }));
}

export function queuedOf({ workers }: Place): number {
  return workers.reduce((sum, worker) => sum + worker.queued, 0);
}

/** So many failures in a row are no longer part of the work: the agent is stuck. */
const STUCK = 3;
export function stuck({ failures }: { failures: number }): boolean {
  return failures >= STUCK;
}

/** What is left running in a place after its turns. */
export function machinesOf({ workers }: Place): number {
  return workers.reduce((sum, worker) => sum + worker.machines, 0);
}

