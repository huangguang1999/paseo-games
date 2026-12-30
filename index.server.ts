import type { PluginServerContext } from "@getpaseo/plugin/server";
import { readArchive } from "./server/archive";
import { serveDaily } from "./server/daily";
import font from "./server/fonts/fusion-pixel-12px.woff2" with { type: "bytes" };
import { canMarkRead, markRead } from "./server/read";
import { readArchivedRuns, readScheduleRuns } from "./server/runs";
import { archiveRpc } from "./shared/archive";
import { fontRpc } from "./shared/font";
import { canReadRpc, readRpc } from "./shared/read";
import { archivedRunsRpc, scheduleRunsRpc } from "./shared/runs";

export default function contribute(server: PluginServerContext) {
  server.handle(fontRpc, async () => font);
  server.handle(readRpc, markRead);
  server.handle(canReadRpc, async () => ({ can: canMarkRead() }));
  server.handle(archiveRpc, async () => ({ workspaces: await readArchive() }));
  server.handle(archivedRunsRpc, async () => ({ runs: await readArchivedRuns() }));
  server.handle(scheduleRunsRpc, () => readScheduleRuns());
  return serveDaily(server);
}
