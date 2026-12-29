import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

const archived = z.object({
  id: z.string(),
  name: z.string(),
  projectId: z.string().nullable(),
  /** Empty for a workspace without a project. */
  project: z.string(),
  archivedAt: z.string(),
  /** The IDs of all agents it had, the oldest first. */
  agents: z.array(z.string()),
});

export type Archived = z.infer<typeof archived>;

/** Every archived workspace of this plugin's own daemon, the latest archived first. */
export const archiveRpc = defineRpc({
  name: "games.archive",
  input: z.object({}),
  output: z.object({ workspaces: z.array(archived) }),
});
