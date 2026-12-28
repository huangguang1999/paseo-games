import { dice } from "../../../core/picture/dice";
import type { Raster } from "../../../core/picture/raster";
import { OUTLINE } from "../sprites";
import { badge } from "./counter";
import { BED } from "./field";

const STONE = { deep: "#38344a", body: "#4b465f", light: "#615b78", crack: "#2b2739" } as const;
const ORES = ["#d98a4e", "#c9c6d2", "#eea82c", "#7cc3ec"] as const;
const WALL = { left: BED.x - 4, right: BED.x + BED.width + 4, top: 5 } as const;

/** Who fails again and again has struck rock: a gallery behind the bed, with a lamp, and the number of blows on its beam. */
export function mine(raster: Raster, seed: number, blows: number, ground: number): void {
  const roll = dice(seed);
  let edge = WALL.top + 1;
  for (let x = WALL.left; x < WALL.right; x += 1) {
    if (x % 3 === 0) edge = Math.max(WALL.top - 1, Math.min(WALL.top + 3, edge + roll(3) - 1));
    // Its corners slope off.
    const top = edge + Math.max(0, 5 - Math.min(x - WALL.left, WALL.right - 1 - x));
    raster.rect(x, top, 1, ground - top, STONE.body);
    raster.dot(x, top - 1, OUTLINE);
    raster.dot(x, top, STONE.light);
  }
  for (let at = 0; at < 46; at += 1) {
    const [x, y] = [WALL.left + 3 + roll(BED.width), WALL.top + 6 + roll(ground - WALL.top - 9)];
    raster.rect(x, y, 2 + roll(3), 1, at % 3 === 0 ? STONE.light : at % 3 === 1 ? STONE.deep : STONE.crack);
  }
  for (let at = 0; at < 7; at += 1) {
    const [x, y, ore] = [WALL.left + 8 + at * 18 + roll(8), WALL.top + 6 + roll(10), ORES[roll(ORES.length)]!];
    raster.rect(x, y, 2, 2, ore);
    raster.dot(x + 2, y + 1, ore);
    raster.dot(x, y, "#fffaf0");
  }
  for (const x of [WALL.left + 1, BED.x + BED.width / 2 + 14, WALL.right - 4]) {
    raster.rect(x - 1, WALL.top + 3, 5, ground - WALL.top - 3, OUTLINE);
    raster.rect(x, WALL.top + 3, 3, ground - WALL.top - 3, "#8a5426");
    raster.rect(x, WALL.top + 3, 1, ground - WALL.top - 3, "#b9783a");
  }
  raster.rect(WALL.left, WALL.top + 1, WALL.right - WALL.left, 4, OUTLINE);
  raster.rect(WALL.left + 1, WALL.top + 2, WALL.right - WALL.left - 2, 2, "#8a5426");
  raster.rect(WALL.left + 1, WALL.top + 2, WALL.right - WALL.left - 2, 1, "#b9783a");
  const lamp = BED.x + BED.width / 2 + 24;
  raster.rect(lamp, WALL.top + 5, 1, 2, OUTLINE);
  raster.rect(lamp - 2, WALL.top + 7, 5, 6, OUTLINE);
  raster.rect(lamp - 1, WALL.top + 8, 3, 4, "#ffcf3f", true);
  raster.rect(lamp, WALL.top + 9, 1, 2, "#fffaf0", true);
  badge(raster, blows > 9 ? "9+" : String(blows), BED.x + BED.width / 2, WALL.top - 1);
}
