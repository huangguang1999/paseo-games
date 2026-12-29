import type { PluginServerContext } from "@getpaseo/plugin/server";
import { readArchive } from "./server/archive";
import { serveDaily } from "./server/daily";
import font from "./server/fonts/fusion-pixel-12px.woff2" with { type: "bytes" };
import { canMarkRead, markRead } from "./server/read";
import { archiveRpc } from "./shared/archive";
import { fontRpc } from "./shared/font";
import { canReadRpc, readRpc } from "./shared/read";

export default function contribute(server: PluginServerContext) {
  server.handle(fontRpc, async () => font);
  server.handle(readRpc, markRead);
  server.handle(canReadRpc, async () => ({ can: canMarkRead() }));
  server.handle(archiveRpc, async () => ({ workspaces: await readArchive() }));
  return serveDaily(server);
}
