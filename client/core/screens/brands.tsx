import { useEffect } from "react";
import { useAgents, useHosts, type PluginClientContext } from "@getpaseo/plugin/client";
import type { PluginAgentSnapshot } from "@getpaseo/plugin";
import { archivedRunsRpc, scheduleRunsRpc, type ScheduleRuns } from "../../../shared/runs";
import { brandCss, type Run } from "../skin/brand-css";
import { createStore } from "../store";
import { wearBrands } from "../web/dress";
import { whileShown } from "../web/shown";
import type { PaseoApi } from "../world/paseo";
import { acrossHosts, followOffers, followProfiles, type Offer, type Profile } from "../world/providers";
import { borrowApi } from "../world/use-world";

const RUNS = { groupBy: ({ id, provider }: PluginAgentSnapshot) => JSON.stringify([id, provider] satisfies Run) };

/** What the component below last saw. Its hosts are followed on when it is gone. */
const offers = acrossHosts(borrowApi, followOffers);
const profiles = acrossHosts(borrowApi, followProfiles);
/** Every agent seen so far: one that is archived leaves Paseo's list and stays on the page in others. Its provider never changes. */
const runs = createStore<ReadonlyMap<string, string>>(new Map());

interface Client extends Pick<PluginClientContext, "rpc"> { paseo: Pick<PaseoApi, "providers" | "config" | "observeEvents"> }

/** Tells the style sheet whose provider each place on the page shows. */
export function startBrands({ paseo, rpc }: Client): () => void {
  const own = createStore<readonly Offer[]>([]);
  const ownProfiles = createStore<readonly Profile[]>([]);
  const archived = createStore<readonly Run[]>([]);
  const schedules = createStore<ScheduleRuns>({ tasks: [], reminders: [] });
  const write = () => {
    const all = new Map([...archived.read(), ...runs.read()]);
    const { tasks, reminders } = schedules.read();
    wearBrands(brandCss({
      offers: [...own.read(), ...offers.read()],
      runs: [...all],
      profiles: [...ownProfiles.read(), ...profiles.read()],
      schedules: [...tasks, ...reminders.flatMap(([id, agent]) => { const provider = all.get(agent); return provider ? [[id, provider] as const] : []; })],
    }));
  };
  const askSchedules = () => void rpc(scheduleRunsRpc, {}).then(schedules.write, () => {});
  askSchedules();
  void rpc(archivedRunsRpc, {}).then((answer) => archived.write(answer.runs), () => {});
  const stops = [
    ...[own, offers, runs, ownProfiles, profiles, archived, schedules].map((store) => store.subscribe(write)),
    // The page may open in the settings, before the component was ever there. Without the models, since only it knows which of them other hosts have too.
    followOffers(paseo, (all) => own.write(all.map((offer) => ({ ...offer, models: [] })))),
    followProfiles(paseo, ownProfiles.write),
    whileShown("schedule-row-", askSchedules),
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
  useEffect(() => runs.write(new Map([...runs.read(), ...agents.map((group) => JSON.parse(group.key) as Run)])), [agents]);
  return null;
}
