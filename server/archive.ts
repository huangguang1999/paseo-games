import type { ArchivedWorkspacePayload } from "@getpaseo/protocol/messages";
import type { Archived } from "../shared/archive";
import { grouped } from "../shared/grouped";
import { withHostDaemon, type HostDaemon } from "./daemon";

/** As many as the daemon answers with at once. */
const PAGE = 200;

async function readWorkspaces(daemon: HostDaemon): Promise<ArchivedWorkspacePayload[]> {
  const found: ArchivedWorkspacePayload[] = [];
  for (;;) {
    const last = found.at(-1);
    const { workspaces, hasMore } = await daemon.listArchivedWorkspaces({ limit: PAGE, ...(last && { before: { archivedAt: last.archivedAt, workspaceId: last.workspaceId } }) });
    found.push(...workspaces);
    if (!hasMore || workspaces.length === 0) return found;
  }
}

type ArchivedAgent = Awaited<ReturnType<HostDaemon["fetchAgents"]>>["entries"][number]["agent"];
/** The archived agents by workspace: the list of workspaces names only the one used last. */
async function readAgents(daemon: HostDaemon): Promise<ReadonlyMap<string | null | undefined, readonly ArchivedAgent[]>> {
  const found: ArchivedAgent[] = [];
  for (let cursor: string | null = null; ;) {
    const { entries, pageInfo }: Awaited<ReturnType<HostDaemon["fetchAgents"]>> = await daemon.fetchAgents({
      filter: { includeArchived: true, archivedOnly: true }, sort: [{ key: "created_at", direction: "asc" }], page: { limit: PAGE, ...(cursor && { cursor }) },
    });
    found.push(...entries.map(({ agent }) => agent));
    if (!pageInfo.hasMore || !pageInfo.nextCursor) return grouped(found, ({ workspaceId }) => workspaceId);
    cursor = pageInfo.nextCursor;
  }
}

export function readArchive(connect: typeof withHostDaemon = withHostDaemon): Promise<Archived[]> {
  return connect(async (daemon) => {
    const [workspaces, agents] = await Promise.all([readWorkspaces(daemon), readAgents(daemon)]);
    return workspaces.map(({ workspaceId, name, projectId, projectName, archivedAt }) => ({
      id: workspaceId, name, projectId, project: projectName ?? "", archivedAt, agents: (agents.get(workspaceId) ?? []).map(({ id }) => id),
    }));
  });
}
