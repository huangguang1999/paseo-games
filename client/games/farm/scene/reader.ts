import { STRIP, WALK_STEPS, type Stretch } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import type { Place } from "../../../core/world/place";
import { person } from "./people";

const PACE = 4;
/** Before the field, or by the fence behind it. */
const [BEFORE, BEHIND] = [STRIP.width - WALK_STEPS * PACE, 189];

/** Where the reader stands: not before the pigeons, nor in the water of the sprinkler or on what is being built. */
function spotOf({ errands, heartbeats, setup }: Place): number | null {
  if (errands.out + errands.home === 0) return BEFORE;
  return heartbeats > 0 || setup ? null : BEHIND;
}

export function readerAt(plot: Place): Stretch | null {
  const x = spotOf(plot);
  return x === null ? null : { x: x - 1, width: 12 };
}

/** The reader, who comes in from the right past the plants, and then stands still. */
export function reader(raster: Raster, plot: Place, walked: number, bottom: number): void {
  const spot = spotOf(plot);
  if (spot === null) return;
  const x = STRIP.width - walked * PACE;
  const walks = x > spot;
  person(raster, { kind: "reader" }, walks ? (walked % 4 < 2 ? "walk1" : "walk2") : "stand", walks ? x : spot, bottom - 14, walks);
}
