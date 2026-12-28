import { useSyncExternalStore } from "react";
import { wornFor, type Game, type Look, type Worn } from "./game";

/** The look the page wears now, for the parts drawn outside the style sheet. */
let current: Worn | null = null;
let games: readonly Game[] = [];
const listeners = new Set<() => void>();

export function worn(): Worn | null {
  return current;
}

export function setWorn(next: Worn | null): void {
  if (next?.look === current?.look) return;
  current = next;
  for (const listener of [...listeners]) listener();
}

export function subscribeWorn(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The first game draws the plugin's own pages under a theme that belongs to none. */
export function setGames(all: readonly Game[]): void {
  games = all;
}

export function currentGame(): Game {
  return (current?.game ?? games[0])!;
}

export function useLook(): Look | null {
  return useSyncExternalStore(subscribeWorn, worn, worn)?.look ?? null;
}

export function useGame(): Game {
  return useSyncExternalStore(subscribeWorn, currentGame, currentGame);
}

/** The look whose theme paints this background. A phone has no page to look at, so there the colour tells. */
export function wornUnder(background: string): Worn | null {
  return wornFor(games, background);
}
