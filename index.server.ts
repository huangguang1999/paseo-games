import type { PluginServerContext } from "@getpaseo/plugin/server";
import { readArchive } from "./server/archive";
import { readAsset } from "./server/assets";
import { serveDaily } from "./server/daily";
import { canMarkRead, markRead } from "./server/read";
import { archiveRpc } from "./shared/archive";
import { assetRpc } from "./shared/assets";
import { canReadRpc, readRpc } from "./shared/read";

export default function contribute(server: PluginServerContext) {
  server.handle(assetRpc, readAsset);
  server.handle(readRpc, markRead);
  server.handle(canReadRpc, async () => ({ can: canMarkRead() }));
  server.handle(archiveRpc, async () => ({ workspaces: await readArchive() }));
  return serveDaily(server);
}
