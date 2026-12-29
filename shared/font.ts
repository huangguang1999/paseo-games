import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

/** The pixel font (695 KB) stays on the daemon and travels only when a look needs it. */
export const fontRpc = defineRpc({ name: "games.font", input: z.object({}), output: z.instanceof(Uint8Array) });
