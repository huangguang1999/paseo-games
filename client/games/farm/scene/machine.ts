import type { Raster } from "../../../core/picture/raster";
import { OUTLINE } from "../sprites";

export function machine(raster: Raster, x: number, y: number, tick: number): void {
  raster.rect(x + 7, y, 3, 4, OUTLINE);
  raster.rect(x + 8, y + 1, 1, 3, "#c9c6d2");
  raster.rect(x, y + 3, 11, 8, OUTLINE);
  raster.rect(x + 1, y + 4, 9, 6, "#76727f");
  for (const [dx, dy] of [[2, 4], [7, 4], [1, 7], [9, 8], [3, 10]] as const) raster.dot(x + dx, y + dy, "#c9c6d2");
  raster.rect(x + 4, y + 5, 3, 1, OUTLINE);
  raster.rect(x + 3, y + 6, 5, 1, OUTLINE);
  raster.rect(x + 2, y + 7, 7, 4, OUTLINE);
  if (tick % 2 === 0) {
    raster.rect(x + 4, y + 8, 3, 2, "#e4573f", true);
    raster.rect(x + 5, y + 7, 1, 2, "#ffe07a", true);
    raster.dot(x + 7, y - 2, "#eea82c", true);
    raster.dot(x + 10, y - 1, "#e4573f", true);
  } else {
    raster.rect(x + 3, y + 9, 4, 1, "#e4573f", true);
    raster.rect(x + 4, y + 8, 2, 1, "#ffe07a", true);
    raster.dot(x + 6, y + 7, "#eea82c", true);
    raster.dot(x + 8, y - 2, "#eea82c", true);
    raster.dot(x + 5, y - 1, "#e4573f", true);
  }
}
