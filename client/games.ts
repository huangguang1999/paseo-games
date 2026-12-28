import type { Game } from "./core/game";
import { farm } from "./games/farm";

/** Every game in this plugin. The first one also draws the plugin's pages under a theme that belongs to no game. */
export const GAMES: readonly [Game, ...Game[]] = [farm];
