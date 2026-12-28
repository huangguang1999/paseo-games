import { useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import type { PluginAgentSnapshot, PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { useAgents, useWorkspaces, type PluginClientContext } from "@getpaseo/plugin/client";
import { asksReader, onMap, placeKey } from "../world/workspaces";
import { joinRingers, mayRing } from "../web/device";
import { hearAttention, NEW_HEARING, soundOf, type Caller, type Hearing } from "./sound";

let play: PluginClientContext["playAudio"] | null = null;

/** Playing belongs to the plugin's client context, which a component is not given. */
export function connectHerald(client: PluginClientContext): () => void {
  play = (audio) => client.playAudio(audio);
  return () => { play = null; };
}

const AGENTS = {
  where: (agent: PluginAgentSnapshot) => !agent.background,
  groupBy: ({ hostId, id, requiresAttention, attentionReason }: PluginAgentSnapshot) =>
    JSON.stringify({ id: placeKey(hostId, id), reason: requiresAttention ? attentionReason : null } satisfies Caller),
};
/** An agent that asks something is not marked itself; its workspace is. */
const WORKSPACES = {
  where: onMap,
  groupBy: (workspace: PluginWorkspaceSnapshot) => JSON.stringify({ id: placeKey(workspace.hostId, workspace.id), reason: asksReader(workspace) ? "permission" : null } satisfies Caller),
};

function Listener() {
  const agents = useAgents(AGENTS);
  const workspaces = useWorkspaces(WORKSPACES);
  const callers = useMemo(() => [...agents, ...workspaces].map((group) => JSON.parse(group.key) as Caller), [agents, workspaces]);
  const hearing = useRef<Hearing>(NEW_HEARING);
  const [me] = useState(() => ({}));
  useEffect(() => joinRingers(me), [me]);
  useEffect(() => {
    const { hearing: next, cue } = hearAttention(callers, hearing.current, Date.now());
    hearing.current = next;
    if (cue && mayRing(me)) play?.(soundOf(cue)).catch(() => {});
  }, [callers, me]);
  return null;
}

/** Rings when an agent finishes, fails or needs an answer. Draws nothing. */
export function Herald() {
  return Platform.OS === "web" ? <Listener /> : null;
}
