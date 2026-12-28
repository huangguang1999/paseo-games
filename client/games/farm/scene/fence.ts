import type { Season } from "../../../core/game";
import type { Raster } from "../../../core/picture/raster";
import { SEASONS } from "../seasons";

export function fence(raster: Raster, x: number, y: number, width: number, season: Season): void {
  raster.rect(x, y + 1, width, 1, "#d9a05c");
  raster.rect(x, y + 3, width, 1, "#b9783a");
  const [, , snow] = SEASONS[season].snow;
  if (season === "winter") raster.rect(x, y, width, 1, snow);
  for (let post = x; post < x + width; post += 8) {
    raster.rect(post, y - 1, 2, 6, "#8a5426");
    raster.dot(post, y - 1, "#e8bd80");
    if (season === "winter") raster.rect(post, y - 1, 2, 1, snow);
  }
}
