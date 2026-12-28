import type { PluginClientContext } from "@getpaseo/plugin/client";
import { currentGame } from "../look-store";
import { LedgerScreen, LEDGER_SCREEN } from "./ledger";

export { Yard } from "./yard";
export { LEDGER_SCREEN };

/** What each day brought in. The scheduled tasks and their results stand on the map (`yard.tsx`). */
export function contributeDaily(client: PluginClientContext): Array<() => unknown> {
  return [client.addScreen({ id: LEDGER_SCREEN, title: () => currentGame().words.message("ledger"), Component: LedgerScreen })];
}
