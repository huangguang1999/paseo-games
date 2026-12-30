import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import type { ArchivedWorkspacePayload } from "@getpaseo/protocol/messages";
import type { ScheduleRun, ScheduleSummary } from "@getpaseo/protocol/schedule/types";

/**
 * This plugin's own daemon, through the packages the daemon itself runs on.
 * The plugin SDK has no call for what is done here; everything else goes
 * through the SDK. Where the packages cannot be found, the caller leaves its
 * feature out.
 */

const MODULES = ["@getpaseo/server/daemon-control", "@getpaseo/client/node"] as const;

/** The part of the daemon's own client this plugin calls. */
export interface HostDaemon {
  clearAgentAttention(agentIds: string[]): Promise<void>;
  scheduleList(): Promise<{ schedules: ScheduleSummary[] }>;
  scheduleLogs(options: { id: string }): Promise<{ runs: ScheduleRun[] }>;
  listArchivedWorkspaces(options: { limit: number; before?: { archivedAt: string; workspaceId: string } }): Promise<{ workspaces: ArchivedWorkspacePayload[]; hasMore: boolean }>;
  fetchAgents(options: {
    filter: { includeArchived: true; archivedOnly: true }; sort: Array<{ key: "created_at"; direction: "asc" }>; page: { limit: number; cursor?: string };
  }): Promise<{ entries: Array<{ agent: { id: string; provider: string; workspaceId?: string | null } }>; pageInfo: { hasMore: boolean; nextCursor: string | null } }>;
}

const hostRequire = () => (process.argv[1] ? createRequire(process.argv[1]) : null);

export function hasHostDaemon(): boolean {
  const require = hostRequire();
  if (!require) return false;
  try {
    for (const name of MODULES) require.resolve(name);
    return true;
  } catch {
    return false;
  }
}

/** Runs `work` on a connection of its own, closed afterwards. */
export async function withHostDaemon<Result>(work: (daemon: HostDaemon) => Promise<Result>): Promise<Result> {
  const require = hostRequire();
  if (!require) throw new Error("The daemon's own packages were not found");
  const [control, node] = await Promise.all(MODULES.map((name) => import(pathToFileURL(require.resolve(name)).href)));
  const instance = await control.readDaemonInstance(process.env.PASEO_HOME || control.resolvePaseoHome(process.env));
  if (!instance?.ownerEndpoint) throw new Error("The daemon did not say where it listens");
  const client = node.createHostClient(instance.ownerEndpoint, { clientId: "cid_paseo_games", clientType: "cli", connectTimeoutMs: 10_000, reconnect: { enabled: false } });
  try {
    await client.connect();
    return await work(client);
  } finally {
    await client.close().catch(() => {});
  }
}
