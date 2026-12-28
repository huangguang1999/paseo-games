import type { Raster } from "../../../core/picture/raster";
import type { Place } from "../../../core/world/place";
import { plantOf } from "../plants";
import { INKS, OUTLINE } from "../sprites";
import { SOIL } from "./field";

export function shippingCrate(raster: Raster, plot: Place, step: number): void {
  const x = (raster.width - 18) >> 1;
  const y = raster.height - 17;
  if (step === 5) {
    raster.rect(x, y + 3, 18, 12, OUTLINE);
    raster.rect(x + 1, y + 4, 16, 10, "#a8652f");
    for (const dy of [7, 11]) raster.rect(x + 1, y + dy, 16, 1, "#6b3a1f");
    raster.rect(x - 1, y, 20, 5, OUTLINE);
    raster.rect(x, y + 1, 18, 3, "#e8bd80");
    raster.rect(x + 3, y + 5, 3, 9, "#e8bd80");
    for (let at = 0; at < 7; at += 1) raster.dot(x + 8 + at, y + 5 + at, "#e8bd80");
    return;
  }
  raster.rect(x, y, 18, 5, OUTLINE);
  raster.rect(x + 2, y + 1, 14, 3, "#3a2a20");
  if (step >= 1) {
    raster.dot(x + 3, y + 2, "#7cc04a");
    raster.dot(x + 5, y + 1, "#3d7d2f");
    if (step >= 2) plot.workers.slice(0, 5).forEach(({ id }, at) => { const { inks } = plantOf(id); raster.dot(x + 3 + at * 2, y + 3, inks.B ?? inks.P!); });
  }
  if (step >= 3) raster.rect(x + 8, y + 1, 5, 2, INKS.G!);
  if (step >= 4) raster.rect(x + 2, y + 1, 13, 2, SOIL.dry);
  raster.rect(x, y + 4, 18, 11, OUTLINE);
  raster.rect(x + 1, y + 5, 16, 9, "#a8652f");
  for (const dy of [8, 11]) raster.rect(x + 1, y + dy, 16, 1, "#6b3a1f");
  raster.rect(x + 3, y + 5, 2, 9, "#e8bd80");
  raster.rect(x + 13, y + 5, 2, 9, "#e8bd80");
}
