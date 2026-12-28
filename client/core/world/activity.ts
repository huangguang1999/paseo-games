import { useEffect, useState } from "react";
import type { PaseoApi } from "./paseo";
import type { AgentTimelineItem, ToolCallTimelineItem } from "@getpaseo/protocol/agent-types";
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

/** What an agent is seen doing: its last tool, and whether its context is being compacted. */
export interface Doing { action: Action | null; asleep: boolean }

const IDLE: Doing = { action: null, asleep: false };
const NOTHING: ReadonlyMap<string, Doing> = new Map();

/** What an item on an agent's timeline changes, or the same object when it changes nothing. */
export function doingAfter(doing: Doing, item: AgentTimelineItem): Doing {
  if (item.type === "compaction") return doing.asleep === (item.status === "loading") ? doing : { ...doing, asleep: !doing.asleep };
  if (item.type !== "tool_call" || !isOwnCall(item)) return doing;
  const action = actionOf(item);
  return action === doing.action && !doing.asleep ? doing : { action, asleep: false };
}

/** Rows read from the end when a reader comes in halfway: enough to reach the last tool. */
const TAIL = 10;

/** Follows one agent: what it was at when the reader came, and then each change. */
export function followDoing(api: Pick<PaseoApi, "agents">, agentId: string, changed: (doing: Doing) => void): () => void {
  const { timeline } = api.agents.ref(agentId);
  let doing = IDLE;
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
    if (before === heard) set(entries.reduce((last, { item }) => doingAfter(last, item), IDLE));
  };
  const subscription = timeline.subscribe(({ event }) => {
    if (event.type === "subscription_restored") read().catch(() => {});
    if (event.type !== "timeline") return;
    if (event.item.type === "tool_call" || event.item.type === "compaction") heard += 1;
    set(doingAfter(doing, event.item));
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
