import type { Raster } from "../../../core/picture/raster";

/** Where the path to the field starts, in a farm's own pixels, and how long each of its stones is. */
export const DOOR = { x: 18, y: 32, step: 3 } as const;

/** Stones `from` up to `to`, counted from the one at the door, which lies at `x`. */
export function path(raster: Raster, x: number, from: number, to: number): void {
  for (let stone = from; stone < to; stone += 1) {
    const odd = stone % 2 !== 0;
    raster.rect(x + stone * DOOR.step, DOOR.y + (odd ? 1 : 0), DOOR.step, 2, odd ? "#d9bd86" : "#c9a76b");
  }
}
