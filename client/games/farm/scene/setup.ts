import type { Season } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import type { Setup } from "../../../core/world/facts";
import { INKS, OUTLINE, TOOLS } from "../sprites";
import { fence } from "./fence";

const BROKEN_A = [
  "w...........",
  ".ww.........",
  "...ww.......",
  ".....ww.....",
  ".......ww...",
  ".........ww.",
  "...........w",
];

export function construction(raster: Raster, setup: Exclude<Setup, "blocked">, x: number, y: number, width: number, tick: number, season: Season): void {
  const narrow = width <= 20;
  if (setup === "running") {
    const built = Math.floor(width / 2) + 1;
    fence(raster, x, y, built, season);
    const post = x + Math.floor((built - 1) / 8) * 8;
    const down = tick % 2 === 1;
    raster.sprite(TOOLS.hammer, post - 3, y - (down ? 6 : 11), INKS, { outline: OUTLINE });
    if (down) {
      raster.dot(post - 2, y - 2, "#ffe07a");
      raster.dot(post + 3, y - 2, "#ffe07a");
    }
  } else if (narrow) {
    raster.rect(x, y - 1, 2, 6, "#8a5426");
    raster.dot(x, y - 1, "#e8bd80");
    raster.sprite(BROKEN_A, x + 4, y + 1, INKS, { outline: OUTLINE });
  } else {
    fence(raster, x, y, 8, season);
    raster.sprite(BROKEN_A, x + 9, y + 1, INKS, { outline: OUTLINE });
  }
  if (narrow || setup === "failed") return;
  const lumber = x + width - 12;
  raster.rect(lumber - 1, y + 2, 12, 6, OUTLINE);
  raster.rect(lumber, y + 3, 10, 2, "#e8bd80");
  raster.rect(lumber + 2, y + 5, 8, 2, "#a8652f");
  raster.dot(lumber + 1, y + 3, "#6b3a1f");
}

export function setupSign(raster: Raster, x: number, y: number): void {
  raster.rect(x, y, 9, 8, OUTLINE);
  raster.rect(x + 1, y + 1, 7, 6, "#fff0c2");
  raster.rect(x + 4, y + 2, 1, 3, "#c0392b");
  raster.dot(x + 4, y + 6, "#c0392b");
  raster.rect(x + 4, y + 8, 2, 5, OUTLINE);
  raster.rect(x + 4, y + 8, 1, 5, "#8a5426");
}
