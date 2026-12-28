import { homedir } from "node:os";
import { join } from "node:path";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import { ledgerRpc, runsRpc, schedulesRpc } from "../../shared/daily";
import { createLedger, localDay } from "./ledger";
import { readRuns, readSchedules } from "./schedules";
import { summarizeTurn } from "./turn";

/** Enough entries to reach past the start of a turn that began right after the one asked for. */
const REACH = 10;

export interface DailyServerOptions {
  home?: string;
  now?: () => Date;
  log?: (error: unknown) => void;
}

/** Scheduled tasks and their results as Paseo keeps them, and a ledger of each day, which it does not. */
export function serveDaily(server: PluginServerContext, {
  home = process.env.PASEO_HOME || join(homedir(), ".paseo"), now = () => new Date(), log = (error) => console.error("[paseo-games] daily", error),
}: DailyServerOptions = {}): () => void {
  const ledger = createLedger({ home, now, log });
  server.handle(schedulesRpc, async () => ({ schedules: await readSchedules() }));
  server.handle(runsRpc, async ({ since }) => ({ runs: await readRuns(since) }));
  server.handle(ledgerRpc, ({ days }) => ledger.list(days));

  const stops = [
    server.addHook("agent.turn.after", async ({ agent, turnId, outcome }, { paseo }) => {
      if (agent.background || outcome.kind === "canceled") return;
      const date = localDay(now());
      // A turn that cannot be read again still happened.
      const page = await paseo.agents.ref(agent.id).timeline.refetch({ direction: "tail", limit: REACH, wholeTurns: true }).catch((error: unknown) => { log(error); return null; });
      await ledger.record(date, {
        completed: Number(outcome.kind === "completed"), failed: Number(outcome.kind === "failed"),
        ...(page ? summarizeTurn(page, turnId) : {}), provider: agent.provider,
      });
    }),
    server.addHook("agent.create.after", async ({ agent }) => { if (!agent.background) await ledger.record(localDay(now()), { agents: 1 }); }),
    server.addHook("workspace.archive.after", async () => { await ledger.record(localDay(now()), { archived: 1 }); }),
  ];
  return () => { for (const stop of stops.reverse()) stop(); };
}
