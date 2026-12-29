import type { ArchivedWorkspacePayload } from "@getpaseo/protocol/messages";
import type { Archived } from "../shared/archive";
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

/** The archived agents by workspace: the list of workspaces names only the one used last. */
async function readAgents(daemon: HostDaemon): Promise<ReadonlyMap<string, string[]>> {
  const found = new Map<string, string[]>();
  let cursor: string | null = null;
  do {
    const page: Awaited<ReturnType<HostDaemon["fetchAgents"]>> = await daemon.fetchAgents({
      filter: { includeArchived: true, archivedOnly: true }, sort: [{ key: "created_at", direction: "asc" }], page: { limit: PAGE, ...(cursor && { cursor }) },
    });
    for (const { agent } of page.entries) {
      if (!agent.workspaceId) continue;
      const agents = found.get(agent.workspaceId);
      if (agents) agents.push(agent.id);
      else found.set(agent.workspaceId, [agent.id]);
    }
    cursor = page.pageInfo.hasMore ? page.pageInfo.nextCursor : null;
  } while (cursor);
  return found;
}

export function readArchive(connect: typeof withHostDaemon = withHostDaemon): Promise<Archived[]> {
  return connect(async (daemon) => {
    const [workspaces, agents] = await Promise.all([readWorkspaces(daemon), readAgents(daemon)]);
    return workspaces.map(({ workspaceId, name, projectId, projectName, archivedAt }) => ({
      id: workspaceId, name, projectId, project: projectName ?? "", archivedAt, agents: agents.get(workspaceId) ?? [],
    }));
  });
}
