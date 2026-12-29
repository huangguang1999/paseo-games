import { wornFor, type Game, type Look, type Worn } from "./game";
import { createStore, useStore } from "./store";

/** The look the page wears now, for the parts drawn outside the style sheet. */
const store = createStore<Worn | null>(null);
let games: readonly Game[] = [];

export const { read: worn, subscribe: subscribeWorn } = store;

export function setWorn(next: Worn | null): void {
  if (next?.look !== worn()?.look) store.write(next);
}

/** The first game draws the plugin's own pages under a theme that belongs to none. */
export function setGames(all: readonly Game[]): void {
  games = all;
}

export function currentGame(): Game {
  return (worn()?.game ?? games[0])!;
}

export function useLook(): Look | null {
  return useStore(store)?.look ?? null;
}

export function useGame(): Game {
  return useStore({ read: currentGame, subscribe: subscribeWorn });
}

/** The look whose theme paints this background. A phone has no page to look at, so there the colour tells. */
export function wornUnder(background: string): Worn | null {
  return wornFor(games, background);
}
