import type { PluginClientContext } from "@getpaseo/plugin/client";
import { contributeGames } from "./client/contribute";

export default function contribute(client: PluginClientContext) {
  return contributeGames(client);
}
