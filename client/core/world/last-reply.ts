import { useEffect, useState } from "react";
import type { PaseoApi } from "./paseo";

/** Rows read from the end: tool calls can follow the last reply, each folded into one. */
const TAIL = 40;

export async function readLastReply(api: Pick<PaseoApi, "agents">, agentId: string): Promise<string | null> {
  const page = await api.agents.ref(agentId).timeline.refetch({ direction: "tail", projection: "projected", limit: TAIL });
  for (const { item } of [...page.entries].reverse()) if (item.type === "assistant_message" && item.text.trim()) return item.text;
  return null;
}

/** An agent's last reply: undefined while it is read, null when there is none. Read again for each `version`; the old text stays up until then. */
export function useLastReply(api: PaseoApi, agentId: string, version: string): string | null | undefined {
  const [reply, setReply] = useState<string | null>();
  useEffect(() => {
    let live = true;
    readLastReply(api, agentId).catch(() => null).then((text) => { if (live) setReply(text); });
    return () => { live = false; };
  }, [api, agentId, version]);
  return reply;
}
