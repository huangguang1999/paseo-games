import type { Raster } from "../../../core/picture/raster";
import type { Water } from "../../../core/world/facts";
import { OUTLINE } from "../sprites";

function shimmer(raster: Raster, x: number, y: number, width: number, tick: number): void {
  raster.rect(x, y, width, 2, "#2f64a6");
  for (let at = 0; at < Math.ceil(width / 7); at += 1) {
    const left = x + (at * 7 + tick * 2) % width;
    raster.dot(left, y + (at % 2), "#7cc3ec");
    if (left + 1 < x + width) raster.dot(left + 1, y + (at % 2), "#7cc3ec");
  }
}

export function plotRowWater(raster: Raster, x: number, y: number, width: number, tick: number): void {
  shimmer(raster, x, y, width, tick);
}

function gate(raster: Raster, x: number, y: number, open: boolean): void {
  if (open) {
    raster.rect(x, y, 5, 2, OUTLINE);
    raster.rect(x + 1, y, 3, 1, "#d9a05c");
  } else {
    raster.rect(x, y, 5, 6, OUTLINE);
    raster.rect(x + 1, y + 1, 3, 4, "#a8652f");
    for (let at = 0; at < 3; at += 1) raster.dot(x + 1 + at, y + 1 + at, "#e8bd80");
  }
  raster.rect(x, y, 1, 7, OUTLINE);
  raster.rect(x + 4, y, 1, 7, OUTLINE);
  raster.dot(x + 1, y + 6, "#6b3a1f");
  raster.dot(x + 3, y + 6, "#6b3a1f");
}

export function plotWater(raster: Raster, water: Water, tick: number): void {
  if (water === "field") return;
  if (water === "gate") {
    raster.rect(83, 60, 13, 3, "#2f64a6");
    raster.rect(84, 60, 9, 1, "#7cc3ec");
    gate(raster, 90, 59, false);
    return;
  }
  shimmer(raster, 40, 62, 56, tick);
  raster.rect(40, 64, 56, 2, "#2f64a6");
  gate(raster, 90, 59, true);
}

export function stripWater(raster: Raster, water: Water, tick: number): void {
  if (water === "field") {
    shimmer(raster, 67, 33, 82, tick);
    raster.rect(67, 35, 82, 1, "#2f64a6");
    return;
  }
  if (water === "gate") {
    raster.rect(140, 33, 14, 3, "#2f64a6");
    raster.rect(142, 33, 8, 1, "#7cc3ec");
    gate(raster, 149, 29, false);
    return;
  }
  shimmer(raster, 149, 34, 35, tick);
  gate(raster, 149, 29, true);
}
