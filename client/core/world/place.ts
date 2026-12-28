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

export interface Worker {
  id: string;
  kind: WorkerKind;
  /** Running a turn now, rather than resting. */
  working: boolean;
  action: Action | null;
  /** How much of its context it has left, from 1 to 0; null when its provider does not say. */
  stamina: number | null;
  /** Its context is being compacted now. */
  asleep: boolean;
  /** Commands and monitors it left running after its turn. */
  machines: number;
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

/** What is left running in a place after its turns. */
export function machinesOf({ workers }: Place): number {
  return workers.reduce((sum, worker) => sum + worker.machines, 0);
}

/** Who is drawn at work, four at most, and who rests. A lone agent that asks something has stopped for the answer. */
export function crewOf({ state, workers }: Place): { busy: readonly Worker[]; resting: readonly Worker[] } {
  const busy = workers.filter((worker) => worker.working);
  if (state === "needs_input" && busy.length === 1) return { busy: [], resting: workers };
  return { busy: busy.slice(0, 4), resting: workers.filter((worker) => !worker.working) };
}
