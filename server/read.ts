import type { RpcInput, RpcOutput } from "@getpaseo/plugin";
import type { readRpc } from "../shared/read";
import { hasHostDaemon, withHostDaemon } from "./daemon";

export const canMarkRead = hasHostDaemon;

export async function markRead({ agentIds }: RpcInput<typeof readRpc>): Promise<RpcOutput<typeof readRpc>> {
  try {
    await withHostDaemon((daemon) => daemon.clearAgentAttention(agentIds));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
