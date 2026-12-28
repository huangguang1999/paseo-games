import type { Time } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import { OUTLINE } from "../sprites";

function antennae(raster: Raster): void {
  for (const [x, y] of [[5, 0], [6, 1], [7, 1], [8, 2], [9, 3], [10, 4], [11, 5], [12, 6], [23, 0], [22, 1], [21, 1], [20, 2], [19, 3], [18, 4], [17, 5], [16, 6]] as const) {
    raster.dot(x, y, OUTLINE);
  }
  raster.dot(5, 0, "#c9c6d2");
  raster.dot(23, 0, "#c9c6d2");
}

function screen(raster: Raster, lit: boolean, tick: number): void {
  raster.rect(4, 8, 17, 12, OUTLINE);
  if (!lit) {
    raster.rect(5, 9, 15, 10, "#3b3649");
    raster.rect(6, 10, 1, 6, "#76727f");
    return;
  }
  raster.rect(5, 9, 15, 10, "#7cc3ec", true);
  raster.rect(5, 16, 15, 3, "#3d7d2f", true);
  raster.rect(5, 18, 15, 1, "#3d7d2f", true);
  raster.rect(15, 10, 2, 2, "#ffe07a", true);
  const cloud = 6 + (tick % 2) * 4;
  raster.rect(cloud, 11, 4, 1, "#fffaf0", true);
  raster.rect(cloud + 1, 10, 2, 1, "#fffaf0", true);
  raster.rect(7, 14 - (tick % 2), 2, 2, "#c9c6d2", true);
}

export function paintNews(raster: Raster, lit: boolean, tick: number, time: Time): void {
  raster.clear();
  antennae(raster);
  raster.rect(4, 23, 3, 1, OUTLINE);
  raster.rect(21, 23, 3, 1, OUTLINE);
  raster.rect(1, 5, 26, 18, OUTLINE);
  raster.rect(2, 6, 24, 16, "#a8652f");
  raster.rect(3, 7, 22, 14, "#e8bd80");
  raster.rect(3, 20, 22, 1, "#6b3a1f");
  screen(raster, lit, tick);
  for (const y of [10, 15]) {
    raster.rect(22, y, 3, 3, OUTLINE);
    raster.dot(23, y + 1, "#c9c6d2");
  }
  if (time === "night") raster.night();
}
