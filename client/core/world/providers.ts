import { createStore, type Readable } from "../store";
import { meanwhile } from "./meanwhile";
import type { PaseoApi } from "./paseo";

/** What each host's providers are called and which models they offer, as the model picker names them, and which of them the reader's agent profiles use. */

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

/** An agent profile and the provider its agents run on. */
export type Profile = readonly [profileId: string, provider: string];

/** The config holds keys too. Nothing but these two leaves this line. */
type Config = Awaited<ReturnType<PaseoApi["config"]["get"]>>["config"];
const profilesOf = ({ agentProfiles }: Config): readonly Profile[] => (agentProfiles ?? []).map(({ id, provider }) => [id, provider]);

/** Follows a list of which every piece of news is the whole again. */
function followWhole<Whole>(listen: (hear: (whole: Whole) => void) => () => void, ask: () => Promise<Whole>, changed: (whole: Whole) => void): () => void {
  let live = true;
  const see = (whole: Whole) => { if (live) changed(whole); };
  const news = meanwhile<Whole>();
  const stop = listen((whole) => { news.note(whole); see(whole); });
  void news.ask(ask()).then((heard) => { if (heard) see(heard[1].at(-1) ?? heard[0]); });
  return () => {
    live = false;
    stop();
  };
}

/** What one host offers. */
export const followOffers = (api: Pick<PaseoApi, "providers">, changed: (offers: readonly Offer[]) => void): (() => void) => followWhole<Entries>(
  (hear) => api.providers.subscribe(({ entries }) => hear(entries)),
  async () => (await api.providers.snapshot()).entries,
  (entries) => changed(offersOf(entries)),
);

/** The agent profiles of one host. */
export const followProfiles = (api: Pick<PaseoApi, "config" | "observeEvents">, changed: (profiles: readonly Profile[]) => void): (() => void) => followWhole<readonly Profile[]>(
  (hear) => {
    const watch = api.observeEvents(["status.daemon_config_changed"]);
    watch.subscribe({
      snapshot() {},
      update(message) { if (message.type === "status" && message.payload.status === "daemon_config_changed") hear(profilesOf(message.payload.config as Config)); },
    });
    return () => void watch.release();
  },
  async () => profilesOf((await api.config.get()).config),
  changed,
);

/** One list from several hosts. Following them takes no component, for ours are gone while the reader is in the settings, where providers and profiles are added. */
export function acrossHosts<Api, Item>(apiOf: (hostId: string) => Api | null, followOne: (api: Api, changed: (items: readonly Item[]) => void) => () => void): Readable<readonly Item[]> & { follow(hostIds: readonly string[]): void } {
  const { read, subscribe, write } = createStore<readonly Item[]>([]);
  const byHost = new Map<string, readonly Item[]>();
  const stops = new Map<string, () => void>();
  return {
    read,
    subscribe,
    /** Name the connected hosts only: one that comes back is then read afresh, and what one that left had said stays until then. */
    follow(hostIds) {
      for (const [hostId, stop] of stops) {
        if (hostIds.includes(hostId)) continue;
        stop();
        stops.delete(hostId);
      }
      for (const hostId of hostIds) {
        const api = stops.has(hostId) ? null : apiOf(hostId);
        if (api) stops.set(hostId, followOne(api, (items) => write([...byHost.set(hostId, items).values()].flat())));
      }
    },
  };
}
