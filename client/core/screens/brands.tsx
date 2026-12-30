import { useEffect } from "react";
import { useAgents, useHosts } from "@getpaseo/plugin/client";
import type { PluginAgentSnapshot } from "@getpaseo/plugin";
import { brandCss, type Run } from "../skin/brand-css";
import { createStore } from "../store";
import { wearBrands } from "../web/dress";
import type { PaseoApi } from "../world/paseo";
import { acrossHosts, followOffers, followProfiles, type Offer, type Profile } from "../world/providers";
import { borrowApi } from "../world/use-world";

const RUNS = { groupBy: ({ id, provider }: PluginAgentSnapshot) => JSON.stringify([id, provider] satisfies Run) };

/** What the component below last saw. Its hosts are followed on when it is gone. */
const offers = acrossHosts(borrowApi, followOffers);
const profiles = acrossHosts(borrowApi, followProfiles);
const runs = createStore<readonly Run[]>([]);

/** Tells the style sheet whose provider each place on the page shows. */
export function startBrands(paseo: Pick<PaseoApi, "providers" | "config" | "observeEvents">): () => void {
  const own = createStore<readonly Offer[]>([]);
  const ownProfiles = createStore<readonly Profile[]>([]);
  const write = () => wearBrands(brandCss([...own.read(), ...offers.read()], runs.read(), [...ownProfiles.read(), ...profiles.read()]));
  const stops = [
    own.subscribe(write), offers.subscribe(write), runs.subscribe(write), ownProfiles.subscribe(write), profiles.subscribe(write),
    // The page may open in the settings, before the component was ever there. Without the models, since only it knows which of them other hosts have too.
    followOffers(paseo, (all) => own.write(all.map((offer) => ({ ...offer, models: [] })))),
    followProfiles(paseo, ownProfiles.write),
  ];
  return () => {
    for (const stop of stops) stop();
    offers.follow([]);
    profiles.follow([]);
    wearBrands(null);
  };
}

/** Finds the hosts and their agents, which only a component can. Draws nothing itself. */
export function Brands() {
  const hosts = useHosts();
  const agents = useAgents(RUNS);
  useEffect(() => {
    const online = hosts.filter((host) => host.status === "online").map((host) => host.serverId);
    offers.follow(online);
    profiles.follow(online);
  }, [hosts]);
  useEffect(() => runs.write(agents.map((group) => JSON.parse(group.key) as Run)), [agents]);
  return null;
}
