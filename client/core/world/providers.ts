import { createStore, type Readable } from "../store";
import { meanwhile } from "./meanwhile";
import type { PaseoApi } from "./paseo";

/** What each host's providers are called and which models they offer, as the model picker names them. */

export interface Offer {
  provider: string;
  /** The name the reader gave it. */
  label?: string;
  /** The provider it is set up on top of. */
  base?: string;
  /** The reader set it up, and Paseo shows the icon of the one below, or a robot. */
  borrows: boolean;
  models: readonly string[];
}

/** Paseo says since 0.23 what a provider extends. */
type Entries = (Awaited<ReturnType<PaseoApi["providers"]["snapshot"]>>["entries"][number] & { extends?: string })[];
const offersOf = (entries: Entries): readonly Offer[] => entries.map(({ provider, label, extends: base, source, iconSvg, models }) => ({
  provider, label, base, borrows: source === "custom" && !iconSvg, models: (models ?? []).map((model) => model.label),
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

type ProvidersApi = Parameters<typeof followOffers>[0];
/** What several hosts offer. Following them takes no component, for ours are gone while the reader is in the settings, where providers are added. */
export function createOffers(apiOf: (hostId: string) => ProvidersApi | null): Readable<readonly Offer[]> & { follow(hostIds: readonly string[]): void } {
  const { read, subscribe, write } = createStore<readonly Offer[]>([]);
  const byHost = new Map<string, readonly Offer[]>();
  const stops = new Map<string, () => void>();
  return {
    read,
    subscribe,
    /** Name the connected hosts only: one that comes back is then read afresh, and what one that left had offered stays until then. */
    follow(hostIds) {
      for (const [hostId, stop] of stops) {
        if (hostIds.includes(hostId)) continue;
        stop();
        stops.delete(hostId);
      }
      for (const hostId of hostIds) {
        const api = stops.has(hostId) ? null : apiOf(hostId);
        if (api) stops.set(hostId, followOffers(api, (offers) => write([...byHost.set(hostId, offers).values()].flat())));
      }
    },
  };
}
