import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

/** The most agents one request may mark. */
export const READ_LIMIT = 50;

/** Marks agents as read. Only this plugin's own daemon can be reached, so a page asks it for its own host alone. */
export const readRpc = defineRpc({
  name: "games.read",
  input: z.object({ agentIds: z.array(z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,255}$/)).min(1).max(READ_LIMIT) }),
  output: z.object({ ok: z.boolean(), error: z.string().optional() }),
});

/** Whether this daemon lets the plugin mark agents at all; the button is left out where it does not. */
export const canReadRpc = defineRpc({ name: "games.can-read", input: z.object({}), output: z.object({ can: z.boolean() }) });
