import type { Group, WorkspaceRef } from "@getpaseo/plugin/client";

/** How the places of each project stand on the map. */

export interface Spot {
  place: WorkspaceRef;
  /** A road leads here from the place before it: both go back to the same first place, whose agents started the rest. */
  joined: boolean;
  /** Archived, and packed away before its spot is given up. */
  leaving: boolean;
}

export interface Estate {
  key: string;
  title: string;
  hostId: string;
  spots: readonly Spot[];
}

/** Puts every place behind the one it was started from. A road stands where the first of its places stood in the list. */
export function alongRoads(places: readonly WorkspaceRef[], sources: ReadonlyMap<string, string>): Spot[] {
  const here = new Map(places.map((place) => [place.key, place]));
  const sourceOf = (place: WorkspaceRef) => here.get(sources.get(place.key) ?? "");
  const spots: Spot[] = [];
  const placed = new Set<string>();
  const put = (place: WorkspaceRef, joined: boolean) => {
    if (placed.has(place.key)) return;
    placed.add(place.key);
    spots.push({ place, joined, leaving: false });
    for (const next of places) if (sourceOf(next) === place) put(next, true);
  };
  for (const place of places) {
    if (placed.has(place.key)) continue;
    const passed = new Set([place]);
    let first = place;
    for (let source = sourceOf(first); source && !passed.has(source); source = sourceOf(first)) passed.add(first = source);
    put(first, false);
  }
  return spots;
}

/** `started` groups the places by the key of the one each was started from. */
export function settle(projects: readonly Group<WorkspaceRef>[], started: readonly Group<WorkspaceRef>[]): readonly Estate[] {
  const sources = new Map(started.flatMap((group) => group.items.map((place) => [place.key, group.key] as const)));
  return projects.map((project) => ({ key: project.key, title: project.title ?? "", hostId: project.items[0]!.hostId, spots: alongRoads(project.items, sources) }));
}

/** The new map, with what was archived since the last one still in its old spot. */
export function holdLeaving(shown: readonly Estate[], now: readonly Estate[], archived: (place: WorkspaceRef) => boolean): readonly Estate[] {
  const live = new Set(now.flatMap((estate) => estate.spots.map((spot) => spot.place.key)));
  const estates = [...now];
  shown.forEach((estate, at) => {
    const gone = (spot: Spot) => !live.has(spot.place.key) && archived(spot.place);
    if (!estate.spots.some(gone)) return;
    const found = estates.findIndex((each) => each.key === estate.key);
    const spots = found === -1 ? [] : [...estates[found]!.spots];
    estate.spots.forEach((spot, index) => { if (gone(spot)) spots.splice(index, 0, { ...spot, leaving: true }); });
    estates.splice(found === -1 ? at : found, found === -1 ? 0 : 1, { ...estate, spots });
  });
  return estates;
}

export function giveUp(shown: readonly Estate[], key: string): readonly Estate[] {
  return shown.map((estate) => ({ ...estate, spots: estate.spots.filter((spot) => spot.place.key !== key) })).filter((estate) => estate.spots.length > 0);
}
