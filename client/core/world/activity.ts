import { useEffect, useState } from "react";
import type { PaseoApi } from "./paseo";
import type { AgentTimelineItem, ToolCallTimelineItem } from "@getpaseo/protocol/agent-types";
import { oneLine } from "./last-reply";
import type { Action } from "./place";
import { borrowApi } from "./use-world";

const GIT = /^\s*(?:cd\s[^&;]*(?:&&|;)\s*)?(?:git|gh)\b/;
const TESTS = /\b(test|tests|vitest|jest|pytest|tsc|typecheck|lint|check)\b/i;
const BUILDS = /\b(build|compile|make|esbuild|vite|webpack|cargo|gradle|xcodebuild|install)\b/i;

function commandAction(command: string): Action {
  if (GIT.test(command)) return "git";
  if (TESTS.test(command)) return "test";
  return BUILDS.test(command) ? "build" : "command";
}

export type ToolCall = Pick<ToolCallTimelineItem, "detail" | "mcp">;

/** Which of a few kinds of work a tool call is. */
export function actionOf({ detail, mcp }: ToolCall): Action {
  // Paseo's own tools start agents and talk to them.
  if (mcp?.server === "paseo") return "agent";
  switch (detail.type) {
    case "shell": return commandAction(detail.command);
    case "read": return "read";
    case "edit": case "write": return "edit";
    case "search": return detail.toolName === "web_search" ? "fetch" : "search";
    case "fetch": return "fetch";
    case "sub_agent": return "agent";
    case "plan": return "plan";
    case "worktree_setup": return "build";
    default: return "other";
  }
}

/** Paseo writes what reaches an agent from outside, a message or a finished command, like a call of its own. */
export function isOwnCall(item: Pick<ToolCallTimelineItem, "name" | "detail">): boolean {
  return !(item.detail.type === "plain_text" && /^(agent_|task_notification$)/.test(item.name));
}

/** What an agent is seen doing: its last tool, whether its context is compacted, its task list and any streak of failed calls. */
export interface Doing {
  action: Action | null;
  asleep: boolean;
  /** Its own list of tasks, or null without one. */
  tasks: { done: number; total: number } | null;
  /** Calls that failed one after another, up to now in this turn, and how the last one failed. */
  failures: number;
  failure: string | null;
}

export const IDLE: Doing = { action: null, asleep: false, tasks: null, failures: 0, failure: null };
const NOTHING: ReadonlyMap<string, Doing> = new Map();
const NO_QUEUED: ReadonlyMap<string, number> = new Map();
const FAILURE_LIMIT = 120;
const REWRITES = new Set(["subscription_restored", "replacement", "rewind"]);
const TRACKED = new Set(["compaction", "todo", "user_message", "provider_switch"]);

/** Call ids already counted in `Doing`'s current failure streak, kept off `Doing` so spread and equality stay plain. */
const failedCalls = new WeakMap<Doing, ReadonlySet<string>>();

function carry(from: Doing, next: Doing): Doing {
  const seen = failedCalls.get(from);
  if (seen) failedCalls.set(next, seen);
  return next;
}

function freshTurn(doing: Doing): Doing {
  return doing.failures === 0 && doing.failure === null ? doing : { ...doing, failures: 0, failure: null };
}

function failureOf(item: ToolCallTimelineItem): string | null {
  const error = "error" in item ? item.error : null;
  let text = "";
  if (typeof error === "string") text = error;
  else if (error instanceof Error) text = error.message;
  else if (error && typeof error === "object") {
    if ("content" in error && typeof error.content === "string") text = error.content;
    else if ("message" in error && typeof error.message === "string") text = error.message;
    else try { text = JSON.stringify(error); } catch { text = String(error); }
  } else if (error !== null && error !== undefined) text = String(error);
  if (!text && item.detail.type === "shell") text = item.detail.output ?? "";
  return oneLine(text, FAILURE_LIMIT);
}

/** What an item on an agent's timeline changes, or the same object when it changes nothing. */
export function doingAfter(doing: Doing, item: AgentTimelineItem): Doing {
  if (item.type === "compaction") {
    const asleep = item.status === "loading";
    return doing.asleep === asleep ? doing : carry(doing, { ...doing, asleep });
  }
  if (item.type === "todo") {
    const total = item.items.length;
    const tasks = total === 0 ? null : { done: item.items.filter((task) => task.completed || task.status === "completed").length, total };
    if (doing.tasks?.done === tasks?.done && doing.tasks?.total === tasks?.total) return doing;
    return carry(doing, { ...doing, tasks });
  }
  if (item.type === "user_message" || item.type === "provider_switch") return freshTurn(doing);
  if (item.type !== "tool_call" || !isOwnCall(item)) return doing;
  const action = actionOf(item);
  if (item.status === "completed") {
    return action === doing.action && !doing.asleep && doing.failures === 0 && doing.failure === null
      ? doing
      : { ...doing, action, asleep: false, failures: 0, failure: null };
  }
  if (item.status === "failed") {
    const seen = failedCalls.get(doing);
    const counted = Boolean(item.callId && seen?.has(item.callId));
    const failures = counted ? doing.failures : doing.failures + 1;
    const failure = failureOf(item);
    if (counted && action === doing.action && !doing.asleep && failure === doing.failure) return doing;
    const next: Doing = { ...doing, action, asleep: false, failures, failure };
    if (item.callId) failedCalls.set(next, counted ? seen! : new Set([...(seen ?? []), item.callId]));
    else if (seen) failedCalls.set(next, seen);
    return next;
  }
  return action === doing.action && !doing.asleep ? doing : carry(doing, { ...doing, action, asleep: false });
}

