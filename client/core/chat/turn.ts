import type { AgentStreamEvent, AgentTimelineItem, ToolCallTimelineItem } from "@getpaseo/protocol/agent-types";
import { changesOf } from "../../../shared/changes";
import { actionOf, isOwnCall } from "../world/activity";
import type { Action } from "../world/place";
import type { Say } from "./words";

/** One turn of an agent, read from its timeline and kept up from its events. */

/** Lucide names; the skin draws its own picture in their place. */
export const ACTION_ICONS: Readonly<Record<Action, string>> = {
  read: "FileText", search: "Search", edit: "Pencil", test: "FlaskConical", build: "Hammer", git: "GitBranch",
  command: "SquareTerminal", fetch: "Globe", agent: "Bot", plan: "SquareCheckBig", other: "Pickaxe",
};

export interface TurnEntry { item: AgentTimelineItem; timestamp: string; turnId?: string }

export interface TurnState {
  id: string | null;
  running: boolean;
  calls: readonly ToolCallTimelineItem[];
  outputTokens: number | null;
  startedAt: string;
  endedAt: string;
}

export const NO_TURN: TurnState = { id: null, running: false, calls: [], outputTokens: null, startedAt: "", endedAt: "" };

/** A call comes up again as it goes on; the newest word on it takes its old place. */
function addCall(calls: readonly ToolCallTimelineItem[], call: ToolCallTimelineItem): readonly ToolCallTimelineItem[] {
  if (!isOwnCall(call)) return calls;
  return calls.some((each) => each.callId === call.callId) ? calls.map((each) => (each.callId === call.callId ? call : each)) : [...calls, call];
}

export function readTurn(entries: readonly TurnEntry[], running: boolean, outputTokens?: number): TurnState {
  return {
    id: entries.map((entry) => entry.turnId).filter(Boolean).at(-1) ?? null,
    running,
    calls: entries.reduce<readonly ToolCallTimelineItem[]>((calls, { item }) => (item.type === "tool_call" ? addCall(calls, item) : calls), []),
    outputTokens: outputTokens ?? null,
    startedAt: entries[0]?.timestamp ?? "",
    endedAt: entries.at(-1)?.timestamp ?? "",
  };
}

/** What an event changes in the turn. Words streaming in change nothing here, so they cost nothing either. */
export function afterTurnEvent(turn: TurnState, event: AgentStreamEvent): TurnState {
  if (event.type === "turn_started") return turn.running && turn.id === (event.turnId ?? null) ? turn : { ...NO_TURN, id: event.turnId ?? null, running: true };
  if (turn.id && "turnId" in event && event.turnId && event.turnId !== turn.id) return turn;
  switch (event.type) {
    case "timeline": {
      const calls = event.item.type === "tool_call" ? addCall(turn.calls, event.item) : turn.calls;
      return calls === turn.calls ? turn : { ...turn, calls };
    }
    case "turn_completed": return { ...turn, running: false, outputTokens: event.usage?.outputTokens ?? turn.outputTokens };
    case "turn_failed": case "turn_canceled": return { ...turn, running: false };
    default: return turn;
  }
}

/** Calls of one kind in a row. */
export interface TurnStep { action: Action; count: number }

export interface TurnSummary {
  steps: readonly TurnStep[];
  added: number;
  removed: number;
  files: readonly string[];
}

export function summarizeTurn(calls: readonly ToolCallTimelineItem[]): TurnSummary {
  const steps: TurnStep[] = [];
  const files = new Set<string>();
  let added = 0;
  let removed = 0;
  for (const call of calls) {
    const action = actionOf(call);
    const last = steps.at(-1);
    if (last?.action === action) last.count += 1;
    else steps.push({ action, count: 1 });
    if (call.status !== "completed") continue;
    const changes = changesOf(call.detail);
    added += changes.added;
    removed += changes.removed;
    if (call.detail.type === "edit" || call.detail.type === "write") files.add(call.detail.filePath);
  }
  return { steps, added, removed, files: [...files] };
}

export function actionCounts(steps: readonly TurnStep[]): ReadonlyMap<Action, number> {
  const counts = new Map<Action, number>();
  for (const { action, count } of steps) counts.set(action, (counts.get(action) ?? 0) + count);
  return counts;
}

export function durationText(startedAt: string, endedAt: string, t: Say): string {
  const whole = Math.floor((Date.parse(endedAt) - Date.parse(startedAt)) / 1000);
  if (!(whole >= 0)) return "";
  const [hours, minutes, seconds] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
  if (hours > 0) return t("took.hours", { hours, minutes });
  return minutes > 0 ? t("took.minutes", { minutes, seconds }) : t("took.seconds", { seconds });
}

/** 950, 12.3k, 1.2M. */
export function amountText(count: number): string {
  if (count < 1000) return String(count);
  return count < 999_950 ? `${(count / 1000).toFixed(1)}k` : `${(count / 1_000_000).toFixed(1)}M`;
}

export function fileTail(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).slice(-2).join("/");
}
