import type { PaseoApi, PaseoArchiveWarning } from "./paseo";

/**
 * Archives a workspace. Answers what it would lose when Paseo stopped it for
 * that, and nothing once it is archived. A stopped archive also carries an
 * error, for apps that know nothing of warnings, so the warnings are read first.
 */
export async function archiveWorkspace(api: Pick<PaseoApi, "workspaces">, workspaceId: string, force: boolean): Promise<readonly PaseoArchiveWarning[]> {
  const { archivedAt, warnings = [], error } = await api.workspaces.ref(workspaceId).archive(force ? { force } : undefined);
  if (archivedAt !== null) return [];
  if (warnings.length > 0) return warnings;
  throw new Error(error ?? "Paseo did not archive the workspace");
}
