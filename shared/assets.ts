import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

/** The pixel font (695 KB) stays on the daemon and travels only when a look needs it. */
export const ASSETS = ["font"] as const;
export type Asset = (typeof ASSETS)[number];

export const assetRpc = defineRpc({
  name: "games.asset",
  input: z.object({ asset: z.enum(ASSETS) }),
  output: z.instanceof(Uint8Array),
});
