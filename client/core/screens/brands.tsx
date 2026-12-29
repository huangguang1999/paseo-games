import { useEffect, useMemo } from "react";
import { useAgents, useHosts } from "@getpaseo/plugin/client";
import type { PluginAgentSnapshot } from "@getpaseo/plugin";
import { brandOf } from "../skin/brand-art";
import { brandCss, type Run } from "../skin/brand-css";
import { wearBrands } from "../web/dress";
import { useOffers } from "../world/providers";

const BRANDED = {
  where: ({ provider }: PluginAgentSnapshot) => brandOf(provider) !== null,
  groupBy: ({ id, provider }: PluginAgentSnapshot) => JSON.stringify([id, provider] satisfies Run),
};

/** Tells the style sheet whose provider each place on the page shows. Draws nothing itself. */
export function Brands() {
  const hosts = useHosts();
  const offers = useOffers(useMemo(() => hosts.filter((host) => host.status === "online").map((host) => host.serverId), [hosts]));
  const agents = useAgents(BRANDED);
  const css = useMemo(() => brandCss(offers, agents.map((group) => JSON.parse(group.key) as Run)), [offers, agents]);
  useEffect(() => wearBrands(css), [css]);
  return null;
}
