import type { Raster } from "../../../core/picture/raster";
import { OUTLINE } from "../sprites";
import { countBadge } from "./counter";

const ARC = [1, 3, 4, 2, -2] as const;

export function sprinkler(raster: Raster, count: number, x: number, y: number, badgeY: number, tick: number): void {
  for (let at = 0; at < ARC.length; at += 1) {
    const dx = at * 2 + 1;
    const dy = y - ARC[at]! + ((tick + at) % 2);
    for (const side of [-1, 1] as const) {
      const dropX = side < 0 ? x + 1 - dx : x + 6 + dx;
      raster.dot(dropX, dy, "#7cc3ec");
      if (at >= 3) raster.dot(dropX, dy + 2, "#2f64a6");
    }
  }
  raster.rect(x + 2, y + 4, 4, 3, OUTLINE);
  raster.rect(x + 3, y + 1, 2, 5, "#76727f");
  raster.rect(x + 1, y, 6, 2, OUTLINE);
  raster.rect(x + 2, y, 4, 1, "#c9c6d2");
  raster.dot(x + 3, y + 5, "#c9c6d2");
  raster.dot(x + 1, y + 1, "#7cc3ec");
  raster.dot(x + 6, y + 1, "#7cc3ec");
  countBadge(raster, count, x + 3, badgeY);
}
