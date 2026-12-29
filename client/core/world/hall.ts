import type { Archived } from "../../../shared/archive";
import { cabinetWidth, HALL, type Cabinet } from "../game";

/** How archived places stand in the hall. */

/** Part of a project, or all of it. */
export interface Case extends Cabinet {
  key: string;
  project: string;
  /** How many places the project has; said once, by its first cabinet. */
  count: number | null;
  places: readonly Archived[];
}

export interface Floor { cases: readonly Case[]; shelves: number }

/** A cabinet is never higher, so that a phone can hold the picture of a floor; a larger project has several. */
const MOST_SHELVES = 4;
const FEWEST_COLUMNS = 3;
const GAP = 8;
/** Before the first cabinet and behind the last; a phone has no room to spare. */
const edgeOf = (width: number) => (width < 240 ? 4 : 10);

function byProject(archived: readonly Archived[]): ReadonlyMap<string | null, readonly Archived[]> {
  const projects = new Map<string | null, Archived[]>();
  for (const place of archived) {
    const places = projects.get(place.projectId);
    if (places) places.push(place);
    else projects.set(place.projectId, [place]);
  }
  return projects;
}

/** Fills the floors in the order things were archived: first the project with the latest one, and in it the latest first. */
export function floorsOf(archived: readonly Archived[], width: number): readonly Floor[] {
  const edge = edgeOf(width);
  const most = Math.max(FEWEST_COLUMNS, Math.floor((width - edge * 2 - HALL.side * 2) / HALL.cell));
  const floors: Array<{ cases: Case[]; shelves: number }> = [];
  let x = width;
  for (const [projectId, all] of byProject(archived)) {
    const columns = Math.min(most, Math.max(FEWEST_COLUMNS, all.length));
    for (let from = 0; from < all.length; from += columns * MOST_SHELVES) {
      const places = all.slice(from, from + columns * MOST_SHELVES);
      const shelves = Math.ceil(places.length / columns);
      if (x + cabinetWidth(columns) > width - edge) {
        floors.push({ cases: [], shelves: 0 });
        x = edge;
      }
      const floor = floors.at(-1)!;
      floor.cases.push({ key: `${projectId} ${from}`, project: places[0]!.project, count: from === 0 ? all.length : null, places, cells: places.map(({ agents }) => agents), x, columns, shelves });
      floor.shelves = Math.max(floor.shelves, shelves);
      x += cabinetWidth(columns) + GAP;
    }
  }
  return floors;
}
