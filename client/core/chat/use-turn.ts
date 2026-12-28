import { useEffect, useState } from "react";
import type { AgentStreamEvent } from "@getpaseo/protocol/agent-types";
import type { PaseoTimeline } from "../world/paseo";
import { borrowApi } from "../world/use-world";
import { afterTurnEvent, NO_TURN, readTurn, type TurnState } from "./turn";

const ENDS = new Set(["turn_completed", "turn_failed", "turn_canceled"]);
const REWRITES = new Set(["replacement", "rewind", "subscription_restored"]);

async function readLast(timeline: PaseoTimeline): Promise<TurnState> {
  const { agent, entries } = await timeline.refetch({ direction: "tail", limit: 1, wholeTurns: true, projection: "projected" });
  const running = agent?.status === "running";
  return readTurn(entries, running, running ? undefined : agent?.lastUsage?.outputTokens);
}

/** Follows an agent's last turn: read whole when it begins, ends or is rewritten, and kept up from its events in between. */
export function followTurn(timeline: PaseoTimeline, changed: (turn: TurnState) => void): () => void {
  let turn = NO_TURN;
  let live = true;
  let asked = 0;
  /** What happened while the answer was on its way, to be put on top of it; a call seen twice still counts once. */
  let missed: AgentStreamEvent[] = [];
  const set = (next: TurnState) => {
    if (!live || next === turn) return;
    turn = next;
    changed(turn);
  };
  const read = async (rewritten: boolean) => {
    const mine = ++asked;
    missed = [];
    const answer = await readLast(timeline).catch(() => null);
    if (!live || !answer || mine !== asked) return;
    const next = missed.reduce(afterTurnEvent, answer);
    if (rewritten || turn.id === null) return set(next);
    // Just after a turn begins the answer may still be the one before; just after it ends, the agent may still count as running.
    if (next.id === turn.id) set(turn.running ? next : { ...next, running: false, outputTokens: next.outputTokens ?? turn.outputTokens });
  };
  const subscription = timeline.subscribe(({ event }) => {
    if (REWRITES.has(event.type)) return void read(true);
    missed.push(event as AgentStreamEvent);
    set(afterTurnEvent(turn, event as AgentStreamEvent));
    if (event.type === "turn_started" || ENDS.has(event.type)) void read(false);
  });
  subscription.ready.catch(() => {});
  void read(true);
  return () => {
    live = false;
    subscription();
  };
}

/** The last turn of an agent, while `active`. */
export function useTurn(hostId: string, agentId: string, active: boolean): TurnState {
  const [turn, setTurn] = useState(NO_TURN);
  useEffect(() => {
    setTurn(NO_TURN);
    const api = active ? borrowApi(hostId) : null;
    return api ? followTurn(api.agents.ref(agentId).timeline, setTurn) : undefined;
  }, [hostId, agentId, active]);
  return turn;
}