/** Rows read from the end when a reader comes in halfway: enough to span a stretch of calls back to the task list in one read. */
const TAIL = 50;

function reduceEntries(entries: readonly { item: AgentTimelineItem; turnId?: string }[]): Doing {
  let doing = IDLE;
  let turnId: string | undefined;
  for (const entry of entries) {
    if (turnId !== undefined && entry.turnId !== undefined && entry.turnId !== turnId) doing = freshTurn(doing);
    if (entry.turnId !== undefined) turnId = entry.turnId;
    doing = doingAfter(doing, entry.item);
  }
  return doing;
}

/** Follows one agent: what it was at when the reader came, and then each change. */
export function followDoing(api: Pick<PaseoApi, "agents">, agentId: string, changed: (doing: Doing) => void): () => void {
  const { timeline } = api.agents.ref(agentId);
  let doing = IDLE;
  let turnId: string | undefined;
  let live = true;
  let heard = 0;
  const set = (next: Doing) => {
    if (!live || next === doing) return;
    doing = next;
    changed(doing);
  };
  // Only live events are delivered, so what came before is read; an event that arrives meanwhile is newer.
  const read = async () => {
    const before = heard;
    const { entries } = await timeline.refetch({ direction: "tail", projection: "projected", limit: TAIL });
    if (before !== heard) return;
    turnId = entries.map((entry) => entry.turnId).filter(Boolean).at(-1) ?? turnId;
    set(reduceEntries(entries));
  };
  const subscription = timeline.subscribe(({ event }) => {
    if (REWRITES.has(event.type)) return void read().catch(() => {});
    if (event.type === "turn_started") {
      turnId = event.turnId ?? turnId;
      heard += 1;
      set(freshTurn(doing));
      return;
    }
    if (event.type !== "timeline") return;
    const switched = Boolean(event.turnId && turnId && event.turnId !== turnId);
    if (event.turnId) turnId = event.turnId;
    if (switched || TRACKED.has(event.item.type) || (event.item.type === "tool_call" && isOwnCall(event.item))) heard += 1;
    set(doingAfter(switched ? freshTurn(doing) : doing, event.item));
  });
  // An agent that cannot be followed keeps its usual tool.
  subscription.ready.then(read).catch(() => {});
  return () => {
    live = false;
    subscription();
  };
}

/** What each of these agents is doing, followed live. `ids` is joined by spaces so an equal list asks nothing again. */
export function useDoings(hostId: string, ids: string): ReadonlyMap<string, Doing> {
  const [doings, setDoings] = useState(NOTHING);
  useEffect(() => {
    const api = ids ? borrowApi(hostId) : null;
    if (!api) return;
    const stops = ids.split(" ").map((id) => followDoing(api, id, (doing) => setDoings((held) => new Map(held).set(id, doing))));
    return () => {
      for (const stop of stops) stop();
      setDoings(NOTHING);
    };
  }, [hostId, ids]);
  return doings;
}

/** Follows how many messages wait in an agent's queue; hosts that lack the queue leave it at zero. */
export function followQueued(api: Pick<PaseoApi, "agents">, agentId: string, changed: (queued: number) => void): () => void {
  let live = true;
  let last = 0;
  try {
    const stop = api.agents.ref(agentId).queue.subscribe(({ items }) => {
      if (!live || items.length === last) return;
      last = items.length;
      changed(last);
    }, { onError: () => {} });
    return () => {
      live = false;
      stop();
    };
  } catch {
    return () => { live = false; };
  }
}

/** How many messages wait in each of these agents' queues, followed live. */
export function useQueued(hostId: string, ids: string): ReadonlyMap<string, number> {
  const [queued, setQueued] = useState(NO_QUEUED);
  useEffect(() => {
    const api = ids ? borrowApi(hostId) : null;
    if (!api) return;
    const stops = ids.split(" ").map((id) => followQueued(api, id, (count) => setQueued((held) => new Map(held).set(id, count))));
    return () => {
      for (const stop of stops) stop();
      setQueued(NO_QUEUED);
    };
  }, [hostId, ids]);
  return queued;
}
