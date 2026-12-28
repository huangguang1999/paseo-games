import type { PluginHandlerContext } from "@getpaseo/plugin/server";
import { changesOf } from "../../shared/changes";

type AgentHandle = ReturnType<PluginHandlerContext["paseo"]["agents"]["ref"]>;
type TimelineResult = Awaited<ReturnType<AgentHandle["timeline"]["refetch"]>>;

export interface TurnSummary { added: number; removed: number; outputTokens: number }

const NONE: TurnSummary = { added: 0, removed: 0, outputTokens: 0 };

/** One turn's completed edits and its own usage; a newer turn makes the fetched page irrelevant. */
export function summarizeTurn(result: Pick<TimelineResult, "entries" | "agent">, turnId: string | null): TurnSummary {
  if (turnId === null) return NONE;
  const entries = result.entries.filter((entry) => entry.turnId === turnId);
  if (entries.length === 0) return NONE;
  const calls = new Set<string>();
  let added = 0;
  let removed = 0;
  for (const { item } of entries) {
    if (item.type !== "tool_call" || item.status !== "completed" || calls.has(item.callId)) continue;
    calls.add(item.callId);
    const changes = changesOf(item.detail);
    added += changes.added;
    removed += changes.removed;
  }
  return { added, removed, outputTokens: result.agent?.lastUsage?.outputTokens ?? 0 };
}
