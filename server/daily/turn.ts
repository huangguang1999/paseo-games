import type { PluginHandlerContext } from "@getpaseo/plugin/server";
import { changesOfAll } from "../../shared/changes";

type AgentHandle = ReturnType<PluginHandlerContext["paseo"]["agents"]["ref"]>;
type TimelineResult = Awaited<ReturnType<AgentHandle["timeline"]["refetch"]>>;

export interface TurnSummary { added: number; removed: number; outputTokens: number }

const NONE: TurnSummary = { added: 0, removed: 0, outputTokens: 0 };

/** One turn's completed edits and its own usage; a newer turn makes the fetched page irrelevant. */
export function summarizeTurn(result: Pick<TimelineResult, "entries" | "agent">, turnId: string | null): TurnSummary {
  if (turnId === null) return NONE;
  const entries = result.entries.filter((entry) => entry.turnId === turnId);
  if (entries.length === 0) return NONE;
  const calls = new Map(entries.flatMap(({ item }) => (item.type === "tool_call" ? [[item.callId, item] as const] : [])));
  return { ...changesOfAll([...calls.values()]), outputTokens: result.agent?.lastUsage?.outputTokens ?? 0 };
}
