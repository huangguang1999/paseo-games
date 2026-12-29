import { useEffect, useMemo, useState } from "react";
import type { PaseoApi } from "./paseo";
import { meanwhile } from "./meanwhile";
import { borrowApi } from "./use-world";

/** What each host's providers are called and which models they offer, as the model picker names them. */

export interface Offer {
  provider: string;
  /** The reader set it up on top of another, and Paseo shows that one's icon. */
  borrows: boolean;
  models: readonly string[];
}

type Entries = Awaited<ReturnType<PaseoApi["providers"]["snapshot"]>>["entries"];
const offersOf = (entries: Entries): readonly Offer[] => entries.map(({ provider, source, iconSvg, models }) => ({
  provider, borrows: source === "custom" && !iconSvg, models: (models ?? []).map(({ label }) => label),
}));

/** Follows one host. Every piece of news is the whole list again. */
export function followOffers(api: Pick<PaseoApi, "providers">, changed: (offers: readonly Offer[]) => void): () => void {
  let live = true;
  const see = (entries: Entries) => { if (live) changed(offersOf(entries)); };
  const news = meanwhile<Entries>();
  const stop = api.providers.subscribe(({ entries }) => { news.note(entries); see(entries); });
  void news.ask(api.providers.snapshot()).then((heard) => { if (heard) see(heard[1].at(-1) ?? heard[0].entries); });
  return () => {
    live = false;
    stop();
  };
}

/** The offers of these hosts. List only connected ones: a host that comes back is then read afresh. */
export function useOffers(hostIds: readonly string[]): readonly Offer[] {
  const key = JSON.stringify(hostIds);
  const [byHost, setByHost] = useState<ReadonlyMap<string, readonly Offer[]>>(new Map());
  useEffect(() => {
    const stops = (JSON.parse(key) as string[]).map((hostId) => {
      const api = borrowApi(hostId);
      return api ? followOffers(api, (offers) => setByHost((all) => new Map(all).set(hostId, offers))) : () => {};
    });
    return () => { for (const stop of stops) stop(); };
  }, [key]);
  return useMemo(() => [...byHost.values()].flat(), [byHost]);
}
